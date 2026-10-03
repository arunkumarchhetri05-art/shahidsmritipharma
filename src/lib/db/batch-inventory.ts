// This file should only be imported in API routes (server-side)
// Do not import this file in client components

import { pool } from '../db';
import type { BatchInventory, StockMovement } from '@/lib/types';
import { assertPeriodOpen, PeriodLockOptions } from './fiscal-years';

// Add a new batch to inventory
export const addBatchToInventory = async (
  batch: Omit<BatchInventory, 'id'>,
  options?: PeriodLockOptions
): Promise<BatchInventory> => {
  await assertPeriodOpen(batch.receivedDate || new Date().toISOString(), {
    action: 'CREATE',
    entityType: 'batch_inventory',
    ...options
  });

  const client = await pool.connect();
  try {
    const result = await client.query(
      `INSERT INTO batch_inventory (medicine_id, batch_number, expiry_date, quantity, cost_price, received_date, supplier_id, location)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, medicine_id, batch_number, expiry_date, quantity, cost_price, received_date, supplier_id, location`,
      [
        batch.medicineId,
        batch.batchNumber,
        batch.expiryDate,
        batch.quantity,
        batch.costPrice,
        batch.receivedDate || new Date().toISOString(),
        batch.supplierId,
        batch.location
      ]
    );
    
    return result.rows[0];
  } finally {
    client.release();
  }
};

// Get all batches for a medicine
export const getBatchesByMedicineId = async (medicineId: string): Promise<BatchInventory[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, medicine_id, batch_number, expiry_date, quantity, cost_price, received_date, supplier_id, location
       FROM batch_inventory
       WHERE medicine_id = $1
       ORDER BY received_date ASC`,
      [medicineId]
    );
    
    return result.rows;
  } finally {
    client.release();
  }
};

// Get batches sorted by FIFO (First In, First Out)
export const getBatchesByFIFO = async (medicineId: string): Promise<BatchInventory[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, medicine_id, batch_number, expiry_date, quantity, cost_price, received_date, supplier_id, location
       FROM batch_inventory
       WHERE medicine_id = $1 AND quantity > 0
       ORDER BY received_date ASC`,
      [medicineId]
    );
    
    return result.rows;
  } finally {
    client.release();
  }
};

// Get batches sorted by FEFO (First Expire, First Out)
export const getBatchesByFEFO = async (medicineId: string): Promise<BatchInventory[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, medicine_id, batch_number, expiry_date, quantity, cost_price, received_date, supplier_id, location
       FROM batch_inventory
       WHERE medicine_id = $1 AND quantity > 0 AND expiry_date IS NOT NULL
       ORDER BY expiry_date ASC`,
      [medicineId]
    );
    
    return result.rows;
  } finally {
    client.release();
  }
};

// Update batch quantity
export const updateBatchQuantity = async (
  batchId: number, 
  newQuantity: number,
  options?: PeriodLockOptions
): Promise<boolean> => {
  const client = await pool.connect();
  try {
    const existingRes = await client.query('SELECT received_date FROM batch_inventory WHERE id = $1', [batchId]);
    if (existingRes.rows.length > 0) {
      await assertPeriodOpen(existingRes.rows[0].received_date, {
        action: 'UPDATE',
        entityType: 'batch_inventory',
        entityId: String(batchId),
        ...options
      });
    }

    const result = await client.query(
      `UPDATE batch_inventory
       SET quantity = $1
       WHERE id = $2`,
      [newQuantity, batchId]
    );
    
    return (result.rowCount || 0) > 0;
  } finally {
    client.release();
  }
};

// Delete batch
export const deleteBatch = async (
  batchId: number,
  options?: PeriodLockOptions
): Promise<boolean> => {
  const client = await pool.connect();
  try {
    const existingRes = await client.query('SELECT received_date FROM batch_inventory WHERE id = $1', [batchId]);
    if (existingRes.rows.length > 0) {
      await assertPeriodOpen(existingRes.rows[0].received_date, {
        action: 'DELETE',
        entityType: 'batch_inventory',
        entityId: String(batchId),
        ...options
      });
    }

    const result = await client.query(
      `DELETE FROM batch_inventory
       WHERE id = $1`,
      [batchId]
    );
    
    return (result.rowCount || 0) > 0;
  } finally {
    client.release();
  }
};

// Add stock movement record
export const addStockMovement = async (movement: Omit<StockMovement, 'id'>): Promise<StockMovement> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `INSERT INTO stock_movements (medicine_id, batch_id, movement_type, quantity, reference_type, reference_id, created_by, cost_price, selling_price)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, medicine_id, batch_id, movement_type, quantity, reference_type, reference_id, created_at, created_by, cost_price, selling_price`,
      [
        movement.medicineId,
        movement.batchId,
        movement.movementType,
        movement.quantity,
        movement.referenceType,
        movement.referenceId,
        movement.createdBy,
        movement.costPrice,
        movement.sellingPrice
      ]
    );
    
    return result.rows[0];
  } finally {
    client.release();
  }
};

// Get stock movement history for a medicine
export const getStockMovementHistory = async (medicineId: string): Promise<StockMovement[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, medicine_id, batch_id, movement_type, quantity, reference_type, reference_id, created_at, created_by, cost_price, selling_price
       FROM stock_movements
       WHERE medicine_id = $1
       ORDER BY created_at DESC`,
      [medicineId]
    );
    
    return result.rows;
  } finally {
    client.release();
  }
};

