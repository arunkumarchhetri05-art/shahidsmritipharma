import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { verifyToken } from '@/lib/auth';
import { getAlertSettings } from '@/lib/db/alerts';

interface ExpiredBatch {
  id: number;
  medicineId: string;
  medicineName: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  location: string;
}

interface ExpiringSoonBatch {
  id: number;
  medicineId: string;
  medicineName: string;
  batchNumber: string;
  expiryDate: string;
  daysUntilExpiry: number;
  quantity: number;
  location: string;
}

// GET /api/expiry-management - Get expired and expiring soon items
async function handleGet(request: Request) {
  try {
    // Verify authentication (optional for this endpoint, but good practice)
    // const token = request.headers.get('authorization')?.split(' ')[1];
    // if (token) {
    //   const user = await verifyToken(token);
    //   if (!user) {
    //     return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    //   }
    // }

    const client = await pool.connect();
    
    try {
      // Get expired batches
      const expiredResult = await client.query(
        `SELECT bi.id, bi.medicine_id as "medicineId", m.name as "medicineName", 
                bi.batch_number as "batchNumber", bi.expiry_date as "expiryDate", 
                bi.quantity, bi.location
         FROM batch_inventory bi
         JOIN medicines m ON bi.medicine_id = m.id
         WHERE bi.expiry_date < CURRENT_DATE AND bi.quantity > 0
         ORDER BY bi.expiry_date ASC`
      );
      
      const expiredBatches: ExpiredBatch[] = expiredResult.rows.map(row => ({
        id: row.id,
        medicineId: row.medicineId,
        medicineName: row.medicineName,
        batchNumber: row.batchNumber,
        expiryDate: row.expiryDate,
        quantity: row.quantity,
        location: row.location
      }));
      
      const alertSettings = await getAlertSettings();
      const leadDays = alertSettings.expiryAlertLeadDays;

      // Get batches expiring soon (within configured lead days)
      const expiringResult = await client.query(
        `SELECT bi.id, bi.medicine_id as "medicineId", m.name as "medicineName", 
                bi.batch_number as "batchNumber", bi.expiry_date as "expiryDate", 
                (bi.expiry_date - CURRENT_DATE) as "daysUntilExpiry",
                bi.quantity, bi.location
         FROM batch_inventory bi
         JOIN medicines m ON bi.medicine_id = m.id
         WHERE bi.expiry_date >= CURRENT_DATE 
         AND bi.expiry_date <= CURRENT_DATE + ($1 || ' days')::INTERVAL
         AND bi.quantity > 0
         ORDER BY bi.expiry_date ASC`,
        [leadDays]
      );
      
      const expiringSoonBatches: ExpiringSoonBatch[] = expiringResult.rows.map(row => ({
        id: row.id,
        medicineId: row.medicineId,
        medicineName: row.medicineName,
        batchNumber: row.batchNumber,
        expiryDate: row.expiryDate,
        daysUntilExpiry: parseInt(row.daysUntilExpiry),
        quantity: row.quantity,
        location: row.location
      }));
      
      return NextResponse.json({
        expired: expiredBatches,
        expiringSoon: expiringSoonBatches,
        counts: {
          expired: expiredBatches.length,
          expiringSoon: expiringSoonBatches.length
        }
      });
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error fetching expiry data:', error);
    return NextResponse.json({ error: 'Failed to fetch expiry data' }, { status: 500 });
  }
}

// POST /api/expiry-management/remove-expired - Remove expired batches from inventory
async function handlePost(request: Request) {
  try {
    // Verify authentication
    const token = request.headers.get('authorization')?.split(' ')[1];
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await verifyToken(token);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Get expired batches
      const expiredResult = await client.query(
        `SELECT id, medicine_id as "medicineId", batch_number as "batchNumber", quantity
         FROM batch_inventory
         WHERE expiry_date < CURRENT_DATE AND quantity > 0`
      );
      
      const expiredBatches = expiredResult.rows;
      
      // Remove expired batches (set quantity to 0)
      const updateResult = await client.query(
        `UPDATE batch_inventory 
         SET quantity = 0 
         WHERE expiry_date < CURRENT_DATE AND quantity > 0`
      );
      
      // Log the removal in stock movements
      for (const batch of expiredBatches) {
        await client.query(
          `INSERT INTO stock_movements (medicine_id, batch_id, movement_type, quantity, reference_type, reference_id)
           VALUES ($1, $2, 'ADJUSTMENT', $3, 'EXPIRY', 'expired-' || $4)
           ON CONFLICT DO NOTHING`,
          [batch.medicineId, batch.id, -batch.quantity, new Date().toISOString()]
        );
      }
      
      await client.query('COMMIT');
      
      return NextResponse.json({
        message: `Successfully removed ${expiredBatches.length} expired batches`,
        removedBatches: expiredBatches.length
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error removing expired batches:', error);
    return NextResponse.json({ error: 'Failed to remove expired batches' }, { status: 500 });
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'inventory', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'inventory', action: 'edit' } });
