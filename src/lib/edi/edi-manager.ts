import { pool } from '@/lib/db';
import { 
  parseEDI850, 
  generateEDI850, 
  parseEDI810, 
  generateEDI810,
  EDI850PurchaseOrder,
  EDI810Invoice
} from './edi-parser';

export interface EDITransaction {
  id: string;
  type: '850' | '810' | '820' | '856';
  direction: 'inbound' | 'outbound';
  status: 'pending' | 'processed' | 'error';
  content: string;
  parsedData: any;
  error?: string;
  createdAt: Date;
  processedAt?: Date;
}

// Get all EDI transactions
export async function getEDITransactions(): Promise<EDITransaction[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, type, direction, status, content, parsed_data as "parsedData", 
              error, created_at as "createdAt", processed_at as "processedAt"
       FROM edi_transactions 
       ORDER BY created_at DESC`
    );
    return result.rows.map(row => ({
      ...row,
      createdAt: new Date(row.createdAt),
      processedAt: row.processedAt ? new Date(row.processedAt) : undefined
    }));
  } finally {
    client.release();
  }
}

// Get EDI transaction by ID
export async function getEDITransactionById(id: string): Promise<EDITransaction | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, type, direction, status, content, parsed_data as "parsedData", 
              error, created_at as "createdAt", processed_at as "processedAt"
       FROM edi_transactions 
       WHERE id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      createdAt: new Date(row.createdAt),
      processedAt: row.processedAt ? new Date(row.processedAt) : undefined
    };
  } finally {
    client.release();
  }
}

// Create a new EDI transaction
export async function createEDITransaction(transaction: Omit<EDITransaction, 'id' | 'createdAt' | 'processedAt'>): Promise<EDITransaction> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `INSERT INTO edi_transactions (type, direction, status, content, parsed_data, error)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, type, direction, status, content, parsed_data as "parsedData", 
                error, created_at as "createdAt", processed_at as "processedAt"`,
      [
        transaction.type,
        transaction.direction,
        transaction.status,
        transaction.content,
        JSON.stringify(transaction.parsedData),
        transaction.error || null
      ]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      createdAt: new Date(row.createdAt),
      processedAt: row.processedAt ? new Date(row.processedAt) : undefined
    };
  } finally {
    client.release();
  }
}

// Update EDI transaction status
export async function updateEDITransactionStatus(id: string, status: 'processed' | 'error', error?: string): Promise<EDITransaction | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE edi_transactions 
       SET status = $1, error = $2, processed_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING id, type, direction, status, content, parsed_data as "parsedData", 
                error, created_at as "createdAt", processed_at as "processedAt"`,
      [status, error || null, id]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      createdAt: new Date(row.createdAt),
      processedAt: row.processedAt ? new Date(row.processedAt) : undefined
    };
  } finally {
    client.release();
  }
}

// Process incoming EDI 850 Purchase Order
export async function processEDI850(content: string): Promise<{ success: boolean; error?: string; purchaseOrderId?: string }> {
  try {
    // Parse the EDI content
    const poData = parseEDI850(content);
    
    // Create EDI transaction record
    const transaction = await createEDITransaction({
      type: '850',
      direction: 'inbound',
      status: 'pending',
      content,
      parsedData: poData
    });
    
    // Here you would integrate with your purchase order system
    // For now, we'll just mark it as processed
    await updateEDITransactionStatus(transaction.id, 'processed');
    
    return { 
      success: true, 
      purchaseOrderId: poData.orderId 
    };
  } catch (error) {
    // Create error transaction record
    await createEDITransaction({
      type: '850',
      direction: 'inbound',
      status: 'error',
      content,
      parsedData: null,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

// Process incoming EDI 810 Invoice
export async function processEDI810(content: string): Promise<{ success: boolean; error?: string; invoiceId?: string }> {
  try {
    // Parse the EDI content
    const invoiceData = parseEDI810(content);
    
    // Create EDI transaction record
    const transaction = await createEDITransaction({
      type: '810',
      direction: 'inbound',
      status: 'pending',
      content,
      parsedData: invoiceData
    });
    
    // Here you would integrate with your invoice system
    // For now, we'll just mark it as processed
    await updateEDITransactionStatus(transaction.id, 'processed');
    
    return { 
      success: true, 
      invoiceId: invoiceData.invoiceId 
    };
  } catch (error) {
    // Create error transaction record
    await createEDITransaction({
      type: '810',
      direction: 'inbound',
      status: 'error',
      content,
      parsedData: null,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

// Generate EDI 850 Purchase Order
export async function generatePurchaseOrderEDI(poData: EDI850PurchaseOrder): Promise<{ success: boolean; ediContent?: string; error?: string }> {
  try {
    // Generate EDI content
    const ediContent = generateEDI850(poData);
    
    // Create EDI transaction record
    await createEDITransaction({
      type: '850',
      direction: 'outbound',
      status: 'processed',
      content: ediContent,
      parsedData: poData
    });
    
    return { 
      success: true, 
      ediContent 
    };
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

// Generate EDI 810 Invoice
export async function generateInvoiceEDI(invoiceData: EDI810Invoice): Promise<{ success: boolean; ediContent?: string; error?: string }> {
  try {
    // Generate EDI content
    const ediContent = generateEDI810(invoiceData);
    
    // Create EDI transaction record
    await createEDITransaction({
      type: '810',
      direction: 'outbound',
      status: 'processed',
      content: ediContent,
      parsedData: invoiceData
    });
    
    return { 
      success: true, 
      ediContent 
    };
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}