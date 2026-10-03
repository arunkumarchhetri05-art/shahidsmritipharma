import { pool } from '@/lib/db';
import { assertPeriodOpen, PeriodLockOptions } from './fiscal-years';
import { recordPriceChange } from './price-history';
import { recordInventoryMovement } from './inventory-engine';

// GRN interface
export interface GRN {
  id: string;
  grnNumber: string;
  purchaseOrderId: string;
  supplierId: string;
  supplierName: string;
  receivedDate: Date;
  receivedBy: string;
  status: 'pending' | 'received' | 'partially_received' | 'cancelled';
  notes: string;
  totalItems: number;
  receivedItems: number;
  createdAt: Date;
  updatedAt: Date;
}

// GRN item interface
export interface GRNItem {
  id: string;
  grnId: string;
  purchaseOrderItemId: string;
  medicineId: string;
  medicineName: string;
  batchNumber: string;
  expiryDate: Date;
  orderedQuantity: number;
  receivedQuantity: number;
  rejectedQuantity: number;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  location: string;
  remarks: string;
}

// Create a new GRN
export async function createGRN(
  grn: Omit<GRN, 'id' | 'createdAt' | 'updatedAt' | 'grnNumber'> & { grnNumber?: string; id?: string },
  options?: PeriodLockOptions
): Promise<GRN> {
  await assertPeriodOpen(grn.receivedDate, {
    action: 'CREATE',
    entityType: 'grn',
    ...options
  });

  const client = await pool.connect();
  try {
    // Generate sequential GRN number using centralized numbering engine
    const { generateNextDocumentNumber } = await import('./document-numbering');
    const grnNumber = (grn as any).grnNumber || await generateNextDocumentNumber('GRN', 'main', client);
    
    const id = (grn as any).id || `grn-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const result = await client.query(
      `INSERT INTO grns (id, grn_number, purchase_order_id, supplier_id, supplier_name, received_date, 
                        received_by, status, notes, total_items, received_items)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING id, grn_number as "grnNumber", purchase_order_id as "purchaseOrderId", 
                supplier_id as "supplierId", supplier_name as "supplierName", 
                received_date as "receivedDate", received_by as "receivedBy", status, notes, 
                total_items as "totalItems", received_items as "receivedItems",
                created_at as "createdAt", updated_at as "updatedAt"`,
      [
        id,
        grnNumber,
        grn.purchaseOrderId,
        grn.supplierId,
        grn.supplierName,
        grn.receivedDate,
        grn.receivedBy,
        grn.status,
        grn.notes,
        grn.totalItems,
        grn.receivedItems
      ]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      receivedDate: new Date(row.receivedDate),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Get GRN by ID
export async function getGRNById(id: string): Promise<GRN | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, grn_number as "grnNumber", purchase_order_id as "purchaseOrderId", 
              supplier_id as "supplierId", supplier_name as "supplierName", 
              received_date as "receivedDate", received_by as "receivedBy", status, notes, 
              total_items as "totalItems", received_items as "receivedItems",
              created_at as "createdAt", updated_at as "updatedAt"
       FROM grns 
       WHERE id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      receivedDate: new Date(row.receivedDate),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Get all GRNs
export async function getAllGRNs(): Promise<GRN[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, grn_number as "grnNumber", purchase_order_id as "purchaseOrderId", 
              supplier_id as "supplierId", supplier_name as "supplierName", 
              received_date as "receivedDate", received_by as "receivedBy", status, notes, 
              total_items as "totalItems", received_items as "receivedItems",
              created_at as "createdAt", updated_at as "updatedAt"
       FROM grns 
       ORDER BY created_at DESC`
    );
    
    return result.rows.map(row => ({
      ...row,
      receivedDate: new Date(row.receivedDate),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    }));
  } finally {
    client.release();
  }
}

// Update GRN
export async function updateGRN(
  id: string, 
  grn: Partial<Omit<GRN, 'id' | 'createdAt' | 'updatedAt'>>,
  options?: PeriodLockOptions
): Promise<GRN | null> {
  const client = await pool.connect();
  try {
    // Check period lock on existing GRN received_date
    const existingRes = await client.query('SELECT received_date FROM grns WHERE id = $1', [id]);
    if (existingRes.rows.length > 0) {
      await assertPeriodOpen(existingRes.rows[0].received_date, {
        action: 'UPDATE',
        entityType: 'grn',
        entityId: id,
        ...options
      });
    }
    if (grn.receivedDate) {
      await assertPeriodOpen(grn.receivedDate, {
        action: 'UPDATE',
        entityType: 'grn',
        entityId: id,
        ...options
      });
    }

    const result = await client.query(
      `UPDATE grns 
       SET grn_number = COALESCE($1, grn_number),
           purchase_order_id = COALESCE($2, purchase_order_id),
           supplier_id = COALESCE($3, supplier_id),
           supplier_name = COALESCE($4, supplier_name),
           received_date = COALESCE($5, received_date),
           received_by = COALESCE($6, received_by),
           status = COALESCE($7, status),
           notes = COALESCE($8, notes),
           total_items = COALESCE($9, total_items),
           received_items = COALESCE($10, received_items),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $11
       RETURNING id, grn_number as "grnNumber", purchase_order_id as "purchaseOrderId", 
                supplier_id as "supplierId", supplier_name as "supplierName", 
                received_date as "receivedDate", received_by as "receivedBy", status, notes, 
                total_items as "totalItems", received_items as "receivedItems",
                created_at as "createdAt", updated_at as "updatedAt"`,
      [
        grn.grnNumber,
        grn.purchaseOrderId,
        grn.supplierId,
        grn.supplierName,
        grn.receivedDate,
        grn.receivedBy,
        grn.status,
        grn.notes,
        grn.totalItems,
        grn.receivedItems,
        id
      ]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      receivedDate: row.receivedDate ? new Date(row.receivedDate) : new Date(),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Add item to GRN
export async function addGRNItem(item: Omit<GRNItem, 'id'>): Promise<GRNItem> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `INSERT INTO grn_items (grn_id, purchase_order_item_id, medicine_id, medicine_name, 
                             batch_number, expiry_date, ordered_quantity, received_quantity, 
                             rejected_quantity, unit, cost_price, selling_price, location, remarks)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       RETURNING id, grn_id as "grnId", purchase_order_item_id as "purchaseOrderItemId", 
                medicine_id as "medicineId", medicine_name as "medicineName", 
                batch_number as "batchNumber", expiry_date as "expiryDate", 
                ordered_quantity as "orderedQuantity", received_quantity as "receivedQuantity", 
                rejected_quantity as "rejectedQuantity", unit, cost_price as "costPrice", 
                selling_price as "sellingPrice", location, remarks`,
      [
        item.grnId,
        item.purchaseOrderItemId,
        item.medicineId,
        item.medicineName,
        item.batchNumber,
        item.expiryDate,
        item.orderedQuantity,
        item.receivedQuantity,
        item.rejectedQuantity,
        item.unit,
        item.costPrice,
        item.sellingPrice,
        item.location,
        item.remarks
      ]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      expiryDate: row.expiryDate ? new Date(row.expiryDate) : new Date(),
      costPrice: parseFloat(row.costPrice || 0),
      sellingPrice: parseFloat(row.sellingPrice || 0)
    };
  } finally {
    client.release();
  }
}

