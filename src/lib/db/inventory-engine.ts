import { pool } from '../db';
import { PoolClient } from 'pg';
import { assertPeriodOpen, PeriodLockOptions } from './fiscal-years';
import { recordPriceChange } from './price-history';
import { getCategorySetting } from './items';

export type InventoryMovementType =
  | 'OPENING_STOCK'
  | 'PURCHASE'
  | 'PURCHASE_RETURN'
  | 'SALE'
  | 'SALES_RETURN'
  | 'STOCK_ADJUSTMENT'
  | 'DAMAGE'
  | 'TRANSFER_IN'
  | 'TRANSFER_OUT';

export interface InventoryMovementParams {
  itemId: string;
  movementType: InventoryMovementType;
  quantity: number; // In transaction UOM
  uom?: string;     // Transaction UOM (e.g. 'box', 'piece')
  conversionFactor?: number; // Optional explicit conversion factor
  unitCost?: number; // Cost per transaction unit (if receiving or purchasing)
  sellingPrice?: number;
  batchNumber?: string;
  expiryDate?: string | Date;
  batchId?: number;
  supplierId?: string;
  referenceType: 'OPENING_STOCK' | 'PURCHASE' | 'PURCHASE_RETURN' | 'SALE' | 'SALES_RETURN' | 'ADJUSTMENT' | 'GRN' | 'TRANSFER' | 'DAMAGE';
  referenceId: string;
  performedBy?: string;
  userId?: string;
  location?: string;
  transactionDate?: string | Date;
  notes?: string;
  allowNegativeStock?: boolean;
}

export interface InventoryMovementResult {
  success: boolean;
  movementId: number;
  itemId: string;
  movementType: InventoryMovementType;
  quantityInBaseUom: number;
  baseUom: string;
  previousStock: number;
  newStock: number;
  previousAverageCost: number | null;
  newAverageCost: number | null;
  lastPurchaseCost: number | null;
  batchId?: number | null;
  batchNumber?: string | null;
  suggestedSellingPrice?: number | null;
}

export interface SynchronizedStockInfo {
  itemId: string;
  itemCode: string;
  name: string;
  baseUom: string;
  currentStock: number;
  availableStock: number;
  reservedStock: number;
  averageCost: number;
  lastPurchaseCost: number | null;
  sellingPrice: number;
  nearestExpiry: string | null;
  pricingMethod: 'manual' | 'markup' | 'margin' | 'mrp';
  defaultMarkupPercent?: number;
  defaultMarginPercent?: number;
}

let tablesChecked = false;
export async function ensureInventoryEngineSchema(client?: PoolClient) {
  if (tablesChecked) return;
  const runner = client || pool;
  
  // 1. Add pricing, costing, barcode, and active columns to items if not existing
  await runner.query(`
    ALTER TABLE items ADD COLUMN IF NOT EXISTS last_purchase_cost NUMERIC(10, 2);
    ALTER TABLE items ADD COLUMN IF NOT EXISTS pricing_method TEXT DEFAULT 'manual';
    ALTER TABLE items ADD COLUMN IF NOT EXISTS default_markup_percent NUMERIC(5, 2);
    ALTER TABLE items ADD COLUMN IF NOT EXISTS barcode TEXT;
    ALTER TABLE items ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

    ALTER TABLE stock_movements ADD COLUMN IF NOT EXISTS uom TEXT;
    ALTER TABLE stock_movements ADD COLUMN IF NOT EXISTS conversion_factor INTEGER DEFAULT 1;
    ALTER TABLE stock_movements ADD COLUMN IF NOT EXISTS location TEXT;

    CREATE OR REPLACE VIEW medicines AS
    SELECT
      id, name, nepali_name, price, stock, manufacturer, batch, category,
      expiry_date, item_code, unit, cost_price, last_purchase_date,
      min_stock_level, max_stock_level, location, is_serialized,
      tax_category_id, generic_name, brand, requires_prescription,
      is_controlled, mrp, wholesale_price, last_purchase_cost,
      pricing_method, default_markup_percent, barcode, is_active
    FROM items;
  `);

  tablesChecked = true;
}

/**
 * Shared weighted average cost calculation function.
 * Formula:
 * New Cost = ((Existing Stock * Existing Avg Cost) + (Received Qty * New Unit Cost)) / (Existing Stock + Received Qty)
 */
