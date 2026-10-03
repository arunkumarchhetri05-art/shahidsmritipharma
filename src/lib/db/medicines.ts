// This file should only be imported in API routes (server-side)
// Do not import this file in client components

import { pool } from '../db';
import type { Medicine } from '@/lib/types';
import { getAlertSettings } from './alerts';
import { recordPriceChange } from './price-history';
import { createItem, updateItem } from './items';
import { recordInventoryMovement } from './inventory-engine';

export const getAllMedicines = async (): Promise<Medicine[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, nepali_name as "nepaliName", price, stock, manufacturer, batch, category, 
        expiry_date as "expiryDate", item_code as "itemCode", unit, cost_price as "costPrice", 
        last_purchase_date as "lastPurchaseDate", min_stock_level as "minStockLevel", 
        max_stock_level as "maxStockLevel", location, generic_name as "genericName", brand, 
        requires_prescription as "requiresPrescription", is_controlled as "isControlled", 
        mrp, wholesale_price as "wholesalePrice", tax_category_id as "taxCategoryId",
        barcode, pricing_method as "pricingMethod", default_markup_percent as "defaultMarkupPercent",
        last_purchase_cost as "lastPurchaseCost", is_active as "isActive"
       FROM medicines`
    );
    return result.rows;
  } finally {
    client.release();
  }
};

export const getMedicineById = async (id: string): Promise<Medicine | null> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, nepali_name as "nepaliName", price, stock, manufacturer, batch, category, 
        expiry_date as "expiryDate", item_code as "itemCode", unit, cost_price as "costPrice", 
        last_purchase_date as "lastPurchaseDate", min_stock_level as "minStockLevel", 
        max_stock_level as "maxStockLevel", location, generic_name as "genericName", brand, 
        requires_prescription as "requiresPrescription", is_controlled as "isControlled", 
        mrp, wholesale_price as "wholesalePrice", tax_category_id as "taxCategoryId",
        barcode, pricing_method as "pricingMethod", default_markup_percent as "defaultMarkupPercent",
        last_purchase_cost as "lastPurchaseCost", is_active as "isActive"
       FROM medicines WHERE id = $1`,
      [id]
    );
    return result.rows.length > 0 ? result.rows[0] : null;
  } finally {
    client.release();
  }
};

export const createMedicine = async (medicine: Omit<Medicine, 'id'> & { id?: string }): Promise<Medicine> => {
  const created = await createItem({
    ...medicine,
    id: medicine.id,
  } as any);
  return created as unknown as Medicine;
};

export const updateMedicine = async (medicine: Medicine): Promise<Medicine> => {
  const updated = await updateItem(medicine.id, medicine as any);
  if (!updated) {
    throw new Error(`Medicine with id ${medicine.id} not found`);
  }
  return updated as unknown as Medicine;
};

export const deleteMedicine = async (id: string): Promise<boolean> => {
  const client = await pool.connect();
  try {
    const result = await client.query('DELETE FROM medicines WHERE id = $1', [id]);
    return (result.rowCount || 0) > 0;
  } finally {
    client.release();
  }
};

export const updateStock = async (
  medicineId: string, 
  newStock: number,
  reason?: string,
  userId?: string
): Promise<boolean> => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const itemRes = await client.query(
      'SELECT id, name, stock FROM items WHERE id = $1 FOR UPDATE',
      [medicineId]
    );
    if (itemRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return false;
    }
    const currentStock = Number(itemRes.rows[0].stock) || 0;
    const diff = newStock - currentStock;
    if (diff === 0) {
      await client.query('COMMIT');
      return true;
    }

    await recordInventoryMovement(
      {
        itemId: medicineId,
        movementType: 'STOCK_ADJUSTMENT',
        quantity: diff,
        referenceType: 'ADJUSTMENT',
        referenceId: `ADJ-${Date.now()}`,
        notes: reason || 'Manual stock adjustment',
        userId: userId || 'SYSTEM',
        performedBy: userId || 'SYSTEM',
      },
      client
    );

    await client.query('COMMIT');
    return true;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Get medicines with low stock (falls back to global threshold if min_stock_level is not set or 0)