// Get GRN items
export async function getGRNItems(grnId: string): Promise<GRNItem[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, grn_id as "grnId", purchase_order_item_id as "purchaseOrderItemId", 
              medicine_id as "medicineId", medicine_name as "medicineName", 
              batch_number as "batchNumber", expiry_date as "expiryDate", 
              ordered_quantity as "orderedQuantity", received_quantity as "receivedQuantity", 
              rejected_quantity as "rejectedQuantity", unit, cost_price as "costPrice", 
              selling_price as "sellingPrice", location, remarks
       FROM grn_items 
       WHERE grn_id = $1
       ORDER BY id`,
      [grnId]
    );
    
    return result.rows.map(row => ({
      ...row,
      expiryDate: row.expiryDate ? new Date(row.expiryDate) : new Date(),
      costPrice: parseFloat(row.costPrice || 0),
      sellingPrice: parseFloat(row.sellingPrice || 0)
    }));
  } finally {
    client.release();
  }
}

// Get GRN by purchase order ID
export async function getGRNByPurchaseOrderId(purchaseOrderId: string): Promise<GRN[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, grn_number as "grnNumber", purchase_order_id as "purchaseOrderId", 
              supplier_id as "supplierId", supplier_name as "supplierName", 
              received_date as "receivedDate", received_by as "receivedBy", status, notes, 
              total_items as "totalItems", received_items as "receivedItems",
              created_at as "createdAt", updated_at as "updatedAt"
       FROM grns 
       WHERE purchase_order_id = $1
       ORDER BY created_at DESC`,
      [purchaseOrderId]
    );
    
    return result.rows.map(row => ({
      ...row,
      receivedDate: new Date(row.receivedDate),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    }));
  } finally {
    client.release();
  }
}

// Update medicine stock and batch inventory when GRN is received
export async function updateInventoryFromGRN(grnId: string, options?: PeriodLockOptions): Promise<boolean> {
  const client = await pool.connect();
  try {
    const existingRes = await client.query('SELECT received_date, supplier_id, grn_number FROM grns WHERE id = $1', [grnId]);
    if (existingRes.rows.length > 0) {
      await assertPeriodOpen(existingRes.rows[0].received_date, {
        action: 'UPDATE',
        entityType: 'grn',
        entityId: grnId,
        ...options
      });
    }

    await client.query('BEGIN');
    
    // Get GRN items
    const items = await getGRNItems(grnId);
    const grnRow = existingRes.rows[0];
    const receivedDate = grnRow?.received_date ? new Date(grnRow.received_date).toISOString() : new Date().toISOString();
    const supplierId = grnRow?.supplier_id || undefined;
    const grnNumber = grnRow?.grn_number || grnId;

    // Update medicine stock and create batch inventory entries through unified engine
    for (const item of items) {
      const receivedQty = Number(item.receivedQuantity);
      if (receivedQty <= 0) continue;

      await recordInventoryMovement(
        {
          itemId: item.medicineId,
          movementType: 'PURCHASE',
          quantity: receivedQty,
          unitCost: Number(item.costPrice),
          sellingPrice: item.sellingPrice ? Number(item.sellingPrice) : undefined,
          batchNumber: item.batchNumber || undefined,
          expiryDate: item.expiryDate || undefined,
          supplierId: supplierId,
          referenceType: 'GRN',
          referenceId: grnId,
          location: item.location || undefined,
          transactionDate: receivedDate,
          notes: `GRN Receipt #${grnNumber}`,
          performedBy: options?.userId || 'System',
          userId: options?.userId || 'System',
        },
        client
      );
    }
    
    // Update GRN status to 'received'
    await client.query(
      `UPDATE grns 
       SET status = 'received', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [grnId]
    );
    
    await client.query('COMMIT');
    return true;
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error updating inventory from GRN:', error);
    return false;
  } finally {
    client.release();
  }
}