export function calculateWeightedAverageCost(
  currentStock: number,
  currentAverageCost: number | null,
  receivedQuantity: number,
  receivedUnitCost: number
): number {
  if (receivedQuantity <= 0) {
    return currentAverageCost !== null ? currentAverageCost : receivedUnitCost;
  }
  if (currentStock <= 0 || currentAverageCost === null) {
    return Math.round(receivedUnitCost * 10000) / 10000;
  }

  const totalCost = (currentStock * currentAverageCost) + (receivedQuantity * receivedUnitCost);
  const totalStock = currentStock + receivedQuantity;
  if (totalStock <= 0) return Math.round(receivedUnitCost * 10000) / 10000;

  return Math.round((totalCost / totalStock) * 10000) / 10000;
}

/**
 * Normalizes transaction quantity and unit cost into item Base UOM
 */
export async function normalizeToUOM(
  client: PoolClient,
  itemId: string,
  quantity: number,
  uom?: string,
  unitCost?: number,
  explicitConversionFactor?: number
): Promise<{ quantityInBaseUom: number; unitCostInBaseUom: number | undefined; conversionFactor: number; baseUom: string }> {
  // 1. Fetch item base UOM
  const itemRes = await client.query('SELECT unit FROM items WHERE id = $1', [itemId]);
  const baseUom = (itemRes.rows[0]?.unit || 'piece').toLowerCase().trim();

  if (explicitConversionFactor && explicitConversionFactor > 0) {
    return {
      quantityInBaseUom: quantity * explicitConversionFactor,
      unitCostInBaseUom: unitCost !== undefined ? unitCost / explicitConversionFactor : undefined,
      conversionFactor: explicitConversionFactor,
      baseUom
    };
  }

  if (!uom || uom.toLowerCase().trim() === baseUom) {
    return {
      quantityInBaseUom: quantity,
      unitCostInBaseUom: unitCost,
      conversionFactor: 1,
      baseUom
    };
  }

  // 2. Query uom_conversions
  const convRes = await client.query(
    `SELECT conversion_factor 
     FROM uom_conversions 
     WHERE medicine_id = $1 AND LOWER(package_uom) = LOWER($2)`,
    [itemId, uom.trim()]
  );

  if (convRes.rows.length > 0) {
    const factor = Number(convRes.rows[0].conversion_factor) || 1;
    return {
      quantityInBaseUom: quantity * factor,
      unitCostInBaseUom: unitCost !== undefined ? unitCost / factor : undefined,
      conversionFactor: factor,
      baseUom
    };
  }

  // No conversion found, assume 1:1
  return {
    quantityInBaseUom: quantity,
    unitCostInBaseUom: unitCost,
    conversionFactor: 1,
    baseUom
  };
}

/**
 * Centralized Inventory Movement Engine:
 * All stock changes (Purchases, Returns, Sales, Adjustments, Opening Stock) pass through here.
 */
