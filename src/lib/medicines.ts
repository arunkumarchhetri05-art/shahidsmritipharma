import type { Medicine } from './types';
import { pool } from './db';

export const MEDICINES: Medicine[] = [
  { id: 'med-001', name: 'Paracetamol', nepaliName: 'पारासिटामोल', price: 5, stock: 500, manufacturer: 'ABC Pharma', batch: 'P001', category: 'ANALGESIC', expiryDate: '2025-12-31' },
  { id: 'med-002', name: 'Ibuprofen', nepaliName: 'आइबुप्रोफेन', price: 10, stock: 300, manufacturer: 'XYZ Labs', batch: 'I002', category: 'NSAID', expiryDate: '2026-05-20' },
  { id: 'med-003', name: 'Cetirizine', nepaliName: 'सेटिरिजिन', price: 8, stock: 450, manufacturer: 'MediCare Inc.', batch: 'C003', category: 'ANTIHISTAMINE', expiryDate: '2025-10-15' },
  { id: 'med-004', name: 'Amoxicillin', nepaliName: 'एमोक्सिसिलिन', price: 25, stock: 150, manufacturer: 'Himalayan Drugs', batch: 'A004', category: 'ANTIBIOTIC', expiryDate: '2024-11-30' },
  { id: 'med-005', name: 'Omeprazole', nepaliName: 'ओमेप्राजोल', price: 15, stock: 250, manufacturer: 'Sun Pharma', batch: 'O005', category: 'PPI', expiryDate: '2026-08-01' },
  { id: 'med-006', name: 'Loperamide', nepaliName: 'लोपेरामाइड', price: 12, stock: 180, manufacturer: 'ABC Pharma', batch: 'L006', category: 'ANTIDIARRHEAL', expiryDate: '2025-07-22' },
  { id: 'med-007', name: 'Ranitidine', nepaliName: 'रेनिटिडिन', price: 7, stock: 400, manufacturer: 'LifeGuard Pharma', batch: 'R007', category: 'H2 BLOCKER', expiryDate: '2024-09-10' },
  { id: 'med-008', name: 'Azithromycin', nepaliName: 'एजिथ्रोमाइसिन', price: 50, stock: 100, manufacturer: 'Himalayan Drugs', batch: 'A008', category: 'ANTIBIOTIC', expiryDate: '2026-02-28' },
  { id: 'med-009', name: 'Metformin', nepaliName: 'मेटफर्मिन', price: 20, stock: 220, manufacturer: 'XYZ Labs', batch: 'M009', category: 'ANTIDIABETIC', expiryDate: '2025-11-11' },
  { id: 'med-010', name: 'Amlodipine', nepaliName: 'एम्लोडिपाइन', price: 18, stock: 320, manufacturer: 'MediCare Inc.', batch: 'A010', category: 'CARDIO', expiryDate: '2026-06-19' },
  { id: 'med-011', name: 'Salbutamol Inhaler', nepaliName: 'साल्बुटामोल इन्हेलर', price: 150, stock: 80, manufacturer: 'Sun Pharma', batch: 'S011', category: 'BRONCHODILATOR', expiryDate: '2025-04-12' },
  { id: 'med-012', name: 'Cough Syrup', nepaliName: 'खोकीको औषधि', price: 80, stock: 200, manufacturer: 'LifeGuard Pharma', batch: 'CS012', category: 'COUGH_SUPPRESSANT', expiryDate: '2025-09-01' },
  { id: 'med-013', name: 'Antacid Gel', nepaliName: 'एन्टासिड जेल', price: 60, stock: 150, manufacturer: 'ABC Pharma', batch: 'AG013', category: 'ANTACID', expiryDate: '2024-12-01' },
  { id: 'med-014', name: 'Multivitamin Tablets', nepaliName: 'मल्टिभिटामिन ट्याब्लेट', price: 120, stock: 300, manufacturer: 'XYZ Labs', batch: 'MV014', category: 'VITAMIN', expiryDate: '2026-10-01' },
  { id: 'med-015', name: 'Band-Aid', nepaliName: 'ब्यान्ड-एड', price: 2, stock: 1000, manufacturer: 'MediCare Inc.', batch: 'BA015', category: 'SUPPLIES', expiryDate: '2027-01-01' },
];

// Function to export medicines to CSV format
export async function exportMedicinesToCSV(): Promise<string> {
  const client = await pool.connect();
  try {
    // Set search path to public schema
    await client.query('SET search_path TO public');
    
    // Get all medicines from database
    const result = await client.query(`
      SELECT id, name, nepali_name, price, stock, manufacturer, batch, category, 
             expiry_date, item_code, unit, cost_price, last_purchase_date, 
             min_stock_level, max_stock_level, location, is_serialized
      FROM medicines
      ORDER BY name
    `);
    
    // Convert to CSV format
    const medicines = result.rows;
    
    if (medicines.length === 0) {
      return '';
    }
    
    // Create CSV header
    const headers = Object.keys(medicines[0]).join(',');
    
    // Create CSV rows
    const rows = medicines.map(medicine => 
      Object.values(medicine).map(value => 
        `"${String(value || '').replace(/"/g, '""')}"`
      ).join(',')
    );
    
    // Combine header and rows
    return [headers, ...rows].join('\n');
  } finally {
    client.release();
  }
}