// This file should only be imported in API routes (server-side)
// Do not import this file in client components

import { pool } from '../db';
import type { Customer } from '@/lib/types';

export const getAllCustomers = async (): Promise<Customer[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, contact, address, email, credit_limit as "creditLimit", current_balance as "currentBalance", pricing_tier_id as "pricingTierId", created_at as "createdAt" 
       FROM customers 
       ORDER BY name`
    );
    return result.rows;
  } finally {
    client.release();
  }
};

export const getCustomerById = async (id: string): Promise<Customer | null> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, contact, address, email, credit_limit as "creditLimit", current_balance as "currentBalance", pricing_tier_id as "pricingTierId", created_at as "createdAt" 
       FROM customers 
       WHERE id = $1`,
      [id]
    );
    return result.rows.length > 0 ? result.rows[0] : null;
  } finally {
    client.release();
  }
};

export const createCustomer = async (customer: Omit<Customer, 'id'> & { id?: string }): Promise<Customer> => {
  const client = await pool.connect();
  try {
    const id = customer.id || `cust-${Date.now()}`;
    
    const result = await client.query(
      `INSERT INTO customers (id, name, contact, address, email, credit_limit, current_balance, pricing_tier_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, name, contact, address, email, credit_limit as "creditLimit", current_balance as "currentBalance", pricing_tier_id as "pricingTierId", created_at as "createdAt"`,
      [
        id,
        customer.name,
        customer.contact,
        customer.address,
        customer.email,
        customer.creditLimit || 0,
        customer.currentBalance || 0,
        customer.pricingTierId || null
      ]
    );
    
    return result.rows[0];
  } finally {
    client.release();
  }
};

export const updateCustomer = async (customer: Customer): Promise<Customer> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE customers 
       SET name = $1, contact = $2, address = $3, email = $4, credit_limit = $5, current_balance = $6, pricing_tier_id = $7
       WHERE id = $8
       RETURNING id, name, contact, address, email, credit_limit as "creditLimit", current_balance as "currentBalance", pricing_tier_id as "pricingTierId", created_at as "createdAt"`,
      [
        customer.name,
        customer.contact,
        customer.address,
        customer.email,
        customer.creditLimit || 0,
        customer.currentBalance || 0,
        customer.pricingTierId || null,
        customer.id
      ]
    );
    
    return result.rows[0];
  } finally {
    client.release();
  }
};

export const deleteCustomer = async (id: string): Promise<boolean> => {
  const client = await pool.connect();
  try {
    const result = await client.query('DELETE FROM customers WHERE id = $1', [id]);
    return (result.rowCount || 0) > 0;
  } finally {
    client.release();
  }
};

// Update customer balance
export const updateCustomerBalance = async (customerId: string, amount: number): Promise<boolean> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE customers 
       SET current_balance = current_balance + $1
       WHERE id = $2`,
      [amount, customerId]
    );
    return (result.rowCount || 0) > 0;
  } finally {
    client.release();
  }
};

// Get customer sales history
export const getCustomerSalesHistory = async (customerId: string): Promise<any[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT s.id, s.date, s.total, s.subtotal, s.tax
       FROM sales s
       WHERE s.customer_info LIKE $1
       ORDER BY s.date DESC`,
      [`%${customerId}%`]
    );
    return result.rows;
  } finally {
    client.release();
  }
};

// Get customer purchase metrics
export const getCustomerMetrics = async (customerId: string): Promise<{ totalSales: number; totalAmount: number; averageOrderValue: number }> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT 
         COUNT(*) as total_sales,
         SUM(total) as total_amount,
         AVG(total) as average_order_value
       FROM sales
       WHERE customer_info LIKE $1`,
      [`%${customerId}%`]
    );
    
    return {
      totalSales: parseInt(result.rows[0].total_sales) || 0,
      totalAmount: parseFloat(result.rows[0].total_amount) || 0,
      averageOrderValue: parseFloat(result.rows[0].average_order_value) || 0
    };
  } finally {
    client.release();
  }
};

// Get top customers by purchase value
export const getTopCustomers = async (limit: number = 10): Promise<(Customer & { totalSales: number; totalAmount: number })[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT 
         c.id, c.name, c.contact, c.address, c.email, c.credit_limit as "creditLimit", c.current_balance as "currentBalance", c.created_at as "createdAt",
         COUNT(s.id) as total_sales,
         SUM(s.total) as total_amount
       FROM customers c
       LEFT JOIN sales s ON s.customer_info LIKE '%' || c.id || '%'
       GROUP BY c.id, c.name, c.contact, c.address, c.email, c.credit_limit, c.current_balance, c.created_at
       ORDER BY total_amount DESC
       LIMIT $1`,
      [limit]
    );
    
    return result.rows.map(row => ({
      id: row.id,
      name: row.name,
      contact: row.contact,
      address: row.address,
      email: row.email,
      creditLimit: row.creditLimit,
      currentBalance: row.currentBalance,
      createdAt: row.createdAt,
      totalSales: parseInt(row.total_sales) || 0,
      totalAmount: parseFloat(row.total_amount) || 0
    }));
  } finally {
    client.release();
  }
};

// Get customers with overdue payments
export const getCustomersWithOverduePayments = async (): Promise<(Customer & { overdueAmount: number })[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT 
         c.id, c.name, c.contact, c.address, c.email, c.credit_limit as "creditLimit", c.current_balance as "currentBalance", c.created_at as "createdAt",
         SUM(ar.amount) as overdue_amount
       FROM customers c
       JOIN accounts_receivable ar ON c.id = ar.customer_id
       WHERE ar.status = 'OVERDUE'
       GROUP BY c.id, c.name, c.contact, c.address, c.email, c.credit_limit, c.current_balance, c.created_at
       ORDER BY overdue_amount DESC`
    );
    
    return result.rows.map(row => ({
      id: row.id,
      name: row.name,
      contact: row.contact,
      address: row.address,
      email: row.email,
      creditLimit: row.creditLimit,
      currentBalance: row.currentBalance,
      createdAt: row.createdAt,
      overdueAmount: parseFloat(row.overdue_amount) || 0
    }));
  } finally {
    client.release();
  }
};