export async function recordInventoryMovement(
  params: InventoryMovementParams,
  optionsOrClient?: PeriodLockOptions | PoolClient,
  externalClient?: PoolClient
): Promise<InventoryMovementResult> {
  const isClient = (c: any): c is PoolClient => !!c && typeof c.query === 'function';
  const clientInstance = isClient(optionsOrClient) ? optionsOrClient : externalClient;
  const options = isClient(optionsOrClient) ? undefined : optionsOrClient;

  const transactionDate = params.transactionDate || new Date().toISOString();
  await assertPeriodOpen(transactionDate, {
    action: params.movementType.startsWith('PURCHASE_RETURN') || params.movementType.startsWith('SALE') ? 'UPDATE' : 'CREATE',
    entityType: 'stock_movement',
    entityId: params.referenceId,
    ...options
  });

  const client = clientInstance || await pool.connect();
  const shouldManageTransaction = !clientInstance;

  try {
    if (shouldManageTransaction) {
      await client.query('BEGIN');
    }

    await ensureInventoryEngineSchema(client);

    // 1. Row-lock item
    const itemRes = await client.query(
      `SELECT id, name, item_code, unit, category, stock, cost_price, last_purchase_cost,
              price, mrp, pricing_method, default_markup_percent, batch, expiry_date
       FROM items 
       WHERE id = $1 
       FOR UPDATE`,
      [params.itemId]
    );

    if (itemRes.rows.length === 0) {
      throw new Error(`Item not found with ID: "${params.itemId}"`);
    }

    const item = itemRes.rows[0];
    const category = item.category || 'General';
    const catSetting = await getCategorySetting(category);

    // 2. Normalize quantity and cost to Base UOM
    const { quantityInBaseUom, unitCostInBaseUom, conversionFactor, baseUom } = await normalizeToUOM(
      client,
      params.itemId,
      params.quantity,
      params.uom,
      params.unitCost,
      params.conversionFactor
    );

    const previousStock = Number(item.stock) || 0;
    const previousAverageCost = item.cost_price !== null ? Number(item.cost_price) : null;
    let newAverageCost = previousAverageCost;
    let newLastPurchaseCost = item.last_purchase_cost !== null ? Number(item.last_purchase_cost) : null;

    // 3. Determine movement direction
    const isIncoming = [
      'OPENING_STOCK',
      'PURCHASE',
      'SALES_RETURN',
      'TRANSFER_IN',
    ].includes(params.movementType) || (params.movementType === 'STOCK_ADJUSTMENT' && quantityInBaseUom > 0);

    const isOutgoing = [
      'SALE',
      'PURCHASE_RETURN',
      'DAMAGE',
      'TRANSFER_OUT',
    ].includes(params.movementType) || (params.movementType === 'STOCK_ADJUSTMENT' && quantityInBaseUom < 0);

    const absQuantity = Math.abs(quantityInBaseUom);

    // 4. Validate stock on outgoing
    if (isOutgoing && !params.allowNegativeStock) {
      if (previousStock < absQuantity) {
        throw new Error(
          `Insufficient stock for "${item.name}". Available: ${previousStock} ${baseUom}, Requested: ${absQuantity} ${baseUom}.`
        );
      }
    }

    const newStock = isIncoming
      ? previousStock + absQuantity
      : previousStock - absQuantity;

    // 5. Batch & Expiry Handling
    const tracksBatch = catSetting?.trackBatchExpiry || !!item.batch;
    let effectiveBatchId: number | null = params.batchId || null;
    let effectiveBatchNumber: string | null = params.batchNumber || null;

    if (tracksBatch) {
      if (isIncoming) {
        // Enforce batch number if required
        if (!effectiveBatchNumber) {
          if (params.movementType === 'PURCHASE' || params.movementType === 'OPENING_STOCK') {
            throw new Error(`Category "${category}" requires a Batch Number for incoming inventory.`);
          }
          effectiveBatchNumber = `BATCH-${Date.now().toString().slice(-6)}`;
        }

        // Check if this batch already exists at this location (or overall if location not specified)
        const batchRes = params.location
          ? await client.query(
              `SELECT id, quantity FROM batch_inventory 
               WHERE medicine_id = $1 AND batch_number = $2 AND location = $3
               FOR UPDATE`,
              [params.itemId, effectiveBatchNumber, params.location]
            )
          : await client.query(
              `SELECT id, quantity FROM batch_inventory 
               WHERE medicine_id = $1 AND batch_number = $2 
               FOR UPDATE`,
              [params.itemId, effectiveBatchNumber]
            );

        if (batchRes.rows.length > 0) {
          effectiveBatchId = batchRes.rows[0].id;
          await client.query(
            `UPDATE batch_inventory 
             SET quantity = quantity + $1,
                 cost_price = COALESCE($2, cost_price),
                 expiry_date = COALESCE($3, expiry_date)
             WHERE id = $4`,
            [absQuantity, unitCostInBaseUom || null, params.expiryDate || null, effectiveBatchId]
          );
        } else {
          const insertBatchRes = await client.query(
            `INSERT INTO batch_inventory (
              medicine_id, batch_number, expiry_date, quantity, 
              cost_price, received_date, supplier_id, location
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING id`,
            [
              params.itemId,
              effectiveBatchNumber,
              params.expiryDate || null,
              absQuantity,
              unitCostInBaseUom || null,
              transactionDate,
              params.supplierId || null,
              params.location || null
            ]
          );
          effectiveBatchId = insertBatchRes.rows[0].id;
        }
      } else if (isOutgoing) {
        // Decrement from batch (filtered by location if specified)
        if (!effectiveBatchId && effectiveBatchNumber) {
          const bRes = params.location
            ? await client.query(
                `SELECT id, quantity, expiry_date FROM batch_inventory 
                 WHERE medicine_id = $1 AND batch_number = $2 AND location = $3
                 FOR UPDATE`,
                [params.itemId, effectiveBatchNumber, params.location]
              )
            : await client.query(
                `SELECT id, quantity, expiry_date FROM batch_inventory 
                 WHERE medicine_id = $1 AND batch_number = $2
                 FOR UPDATE`,
                [params.itemId, effectiveBatchNumber]
              );
          if (bRes.rows.length > 0) {
            effectiveBatchId = bRes.rows[0].id;
          }
        }

        // If batch not explicitly selected, select via FEFO (First Expired First Out), respecting location if specified
        if (!effectiveBatchId) {
          const fefoRes = params.location
            ? await client.query(
                `SELECT id, batch_number, quantity, expiry_date 
                 FROM batch_inventory 
                 WHERE medicine_id = $1 AND quantity > 0 AND location = $2
                 ORDER BY expiry_date ASC NULLS LAST, received_date ASC
                 LIMIT 1
                 FOR UPDATE`,
                [params.itemId, params.location]
              )
            : await client.query(
                `SELECT id, batch_number, quantity, expiry_date 
                 FROM batch_inventory 
                 WHERE medicine_id = $1 AND quantity > 0
                 ORDER BY expiry_date ASC NULLS LAST, received_date ASC
                 LIMIT 1
                 FOR UPDATE`,
                [params.itemId]
              );
          if (fefoRes.rows.length > 0) {
            effectiveBatchId = fefoRes.rows[0].id;
            effectiveBatchNumber = fefoRes.rows[0].batch_number;
          }
        }

        if (effectiveBatchId) {
          const bCheck = await client.query(
            `SELECT quantity, expiry_date, batch_number FROM batch_inventory WHERE id = $1`,
            [effectiveBatchId]
          );
          if (bCheck.rows.length > 0) {
            const batchRow = bCheck.rows[0];
            effectiveBatchNumber = batchRow.batch_number;
            
            // Check expiry on sale
            if (params.movementType === 'SALE' && batchRow.expiry_date) {
              const exp = new Date(batchRow.expiry_date);
              if (exp < new Date()) {
                throw new Error(`Cannot sell expired batch "${batchRow.batch_number}" (Expired on ${batchRow.expiry_date}).`);
              }
            }

            if (Number(batchRow.quantity) < absQuantity && !params.allowNegativeStock) {
              throw new Error(`Insufficient batch quantity for "${batchRow.batch_number}". Available: ${batchRow.quantity}, Requested: ${absQuantity}.`);
            }

            await client.query(
              `UPDATE batch_inventory SET quantity = quantity - $1 WHERE id = $2`,
              [absQuantity, effectiveBatchId]
            );
          }
        }
      }
    }

    // 6. Costing Recalculation on Stock-Receiving Transactions
    if (isIncoming && unitCostInBaseUom !== undefined && unitCostInBaseUom >= 0) {
      if (params.movementType === 'PURCHASE' || params.movementType === 'OPENING_STOCK') {
        newAverageCost = calculateWeightedAverageCost(
          previousStock,
          previousAverageCost,
          absQuantity,
          unitCostInBaseUom
        );
        newLastPurchaseCost = Math.round(unitCostInBaseUom * 100) / 100;

        // Record price audit
        await recordPriceChange({
          medicineId: params.itemId,
          oldCostPrice: previousAverageCost,
          newCostPrice: newAverageCost,
          oldSellingPrice: Number(item.price),
          newSellingPrice: Number(item.price),
          changeReason: params.movementType === 'PURCHASE' ? 'GRN_RECEIPT' : 'ITEM_CREATION',
          changedBy: params.performedBy || params.userId || 'System',
          referenceType: params.movementType === 'PURCHASE' ? 'PO' : 'ITEM_MASTER',
          referenceId: params.referenceId,
        }, client);
      }
    }

    // 7. Update items record (stock, average cost, last purchase cost, last purchase date)
    await client.query(
      `UPDATE items 
       SET stock = $1,
           cost_price = COALESCE($2, cost_price),
           last_purchase_cost = COALESCE($3, last_purchase_cost),
           last_purchase_date = CASE WHEN $4 THEN CURRENT_TIMESTAMP ELSE last_purchase_date END,
           batch = COALESCE($5, batch),
           expiry_date = COALESCE($6, expiry_date),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $7`,
      [
        newStock,
        newAverageCost,
        newLastPurchaseCost,
        isIncoming && params.movementType === 'PURCHASE',
        effectiveBatchNumber,
        params.expiryDate || null,
        params.itemId
      ]
    );

    // 8. Record stock movement
    const movementInsertRes = await client.query(
      `INSERT INTO stock_movements (
        medicine_id, batch_id, movement_type, quantity, 
        reference_type, reference_id, created_by, cost_price, 
        selling_price, uom, conversion_factor, created_at, location
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING id`,
      [
        params.itemId,
        effectiveBatchId,
        isIncoming ? 'IN' : 'OUT',
        absQuantity,
        params.referenceType,
        params.referenceId,
        params.performedBy || params.userId || 'System',
        unitCostInBaseUom || newAverageCost || 0,
        params.sellingPrice || Number(item.price) || 0,
        params.uom || baseUom,
        conversionFactor,
        transactionDate,
        params.location || null
      ]
    );

    const movementId = movementInsertRes.rows[0].id;

    // 9. Calculate Suggested Selling Price if costing changed
    let suggestedSellingPrice: number | null = null;
    if (newAverageCost !== null && newAverageCost > 0) {
      const method = item.pricing_method || 'manual';
      const markup = Number(item.default_markup_percent) || 0;
      const margin = Number(catSetting?.defaultMarginPercent) || 20;

      if (method === 'markup' && markup > 0) {
        suggestedSellingPrice = Math.round((newAverageCost * (1 + markup / 100)) * 100) / 100;
      } else if (method === 'margin' && margin > 0 && margin < 100) {
        suggestedSellingPrice = Math.round((newAverageCost / (1 - margin / 100)) * 100) / 100;
      }
    }

    if (shouldManageTransaction) {
      await client.query('COMMIT');
    }

    return {
      success: true,
      movementId,
      itemId: params.itemId,
      movementType: params.movementType,
      quantityInBaseUom: absQuantity,
      baseUom,
      previousStock,
      newStock,
      previousAverageCost,
      newAverageCost,
      lastPurchaseCost: newLastPurchaseCost,
      batchId: effectiveBatchId,
      batchNumber: effectiveBatchNumber,
      suggestedSellingPrice
    };
  } catch (error) {
    if (shouldManageTransaction) {
      await client.query('ROLLBACK');
    }
    throw error;
  } finally {
    if (shouldManageTransaction) {
      client.release();
    }
  }
}

