import { pool } from '@/lib/db';
import { Medicine } from '@/lib/types';
import { getAlertSettings } from '@/lib/db/alerts';

// Get medicines that are below their minimum stock level (reorder points)
// Uses item's explicit min_stock_level if > 0, otherwise falls back to alert_settings.global_low_stock_threshold
export async function getLowStockItems(): Promise<(Medicine & { shortage: number })[]> {
  const alertSettings = await getAlertSettings();
  const defaultThreshold = alertSettings.globalLowStockThreshold;

  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, nepali_name, price, stock, manufacturer, batch, category, 
              expiry_date, item_code, unit, cost_price, last_purchase_date, 
              min_stock_level, max_stock_level, location, is_serialized,
              (COALESCE(NULLIF(min_stock_level, 0), $1) - stock) as shortage
       FROM medicines 
       WHERE stock < COALESCE(NULLIF(min_stock_level, 0), $1) 
       ORDER BY shortage DESC`,
      [defaultThreshold]
    );
    
    return result.rows.map(row => ({
      id: row.id,
      name: row.name,
      nepaliName: row.nepali_name,
      price: parseFloat(row.price),
      stock: parseInt(row.stock),
      manufacturer: row.manufacturer,
      batch: row.batch,
      category: row.category,
      expiryDate: row.expiry_date,
      itemCode: row.item_code,
      unit: row.unit,
      costPrice: row.cost_price ? parseFloat(row.cost_price) : undefined,
      lastPurchaseDate: row.last_purchase_date,
      minStockLevel: row.min_stock_level ? parseInt(row.min_stock_level) : undefined,
      maxStockLevel: row.max_stock_level ? parseInt(row.max_stock_level) : undefined,
      location: row.location,
      isSerialized: row.is_serialized,
      shortage: parseInt(row.shortage)
    }));
  } finally {
    client.release();
  }
}

// Get ABC analysis of inventory items based on annual consumption value
export async function getABCAnalysis(): Promise<{
  category: 'A' | 'B' | 'C';
  items: Medicine[];
  value: number;
  percentage: number;
}[]> {
  const client = await pool.connect();
  try {
    // Calculate annual consumption value for each medicine
    // This is a simplified calculation based on sales data
    const result = await client.query(
      `SELECT m.id, m.name, m.nepali_name, m.price, m.stock, m.manufacturer, m.batch, m.category, 
              m.expiry_date, m.item_code, m.unit, m.cost_price, m.last_purchase_date, 
              m.min_stock_level, m.max_stock_level, m.location, m.is_serialized,
              COALESCE(SUM(si.quantity * si.price), 0) as annual_value
       FROM medicines m
       LEFT JOIN sale_items si ON m.id = si.medicine_id
       LEFT JOIN sales s ON si.sale_id = s.id
       WHERE s.date >= CURRENT_DATE - INTERVAL '1 year' OR s.date IS NULL
       GROUP BY m.id, m.name, m.nepali_name, m.price, m.stock, m.manufacturer, m.batch, m.category, 
                m.expiry_date, m.item_code, m.unit, m.cost_price, m.last_purchase_date, 
                m.min_stock_level, m.max_stock_level, m.location, m.is_serialized
       ORDER BY annual_value DESC`
    );
    
    const medicines = result.rows.map(row => ({
      id: row.id,
      name: row.name,
      nepaliName: row.nepali_name,
      price: parseFloat(row.price),
      stock: parseInt(row.stock),
      manufacturer: row.manufacturer,
      batch: row.batch,
      category: row.category,
      expiryDate: row.expiry_date,
      itemCode: row.item_code,
      unit: row.unit,
      costPrice: row.cost_price ? parseFloat(row.cost_price) : undefined,
      lastPurchaseDate: row.last_purchase_date,
      minStockLevel: row.min_stock_level ? parseInt(row.min_stock_level) : undefined,
      maxStockLevel: row.max_stock_level ? parseInt(row.max_stock_level) : undefined,
      location: row.location,
      isSerialized: row.is_serialized,
      annualValue: parseFloat(row.annual_value || 0)
    }));
    
    // Calculate total inventory value
    const totalValue = medicines.reduce((sum, item) => sum + item.annualValue, 0);
    
    // If no sales data, use current stock value as fallback
    if (totalValue === 0) {
      const stockValueResult = await client.query(
        `SELECT m.id, m.name, m.nepali_name, m.price, m.stock, m.manufacturer, m.batch, m.category, 
                m.expiry_date, m.item_code, m.unit, m.cost_price, m.last_purchase_date, 
                m.min_stock_level, m.max_stock_level, m.location, m.is_serialized,
                (m.price * m.stock) as annual_value
         FROM medicines m
         ORDER BY annual_value DESC`
      );
      
      const stockValueMedicines = stockValueResult.rows.map(row => ({
        id: row.id,
        name: row.name,
        nepaliName: row.nepali_name,
        price: parseFloat(row.price),
        stock: parseInt(row.stock),
        manufacturer: row.manufacturer,
        batch: row.batch,
        category: row.category,
        expiryDate: row.expiry_date,
        itemCode: row.item_code,
        unit: row.unit,
        costPrice: row.cost_price ? parseFloat(row.cost_price) : undefined,
        lastPurchaseDate: row.last_purchase_date,
        minStockLevel: row.min_stock_level ? parseInt(row.min_stock_level) : undefined,
        maxStockLevel: row.max_stock_level ? parseInt(row.max_stock_level) : undefined,
        location: row.location,
        isSerialized: row.is_serialized,
        annualValue: parseFloat(row.annual_value || 0)
      }));
      
      const stockTotalValue = stockValueMedicines.reduce((sum, item) => sum + item.annualValue, 0);
      
      // Apply ABC analysis
      return applyABCAnalysis(stockValueMedicines, stockTotalValue);
    }
    
    // Apply ABC analysis
    return applyABCAnalysis(medicines, totalValue);
  } finally {
    client.release();
  }
}

// Helper function to apply ABC analysis
function applyABCAnalysis(medicines: (Medicine & { annualValue: number })[], totalValue: number) {
  // Sort by annual value descending
  medicines.sort((a, b) => b.annualValue - a.annualValue);
  
  // Calculate cumulative percentage
  let cumulativeValue = 0;
  const itemsWithCumulative = medicines.map(item => {
    cumulativeValue += item.annualValue;
    const cumulativePercentage = (cumulativeValue / totalValue) * 100;
    return {
      ...item,
      cumulativePercentage
    };
  });
  
  // Categorize items
  const categoryA = itemsWithCumulative.filter(item => item.cumulativePercentage <= 80);
  const categoryB = itemsWithCumulative.filter(item => 
    item.cumulativePercentage > 80 && item.cumulativePercentage <= 95
  );
  const categoryC = itemsWithCumulative.filter(item => item.cumulativePercentage > 95);
  
  // Calculate category values
  const aValue = categoryA.reduce((sum, item) => sum + item.annualValue, 0);
  const bValue = categoryB.reduce((sum, item) => sum + item.annualValue, 0);
  const cValue = categoryC.reduce((sum, item) => sum + item.annualValue, 0);
  
  return [
    {
      category: 'A' as const,
      items: categoryA,
      value: aValue,
      percentage: (aValue / totalValue) * 100
    },
    {
      category: 'B' as const,
      items: categoryB,
      value: bValue,
      percentage: (bValue / totalValue) * 100
    },
    {
      category: 'C' as const,
      items: categoryC,
      value: cValue,
      percentage: (cValue / totalValue) * 100
    }
  ];
}

// Update reorder points for a medicine
export async function updateReorderPoints(
  medicineId: string, 
  minStockLevel: number, 
  maxStockLevel: number
): Promise<boolean> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE medicines 
       SET min_stock_level = $1, max_stock_level = $2
       WHERE id = $3`,
      [minStockLevel, maxStockLevel, medicineId]
    );
    
    return (result.rowCount ?? 0) > 0;
  } finally {
    client.release();
  }
}

