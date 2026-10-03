// This file should only be imported in API routes (server-side)
// Do not import this file in client components

import { pool } from '../db';
import type { AccountReceivable, AccountPayable } from '@/lib/types';

// Accounts Receivable functions
export const getAllAccountsReceivable = async (): Promise<AccountReceivable[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, customer_id as "customerId", invoice_id as "invoiceId", amount, due_date as "dueDate", status, created_at as "createdAt" 
       FROM accounts_receivable 
       ORDER BY due_date`
    );
    return result.rows;
  } finally {
    client.release();
  }
};

export const getAccountReceivableById = async (id: string): Promise<AccountReceivable | null> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, customer_id as "customerId", invoice_id as "invoiceId", amount, due_date as "dueDate", status, created_at as "createdAt" 
       FROM accounts_receivable 
       WHERE id = $1`,
      [id]
    );
    return result.rows.length > 0 ? result.rows[0] : null;
  } finally {
    client.release();
  }
};

export const getAccountsReceivableByCustomer = async (customerId: string): Promise<AccountReceivable[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, customer_id as "customerId", invoice_id as "invoiceId", amount, due_date as "dueDate", status, created_at as "createdAt" 
       FROM accounts_receivable 
       WHERE customer_id = $1
       ORDER BY due_date`,
      [customerId]
    );
    return result.rows;
  } finally {
    client.release();
  }
};

export const createAccountReceivable = async (account: Omit<AccountReceivable, 'id'> & { id?: string }): Promise<AccountReceivable> => {
  const client = await pool.connect();
  try {
    const id = account.id || `ar-${Date.now()}`;
    
    const result = await client.query(
      `INSERT INTO accounts_receivable (id, customer_id, invoice_id, amount, due_date, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, customer_id as "customerId", invoice_id as "invoiceId", amount, due_date as "dueDate", status, created_at as "createdAt"`,
      [
        id,
        account.customerId,
        account.invoiceId,
        account.amount,
        account.dueDate,
        account.status || 'PENDING'
      ]
    );
    
    return result.rows[0];
  } finally {
    client.release();
  }
};

export const updateAccountReceivable = async (account: AccountReceivable): Promise<AccountReceivable> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE accounts_receivable 
       SET customer_id = $1, invoice_id = $2, amount = $3, due_date = $4, status = $5
       WHERE id = $6
       RETURNING id, customer_id as "customerId", invoice_id as "invoiceId", amount, due_date as "dueDate", status, created_at as "createdAt"`,
      [
        account.customerId,
        account.invoiceId,
        account.amount,
        account.dueDate,
        account.status,
        account.id
      ]
    );
    
    return result.rows[0];
  } finally {
    client.release();
  }
};

export const deleteAccountReceivable = async (id: string): Promise<boolean> => {
  const client = await pool.connect();
  try {
    const result = await client.query('DELETE FROM accounts_receivable WHERE id = $1', [id]);
    return (result.rowCount || 0) > 0;
  } finally {
    client.release();
  }
};

// Accounts Payable functions
export const getAllAccountsPayable = async (): Promise<AccountPayable[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, supplier_id as "supplierId", purchase_order_id as "purchaseOrderId", amount, due_date as "dueDate", status, created_at as "createdAt" 
       FROM accounts_payable 
       ORDER BY due_date`
    );
    return result.rows;
  } finally {
    client.release();
  }
};

export const getAccountPayableById = async (id: string): Promise<AccountPayable | null> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, supplier_id as "supplierId", purchase_order_id as "purchaseOrderId", amount, due_date as "dueDate", status, created_at as "createdAt" 
       FROM accounts_payable 
       WHERE id = $1`,
      [id]
    );
    return result.rows.length > 0 ? result.rows[0] : null;
  } finally {
    client.release();
  }
};

export const getAccountsPayableBySupplier = async (supplierId: string): Promise<AccountPayable[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, supplier_id as "supplierId", purchase_order_id as "purchaseOrderId", amount, due_date as "dueDate", status, created_at as "createdAt" 
       FROM accounts_payable 
       WHERE supplier_id = $1
       ORDER BY due_date`,
      [supplierId]
    );
    return result.rows;
  } finally {
    client.release();
  }
};

export const createAccountPayable = async (account: Omit<AccountPayable, 'id'> & { id?: string }): Promise<AccountPayable> => {
  const client = await pool.connect();
  try {
    const id = account.id || `ap-${Date.now()}`;
    
    const result = await client.query(
      `INSERT INTO accounts_payable (id, supplier_id, purchase_order_id, amount, due_date, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, supplier_id as "supplierId", purchase_order_id as "purchaseOrderId", amount, due_date as "dueDate", status, created_at as "createdAt"`,
      [
        id,
        account.supplierId,
        account.purchaseOrderId,
        account.amount,
        account.dueDate,
        account.status || 'PENDING'
      ]
    );
    
    return result.rows[0];
  } finally {
    client.release();
  }
};

export const updateAccountPayable = async (account: AccountPayable): Promise<AccountPayable> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE accounts_payable 
       SET supplier_id = $1, purchase_order_id = $2, amount = $3, due_date = $4, status = $5
       WHERE id = $6
       RETURNING id, supplier_id as "supplierId", purchase_order_id as "purchaseOrderId", amount, due_date as "dueDate", status, created_at as "createdAt"`,
      [
        account.supplierId,
        account.purchaseOrderId,
        account.amount,
        account.dueDate,
        account.status,
        account.id
      ]
    );
    
    return result.rows[0];
  } finally {
    client.release();
  }
};

