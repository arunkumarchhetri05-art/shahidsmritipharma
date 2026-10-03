import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { withAuth } from '@/lib/auth-middleware';
import { createItem } from '@/lib/db/items';
import { recordInventoryMovement } from '@/lib/db/inventory-engine';

export const POST = withAuth(
  async (request: Request) => {
    const client = await pool.connect();
    try {
      const { items } = await request.json();

      if (!items || !Array.isArray(items) || items.length === 0) {
        return NextResponse.json({ error: 'No items provided' }, { status: 400 });
      }

      await client.query('BEGIN');

      const updatedMedicines: any[] = [];

      for (const item of items) {
        const stockToAdd = parseInt(item.stock, 10) || 0;
        const price = parseFloat(item.price) || 0;
        const costPrice = parseFloat(item.costPrice) || parseFloat(item.cost_price) || 0;
        const itemCode = (item.itemCode || item.sku || '').trim();
        const itemName = (item.name || '').trim();

        let existingRes = null;
        let matchedBy = '';

        // 1. Primary match by SKU / Item Code if provided
        if (itemCode) {
          existingRes = await client.query(
            'SELECT * FROM medicines WHERE item_code = $1',
            [itemCode]
          );
          if (existingRes.rows.length > 0) {
            matchedBy = 'sku';
          }
        }

        // 2. Exact match by ID if provided
        if (!existingRes || existingRes.rows.length === 0) {
          if (item.id) {
            existingRes = await client.query(
              'SELECT * FROM medicines WHERE id = $1',
              [item.id]
            );
            if (existingRes.rows.length > 0) {
              matchedBy = 'id';
            }
          }
        }

        // 3. Exact name match if confirmed or if no SKU given
        if (!existingRes || existingRes.rows.length === 0) {
          const nameRes = await client.query(
            'SELECT * FROM medicines WHERE LOWER(TRIM(name)) = LOWER(TRIM($1))',
            [itemName]
          );

          if (nameRes.rows.length > 0) {
            // User-confirmed merge check:
            // If explicit flag mergeConfirmed is false, we treat it as a distinct new item!
            if (item.mergeConfirmed !== false) {
              existingRes = nameRes;
              matchedBy = 'name';
            }
          }
        }

        let targetItemId = '';
        let action = 'created';

        if (existingRes && existingRes.rows.length > 0) {
          const existing = existingRes.rows[0];
          targetItemId = existing.id;
          action = 'merged';

          // Update non-stock metadata if needed
          await client.query(`
            UPDATE items 
            SET price = CASE WHEN $1 > 0 THEN $1 ELSE price END,
                cost_price = CASE WHEN $2 > 0 THEN $2 ELSE cost_price END,
                unit = COALESCE($3, unit),
                category = COALESCE($4, category),
                nepali_name = COALESCE($5, nepali_name)
            WHERE id = $6
          `, [
            price,
            costPrice,
            item.unit || null,
            item.category || null,
            item.nepaliName || null,
            targetItemId
          ]);
        } else {
          // Create new item with initial stock = 0 via unified creation
          const newItemCode = itemCode || `SKU-${Date.now().toString().slice(-6)}`;
          const created = await createItem({
            id: item.id || undefined,
            name: itemName,
            nepaliName: item.nepaliName || itemName,
            itemCode: newItemCode,
            category: item.category || 'General',
            unit: item.unit || 'piece',
            price: price,
            costPrice: costPrice,
            manufacturer: item.manufacturer || 'General',
            stock: 0,
            batch: item.batch || null,
            expiryDate: item.expiryDate || null,
          });
          targetItemId = created.id;
          matchedBy = 'none';
        }

        // Now record inventory movement for opening stock if stockToAdd > 0
        if (stockToAdd > 0) {
          await recordInventoryMovement(
            {
              itemId: targetItemId,
              movementType: 'OPENING_STOCK',
              quantity: stockToAdd,
              unitCost: costPrice,
              sellingPrice: price,
              batchNumber: item.batch || undefined,
              expiryDate: item.expiryDate || undefined,
              uom: item.unit || 'piece',
              referenceType: 'OPENING_STOCK',
              referenceId: `OPN-${targetItemId}`,
              notes: 'Opening stock entry',
              userId: 'SYSTEM',
            },
            client
          );
        }

        // Fetch fresh state of item
        const freshRes = await client.query('SELECT * FROM medicines WHERE id = $1', [targetItemId]);
        if (freshRes.rows.length > 0) {
          const f = freshRes.rows[0];
          updatedMedicines.push({
            id: f.id,
            name: f.name,
            nepaliName: f.nepali_name,
            price: Number(f.price),
            costPrice: Number(f.cost_price),
            stock: Number(f.stock),
            manufacturer: f.manufacturer,
            batch: f.batch,
            category: f.category,
            unit: f.unit,
            itemCode: f.item_code,
            action,
            matchedBy
          });
        }
      }

      await client.query('COMMIT');

      return NextResponse.json({
        message: 'Opening stock saved successfully',
        count: updatedMedicines.length,
        updatedMedicines
      }, { status: 200 });
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Error saving opening stock:', error);
      return NextResponse.json({ error: 'Failed to save opening stock' }, { status: 500 });
    } finally {
      client.release();
    }
  },
  { permission: { module: 'inventory', action: 'edit' } }
);