// Get inventory turnover ratio for medicines
export async function getInventoryTurnover(): Promise<(Medicine & { 
  turnoverRatio: number; 
  daysInInventory: number 
})[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT m.id, m.name, m.nepali_name, m.price, m.stock, m.manufacturer, m.batch, m.category, 
              m.expiry_date, m.item_code, m.unit, m.cost_price, m.last_purchase_date, 
              m.min_stock_level, m.max_stock_level, m.location, m.is_serialized,
              COALESCE(
                SUM(si.quantity) / NULLIF(AVG(m.stock) + SUM(si.quantity) / 2, 0), 
                0
              ) as turnover_ratio,
              COALESCE(
                365 / NULLIF(
                  SUM(si.quantity) / NULLIF(AVG(m.stock) + SUM(si.quantity) / 2, 0), 
                  0
                ), 
                0
              ) as days_in_inventory
       FROM medicines m
       LEFT JOIN sale_items si ON m.id = si.medicine_id
       LEFT JOIN sales s ON si.sale_id = s.id
       WHERE s.date >= CURRENT_DATE - INTERVAL '1 year' OR s.date IS NULL
       GROUP BY m.id, m.name, m.nepali_name, m.price, m.stock, m.manufacturer, m.batch, m.category, 
                m.expiry_date, m.item_code, m.unit, m.cost_price, m.last_purchase_date, 
                m.min_stock_level, m.max_stock_level, m.location, m.is_serialized
       ORDER BY turnover_ratio DESC`
    );
    
    return result.rows.map(row => ({
      id: row.id,
      name: row.name,
      nepaliName: row.nepali_name,
      price: parseFloat(row.price),
      stock: parseInt(row.stock),
      manufacturer: row.manufacturer,
      batch: row.batch,
      category: row.category,
      expiryDate: row.expiry_date,
      itemCode: row.item_code,
      unit: row.unit,
      costPrice: row.cost_price ? parseFloat(row.cost_price) : undefined,
      lastPurchaseDate: row.last_purchase_date,
      minStockLevel: row.min_stock_level ? parseInt(row.min_stock_level) : undefined,
      maxStockLevel: row.max_stock_level ? parseInt(row.max_stock_level) : undefined,
      location: row.location,
      isSerialized: row.is_serialized,
      turnoverRatio: parseFloat(row.turnover_ratio || 0),
      daysInInventory: parseFloat(row.days_in_inventory || 0)
    }));
  } finally {
    client.release();
  }
}