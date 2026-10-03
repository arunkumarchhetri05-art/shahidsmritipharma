// This file should only be imported in API routes (server-side)
// Do not import this file in client components

import { pool } from '../db';
import type { Supplier } from '@/lib/types';

export const getAllSuppliers = async (): Promise<Supplier[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, pan, contact, address, email, created_at as "createdAt" 
       FROM suppliers 
       ORDER BY name`
    );
    return result.rows;
  } finally {
    client.release();
  }
};

export const getSupplierById = async (id: string): Promise<Supplier | null> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, pan, contact, address, email, created_at as "createdAt" 
       FROM suppliers 
       WHERE id = $1`,
      [id]
    );
    return result.rows.length > 0 ? result.rows[0] : null;
  } finally {
    client.release();
  }
};

export const createSupplier = async (supplier: Omit<Supplier, 'id'> & { id?: string }): Promise<Supplier> => {
  const client = await pool.connect();
  try {
    const id = supplier.id || `sup-${Date.now()}`;
    
    const result = await client.query(
      `INSERT INTO suppliers (id, name, pan, contact, address, email)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, pan, contact, address, email, created_at as "createdAt"`,
      [
        id,
        supplier.name,
        supplier.pan,
        supplier.contact,
        supplier.address,
        supplier.email
      ]
    );
    
    return result.rows[0];
  } finally {
    client.release();
  }
};

export const updateSupplier = async (supplier: Supplier): Promise<Supplier> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE suppliers 
       SET name = $1, pan = $2, contact = $3, address = $4, email = $5
       WHERE id = $6
       RETURNING id, name, pan, contact, address, email, created_at as "createdAt"`,
      [
        supplier.name,
        supplier.pan,
        supplier.contact,
        supplier.address,
        supplier.email,
        supplier.id
      ]
    );
    
    return result.rows[0];
  } finally {
    client.release();
  }
};

export const deleteSupplier = async (id: string): Promise<boolean> => {
  const client = await pool.connect();
  try {
    const result = await client.query('DELETE FROM suppliers WHERE id = $1', [id]);
    return (result.rowCount || 0) > 0;
  } finally {
    client.release();
  }
};

// Get supplier purchase history
export const getSupplierPurchaseHistory = async (supplierId: string): Promise<any[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT po.id, po.date, po.total, po.subtotal, po.discount, po.vat
       FROM purchase_orders po
       WHERE po.supplier_id = $1
       ORDER BY po.date DESC`,
      [supplierId]
    );
    return result.rows;
  } finally {
    client.release();
  }
};

// Get supplier performance metrics
export const getSupplierPerformance = async (supplierId: string): Promise<{ totalPurchases: number; totalAmount: number; averageOrderValue: number }> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT 
         COUNT(*) as total_purchases,
         SUM(total) as total_amount,
         AVG(total) as average_order_value
       FROM purchase_orders
       WHERE supplier_id = $1`,
      [supplierId]
    );
    
    return {
      totalPurchases: parseInt(result.rows[0].total_purchases) || 0,
      totalAmount: parseFloat(result.rows[0].total_amount) || 0,
      averageOrderValue: parseFloat(result.rows[0].average_order_value) || 0
    };
  } finally {
    client.release();
  }
};

// Get top suppliers by purchase value
export const getTopSuppliers = async (limit: number = 10): Promise<(Supplier & { totalPurchases: number; totalAmount: number })[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT 
         s.id, s.name, s.pan, s.contact, s.address, s.email, s.created_at as "createdAt",
         COUNT(po.id) as total_purchases,
         SUM(po.total) as total_amount
       FROM suppliers s
       LEFT JOIN purchase_orders po ON s.id = po.supplier_id
       GROUP BY s.id, s.name, s.pan, s.contact, s.address, s.email, s.created_at
       ORDER BY total_amount DESC
       LIMIT $1`,
      [limit]
    );
    
    return result.rows.map(row => ({
      id: row.id,
      name: row.name,
      pan: row.pan,
      contact: row.contact,
      address: row.address,
      email: row.email,
      createdAt: row.createdAt,
      totalPurchases: parseInt(row.total_purchases) || 0,
      totalAmount: parseFloat(row.total_amount) || 0
    }));
  } finally {
    client.release();
  }
};