/**
 * Returns synchronized read-only stock metrics for an item
 */
export async function getSynchronizedItemStock(itemId: string): Promise<SynchronizedStockInfo | null> {
  await ensureInventoryEngineSchema();
  const client = await pool.connect();
  try {
    const res = await client.query(
      `SELECT i.id, i.item_code, i.name, i.unit, i.stock, i.cost_price, 
              i.last_purchase_cost, i.price, i.pricing_method, i.default_markup_percent,
              cs.default_margin_percent,
              (
                SELECT MIN(bi.expiry_date) 
                FROM batch_inventory bi 
                WHERE bi.medicine_id = i.id AND bi.quantity > 0 AND bi.expiry_date >= CURRENT_DATE
              ) as nearest_expiry,
              COALESCE(
                (SELECT SUM(bi.quantity) FROM batch_inventory bi WHERE bi.medicine_id = i.id AND bi.quantity > 0),
                i.stock
              ) as batch_sum
       FROM items i
       LEFT JOIN category_settings cs ON LOWER(cs.category_name) = LOWER(i.category)
       WHERE i.id = $1`,
      [itemId]
    );

    if (res.rows.length === 0) return null;
    const row = res.rows[0];

    const currentStock = Number(row.stock) || 0;

    return {
      itemId: row.id,
      itemCode: row.item_code || '',
      name: row.name,
      baseUom: row.unit || 'piece',
      currentStock,
      availableStock: currentStock, // Reserved stock can be deducted here when reservation engine is active
      reservedStock: 0,
      averageCost: Number(row.cost_price) || 0,
      lastPurchaseCost: row.last_purchase_cost !== null ? Number(row.last_purchase_cost) : null,
      sellingPrice: Number(row.price) || 0,
      nearestExpiry: row.nearest_expiry ? new Date(row.nearest_expiry).toISOString().split('T')[0] : null,
      pricingMethod: row.pricing_method || 'manual',
      defaultMarkupPercent: row.default_markup_percent !== null ? Number(row.default_markup_percent) : undefined,
      defaultMarginPercent: row.default_margin_percent !== null ? Number(row.default_margin_percent) : undefined,
    };
  } finally {
    client.release();
  }
}
