import { pool } from '@/lib/db';

// Seasonal adjustment factors by month and category
export interface SeasonalAdjustment {
  id: string;
  category: string;
  month: number; // 1-12
  adjustmentFactor: number; // Multiplier for demand (e.g., 1.2 = 20% increase)
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Get seasonal adjustments for a specific category
export async function getSeasonalAdjustments(category?: string): Promise<SeasonalAdjustment[]> {
  const client = await pool.connect();
  try {
    let query = `
      SELECT id, category, month, adjustment_factor as "adjustmentFactor", 
             is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"
      FROM seasonal_adjustments
      WHERE is_active = true
    `;
    
    const params: any[] = [];
    
    if (category) {
      query += ` AND category = $1`;
      params.push(category);
    }
    
    query += ` ORDER BY category, month`;
    
    const result = await client.query(query, params);
    
    return result.rows.map(row => ({
      ...row,
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    }));
  } finally {
    client.release();
  }
}

// Create a new seasonal adjustment
export async function createSeasonalAdjustment(adjustment: Omit<SeasonalAdjustment, 'id' | 'createdAt' | 'updatedAt'>): Promise<SeasonalAdjustment> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `INSERT INTO seasonal_adjustments (category, month, adjustment_factor, is_active)
       VALUES ($1, $2, $3, $4)
       RETURNING id, category, month, adjustment_factor as "adjustmentFactor", 
                is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"`,
      [
        adjustment.category,
        adjustment.month,
        adjustment.adjustmentFactor,
        adjustment.isActive
      ]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Update an existing seasonal adjustment
export async function updateSeasonalAdjustment(id: string, adjustment: Partial<Omit<SeasonalAdjustment, 'id' | 'createdAt' | 'updatedAt'>>): Promise<SeasonalAdjustment | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE seasonal_adjustments 
       SET category = COALESCE($1, category),
           month = COALESCE($2, month),
           adjustment_factor = COALESCE($3, adjustment_factor),
           is_active = COALESCE($4, is_active),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING id, category, month, adjustment_factor as "adjustmentFactor", 
                is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"`,
      [
        adjustment.category,
        adjustment.month,
        adjustment.adjustmentFactor,
        adjustment.isActive,
        id
      ]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Delete a seasonal adjustment
export async function deleteSeasonalAdjustment(id: string): Promise<boolean> {
  const client = await pool.connect();
  try {
    const result = await client.query('DELETE FROM seasonal_adjustments WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  } finally {
    client.release();
  }
}

// Get seasonal demand forecast for medicines
export async function getSeasonalDemandForecast(category?: string): Promise<{
  medicineId: string;
  medicineName: string;
  category: string;
  currentMonth: number;
  currentStock: number;
  avgMonthlySales: number;
  seasonalFactor: number;
  adjustedDemand: number;
  recommendedOrder: number;
}[]> {
  const client = await pool.connect();
  try {
    // Get current month
    const currentMonth = new Date().getMonth() + 1;
    
    // Get seasonal adjustments
    const adjustments = await getSeasonalAdjustments(category);
    
    // Get medicine sales data
    let query = `
      SELECT m.id as medicine_id, m.name as medicine_name, m.category, m.stock,
             COALESCE(AVG(si.quantity), 0) as avg_monthly_sales
      FROM medicines m
      LEFT JOIN sale_items si ON m.id = si.medicine_id
      LEFT JOIN sales s ON si.sale_id = s.id
    `;
    
    const params: any[] = [];
    
    if (category) {
      query += ` WHERE m.category = $1`;
      params.push(category);
    }
    
    query += ` GROUP BY m.id, m.name, m.category, m.stock
               ORDER BY m.category, m.name`;
    
    const result = await client.query(query, params);
    
    // Apply seasonal adjustments
    return result.rows.map(row => {
      const adjustment = adjustments.find(a => 
        a.category === row.category && a.month === currentMonth
      );
      
      const seasonalFactor = adjustment ? adjustment.adjustmentFactor : 1;
      const adjustedDemand = parseFloat(row.avg_monthly_sales) * seasonalFactor;
      // Recommended order: 1.5 months of adjusted demand minus current stock
      const recommendedOrder = Math.max(0, Math.ceil(adjustedDemand * 1.5 - parseInt(row.stock)));
      
      return {
        medicineId: row.medicine_id,
        medicineName: row.medicine_name,
        category: row.category,
        currentMonth,
        currentStock: parseInt(row.stock),
        avgMonthlySales: parseFloat(row.avg_monthly_sales),
        seasonalFactor,
        adjustedDemand,
        recommendedOrder
      };
    });
  } finally {
    client.release();
  }
}

// Get historical seasonal patterns
export async function getHistoricalSeasonalPatterns(): Promise<{
  category: string;
  month: number;
  avgSales: number;
  seasonalIndex: number;
}[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT m.category, 
              EXTRACT(MONTH FROM s.date) as month,
              AVG(si.quantity) as avg_sales,
              AVG(si.quantity) / (SELECT AVG(quantity) FROM sale_items) as seasonal_index
       FROM medicines m
       JOIN sale_items si ON m.id = si.medicine_id
       JOIN sales s ON si.sale_id = s.id
       WHERE s.date >= CURRENT_DATE - INTERVAL '2 years'
       GROUP BY m.category, EXTRACT(MONTH FROM s.date)
       ORDER BY m.category, month`
    );
    
    return result.rows.map(row => ({
      category: row.category,
      month: parseInt(row.month),
      avgSales: parseFloat(row.avg_sales),
      seasonalIndex: parseFloat(row.seasonal_index)
    }));
  } finally {
    client.release();
  }
}