// This file should only be imported in API routes (server-side)
// Do not import this file in client components

import { pool } from '../db';
import type { Supplier } from '@/components/purchase-order/purchase-header';
import { createJournalVoucher } from './accounting';
import { assertPeriodOpen, PeriodLockOptions } from './fiscal-years';
import { recordInventoryMovement } from './inventory-engine';

export interface PurchaseOrderItem {
  medicineId: string;
  quantity: number;
  costPrice: number;
  price: number;
  gross: number;
  batchNumber?: string; // Track batch number for this purchase
  expiryDate?: string; // Track expiry date for this batch
  uom?: string;
  conversionFactor?: number;
}

export interface PurchaseOrder {
  id: string;
  date: string;
  supplierId: string;
  supplierName: string;
  supplierPan: string;
  supplierContact: string;
  subtotal: number;
  discount: number;
  vat: number;
  total: number;
  items: PurchaseOrderItem[];
  isPurchaseReturn?: boolean;
}

// Get the next purchase order number preview (non-destructive; does not mutate counters)
export const getNextPurchaseOrderNumber = async (isReturn: boolean = false): Promise<{ sequenceNumber: number; formattedNumber: string }> => {
  const { peekNextDocumentNumber } = await import('./document-numbering');
  const docType = isReturn ? 'PURCHASE_RETURN' : 'PURCHASE_ORDER';
  return await peekNextDocumentNumber(docType);
};

// Get the current purchase order number without incrementing
export const getCurrentPurchaseOrderNumber = async (isReturn: boolean = false): Promise<number> => {
  const { sequenceNumber } = await getNextPurchaseOrderNumber(isReturn);
  return Math.max(0, sequenceNumber - 1);
};

export const getAllPurchaseOrders = async (): Promise<PurchaseOrder[]> => {
  const client = await pool.connect();
  try {
    // Set search path to public schema
    await client.query('SET search_path TO public');
    
    const result = await client.query(
      `SELECT po.id, po.date, po.supplier_id as "supplierId", po.supplier_name as "supplierName", 
              po.supplier_pan as "supplierPan", po.supplier_contact as "supplierContact",
              po.subtotal, po.discount, po.vat, po.total,
              po.id LIKE 'PR-%' as "isPurchaseReturn",
              COALESCE(COUNT(poi.id), 0)::int as "itemCount"
       FROM purchase_orders po
       LEFT JOIN purchase_order_items poi ON po.id = poi.purchase_order_id
       GROUP BY po.id, po.date, po.supplier_id, po.supplier_name, po.supplier_pan, po.supplier_contact, po.subtotal, po.discount, po.vat, po.total
       ORDER BY po.date DESC`
    );
    return result.rows.map(row => ({
      ...row,
      subtotal: parseFloat(row.subtotal) || 0,
      discount: parseFloat(row.discount) || 0,
      vat: parseFloat(row.vat) || 0,
      total: parseFloat(row.total) || 0,
      itemCount: parseInt(row.itemCount) || 0,
    }));
  } finally {
    client.release();
  }
};

export const getPurchaseOrderById = async (id: string): Promise<PurchaseOrder | null> => {
  const client = await pool.connect();
  try {
    // Set search path to public schema
    await client.query('SET search_path TO public');
    const cleanId = id.trim();
    
    // Get the purchase order with flexible matching (e.g. 2 -> PO-0002, PR-0002, etc.)
    const orderResult = await client.query(
      `SELECT id, date, supplier_id as "supplierId", supplier_name as "supplierName", 
              supplier_pan as "supplierPan", supplier_contact as "supplierContact",
              subtotal, discount, vat, total 
       FROM purchase_orders 
       WHERE id = $1
          OR id = 'PO-' || LPAD($1, 4, '0')
          OR id = 'PO-' || $1
          OR id = 'PO-' || LPAD($1, 3, '0')
          OR id = 'PR-' || LPAD($1, 4, '0')
          OR id = 'PR-' || $1
       LIMIT 1`,
      [cleanId]
    );
    
    if (orderResult.rows.length === 0) {
      return null;
    }
    
    const order = orderResult.rows[0];
    
    // Get the items with medicine names
    const itemsResult = await client.query(
      `SELECT poi.medicine_id as "medicineId", poi.quantity, poi.cost_price as "costPrice", 
              poi.price as "price", poi.gross, poi.batch_number as "batchNumber", 
              poi.expiry_date as "expiryDate",
              COALESCE(i.name, 'Item') as "name", i.category, i.unit
       FROM purchase_order_items poi
       LEFT JOIN items i ON poi.medicine_id = i.id
       WHERE poi.purchase_order_id = $1`,
      [order.id]
    );
    
    return {
      ...order,
      subtotal: parseFloat(order.subtotal) || 0,
      discount: parseFloat(order.discount) || 0,
      vat: parseFloat(order.vat) || 0,
      total: parseFloat(order.total) || 0,
      items: itemsResult.rows.map(it => ({
        ...it,
        quantity: parseFloat(it.quantity) || 0,
        costPrice: parseFloat(it.costPrice) || 0,
        price: parseFloat(it.price) || 0,
        gross: parseFloat(it.gross) || 0,
      }))
    };
  } finally {
    client.release();
  }
};