export const getLowStockMedicines = async (threshold?: number): Promise<Medicine[]> => {
  const effectiveThreshold = threshold !== undefined 
    ? threshold 
    : (await getAlertSettings()).globalLowStockThreshold;

  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, nepali_name as "nepaliName", price, stock, manufacturer, batch, category, expiry_date as "expiryDate", item_code as "itemCode", unit, cost_price as "costPrice", last_purchase_date as "lastPurchaseDate", min_stock_level as "minStockLevel", max_stock_level as "maxStockLevel", location
       FROM medicines 
       WHERE stock < COALESCE(NULLIF(min_stock_level, 0), $1)
       ORDER BY stock ASC`,
      [effectiveThreshold]
    );
    return result.rows;
  } finally {
    client.release();
  }
};

// Get medicines expiring within a certain number of days (falls back to global expiryAlertLeadDays)
export const getExpiringMedicines = async (days?: number): Promise<Medicine[]> => {
  const effectiveDays = days !== undefined 
    ? days 
    : (await getAlertSettings()).expiryAlertLeadDays;

  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, nepali_name as "nepaliName", price, stock, manufacturer, batch, category, expiry_date as "expiryDate", item_code as "itemCode", unit 
       FROM medicines 
       WHERE expiry_date IS NOT NULL 
       AND expiry_date <= CURRENT_DATE + ($1 || ' days')::INTERVAL
       ORDER BY expiry_date ASC`,
      [effectiveDays]
    );
    return result.rows;
  } finally {
    client.release();
  }
};

