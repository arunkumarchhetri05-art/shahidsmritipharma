import { pool } from '@/lib/db';
import { assertPeriodOpen, PeriodLockOptions } from './fiscal-years';

// Quotation interface
export interface Quotation {
  id: string;
  quotationNumber: string;
  customerId: string;
  customerName: string;
  customerContact: string;
  customerAddress: string;
  date: Date;
  validUntil: Date;
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  notes: string;
  terms: string;
  preparedBy: string;
  approvedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

// Quotation item interface
export interface QuotationItem {
  id: string;
  quotationId: string;
  medicineId: string;
  medicineName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  discount: number;
  tax: number;
  total: number;
}

// Create a new quotation
export async function createQuotation(
  quotation: Omit<Quotation, 'id' | 'createdAt' | 'updatedAt' | 'quotationNumber' | 'approvedBy'> & { 
    quotationNumber?: string; 
    approvedBy?: string; 
    id?: string;
  },
  options?: PeriodLockOptions
): Promise<Quotation> {
  await assertPeriodOpen(quotation.date, {
    action: 'CREATE',
    entityType: 'quotation',
    ...options
  });

  const client = await pool.connect();
  try {
    // Generate sequential quotation number using centralized numbering engine
    const { generateNextDocumentNumber } = await import('./document-numbering');
    const quotationNumber = (quotation as any).quotationNumber || await generateNextDocumentNumber('QUOTATION', 'main', client);
    
    const id = (quotation as any).id || `qt-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const result = await client.query(
      `INSERT INTO quotations (id, quotation_number, customer_id, customer_name, customer_contact, 
                              customer_address, date, valid_until, status, subtotal, discount, 
                              tax, total, notes, terms, prepared_by, approved_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
       RETURNING id, quotation_number as "quotationNumber", customer_id as "customerId", 
                customer_name as "customerName", customer_contact as "customerContact", 
                customer_address as "customerAddress", date, valid_until as "validUntil", 
                status, subtotal, discount, tax, total, notes, terms, 
                prepared_by as "preparedBy", approved_by as "approvedBy",
                created_at as "createdAt", updated_at as "updatedAt"`,
      [
        id,
        quotationNumber,
        quotation.customerId,
        quotation.customerName,
        quotation.customerContact,
        quotation.customerAddress,
        quotation.date,
        quotation.validUntil,
        quotation.status,
        quotation.subtotal,
        quotation.discount,
        quotation.tax,
        quotation.total,
        quotation.notes,
        quotation.terms,
        quotation.preparedBy,
        quotation.approvedBy
      ]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      date: new Date(row.date),
      validUntil: new Date(row.validUntil),
      subtotal: parseFloat(row.subtotal || 0),
      discount: parseFloat(row.discount || 0),
      tax: parseFloat(row.tax || 0),
      total: parseFloat(row.total || 0),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Get quotation by ID
export async function getQuotationById(id: string): Promise<Quotation | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, quotation_number as "quotationNumber", customer_id as "customerId", 
              customer_name as "customerName", customer_contact as "customerContact", 
              customer_address as "customerAddress", date, valid_until as "validUntil", 
              status, subtotal, discount, tax, total, notes, terms, 
              prepared_by as "preparedBy", approved_by as "approvedBy",
              created_at as "createdAt", updated_at as "updatedAt"
       FROM quotations 
       WHERE id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      date: new Date(row.date),
      validUntil: new Date(row.validUntil),
      subtotal: parseFloat(row.subtotal || 0),
      discount: parseFloat(row.discount || 0),
      tax: parseFloat(row.tax || 0),
      total: parseFloat(row.total || 0),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Get all quotations
export async function getAllQuotations(): Promise<Quotation[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, quotation_number as "quotationNumber", customer_id as "customerId", 
              customer_name as "customerName", customer_contact as "customerContact", 
              customer_address as "customerAddress", date, valid_until as "validUntil", 
              status, subtotal, discount, tax, total, notes, terms, 
              prepared_by as "preparedBy", approved_by as "approvedBy",
              created_at as "createdAt", updated_at as "updatedAt"
       FROM quotations 
       ORDER BY created_at DESC`
    );
    
    return result.rows.map(row => ({
      ...row,
      date: new Date(row.date),
      validUntil: new Date(row.validUntil),
      subtotal: parseFloat(row.subtotal || 0),
      discount: parseFloat(row.discount || 0),
      tax: parseFloat(row.tax || 0),
      total: parseFloat(row.total || 0),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    }));
  } finally {
    client.release();
  }
}

// Update quotation
export async function updateQuotation(
  id: string, 
  quotation: Partial<Omit<Quotation, 'id' | 'createdAt' | 'updatedAt'>>,
  options?: PeriodLockOptions
): Promise<Quotation | null> {
  const client = await pool.connect();
  try {
    const existingRes = await client.query('SELECT date FROM quotations WHERE id = $1', [id]);
    if (existingRes.rows.length > 0) {
      await assertPeriodOpen(existingRes.rows[0].date, {
        action: 'UPDATE',
        entityType: 'quotation',
        entityId: id,
        ...options
      });
    }
    if (quotation.date) {
      await assertPeriodOpen(quotation.date, {
        action: 'UPDATE',
        entityType: 'quotation',
        entityId: id,
        ...options
      });
    }

    const result = await client.query(
      `UPDATE quotations 
       SET quotation_number = COALESCE($1, quotation_number),
           customer_id = COALESCE($2, customer_id),
           customer_name = COALESCE($3, customer_name),
           customer_contact = COALESCE($4, customer_contact),
           customer_address = COALESCE($5, customer_address),
           date = COALESCE($6, date),
           valid_until = COALESCE($7, valid_until),
           status = COALESCE($8, status),
           subtotal = COALESCE($9, subtotal),
           discount = COALESCE($10, discount),
           tax = COALESCE($11, tax),
           total = COALESCE($12, total),
           notes = COALESCE($13, notes),
           terms = COALESCE($14, terms),
           prepared_by = COALESCE($15, prepared_by),
           approved_by = COALESCE($16, approved_by),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $17
       RETURNING id, quotation_number as "quotationNumber", customer_id as "customerId", 
                customer_name as "customerName", customer_contact as "customerContact", 
                customer_address as "customerAddress", date, valid_until as "validUntil", 
                status, subtotal, discount, tax, total, notes, terms, 
                prepared_by as "preparedBy", approved_by as "approvedBy",
                created_at as "createdAt", updated_at as "updatedAt"`,
      [
        quotation.quotationNumber,
        quotation.customerId,
        quotation.customerName,
        quotation.customerContact,
        quotation.customerAddress,
        quotation.date,
        quotation.validUntil,
        quotation.status,
        quotation.subtotal,
        quotation.discount,
        quotation.tax,
        quotation.total,
        quotation.notes,
        quotation.terms,
        quotation.preparedBy,
        quotation.approvedBy,
        id
      ]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      date: row.date ? new Date(row.date) : new Date(),
      validUntil: row.validUntil ? new Date(row.validUntil) : new Date(),
      subtotal: parseFloat(row.subtotal || 0),
      discount: parseFloat(row.discount || 0),
      tax: parseFloat(row.tax || 0),
      total: parseFloat(row.total || 0),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Add item to quotation
export async function addQuotationItem(item: Omit<QuotationItem, 'id'>): Promise<QuotationItem> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `INSERT INTO quotation_items (quotation_id, medicine_id, medicine_name, quantity, 
                                   unit, unit_price, discount, tax, total)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, quotation_id as "quotationId", medicine_id as "medicineId", 
                medicine_name as "medicineName", quantity, unit, 
                unit_price as "unitPrice", discount, tax, total`,
      [
        item.quotationId,
        item.medicineId,
        item.medicineName,
        item.quantity,
        item.unit,
        item.unitPrice,
        item.discount,
        item.tax,
        item.total
      ]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      unitPrice: parseFloat(row.unitPrice || 0),
      discount: parseFloat(row.discount || 0),
      tax: parseFloat(row.tax || 0),
      total: parseFloat(row.total || 0)
    };
  } finally {
    client.release();
  }
}

// Get quotation items
export async function getQuotationItems(quotationId: string): Promise<QuotationItem[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, quotation_id as "quotationId", medicine_id as "medicineId", 
              medicine_name as "medicineName", quantity, unit, 
              unit_price as "unitPrice", discount, tax, total
       FROM quotation_items 
       WHERE quotation_id = $1
       ORDER BY id`,
      [quotationId]
    );
    
    return result.rows.map(row => ({
      ...row,
      unitPrice: parseFloat(row.unitPrice || 0),
      discount: parseFloat(row.discount || 0),
      tax: parseFloat(row.tax || 0),
      total: parseFloat(row.total || 0)
    }));
  } finally {
    client.release();
  }
}

// Delete quotation items
export async function deleteQuotationItems(quotationId: string): Promise<boolean> {
  const client = await pool.connect();
  try {
    await client.query('DELETE FROM quotation_items WHERE quotation_id = $1', [quotationId]);
    return true;
  } catch (error) {
    console.error('Error deleting quotation items:', error);
    return false;
  } finally {
    client.release();
  }
}

// Convert quotation to sales order
export async function convertQuotationToSalesOrder(quotationId: string): Promise<boolean> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // Update quotation status to accepted
    await client.query(
      `UPDATE quotations 
       SET status = 'accepted', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [quotationId]
    );
    
    // In a real implementation, you would create a sales order here
    // For now, we'll just update the status
    
    await client.query('COMMIT');
    return true;
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error converting quotation to sales order:', error);
    return false;
  } finally {
    client.release();
  }
}

// Delete quotation with period lock guard
export async function deleteQuotation(id: string, options?: PeriodLockOptions): Promise<boolean> {
  const client = await pool.connect();
  try {
    const existingRes = await client.query('SELECT date FROM quotations WHERE id = $1', [id]);
    if (existingRes.rows.length > 0) {
      await assertPeriodOpen(existingRes.rows[0].date, {
        action: 'DELETE',
        entityType: 'quotation',
        entityId: id,
        ...options
      });
    }

    await client.query('BEGIN');
    await client.query('DELETE FROM quotation_items WHERE quotation_id = $1', [id]);
    const res = await client.query('DELETE FROM quotations WHERE id = $1', [id]);
    await client.query('COMMIT');
    return (res.rowCount || 0) > 0;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}