// This file should only be imported in API routes (server-side)
// Do not import this file in client components

import { pool } from '../db';
import type { SerialNumber } from '@/lib/types';

// Add a new serial number to inventory
export const addSerialNumber = async (serial: Omit<SerialNumber, 'id'> & { id?: string }): Promise<SerialNumber> => {
  const client = await pool.connect();
  try {
    const id = serial.id || `sn-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const result = await client.query(
      `INSERT INTO serial_numbers (id, medicine_id, serial_number, status, purchase_order_id, received_date, warranty_expiry_date, supplier_id, location)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, medicine_id, serial_number, status, purchase_order_id, sale_id, received_date, sold_date, warranty_expiry_date, supplier_id, location, created_at`,
      [
        id,
        serial.medicineId,
        serial.serialNumber,
        serial.status || 'IN_STOCK',
        serial.purchaseOrderId,
        serial.receivedDate || new Date().toISOString(),
        serial.warrantyExpiryDate,
        serial.supplierId,
        serial.location
      ]
    );
    
    return result.rows[0];
  } finally {
    client.release();
  }
};

// Add multiple serial numbers to inventory
export const addSerialNumbers = async (serials: (Omit<SerialNumber, 'id'> & { id?: string })[]): Promise<SerialNumber[]> => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    const results: SerialNumber[] = [];
    
    for (const serial of serials) {
      const id = serial.id || `sn-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      const result = await client.query(
        `INSERT INTO serial_numbers (id, medicine_id, serial_number, status, purchase_order_id, received_date, warranty_expiry_date, supplier_id, location)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id, medicine_id, serial_number, status, purchase_order_id, sale_id, received_date, sold_date, warranty_expiry_date, supplier_id, location, created_at`,
        [
          id,
          serial.medicineId,
          serial.serialNumber,
          serial.status || 'IN_STOCK',
          serial.purchaseOrderId,
          serial.receivedDate || new Date().toISOString(),
          serial.warrantyExpiryDate,
          serial.supplierId,
          serial.location
        ]
      );
      
      results.push(result.rows[0]);
    }
    
    await client.query('COMMIT');
    return results;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Get all serial numbers
export const getAllSerialNumbers = async (): Promise<SerialNumber[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, medicine_id, serial_number, status, purchase_order_id, sale_id, received_date, sold_date, warranty_expiry_date, supplier_id, location, created_at
       FROM serial_numbers
       ORDER BY created_at DESC`
    );
    
    return result.rows;
  } finally {
    client.release();
  }
};

// Get all serial numbers for a medicine
export const getSerialNumbersByMedicineId = async (medicineId: string): Promise<SerialNumber[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, medicine_id, serial_number, status, purchase_order_id, sale_id, received_date, sold_date, warranty_expiry_date, supplier_id, location, created_at
       FROM serial_numbers
       WHERE medicine_id = $1
       ORDER BY created_at DESC`,
      [medicineId]
    );
    
    return result.rows;
  } finally {
    client.release();
  }
};

// Get serial numbers by status
export const getSerialNumbersByStatus = async (status: string): Promise<SerialNumber[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, medicine_id, serial_number, status, purchase_order_id, sale_id, received_date, sold_date, warranty_expiry_date, supplier_id, location, created_at
       FROM serial_numbers
       WHERE status = $1
       ORDER BY created_at DESC`,
      [status]
    );
    
    return result.rows;
  } finally {
    client.release();
  }
};

// Get a specific serial number by serial number string
export const getSerialNumberBySerial = async (serialNumber: string): Promise<SerialNumber | null> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, medicine_id, serial_number, status, purchase_order_id, sale_id, received_date, sold_date, warranty_expiry_date, supplier_id, location, created_at
       FROM serial_numbers
       WHERE serial_number = $1`,
      [serialNumber]
    );
    
    return result.rows.length > 0 ? result.rows[0] : null;
  } finally {
    client.release();
  }
};

// Update serial number status
export const updateSerialNumberStatus = async (id: string, status: string, saleId?: string, soldDate?: string): Promise<boolean> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE serial_numbers
       SET status = $1, sale_id = $2, sold_date = $3
       WHERE id = $4`,
      [status, saleId, soldDate, id]
    );
    
    return (result.rowCount || 0) > 0;
  } finally {
    client.release();
  }
};

// Delete serial number
export const deleteSerialNumber = async (id: string): Promise<boolean> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `DELETE FROM serial_numbers
       WHERE id = $1`,
      [id]
    );
    
    return (result.rowCount || 0) > 0;
  } finally {
    client.release();
  }
};

// Get available serial numbers for a medicine (IN_STOCK status)
export const getAvailableSerialNumbers = async (medicineId: string): Promise<SerialNumber[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, medicine_id, serial_number, status, purchase_order_id, sale_id, received_date, sold_date, warranty_expiry_date, supplier_id, location, created_at
       FROM serial_numbers
       WHERE medicine_id = $1 AND status = 'IN_STOCK'
       ORDER BY created_at ASC`,
      [medicineId]
    );
    
    return result.rows;
  } finally {
    client.release();
  }
};

// Mark serial numbers as sold
export const markSerialNumbersAsSold = async (serialIds: string[], saleId: string): Promise<boolean> => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    const soldDate = new Date().toISOString();
    
    for (const id of serialIds) {
      await client.query(
        `UPDATE serial_numbers
         SET status = 'SOLD', sale_id = $1, sold_date = $2
         WHERE id = $3`,
        [saleId, soldDate, id]
      );
    }
    
    await client.query('COMMIT');
    return true;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};