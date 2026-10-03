import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { withAuth } from '@/lib/auth-middleware';
import { recordInventoryMovement } from '@/lib/db/inventory-engine';

export const POST = withAuth(
  async (request: Request, { user }) => {
    const client = await pool.connect();
    try {
      const { items } = await request.json();

      if (!items || !Array.isArray(items) || items.length === 0) {
        return NextResponse.json(
          { success: false, error: 'No items provided for catalog import.' },
          { status: 400 }
        );
      }

      await client.query('BEGIN');

      let createdCount = 0;
      let updatedCount = 0;
      const errors: Array<{ row: number; item: string; error: string }> = [];

      for (let i = 0; i < items.length; i++) {
        const row = items[i];
        const rowNum = i + 1;
        const name = (row.name || '').trim();

        if (!name) {
          errors.push({ row: rowNum, item: 'Unknown', error: 'Item name is required.' });
          continue;
        }

        const costPrice = parseFloat(row.costPrice || row.cost_price || row.cost || '0') || 0;
        const price = parseFloat(row.price || row.sellingPrice || row.selling_price || '0') || costPrice;
        const mrp = row.mrp ? parseFloat(row.mrp) : null;
        const wholesalePrice = row.wholesalePrice ? parseFloat(row.wholesalePrice) : null;
        const stockSpecified = row.stock !== undefined && row.stock !== null && row.stock !== '';
        const requestedStock = parseInt(row.stock, 10) || 0;
        const minStockLevel = row.minStockLevel ? parseInt(row.minStockLevel, 10) : null;
        const maxStockLevel = row.maxStockLevel ? parseInt(row.maxStockLevel, 10) : null;
        const category = (row.category || 'General').trim();
        const unit = (row.unit || 'piece').trim();
        const manufacturer = (row.manufacturer || row.brand || '').trim();
        const genericName = (row.genericName || row.generic_name || '').trim() || null;
        const brand = (row.brand || manufacturer || '').trim() || null;
        const nepaliName = (row.nepaliName || row.nepali_name || '').trim() || '';
        const requiresPrescription = !!(row.requiresPrescription === true || row.requiresPrescription === 'true' || row.rx === true);
        const isControlled = !!(row.isControlled === true || row.isControlled === 'true' || row.controlled === true);

        // Check if SKU / itemCode provided
        let itemCode = (row.itemCode || row.sku || '').trim();

        // Check if exists by item_code
        let existingItem: any = null;
        if (itemCode) {
          const checkRes = await client.query(
            'SELECT id, stock, cost_price, price FROM items WHERE item_code = $1 FOR UPDATE',
            [itemCode]
          );
          if (checkRes.rows.length > 0) {
            existingItem = checkRes.rows[0];
          }
        }

        if (existingItem) {
          // Update existing master item metadata (NEVER directly overwrite stock)
          await client.query(`
            UPDATE medicines 
            SET name = $1,
                nepali_name = COALESCE($2, nepali_name),
                price = $3,
                cost_price = $4,
                mrp = COALESCE($5, mrp),
                wholesale_price = COALESCE($6, wholesale_price),
                category = $7,
                unit = $8,
                manufacturer = $9,
                generic_name = COALESCE($10, generic_name),
                brand = COALESCE($11, brand),
                min_stock_level = COALESCE($12, min_stock_level),
                max_stock_level = COALESCE($13, max_stock_level),
                requires_prescription = $14,
                is_controlled = $15
            WHERE id = $16
          `, [
            name, nepaliName, price, costPrice, mrp, wholesalePrice,
            category, unit, manufacturer, genericName, brand,
            minStockLevel, maxStockLevel, requiresPrescription, isControlled,
            existingItem.id
          ]);

          // If stock is explicitly provided and differs from current, route through movement engine
          if (stockSpecified) {
            const currentStock = Number(existingItem.stock) || 0;
            const diff = requestedStock - currentStock;
            if (diff !== 0) {
              await recordInventoryMovement({
                itemId: existingItem.id,
                movementType: 'STOCK_ADJUSTMENT',
                quantity: diff,
                referenceType: 'ADJUSTMENT',
                referenceId: `IMPORT-${Date.now()}-${rowNum}`,
                notes: `Catalog import stock adjustment (Row ${rowNum})`,
                performedBy: user?.name || user?.id || 'IMPORT',
                userId: user?.name || user?.id || 'IMPORT',
              }, client);
            }
          }

          updatedCount++;
        } else {
          // Insert new master item with stock = 0
          const newId = row.id || `item-${Date.now()}-${i + 1}`;
          if (!itemCode) {
            itemCode = `SKU-${Date.now().toString().slice(-4)}${i + 1}`;
          }

          await client.query(`
            INSERT INTO medicines (
              id, item_code, name, nepali_name, price, cost_price, mrp, wholesale_price,
              stock, category, unit, manufacturer, generic_name, brand,
              min_stock_level, max_stock_level, requires_prescription, is_controlled
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 0, $9, $10, $11, $12, $13, $14, $15, $16, $17)
          `, [
            newId, itemCode, name, nepaliName, price, costPrice, mrp, wholesalePrice,
            category, unit, manufacturer, genericName, brand,
            minStockLevel, maxStockLevel, requiresPrescription, isControlled
          ]);

          // If initial stock was provided, record opening stock via inventory movement engine
          if (requestedStock > 0) {
            await recordInventoryMovement({
              itemId: newId,
              movementType: 'OPENING_STOCK',
              quantity: requestedStock,
              unitCost: costPrice,
              sellingPrice: price,
              referenceType: 'OPENING_STOCK',
              referenceId: `IMPORT-${newId}`,
              notes: `Initial opening stock via catalog import (Row ${rowNum})`,
              performedBy: user?.name || user?.id || 'IMPORT',
              userId: user?.name || user?.id || 'IMPORT',
            }, client);
          }

          createdCount++;
        }
      }

      await client.query('COMMIT');

      return NextResponse.json({
        success: true,
        message: `Catalog import complete: ${createdCount} created, ${updatedCount} updated.`,
        createdCount,
        updatedCount,
        errorsCount: errors.length,
        errors,
      });
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Error in POST /api/items/import:', error);
      return NextResponse.json(
        {
          success: false,
          error: error instanceof Error ? error.message : 'Failed to import catalog items.',
        },
        { status: 500 }
      );
    } finally {
      client.release();
    }
  },
  { permission: { module: 'inventory', action: 'create' } }
);
