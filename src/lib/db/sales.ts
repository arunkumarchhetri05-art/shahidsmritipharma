// This file should only be imported in API routes (server-side)
// Do not import this file in client components

import { pool } from '../db';
import type { Sale, SaleItem } from '@/lib/types';
import type { PurchaseOrderItem } from '@/app/purchase-order/page';
import { createJournalVoucher } from './accounting';
import { assertPeriodOpen } from './fiscal-years';
import { recordInventoryMovement } from './inventory-engine';

interface SaleItemLocal {
  medicineId: string;
  quantity: number;
  price: number;
  batchId?: number; // Track which batch was sold (for FIFO)
  costPrice?: number; // Track cost for profit calculation
}

interface SaleWithProfit extends Sale {
  profit: number;
}

export const getAllSales = async (): Promise<Sale[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT 
         s.id, 
         s.date, 
         s.subtotal, 
         s.tax, 
         s.total, 
         s.customer_info as "customerInfo", 
         s.doctor_name as "doctorName",
         s.id LIKE 'SR-%' as "isSalesReturn",
         COALESCE(COUNT(si.id), 0)::int as "itemCount"
       FROM sales s
       LEFT JOIN sale_items si ON s.id = si.sale_id
       GROUP BY s.id, s.date, s.subtotal, s.tax, s.total, s.customer_info, s.doctor_name
       ORDER BY s.date DESC`
    );
    return result.rows;
  } finally {
    client.release();
  }
};

export const getSaleById = async (id: string): Promise<Sale | null> => {
  const client = await pool.connect();
  try {
    await client.query('SET search_path TO public');
    const cleanId = id.trim();
    const result = await client.query(
      `SELECT id, date, subtotal, tax, total, customer_info as "customerInfo", doctor_name as "doctorName" 
       FROM sales 
       WHERE id = $1 
          OR id = 'INV-' || LPAD($1, 5, '0')
          OR id = 'INV-' || $1
          OR id = 'sale-' || $1
          OR id = 'SR-' || LPAD($1, 5, '0')
          OR id = 'SR-' || $1
       LIMIT 1`,
      [cleanId]
    );
    return result.rows.length > 0 ? result.rows[0] : null;
  } finally {
    client.release();
  }
};

export const getSaleItems = async (saleId: string): Promise<any[]> => {
  const client = await pool.connect();
  try {
    await client.query('SET search_path TO public');
    const result = await client.query(
      `SELECT si.medicine_id as "medicineId", si.quantity, si.price,
              COALESCE(m.name, 'Item') as "name", m.price as "sellingPrice", m.cost_price as "costPrice"
       FROM sale_items si
       LEFT JOIN medicines m ON si.medicine_id = m.id
       WHERE si.sale_id = $1`,
      [saleId]
    );
    return result.rows;
  } finally {
    client.release();
  }
};

export const createSale = async (sale: Omit<Sale, 'id'> & { id?: string }): Promise<Sale> => {
  // Period lock guard: block backdating into closed fiscal period
  await assertPeriodOpen(sale.date);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // Application-level stock validation for non-return sales
    if (!sale.isSalesReturn && sale.items && sale.items.length > 0) {
      for (const item of sale.items) {
        const stockRes = await client.query(
          `SELECT name, stock FROM medicines WHERE id = $1`,
          [item.medicineId]
        );
        if (stockRes.rows.length === 0) {
          throw new Error(`Item not found: ${item.medicineId}`);
        }
        const availableStock = stockRes.rows[0].stock;
        if (availableStock < item.quantity) {
          throw new Error(
            `Insufficient stock for "${stockRes.rows[0].name}": requested ${item.quantity}, available ${availableStock}`
          );
        }

        if (item.batchId) {
          const batchRes = await client.query(
            `SELECT batch_number, quantity FROM batch_inventory WHERE id = $1`,
            [item.batchId]
          );
          if (batchRes.rows.length > 0 && batchRes.rows[0].quantity < item.quantity) {
            throw new Error(
              `Insufficient batch stock for "${batchRes.rows[0].batch_number}": requested ${item.quantity}, available ${batchRes.rows[0].quantity}`
            );
          }
        }
      }
    }

    // Generate sequential document number using centralized numbering engine
    let id = sale.id;
    if (!id || id.startsWith('sale-') || id.startsWith('temp-')) {
      const { generateNextDocumentNumber } = await import('./document-numbering');
      const docType = sale.isSalesReturn ? 'SALES_RETURN' : 'INVOICE';
      id = await generateNextDocumentNumber(docType, 'main', client);
    }
    
    // Insert sale
    const saleResult = await client.query(
      `INSERT INTO sales (id, date, subtotal, tax, total, customer_info, doctor_name)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, date, subtotal, tax, total, customer_info as "customerInfo", doctor_name as "doctorName"`,
      [
        id,
        sale.date,
        sale.subtotal,
        sale.tax,
        sale.total,
        sale.customerInfo,
        sale.doctorName || null
      ]
    );
    
    // Insert sale items and update stock with FIFO costing
    for (const item of sale.items) {
      // Get the cost price for this item (from batch or medicine record)
      let costPrice = item.costPrice;
      if (!costPrice) {
        if (item.batchId) {
          // Get cost price from batch
          const batchResult = await client.query(
            `SELECT cost_price FROM batch_inventory WHERE id = $1`,
            [item.batchId]
          );
          costPrice = batchResult.rows.length > 0 ? parseFloat(batchResult.rows[0].cost_price) : 0;
        } else {
          // Get cost price from medicine record
          const medicineResult = await client.query(
            `SELECT cost_price FROM medicines WHERE id = $1`,
            [item.medicineId]
          );
          costPrice = medicineResult.rows.length > 0 ? parseFloat(medicineResult.rows[0].cost_price) : 0;
        }
      }
      
      await client.query(
        `INSERT INTO sale_items (sale_id, medicine_id, quantity, price, batch_id, cost_price)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [id, item.medicineId, item.quantity, item.price, item.batchId || null, costPrice]
      );
      
      // Centralized inventory movement engine handles stock deduction, FEFO batch selection,
      // and audit logging
      await recordInventoryMovement(
        {
          itemId: item.medicineId,
          movementType: sale.isSalesReturn ? 'SALES_RETURN' : 'SALE',
          quantity: item.quantity,
          unitCost: costPrice,
          sellingPrice: item.price,
          referenceType: sale.isSalesReturn ? 'SALES_RETURN' : 'SALE',
          referenceId: id,
          notes: sale.isSalesReturn ? `Sales Return ${id}` : `Sale Invoice ${id}`,
          userId: 'SYSTEM',
        },
        client
      );
    }
    
    // Auto-generate Accounting Double-Entry Voucher for Sale / Sales Return
    try {
      const saleTotal = parseFloat(sale.total as any) || 0;
      const saleSubtotal = parseFloat(sale.subtotal as any) || 0;
      const saleTax = parseFloat(sale.tax as any) || 0;

      if (sale.isSalesReturn) {
        await createJournalVoucher({
          voucherType: 'SALES_RETURN',
          date: sale.date || new Date().toISOString(),
          referenceId: id,
          narration: `Sales Return from ${sale.customerInfo || 'Customer'} - Ref: ${id}`,
          totalAmount: saleTotal,
          entries: [
            {
              accountCode: '4020',
              accountName: 'Sales Returns & Allowances',
              debit: saleSubtotal,
              credit: 0,
              description: `Sales return refund for invoice ${id}`
            },
            ...(saleTax > 0 ? [{
              accountCode: '2020',
              accountName: 'VAT / Tax Payable',
              debit: saleTax,
              credit: 0,
              description: 'Reverse VAT Payable on Return'
            }] : []),
            {
              accountCode: '1010',
              accountName: 'Cash in Hand',
              debit: 0,
              credit: saleTotal,
              description: `Cash refunded for return - ${id}`
            }
          ]
        });
      } else {
        await createJournalVoucher({
          voucherType: 'SALES',
          date: sale.date || new Date().toISOString(),
          referenceId: id,
          narration: `Sales Invoice - ${id} - ${sale.customerInfo || 'Walk-in Customer'}`,
          totalAmount: saleTotal,
          entries: [
            {
              accountCode: '1010',
              accountName: 'Cash in Hand',
              debit: saleTotal,
              credit: 0,
              description: `Cash received from sales - ${id}`
            },
            {
              accountCode: '4010',
              accountName: 'Sales Revenue',
              debit: 0,
              credit: saleSubtotal,
              description: `Revenue from medicine sales - ${id}`
            },
            ...(saleTax > 0 ? [{
              accountCode: '2020',
              accountName: 'VAT / Tax Payable',
              debit: 0,
              credit: saleTax,
              description: 'VAT on sales'
            }] : [])
          ]
        });
      }
    } catch (vErr) {
      console.error('Error creating accounting voucher for sale:', vErr);
    }
    
    await client.query('COMMIT');
    return saleResult.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const updateSale = async (
  sale: Sale,
  options?: import('./fiscal-years').PeriodLockOptions
): Promise<Sale> => {
  const client = await pool.connect();
  try {
    // Check period lock on existing sale date
    const existingRes = await client.query('SELECT date FROM sales WHERE id = $1', [sale.id]);
    if (existingRes.rows.length > 0) {
      await assertPeriodOpen(existingRes.rows[0].date, {
        action: 'UPDATE',
        entityType: 'sale',
        entityId: sale.id,
        ...options
      });
    }
    if (sale.date) {
      await assertPeriodOpen(sale.date, {
        action: 'UPDATE',
        entityType: 'sale',
        entityId: sale.id,
        ...options
      });
    }

    await client.query('BEGIN');
    
    // Update sale
    const result = await client.query(
      `UPDATE sales SET 
         date = $1, 
         subtotal = $2, 
         tax = $3, 
         total = $4, 
         customer_info = $5,
         doctor_name = $6
       WHERE id = $7
       RETURNING id, date, subtotal, tax, total, customer_info as "customerInfo", doctor_name as "doctorName"`,
      [
        sale.date,
        sale.subtotal,
        sale.tax,
        sale.total,
        sale.customerInfo,
        sale.doctorName || null,
        sale.id
      ]
    );
    
    // Delete existing sale items
    await client.query('DELETE FROM sale_items WHERE sale_id = $1', [sale.id]);
    
    // Insert updated sale items
    for (const item of sale.items) {
      await client.query(
        `INSERT INTO sale_items (sale_id, medicine_id, quantity, price)
         VALUES ($1, $2, $3, $4)`,
        [sale.id, item.medicineId, item.quantity, item.price]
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

export const deleteSale = async (
  id: string,
  options?: import('./fiscal-years').PeriodLockOptions
): Promise<boolean> => {
  const client = await pool.connect();
  try {
    // Check period lock on existing sale date before deletion
    const existingRes = await client.query('SELECT date FROM sales WHERE id = $1', [id]);
    if (existingRes.rows.length > 0) {
      await assertPeriodOpen(existingRes.rows[0].date, {
        action: 'DELETE',
        entityType: 'sale',
        entityId: id,
        ...options
      });
    }

    await client.query('BEGIN');
    
    // Delete sale items first (due to foreign key constraint)
    await client.query('DELETE FROM sale_items WHERE sale_id = $1', [id]);
    
    // Delete sale
    const result = await client.query('DELETE FROM sales WHERE id = $1', [id]);
    
    await client.query('COMMIT');
    return (result.rowCount || 0) > 0;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Get the next bill number preview (non-destructive; does not mutate counters)
export const getNextBillNumber = async (isReturn: boolean = false): Promise<{ sequenceNumber: number; formattedNumber: string }> => {
  const { peekNextDocumentNumber } = await import('./document-numbering');
  const docType = isReturn ? 'SALES_RETURN' : 'INVOICE';
  return await peekNextDocumentNumber(docType);
};

// Get the current bill number without incrementing
export const getCurrentBillNumber = async (isReturn: boolean = false): Promise<number> => {
  const { sequenceNumber } = await getNextBillNumber(isReturn);
  return Math.max(0, sequenceNumber - 1);
};

// Get sale items with batch information
export const getSaleItemsWithBatchInfo = async (saleId: string): Promise<(SaleItemLocal & { batchNumber?: string })[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT si.medicine_id as "medicineId", si.quantity, si.price, si.batch_id as "batchId", si.cost_price as "costPrice", bi.batch_number as "batchNumber"
       FROM sale_items si
       LEFT JOIN batch_inventory bi ON si.batch_id = bi.id
       WHERE si.sale_id = $1`,
      [saleId]
    );
    return result.rows;
  } finally {
    client.release();
  }
};

// Calculate profit/loss for a sale
export const calculateSaleProfit = async (saleId: string): Promise<{ totalCost: number; totalRevenue: number; profit: number; margin: number }> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT 
         SUM(si.quantity * COALESCE(si.cost_price, m.cost_price, 0)) as total_cost,
         SUM(si.quantity * si.price) as total_revenue
       FROM sale_items si
       JOIN sales s ON si.sale_id = s.id
       JOIN medicines m ON si.medicine_id = m.id
       WHERE s.id = $1`,
      [saleId]
    );
    
    const totalCost = parseFloat(result.rows[0].total_cost) || 0;
    const totalRevenue = parseFloat(result.rows[0].total_revenue) || 0;
    const profit = totalRevenue - totalCost;
    const margin = totalRevenue > 0 ? (profit / totalRevenue) * 100 : 0;
    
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

// Get sales with profit information
export const getSalesWithProfit = async (): Promise<(Sale & { profit: number; margin: number })[]> => {
  const client = await pool.connect();
  try {
    // First get all sales
    const salesResult = await client.query(
      `SELECT id, date, subtotal, tax, total, customer_info as "customerInfo", doctor_name as "doctorName"
       FROM sales
       ORDER BY date DESC`
    );
    
    // Get all sale items
    const itemsResult = await client.query(
      `SELECT sale_id, medicine_id as "medicineId", quantity, price, batch_id as "batchId", cost_price as "costPrice"
       FROM sale_items
       ORDER BY sale_id`
    );
    
    // Calculate profit for each sale
    const profitResults = await client.query(
      `SELECT 
         s.id,
         SUM(si.quantity * si.price) as total_revenue,
         SUM(si.quantity * COALESCE(si.cost_price, m.cost_price, 0)) as total_cost
       FROM sales s
       JOIN sale_items si ON s.id = si.sale_id
       JOIN medicines m ON si.medicine_id = m.id
       GROUP BY s.id`
    );
    
    // Create a map of profits by sale ID
    const profitMap = new Map<string, { totalCost: number; totalRevenue: number; profit: number; margin: number }>();
    profitResults.rows.forEach(row => {
      const totalCost = parseFloat(row.total_cost) || 0;
      const totalRevenue = parseFloat(row.total_revenue) || 0;
      const profit = totalRevenue - totalCost;
      const margin = totalRevenue > 0 ? (profit / totalRevenue) * 100 : 0;
      
      profitMap.set(row.id, {
        totalCost,
        totalRevenue,
        profit,
        margin
      });
    });
    
    // Create a map of items by sale ID
    const itemsMap = new Map<string, SaleItemLocal[]>();
    itemsResult.rows.forEach(row => {
      if (!itemsMap.has(row.sale_id)) {
        itemsMap.set(row.sale_id, []);
      }
      itemsMap.get(row.sale_id)?.push({
        medicineId: row.medicineId,
        quantity: row.quantity,
        price: row.price,
        batchId: row.batchId,
        costPrice: row.costPrice
      });
    });
    
    // Combine sales with their items and profits
    return salesResult.rows.map(sale => {
      const profitData = profitMap.get(sale.id) || { totalCost: 0, totalRevenue: 0, profit: 0, margin: 0 };
      return {
        id: sale.id,
        date: sale.date,
        subtotal: sale.subtotal,
        tax: sale.tax,
        total: sale.total,
        customerInfo: sale.customerInfo,
        doctorName: sale.doctorName,
        items: itemsMap.get(sale.id) || [],
        profit: profitData.profit,
        margin: profitData.margin
      };
    });
  } finally {
    client.release();
  }
};

// Get sales trend analysis
export const getSalesTrend = async (days: number = 30): Promise<{ date: string; totalSales: number; itemCount: number }[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT 
         DATE(s.date) as date,
         SUM(s.total) as total_sales,
         SUM(si.quantity) as item_count
       FROM sales s
       JOIN sale_items si ON s.id = si.sale_id
       WHERE s.date >= CURRENT_DATE - INTERVAL '${days} days'
       GROUP BY DATE(s.date)
       ORDER BY DATE(s.date)`
    );
    
    return result.rows.map(row => ({
      date: row.date,
      totalSales: parseFloat(row.total_sales) || 0,
      itemCount: parseInt(row.item_count) || 0
    }));
  } finally {
    client.release();
  }
};

// Get overall profit/loss summary
export const getProfitLossSummary = async (startDate?: string, endDate?: string): Promise<{ totalRevenue: number; totalCost: number; totalProfit: number; profitMargin: number }> => {
  const client = await pool.connect();
  try {
    let query = `
      SELECT 
        SUM(s.total) as total_revenue,
        SUM(si.quantity * COALESCE(si.cost_price, m.cost_price, 0)) as total_cost
      FROM sales s
      JOIN sale_items si ON s.id = si.sale_id
      JOIN medicines m ON si.medicine_id = m.id
    `;
    
    const params: any[] = [];
    
    if (startDate && endDate) {
      query += ` WHERE s.date BETWEEN $1 AND $2`;
      params.push(startDate, endDate);
    }
    
    const result = await client.query(query, params);
    
    const totalRevenue = parseFloat(result.rows[0].total_revenue) || 0;
    const totalCost = parseFloat(result.rows[0].total_cost) || 0;
    const totalProfit = totalRevenue - totalCost;
    const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
    
    return {
      totalRevenue,
      totalCost,
      totalProfit,
      profitMargin
    };
  } finally {
    client.release();
  }
};

// Get top profitable medicines
export const getTopProfitableMedicines = async (limit: number = 10): Promise<{ medicineId: string; medicineName: string; totalRevenue: number; totalCost: number; profit: number; margin: number }[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT 
         m.id as medicine_id,
         m.name as medicine_name,
         SUM(si.quantity * si.price) as total_revenue,
         SUM(si.quantity * COALESCE(si.cost_price, m.cost_price, 0)) as total_cost,
         (SUM(si.quantity * si.price) - SUM(si.quantity * COALESCE(si.cost_price, m.cost_price, 0))) as profit,
         CASE 
           WHEN SUM(si.quantity * si.price) > 0 
           THEN ((SUM(si.quantity * si.price) - SUM(si.quantity * COALESCE(si.cost_price, m.cost_price, 0))) / SUM(si.quantity * si.price)) * 100
           ELSE 0
         END as margin
       FROM medicines m
       JOIN sale_items si ON m.id = si.medicine_id
       JOIN sales s ON si.sale_id = s.id
       GROUP BY m.id, m.name
       ORDER BY profit DESC
       LIMIT $1`,
      [limit]
    );
    
    return result.rows.map(row => ({
      medicineId: row.medicine_id,
      medicineName: row.medicine_name,
      totalRevenue: parseFloat(row.total_revenue) || 0,
      totalCost: parseFloat(row.total_cost) || 0,
      profit: parseFloat(row.profit) || 0,
      margin: parseFloat(row.margin) || 0
    }));
  } finally {
    client.release();
  }
};