// Get all stock movements
export const getAllStockMovements = async (): Promise<StockMovement[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, medicine_id, batch_id, movement_type, quantity, reference_type, reference_id, created_at, created_by, cost_price, selling_price
       FROM stock_movements
       ORDER BY created_at DESC`
    );
    
    return result.rows;
  } finally {
    client.release();
  }
};

// Get all stock movements with medicine details
export const getAllStockMovementsWithDetails = async (): Promise<(StockMovement & { medicineName: string })[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT sm.id, sm.medicine_id, sm.batch_id, sm.movement_type, sm.quantity, sm.reference_type, sm.reference_id, sm.created_at, sm.created_by, sm.cost_price, sm.selling_price, m.name as medicine_name
       FROM stock_movements sm
       JOIN medicines m ON sm.medicine_id = m.id
       ORDER BY sm.created_at DESC`
    );
    
    return result.rows.map(row => ({
      id: row.id,
      medicineId: row.medicine_id,
      batchId: row.batch_id,
      movementType: row.movement_type,
      quantity: row.quantity,
      referenceType: row.reference_type,
      referenceId: row.reference_id,
      createdAt: row.created_at,
      createdBy: row.created_by,
      costPrice: row.cost_price,
      sellingPrice: row.selling_price,
      medicineName: row.medicine_name
    }));
  } finally {
    client.release();
  }
};

// Get all batch inventory records
export const getAllBatchInventory = async (): Promise<(BatchInventory & { medicineName: string })[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT bi.id, bi.medicine_id, bi.batch_number, bi.expiry_date, bi.quantity, bi.cost_price, bi.received_date, bi.supplier_id, bi.location, m.name as medicine_name
       FROM batch_inventory bi
       JOIN medicines m ON bi.medicine_id = m.id
       ORDER BY bi.received_date DESC`
    );
    
    return result.rows.map(row => ({
      id: row.id,
      medicineId: row.medicine_id,
      batchNumber: row.batch_number,
      expiryDate: row.expiry_date,
      quantity: row.quantity,
      costPrice: row.cost_price,
      receivedDate: row.received_date,
      supplierId: row.supplier_id,
      location: row.location,
      medicineName: row.medicine_name
    }));
  } finally {
    client.release();
  }
};

// Calculate current inventory valuation using FIFO method
export const calculateInventoryValuation = async (): Promise<{ medicineId: string; medicineName: string; quantity: number; valuation: number }[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT 
         m.id as medicine_id,
         m.name as medicine_name,
         m.stock as current_stock,
         SUM(bi.quantity * bi.cost_price) as total_valuation
       FROM medicines m
       LEFT JOIN batch_inventory bi ON m.id = bi.medicine_id AND bi.quantity > 0
       GROUP BY m.id, m.name, m.stock
       ORDER BY m.name`
    );
    
    return result.rows.map(row => ({
      medicineId: row.medicine_id,
      medicineName: row.medicine_name,
      quantity: row.current_stock,
      valuation: parseFloat(row.total_valuation) || 0
    }));
  } finally {
    client.release();
  }
};

// Get expired batches
export const getExpiredBatches = async (): Promise<(BatchInventory & { medicineName: string })[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT bi.id, bi.medicine_id, bi.batch_number, bi.expiry_date, bi.quantity, bi.cost_price, bi.received_date, bi.supplier_id, bi.location, m.name as medicine_name
       FROM batch_inventory bi
       JOIN medicines m ON bi.medicine_id = m.id
       WHERE bi.expiry_date < CURRENT_DATE AND bi.quantity > 0
       ORDER BY bi.expiry_date ASC`
    );
    
    return result.rows.map(row => ({
      id: row.id,
      medicineId: row.medicine_id,
      batchNumber: row.batch_number,
      expiryDate: row.expiry_date,
      quantity: row.quantity,
      costPrice: row.cost_price,
      receivedDate: row.received_date,
      supplierId: row.supplier_id,
      location: row.location,
      medicineName: row.medicine_name
    }));
  } finally {
    client.release();
  }
};