export const deleteAccountPayable = async (id: string): Promise<boolean> => {
  const client = await pool.connect();
  try {
    const result = await client.query('DELETE FROM accounts_payable WHERE id = $1', [id]);
    return (result.rowCount || 0) > 0;
  } finally {
    client.release();
  }
};

// Get overdue accounts receivable
export const getOverdueAccountsReceivable = async (): Promise<AccountReceivable[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, customer_id as "customerId", invoice_id as "invoiceId", amount, due_date as "dueDate", status, created_at as "createdAt" 
       FROM accounts_receivable 
       WHERE status = 'PENDING' AND due_date < CURRENT_DATE
       ORDER BY due_date`
    );
    return result.rows;
  } finally {
    client.release();
  }
};

// Get overdue accounts payable
export const getOverdueAccountsPayable = async (): Promise<AccountPayable[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, supplier_id as "supplierId", purchase_order_id as "purchaseOrderId", amount, due_date as "dueDate", status, created_at as "createdAt" 
       FROM accounts_payable 
       WHERE status = 'PENDING' AND due_date < CURRENT_DATE
       ORDER BY due_date`
    );
    return result.rows;
  } finally {
    client.release();
  }
};

// Get account summary
export const getAccountSummary = async (): Promise<{ totalReceivable: number; totalPayable: number; netPosition: number }> => {
  const client = await pool.connect();
  try {
    const receivableResult = await client.query(
      `SELECT SUM(amount) as total_receivable 
       FROM accounts_receivable 
       WHERE status = 'PENDING'`
    );
    
    const payableResult = await client.query(
      `SELECT SUM(amount) as total_payable 
       FROM accounts_payable 
       WHERE status = 'PENDING'`
    );
    
    const totalReceivable = parseFloat(receivableResult.rows[0].total_receivable) || 0;
    const totalPayable = parseFloat(payableResult.rows[0].total_payable) || 0;
    const netPosition = totalReceivable - totalPayable;
    
    return {
      totalReceivable,
      totalPayable,
      netPosition
    };
  } finally {
    client.release();
  }
};

// Get aging analysis for accounts receivable
export const getReceivableAging = async (): Promise<{ current: number; overdue30: number; overdue60: number; overdue90: number }> => {
  const client = await pool.connect();
  try {
    const currentResult = await client.query(
      `SELECT SUM(amount) as amount 
       FROM accounts_receivable 
       WHERE status = 'PENDING' AND due_date >= CURRENT_DATE`
    );
    
    const overdue30Result = await client.query(
      `SELECT SUM(amount) as amount 
       FROM accounts_receivable 
       WHERE status = 'PENDING' AND due_date < CURRENT_DATE AND due_date >= CURRENT_DATE - INTERVAL '30 days'`
    );
    
    const overdue60Result = await client.query(
      `SELECT SUM(amount) as amount 
       FROM accounts_receivable 
       WHERE status = 'PENDING' AND due_date < CURRENT_DATE - INTERVAL '30 days' AND due_date >= CURRENT_DATE - INTERVAL '60 days'`
    );
    
    const overdue90Result = await client.query(
      `SELECT SUM(amount) as amount 
       FROM accounts_receivable 
       WHERE status = 'PENDING' AND due_date < CURRENT_DATE - INTERVAL '60 days'`
    );
    
    return {
      current: parseFloat(currentResult.rows[0].amount) || 0,
      overdue30: parseFloat(overdue30Result.rows[0].amount) || 0,
      overdue60: parseFloat(overdue60Result.rows[0].amount) || 0,
      overdue90: parseFloat(overdue90Result.rows[0].amount) || 0
    };
  } finally {
    client.release();
  }
};

// Get aging analysis for accounts payable
export const getPayableAging = async (): Promise<{ current: number; overdue30: number; overdue60: number; overdue90: number }> => {
  const client = await pool.connect();
  try {
    const currentResult = await client.query(
      `SELECT SUM(amount) as amount 
       FROM accounts_payable 
       WHERE status = 'PENDING' AND due_date >= CURRENT_DATE`
    );
    
    const overdue30Result = await client.query(
      `SELECT SUM(amount) as amount 
       FROM accounts_payable 
       WHERE status = 'PENDING' AND due_date < CURRENT_DATE AND due_date >= CURRENT_DATE - INTERVAL '30 days'`
    );
    
    const overdue60Result = await client.query(
      `SELECT SUM(amount) as amount 
       FROM accounts_payable 
       WHERE status = 'PENDING' AND due_date < CURRENT_DATE - INTERVAL '30 days' AND due_date >= CURRENT_DATE - INTERVAL '60 days'`
    );
    
    const overdue90Result = await client.query(
      `SELECT SUM(amount) as amount 
       FROM accounts_payable 
       WHERE status = 'PENDING' AND due_date < CURRENT_DATE - INTERVAL '60 days'`
    );
    
    return {
      current: parseFloat(currentResult.rows[0].amount) || 0,
      overdue30: parseFloat(overdue30Result.rows[0].amount) || 0,
      overdue60: parseFloat(overdue60Result.rows[0].amount) || 0,
      overdue90: parseFloat(overdue90Result.rows[0].amount) || 0
    };
  } finally {
    client.release();
  }
};