export const getPurchaseOrderItems = async (purchaseOrderId: string): Promise<PurchaseOrderItem[]> => {
  const client = await pool.connect();
  try {
    // Set search path to public schema
    await client.query('SET search_path TO public');
    
    const result = await client.query(
      `SELECT poi.medicine_id as "medicineId", poi.quantity, poi.cost_price as "costPrice", 
              poi.price as "price", poi.gross, poi.batch_number as "batchNumber",
              poi.expiry_date as "expiryDate",
              COALESCE(i.name, 'Item') as "name"
       FROM purchase_order_items poi
       LEFT JOIN items i ON poi.medicine_id = i.id
       WHERE poi.purchase_order_id = $1`,
      [purchaseOrderId]
    );
    return result.rows.map(it => ({
      ...it,
      quantity: parseFloat(it.quantity) || 0,
      costPrice: parseFloat(it.costPrice) || 0,
      price: parseFloat(it.price) || 0,
      gross: parseFloat(it.gross) || 0,
    }));
  } finally {
    client.release();
  }
};

export const createPurchaseOrder = async (order: Omit<PurchaseOrder, 'id'> & { id?: string }): Promise<PurchaseOrder> => {
  // Period lock guard
  await assertPeriodOpen(order.date, {
    action: 'CREATE',
    entityType: 'purchase_order'
  });

  const client = await pool.connect();
  try {
    // Set search path to public schema
    await client.query('SET search_path TO public');
    
    await client.query('BEGIN');
    
    // Generate sequential PO or PR number using centralized numbering engine
    let id = order.id;
    if (!id || id.startsWith('temp-')) {
      const { generateNextDocumentNumber } = await import('./document-numbering');
      const docType = order.isPurchaseReturn ? 'PURCHASE_RETURN' : 'PURCHASE_ORDER';
      id = await generateNextDocumentNumber(docType, 'main', client);
    }
    
    // Log the data being inserted for debugging
    console.log('Inserting purchase order:', {
      id,
      date: order.date,
      supplierId: order.supplierId,
      supplierName: order.supplierName,
      supplierPan: order.supplierPan,
      supplierContact: order.supplierContact,
      subtotal: order.subtotal,
      discount: order.discount,
      vat: order.vat,
      total: order.total
    });
    
    // Insert purchase order
    const orderResult = await client.query(
      `INSERT INTO purchase_orders (id, date, supplier_id, supplier_name, supplier_pan, supplier_contact, subtotal, discount, vat, total)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, date, supplier_id as "supplierId", supplier_name as "supplierName", 
                 supplier_pan as "supplierPan", supplier_contact as "supplierContact",
                 subtotal, discount, vat, total`,
      [
        id,
        order.date,
        order.supplierId,
        order.supplierName,
        order.supplierPan,
        order.supplierContact,
        order.subtotal,
        order.discount,
        order.vat,
        order.total
      ]
    );
    
    // Insert purchase order items and update inventory
    for (const item of order.items) {
      console.log('Inserting purchase order item:', {
        purchaseOrderId: id,
        medicineId: item.medicineId,
        quantity: item.quantity,
        costPrice: item.costPrice,
        price: item.price,
        gross: item.gross
      });
      
      await client.query(
        `INSERT INTO purchase_order_items (purchase_order_id, medicine_id, quantity, cost_price, price, gross, batch_number, expiry_date)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [id, item.medicineId, item.quantity, item.costPrice, item.price, item.gross, item.batchNumber || null, item.expiryDate || null]
      );
      
      // Centralized inventory movement engine handles UOM normalization, batch management,
      // weighted average cost calculation, last purchase cost update, and price audit
      await recordInventoryMovement(
        {
          itemId: item.medicineId,
          movementType: order.isPurchaseReturn ? 'PURCHASE_RETURN' : 'PURCHASE',
          quantity: item.quantity,
          uom: item.uom,
          conversionFactor: item.conversionFactor,
          unitCost: item.costPrice,
          sellingPrice: item.price,
          batchNumber: item.batchNumber,
          expiryDate: item.expiryDate,
          referenceType: order.isPurchaseReturn ? 'PURCHASE_RETURN' : 'PURCHASE',
          referenceId: id,
          notes: order.isPurchaseReturn ? `Purchase Return to ${order.supplierName}` : `Purchase from ${order.supplierName}`,
          userId: 'SYSTEM',
        },
        client
      );
    }
    
    // Auto-generate Accounting Double-Entry Voucher
    try {
      const orderTotal = parseFloat(order.total as any) || 0;
      const orderSubtotal = parseFloat(order.subtotal as any) || 0;
      const vatAmount = orderTotal - orderSubtotal;

      if (order.isPurchaseReturn) {
        await createJournalVoucher({
          voucherType: 'PURCHASE_RETURN',
          date: order.date || new Date().toISOString(),
          referenceId: id,
          narration: `Purchase Return to ${order.supplierName} - Ref: ${id}`,
          totalAmount: orderTotal,
          entries: [
            { 
              accountCode: '2010', 
              accountName: 'Accounts Payable (Creditors)', 
              debit: orderTotal, 
              credit: 0, 
              description: `Debit AP for Return to ${order.supplierName}` 
            },
            { 
              accountCode: '5020', 
              accountName: 'Purchase Returns & Allowances', 
              debit: 0, 
              credit: orderSubtotal, 
              description: `Credit Purchase Return (${order.supplierName})` 
            },
            ...(vatAmount > 0 ? [{
              accountCode: '5030',
              accountName: 'VAT Receivable (Input Tax)',
              debit: 0,
              credit: vatAmount,
              description: `Reverse Input VAT on Return`
            }] : [])
          ]
        });
      } else {
        await createJournalVoucher({
          voucherType: 'PURCHASE',
          date: order.date || new Date().toISOString(),
          referenceId: id,
          narration: `Purchase from ${order.supplierName} - PO: ${id}`,
          totalAmount: orderTotal,
          entries: [
            { 
              accountCode: '5010', 
              accountName: 'Cost of Goods Sold (Purchases)', 
              debit: orderSubtotal, 
              credit: 0, 
              description: `Purchase of medicines from ${order.supplierName}` 
            },
            ...(vatAmount > 0 ? [{
              accountCode: '5030',
              accountName: 'VAT Receivable (Input Tax)',
              debit: vatAmount,
              credit: 0,
              description: `Input VAT on Purchase`
            }] : []),
            { 
              accountCode: '2010', 
              accountName: 'Accounts Payable (Creditors)', 
              debit: 0, 
              credit: orderTotal, 
              description: `Payable to supplier ${order.supplierName}` 
            }
          ]
        });
      }
    } catch (vErr) {
      console.error('Error generating accounting voucher for purchase order:', vErr);
    }
    
    await client.query('COMMIT');
    return { ...orderResult.rows[0], items: order.items, id };
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error in createPurchaseOrder:', error);
    throw error;
  } finally {
    client.release();
  }
};

export const updatePurchaseOrder = async (
  order: PurchaseOrder,
  options?: PeriodLockOptions
): Promise<PurchaseOrder> => {
  const client = await pool.connect();
  try {
    // Check period lock on existing purchase order date
    const existingRes = await client.query('SELECT date FROM purchase_orders WHERE id = $1', [order.id]);
    if (existingRes.rows.length > 0) {
      await assertPeriodOpen(existingRes.rows[0].date, {
        action: 'UPDATE',
        entityType: 'purchase_order',
        entityId: order.id,
        ...options
      });
    }
    if (order.date) {
      await assertPeriodOpen(order.date, {
        action: 'UPDATE',
        entityType: 'purchase_order',
        entityId: order.id,
        ...options
      });
    }

    // Set search path to public schema
    await client.query('SET search_path TO public');
    
    await client.query('BEGIN');
    
    // Update purchase order
    const result = await client.query(
      `UPDATE purchase_orders SET 
         date = $1, 
         supplier_id = $2, 
         supplier_name = $3, 
         supplier_pan = $4,
         supplier_contact = $5,
         subtotal = $6, 
         discount = $7, 
         vat = $8, 
         total = $9
       WHERE id = $10
       RETURNING id, date, supplier_id as "supplierId", supplier_name as "supplierName", 
                 supplier_pan as "supplierPan", supplier_contact as "supplierContact",
                 subtotal, discount, vat, total`,
      [
        order.date,
        order.supplierId,
        order.supplierName,
        order.supplierPan,
        order.supplierContact,
        order.subtotal,
        order.discount,
        order.vat,
        order.total,
        order.id
      ]
    );
    
    // Delete existing purchase order items
    await client.query('DELETE FROM purchase_order_items WHERE purchase_order_id = $1', [order.id]);
    
    // Insert updated purchase order items
    for (const item of order.items) {
      await client.query(
        `INSERT INTO purchase_order_items (purchase_order_id, medicine_id, quantity, cost_price, price, gross)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [order.id, item.medicineId, item.quantity, item.costPrice, item.price, item.gross]
      );
    }
    
    await client.query('COMMIT');
    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const deletePurchaseOrder = async (
  id: string,
  options?: PeriodLockOptions
): Promise<boolean> => {
  const client = await pool.connect();
  try {
    // Check period lock on existing purchase order date before deletion
    const existingRes = await client.query('SELECT date FROM purchase_orders WHERE id = $1', [id]);
    if (existingRes.rows.length > 0) {
      await assertPeriodOpen(existingRes.rows[0].date, {
        action: 'DELETE',
        entityType: 'purchase_order',
        entityId: id,
        ...options
      });
    }

    // Set search path to public schema
    await client.query('SET search_path TO public');
    
    await client.query('BEGIN');
    
    // Delete purchase order items first (due to foreign key constraint)
    await client.query('DELETE FROM purchase_order_items WHERE purchase_order_id = $1', [id]);
    
    // Delete purchase order
    const result = await client.query('DELETE FROM purchase_orders WHERE id = $1', [id]);
    
    await client.query('COMMIT');
    return (result.rowCount || 0) > 0;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Get purchase order items with batch information
export const getPurchaseOrderItemsWithBatchInfo = async (purchaseOrderId: string): Promise<(PurchaseOrderItem & { medicineName: string })[]> => {
  const client = await pool.connect();
  try {
    // Set search path to public schema
    await client.query('SET search_path TO public');
    
    const result = await client.query(
      `SELECT poi.medicine_id as "medicineId", poi.quantity, poi.cost_price as "costPrice", 
              poi.price as "price", poi.gross, poi.batch_number as "batchNumber", poi.expiry_date as "expiryDate",
              m.name as "medicineName"
       FROM purchase_order_items poi
       JOIN medicines m ON poi.medicine_id = m.id
       WHERE poi.purchase_order_id = $1`,
      [purchaseOrderId]
    );
    return result.rows;
  } finally {
    client.release();
  }
};

// Calculate total purchase value
export const calculatePurchaseValue = async (purchaseOrderId: string): Promise<{ totalCost: number; totalQuantity: number }> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT 
         SUM(poi.quantity * poi.cost_price) as total_cost,
         SUM(poi.quantity) as total_quantity
       FROM purchase_order_items poi
       WHERE poi.purchase_order_id = $1`,
      [purchaseOrderId]
    );
    
    return {
      totalCost: parseFloat(result.rows[0].total_cost) || 0,
      totalQuantity: parseInt(result.rows[0].total_quantity) || 0
    };
  } finally {
    client.release();
  }
};

// Get purchase orders with supplier information
export const getPurchaseOrdersWithSupplierInfo = async (): Promise<(PurchaseOrder & { supplierInfo: string })[]> => {
  const client = await pool.connect();
  try {
    // Set search path to public schema
    await client.query('SET search_path TO public');
    
    const result = await client.query(
      `SELECT id, date, supplier_id as "supplierId", supplier_name as "supplierName", 
              supplier_pan as "supplierPan", supplier_contact as "supplierContact",
              subtotal, discount, vat, total 
       FROM purchase_orders 
       ORDER BY date DESC`
    );
    
    // Get all purchase order items
    const itemsResult = await client.query(
      `SELECT purchase_order_id, medicine_id as "medicineId", quantity, cost_price as "costPrice", 
              price as "price", gross, batch_number as "batchNumber", expiry_date as "expiryDate"
       FROM purchase_order_items
       ORDER BY purchase_order_id`
    );
    
    // Create a map of items by purchase order ID
    const itemsMap = new Map<string, PurchaseOrderItem[]>();
    itemsResult.rows.forEach(row => {
      if (!itemsMap.has(row.purchase_order_id)) {
        itemsMap.set(row.purchase_order_id, []);
      }
      itemsMap.get(row.purchase_order_id)?.push({
        medicineId: row.medicineId,
        quantity: row.quantity,
        costPrice: row.costPrice,
        price: row.price,
        gross: row.gross,
        batchNumber: row.batchNumber,
        expiryDate: row.expiryDate
      });
    });
    
    // Combine purchase orders with their items and supplier info
    return result.rows.map(order => ({
      id: order.id,
      date: order.date,
      supplierId: order.supplierId,
      supplierName: order.supplierName,
      supplierPan: order.supplierPan,
      supplierContact: order.supplierContact,
      subtotal: order.subtotal,
      discount: order.discount,
      vat: order.vat,
      total: order.total,
      items: itemsMap.get(order.id) || [],
      supplierInfo: `${order.supplierName} (${order.supplierPan})`
    }));
  } finally {
    client.release();
  }
};

// Get purchase trend analysis
export const getPurchaseTrend = async (days: number = 30): Promise<{ date: string; totalPurchases: number; itemCount: number }[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT 
         DATE(po.date) as date,
         SUM(po.total) as total_purchases,
         SUM(poi.quantity) as item_count
       FROM purchase_orders po
       JOIN purchase_order_items poi ON po.id = poi.purchase_order_id
       WHERE po.date >= CURRENT_DATE - INTERVAL '${days} days'
       GROUP BY DATE(po.date)
       ORDER BY DATE(po.date)`
    );
    
    return result.rows.map(row => ({
      date: row.date,
      totalPurchases: parseFloat(row.total_purchases) || 0,
      itemCount: parseInt(row.item_count) || 0
    }));
  } finally {
    client.release();
  }
};

// Calculate average cost price for a medicine
export const calculateAverageCostPrice = async (medicineId: string): Promise<number> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT AVG(cost_price) as avg_cost_price
       FROM purchase_order_items poi
       JOIN purchase_orders po ON poi.purchase_order_id = po.id
       WHERE poi.medicine_id = $1 AND po.date >= CURRENT_DATE - INTERVAL '1 year'`,
      [medicineId]
    );
    
    return parseFloat(result.rows[0].avg_cost_price) || 0;
  } finally {
    client.release();
  }
};

// Get purchase order profit analysis
export const getPurchaseOrderProfitAnalysis = async (purchaseOrderId: string): Promise<{ totalCost: number; totalRevenue: number; profit: number; margin: number }> => {
  const client = await pool.connect();
  try {
    // Get purchase order details
    const poResult = await client.query(
      `SELECT SUM(poi.quantity * poi.cost_price) as total_cost
       FROM purchase_order_items poi
       WHERE poi.purchase_order_id = $1`,
      [purchaseOrderId]
    );
    
    // Get sales for items from this purchase order
    const salesResult = await client.query(
      `SELECT SUM(si.quantity * si.price) as total_revenue
       FROM sale_items si
       JOIN sales s ON si.sale_id = s.id
       WHERE si.medicine_id IN (
         SELECT medicine_id FROM purchase_order_items WHERE purchase_order_id = $1
       ) AND s.date >= (
         SELECT date FROM purchase_orders WHERE id = $1
       )`,
      [purchaseOrderId]
    );
    
    const totalCost = parseFloat(poResult.rows[0].total_cost) || 0;
    const totalRevenue = parseFloat(salesResult.rows[0].total_revenue) || 0;
    const profit = totalRevenue - totalCost;
    const margin = totalCost > 0 ? (profit / totalCost) * 100 : 0;
    
    return {
      totalCost,
      totalRevenue,
      profit,
      margin
    };
  } finally {
    client.release();
  }
};

// Get profit margin for a medicine
export const getMedicineProfitMargin = async (medicineId: string): Promise<{ costPrice: number; sellingPrice: number; profit: number; margin: number }> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT 
         m.cost_price,
         m.price as selling_price,
         (m.price - COALESCE(m.cost_price, 0)) as profit,
         CASE 
           WHEN m.cost_price > 0 THEN ((m.price - m.cost_price) / m.cost_price) * 100
           ELSE 0
         END as margin
       FROM medicines m
       WHERE m.id = $1`,
      [medicineId]
    );
    
    if (result.rows.length === 0) {
      return {
        costPrice: 0,
        sellingPrice: 0,
        profit: 0,
        margin: 0
      };
    }
    
    return {
      costPrice: parseFloat(result.rows[0].cost_price) || 0,
      sellingPrice: parseFloat(result.rows[0].selling_price) || 0,
      profit: parseFloat(result.rows[0].profit) || 0,
      margin: parseFloat(result.rows[0].margin) || 0
    };
  } finally {
    client.release();
  }
};