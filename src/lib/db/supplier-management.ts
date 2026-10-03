import { pool } from '@/lib/db';
import { assertPeriodOpen, PeriodLockOptions } from './fiscal-years';

// Extended supplier interface with additional fields
export interface Supplier {
  id: string;
  name: string;
  pan: string;
  contact: string;
  address: string;
  email: string;
  phone: string;
  website: string;
  paymentTerms: string; // e.g., "Net 30", "Cash on Delivery"
  creditLimit: number;
  currentBalance: number;
  rating: number; // 1-5 scale
  category: string; // e.g., "Local", "International", "Preferred"
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Purchase requisition interface
export interface PurchaseRequisition {
  id: string;
  requisitionNumber: string;
  requestedBy: string;
  department: string;
  status: 'pending' | 'approved' | 'rejected' | 'ordered';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  requiredByDate: Date;
  notes: string;
  approvedBy?: string;
  approvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// Purchase requisition item interface
export interface PurchaseRequisitionItem {
  id: string;
  requisitionId: string;
  medicineId: string;
  medicineName: string;
  quantity: number;
  unit: string;
  estimatedPrice: number;
  purpose: string;
}

// Get all suppliers with extended information
export async function getAllSuppliersExtended(): Promise<Supplier[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, pan, contact, address, email, phone, website, 
              payment_terms as "paymentTerms", credit_limit as "creditLimit", 
              current_balance as "currentBalance", rating, category, 
              is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"
       FROM suppliers 
       ORDER BY name`
    );
    
    return result.rows.map(row => ({
      ...row,
      creditLimit: parseFloat(row.creditLimit || 0),
      currentBalance: parseFloat(row.currentBalance || 0),
      rating: parseFloat(row.rating || 0),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    }));
  } finally {
    client.release();
  }
}

// Get supplier by ID with extended information
export async function getSupplierByIdExtended(id: string): Promise<Supplier | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, pan, contact, address, email, phone, website, 
              payment_terms as "paymentTerms", credit_limit as "creditLimit", 
              current_balance as "currentBalance", rating, category, 
              is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"
       FROM suppliers 
       WHERE id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      creditLimit: parseFloat(row.creditLimit || 0),
      currentBalance: parseFloat(row.currentBalance || 0),
      rating: parseFloat(row.rating || 0),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Create a new supplier with extended information
export async function createSupplierExtended(supplier: Omit<Supplier, 'id' | 'createdAt' | 'updatedAt'>): Promise<Supplier> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `INSERT INTO suppliers (name, pan, contact, address, email, phone, website, 
                             payment_terms, credit_limit, current_balance, rating, category, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING id, name, pan, contact, address, email, phone, website, 
                payment_terms as "paymentTerms", credit_limit as "creditLimit", 
                current_balance as "currentBalance", rating, category, 
                is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"`,
      [
        supplier.name,
        supplier.pan,
        supplier.contact,
        supplier.address,
        supplier.email,
        supplier.phone,
        supplier.website,
        supplier.paymentTerms,
        supplier.creditLimit,
        supplier.currentBalance,
        supplier.rating,
        supplier.category,
        supplier.isActive
      ]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      creditLimit: parseFloat(row.creditLimit || 0),
      currentBalance: parseFloat(row.currentBalance || 0),
      rating: parseFloat(row.rating || 0),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Update supplier with extended information
export async function updateSupplierExtended(id: string, supplier: Partial<Omit<Supplier, 'id' | 'createdAt' | 'updatedAt'>>): Promise<Supplier | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE suppliers 
       SET name = COALESCE($1, name),
           pan = COALESCE($2, pan),
           contact = COALESCE($3, contact),
           address = COALESCE($4, address),
           email = COALESCE($5, email),
           phone = COALESCE($6, phone),
           website = COALESCE($7, website),
           payment_terms = COALESCE($8, payment_terms),
           credit_limit = COALESCE($9, credit_limit),
           current_balance = COALESCE($10, current_balance),
           rating = COALESCE($11, rating),
           category = COALESCE($12, category),
           is_active = COALESCE($13, is_active),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $14
       RETURNING id, name, pan, contact, address, email, phone, website, 
                payment_terms as "paymentTerms", credit_limit as "creditLimit", 
                current_balance as "currentBalance", rating, category, 
                is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"`,
      [
        supplier.name,
        supplier.pan,
        supplier.contact,
        supplier.address,
        supplier.email,
        supplier.phone,
        supplier.website,
        supplier.paymentTerms,
        supplier.creditLimit,
        supplier.currentBalance,
        supplier.rating,
        supplier.category,
        supplier.isActive,
        id
      ]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      creditLimit: parseFloat(row.creditLimit || 0),
      currentBalance: parseFloat(row.currentBalance || 0),
      rating: parseFloat(row.rating || 0),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Get all purchase requisitions
export async function getAllPurchaseRequisitions(): Promise<PurchaseRequisition[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, requisition_number as "requisitionNumber", requested_by as "requestedBy", 
              department, status, priority, required_by_date as "requiredByDate", notes, 
              approved_by as "approvedBy", approved_at as "approvedAt", 
              created_at as "createdAt", updated_at as "updatedAt"
       FROM purchase_requisitions 
       ORDER BY created_at DESC`
    );
    
    return result.rows.map(row => ({
      ...row,
      requiredByDate: row.requiredByDate ? new Date(row.requiredByDate) : new Date(),
      approvedAt: row.approvedAt ? new Date(row.approvedAt) : undefined,
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    }));
  } finally {
    client.release();
  }
}

// Get purchase requisition by ID
export async function getPurchaseRequisitionById(id: string): Promise<PurchaseRequisition | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, requisition_number as "requisitionNumber", requested_by as "requestedBy", 
              department, status, priority, required_by_date as "requiredByDate", notes, 
              approved_by as "approvedBy", approved_at as "approvedAt", 
              created_at as "createdAt", updated_at as "updatedAt"
       FROM purchase_requisitions 
       WHERE id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      requiredByDate: row.requiredByDate ? new Date(row.requiredByDate) : new Date(),
      approvedAt: row.approvedAt ? new Date(row.approvedAt) : undefined,
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Create a new purchase requisition
export async function createPurchaseRequisition(
  requisition: Omit<PurchaseRequisition, 'id' | 'createdAt' | 'updatedAt'>,
  options?: PeriodLockOptions
): Promise<PurchaseRequisition> {
  await assertPeriodOpen(requisition.requiredByDate || new Date(), {
    action: 'CREATE',
    entityType: 'purchase_requisition',
    ...options
  });

  const client = await pool.connect();
  try {
    // Generate sequential requisition number using centralized numbering engine
    const { generateNextDocumentNumber } = await import('./document-numbering');
    const requisitionNumber = (requisition as any).requisitionNumber || await generateNextDocumentNumber('PURCHASE_REQUISITION', 'main', client);
    
    const id = (requisition as any).id || `req-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const result = await client.query(
      `INSERT INTO purchase_requisitions (id, requisition_number, requested_by, department, status, priority, 
                                        required_by_date, notes, approved_by, approved_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, requisition_number as "requisitionNumber", requested_by as "requestedBy", 
                department, status, priority, required_by_date as "requiredByDate", notes, 
                approved_by as "approvedBy", approved_at as "approvedAt", 
                created_at as "createdAt", updated_at as "updatedAt"`,
      [
        id,
        requisitionNumber,
        requisition.requestedBy,
        requisition.department,
        requisition.status,
        requisition.priority,
        requisition.requiredByDate,
        requisition.notes,
        requisition.approvedBy,
        requisition.approvedAt
      ]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      requiredByDate: row.requiredByDate ? new Date(row.requiredByDate) : new Date(),
      approvedAt: row.approvedAt ? new Date(row.approvedAt) : undefined,
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Update purchase requisition
export async function updatePurchaseRequisition(
  id: string, 
  requisition: Partial<Omit<PurchaseRequisition, 'id' | 'createdAt' | 'updatedAt'>>,
  options?: PeriodLockOptions
): Promise<PurchaseRequisition | null> {
  const client = await pool.connect();
  try {
    const existingRes = await client.query('SELECT required_by_date FROM purchase_requisitions WHERE id = $1', [id]);
    if (existingRes.rows.length > 0) {
      await assertPeriodOpen(existingRes.rows[0].required_by_date, {
        action: 'UPDATE',
        entityType: 'purchase_requisition',
        entityId: id,
        ...options
      });
    }
    if (requisition.requiredByDate) {
      await assertPeriodOpen(requisition.requiredByDate, {
        action: 'UPDATE',
        entityType: 'purchase_requisition',
        entityId: id,
        ...options
      });
    }

    const result = await client.query(
      `UPDATE purchase_requisitions 
       SET requisition_number = COALESCE($1, requisition_number),
           requested_by = COALESCE($2, requested_by),
           department = COALESCE($3, department),
           status = COALESCE($4, status),
           priority = COALESCE($5, priority),
           required_by_date = COALESCE($6, required_by_date),
           notes = COALESCE($7, notes),
           approved_by = COALESCE($8, approved_by),
           approved_at = COALESCE($9, approved_at),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $10
       RETURNING id, requisition_number as "requisitionNumber", requested_by as "requestedBy", 
                department, status, priority, required_by_date as "requiredByDate", notes, 
                approved_by as "approvedBy", approved_at as "approvedAt", 
                created_at as "createdAt", updated_at as "updatedAt"`,
      [
        requisition.requisitionNumber,
        requisition.requestedBy,
        requisition.department,
        requisition.status,
        requisition.priority,
        requisition.requiredByDate,
        requisition.notes,
        requisition.approvedBy,
        requisition.approvedAt,
        id
      ]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      requiredByDate: row.requiredByDate ? new Date(row.requiredByDate) : new Date(),
      approvedAt: row.approvedAt ? new Date(row.approvedAt) : undefined,
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Delete purchase requisition with period lock guard
export async function deletePurchaseRequisition(id: string, options?: PeriodLockOptions): Promise<boolean> {
  const client = await pool.connect();
  try {
    const existingRes = await client.query('SELECT required_by_date FROM purchase_requisitions WHERE id = $1', [id]);
    if (existingRes.rows.length > 0) {
      await assertPeriodOpen(existingRes.rows[0].required_by_date, {
        action: 'DELETE',
        entityType: 'purchase_requisition',
        entityId: id,
        ...options
      });
    }

    await client.query('BEGIN');
    await client.query('DELETE FROM purchase_requisition_items WHERE requisition_id = $1', [id]);
    const res = await client.query('DELETE FROM purchase_requisitions WHERE id = $1', [id]);
    await client.query('COMMIT');
    return (res.rowCount || 0) > 0;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// Get purchase requisition items
export async function getPurchaseRequisitionItems(requisitionId: string): Promise<PurchaseRequisitionItem[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, requisition_id as "requisitionId", medicine_id as "medicineId", 
              medicine_name as "medicineName", quantity, unit, estimated_price as "estimatedPrice", purpose
       FROM purchase_requisition_items 
       WHERE requisition_id = $1
       ORDER BY id`,
      [requisitionId]
    );
    
    return result.rows.map(row => ({
      ...row,
      estimatedPrice: parseFloat(row.estimatedPrice || 0)
    }));
  } finally {
    client.release();
  }
}

// Add item to purchase requisition
export async function addPurchaseRequisitionItem(item: Omit<PurchaseRequisitionItem, 'id'>): Promise<PurchaseRequisitionItem> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `INSERT INTO purchase_requisition_items (requisition_id, medicine_id, medicine_name, quantity, unit, estimated_price, purpose)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, requisition_id as "requisitionId", medicine_id as "medicineId", 
                medicine_name as "medicineName", quantity, unit, estimated_price as "estimatedPrice", purpose`,
      [
        item.requisitionId,
        item.medicineId,
        item.medicineName,
        item.quantity,
        item.unit,
        item.estimatedPrice,
        item.purpose
      ]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      estimatedPrice: parseFloat(row.estimatedPrice || 0)
    };
  } finally {
    client.release();
  }
}

// Get supplier performance metrics
export async function getSupplierPerformance(supplierId: string): Promise<{
  totalOrders: number;
  totalSpent: number;
  onTimeDeliveryRate: number;
  qualityRating: number;
}> {
  const client = await pool.connect();
  try {
    // Get total orders and spent
    const orderResult = await client.query(
      `SELECT COUNT(*) as total_orders, SUM(total) as total_spent
       FROM purchase_orders 
       WHERE supplier_id = $1`,
      [supplierId]
    );
    
    // Get on-time delivery rate (simplified calculation)
    const deliveryResult = await client.query(
      `SELECT 
         COUNT(CASE WHEN po.date <= po.expected_delivery_date THEN 1 END) as on_time,
         COUNT(*) as total
       FROM purchase_orders po
       WHERE po.supplier_id = $1 AND po.expected_delivery_date IS NOT NULL`,
      [supplierId]
    );
    
    const totalOrders = parseInt(orderResult.rows[0].total_orders || 0);
    const totalSpent = parseFloat(orderResult.rows[0].total_spent || 0);
    const onTime = parseInt(deliveryResult.rows[0].on_time || 0);
    const totalDeliveries = parseInt(deliveryResult.rows[0].total || 0);
    const onTimeDeliveryRate = totalDeliveries > 0 ? (onTime / totalDeliveries) * 100 : 0;
    
    return {
      totalOrders,
      totalSpent,
      onTimeDeliveryRate,
      qualityRating: 0 // This would require more complex quality tracking
    };
  } finally {
    client.release();
  }
}