// Initialize sample medicines if the table is empty (local development only)
export const initializeSampleMedicines = async () => {
  if (process.env.NODE_ENV !== 'development') {
    console.log('Skipping sample medicines: Not in development mode.');
    return;
  }

  const client = await pool.connect();
  try {
    // Check if medicines table is empty
    const countResult = await client.query('SELECT COUNT(*) as count FROM medicines');
    const count = parseInt(countResult.rows[0].count);

    if (count > 0) {
      console.log('Medicines table already has data. Skipping initialization.');
      return;
    }

    console.log('Initializing sample medicines in development...');

    const sampleMedicines = [
      { id: 'med-001', name: 'Honey (S)', nepaliName: 'शहद (S)', price: 200, stock: 4, manufacturer: 'ABC Pharma', batch: 'H001', category: 'NUTRITIONAL', expiryDate: '2025-12-31', unit: 'bottle', costPrice: 150, minStockLevel: 10, maxStockLevel: 100 },
      { id: 'med-002', name: 'Ginger Shampoo', nepaliName: 'अदुवा शैम्पू', price: 120, stock: 13, manufacturer: 'XYZ Ltd', batch: 'GS001', category: 'COSMETIC', expiryDate: '2025-06-30', unit: 'bottle', costPrice: 80, minStockLevel: 20, maxStockLevel: 150 },
      { id: 'med-003', name: 'Anti Dandruff', nepaliName: 'एन्टि ड्यान्ड्रफ', price: 130, stock: 1, manufacturer: 'PQR Corp', batch: 'AD001', category: 'COSMETIC', expiryDate: '2024-12-31', unit: 'bottle', costPrice: 90, minStockLevel: 15, maxStockLevel: 100 },
      { id: 'med-004', name: 'Dermafex', nepaliName: 'डर्माफेक्स', price: 150, stock: 1, manufacturer: 'LMN Pharma', batch: 'DF001', category: 'SKIN_CARE', expiryDate: '2025-03-31', unit: 'tube', costPrice: 100, minStockLevel: 10, maxStockLevel: 50 },
      { id: 'med-005', name: 'Chiuree Neem Soap', nepaliName: 'चिउरी नीम साबुन', price: 45, stock: 1, manufacturer: 'DEF Ltd', batch: 'CNS001', category: 'COSMETIC', expiryDate: '2025-09-30', unit: 'piece', costPrice: 30, minStockLevel: 30, maxStockLevel: 200 },
      { id: 'med-006', name: 'Papaya Soap', nepaliName: 'पपैया साबुन', price: 50, stock: 3, manufacturer: 'GHI Corp', batch: 'PS001', category: 'COSMETIC', expiryDate: '2025-12-31', unit: 'piece', costPrice: 35, minStockLevel: 25, maxStockLevel: 150 },
      { id: 'med-007', name: 'Herbal Toothpaste', nepaliName: 'जडीबुटी टुथपेस्ट', price: 60, stock: 9, manufacturer: 'JKL Pharma', batch: 'HT001', category: 'ORAL_CARE', expiryDate: '2025-06-30', unit: 'tube', costPrice: 40, minStockLevel: 20, maxStockLevel: 100 },
      { id: 'med-008', name: 'Revital', nepaliName: 'रिवाइटल', price: 250, stock: 1, manufacturer: 'MNO Ltd', batch: 'R001', category: 'NUTRITIONAL', expiryDate: '2025-12-31', unit: 'bottle', costPrice: 180, minStockLevel: 10, maxStockLevel: 50 },
      { id: 'med-009', name: 'Dermicare', nepaliName: 'डर्मिकेयर', price: 140, stock: 1, manufacturer: 'PQR Corp', batch: 'DC001', category: 'SKIN_CARE', expiryDate: '2025-03-31', unit: 'tube', costPrice: 100, minStockLevel: 10, maxStockLevel: 50 },
      { id: 'med-010', name: 'Shankha Pushpi', nepaliName: 'शंखपुष्पी', price: 160, stock: 2, manufacturer: 'STU Pharma', batch: 'SP001', category: 'NUTRITIONAL', expiryDate: '2025-09-30', unit: 'packet', costPrice: 120, minStockLevel: 15, maxStockLevel: 75 },
      { id: 'med-011', name: 'Laxoherb', nepaliName: 'ल्याक्सोहर्ब', price: 220, stock: 26, manufacturer: 'VWX Ltd', batch: 'LH001', category: 'DIGESTIVE', expiryDate: '2025-12-31', unit: 'bottle', costPrice: 160, minStockLevel: 20, maxStockLevel: 100 },
      { id: 'med-012', name: 'Cough Syrup', nepaliName: 'खोकीको औषधि', price: 80, stock: 200, manufacturer: 'LifeGuard Pharma', batch: 'CS012', category: 'COUGH_SUPPRESSANT', expiryDate: '2025-09-01', unit: 'bottle', costPrice: 50, minStockLevel: 50, maxStockLevel: 300 },
      { id: 'med-013', name: 'Antacid Gel', nepaliName: 'एन्टासिड जेल', price: 60, stock: 150, manufacturer: 'ABC Pharma', batch: 'AG013', category: 'ANTACID', expiryDate: '2024-12-01', unit: 'tube', costPrice: 40, minStockLevel: 40, maxStockLevel: 200 },
      { id: 'med-014', name: 'Multivitamin Tablets', nepaliName: 'मल्टिभिटामिन ट्याब्लेट', price: 120, stock: 300, manufacturer: 'XYZ Labs', batch: 'MV014', category: 'VITAMIN', expiryDate: '2026-10-01', unit: 'strip', costPrice: 80, minStockLevel: 100, maxStockLevel: 500 },
      { id: 'med-015', name: 'Band-Aid', nepaliName: 'ब्यान्ड-एड', price: 2, stock: 1000, manufacturer: 'MediCare Inc.', batch: 'BA015', category: 'SUPPLIES', expiryDate: '2027-01-01', unit: 'piece', costPrice: 1, minStockLevel: 200, maxStockLevel: 2000 },
    ];

    for (const medicine of sampleMedicines) {
      await createMedicine(medicine);
    }
    console.log('Sample medicines initialized');
  } finally {
    client.release();
  }
};