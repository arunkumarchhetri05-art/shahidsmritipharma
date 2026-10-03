import { pool } from '@/lib/db';

// Tax configuration interface
export interface TaxConfiguration {
  id: string;
  name: string;
  rate: number;
  type: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Tax category interface
export interface TaxCategory {
  id: string;
  name: string;
  description: string;
  taxConfigId: string;
  isActive: boolean;
  createdAt: Date;
}

// Tax report interface
export interface TaxReport {
  id: string;
  reportType: string;
  periodStart: Date;
  periodEnd: Date;
  totalTaxableAmount: number;
  totalTaxAmount: number;
  reportData: any;
  generatedBy: string;
  generatedAt: Date;
  status: string;
}

// Create tax configuration
export async function createTaxConfiguration(config: Omit<TaxConfiguration, 'id' | 'createdAt' | 'updatedAt'>): Promise<TaxConfiguration> {
  const client = await pool.connect();
  try {
    const id = `tax-config-${Date.now()}`;
    const result = await client.query(
      `INSERT INTO tax_configurations (id, name, rate, type, is_active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, rate, type, is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"`,
      [id, config.name, config.rate, config.type, config.isActive]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      rate: parseFloat(row.rate),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Get all tax configurations
export async function getTaxConfigurations(): Promise<TaxConfiguration[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, rate, type, is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"
       FROM tax_configurations
       WHERE is_active = true
       ORDER BY name`
    );
    
    return result.rows.map(row => ({
      ...row,
      rate: parseFloat(row.rate),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    }));
  } finally {
    client.release();
  }
}

// Get tax configuration by ID
export async function getTaxConfigurationById(id: string): Promise<TaxConfiguration | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, rate, type, is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"
       FROM tax_configurations
       WHERE id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      rate: parseFloat(row.rate),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Update tax configuration
export async function updateTaxConfiguration(id: string, config: Partial<TaxConfiguration>): Promise<TaxConfiguration> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE tax_configurations SET 
         name = COALESCE($1, name),
         rate = COALESCE($2, rate),
         type = COALESCE($3, type),
         is_active = COALESCE($4, is_active),
         updated_at = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING id, name, rate, type, is_active as "isActive", created_at as "createdAt", updated_at as "updatedAt"`,
      [config.name, config.rate, config.type, config.isActive, id]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      rate: parseFloat(row.rate),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Create tax category
export async function createTaxCategory(category: Omit<TaxCategory, 'id' | 'createdAt'>): Promise<TaxCategory> {
  const client = await pool.connect();
  try {
    const id = `tax-category-${Date.now()}`;
    const result = await client.query(
      `INSERT INTO tax_categories (id, name, description, tax_config_id, is_active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, description, tax_config_id as "taxConfigId", is_active as "isActive", created_at as "createdAt"`,
      [id, category.name, category.description, category.taxConfigId, category.isActive]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      createdAt: new Date(row.createdAt)
    };
  } finally {
    client.release();
  }
}

// Get all tax categories
export async function getTaxCategories(): Promise<TaxCategory[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, description, tax_config_id as "taxConfigId", is_active as "isActive", created_at as "createdAt"
       FROM tax_categories
       WHERE is_active = true
       ORDER BY name`
    );
    
    return result.rows.map(row => ({
      ...row,
      createdAt: new Date(row.createdAt)
    }));
  } finally {
    client.release();
  }
}

// Get tax category by ID
export async function getTaxCategoryById(id: string): Promise<TaxCategory | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, description, tax_config_id as "taxConfigId", is_active as "isActive", created_at as "createdAt"
       FROM tax_categories
       WHERE id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      createdAt: new Date(row.createdAt)
    };
  } finally {
    client.release();
  }
}

// Update tax category
export async function updateTaxCategory(id: string, category: Partial<TaxCategory>): Promise<TaxCategory> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE tax_categories SET 
         name = COALESCE($1, name),
         description = COALESCE($2, description),
         tax_config_id = COALESCE($3, tax_config_id),
         is_active = COALESCE($4, is_active)
       WHERE id = $5
       RETURNING id, name, description, tax_config_id as "taxConfigId", is_active as "isActive", created_at as "createdAt"`,
      [category.name, category.description, category.taxConfigId, category.isActive, id]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      createdAt: new Date(row.createdAt)
    };
  } finally {
    client.release();
  }
}

// Create tax report
export async function createTaxReport(report: Omit<TaxReport, 'id' | 'generatedAt'>): Promise<TaxReport> {
  const client = await pool.connect();
  try {
    const id = `tax-report-${Date.now()}`;
    const result = await client.query(
      `INSERT INTO tax_reports (id, report_type, period_start, period_end, total_taxable_amount, total_tax_amount, report_data, generated_by, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, report_type as "reportType", period_start as "periodStart", period_end as "periodEnd", 
                total_taxable_amount as "totalTaxableAmount", total_tax_amount as "totalTaxAmount", 
                report_data as "reportData", generated_by as "generatedBy", generated_at as "generatedAt", status`,
      [id, report.reportType, report.periodStart, report.periodEnd, report.totalTaxableAmount, report.totalTaxAmount, report.reportData, report.generatedBy, report.status]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      periodStart: new Date(row.periodStart),
      periodEnd: new Date(row.periodEnd),
      totalTaxableAmount: parseFloat(row.totalTaxableAmount),
      totalTaxAmount: parseFloat(row.totalTaxAmount),
      generatedAt: new Date(row.generatedAt)
    };
  } finally {
    client.release();
  }
}

// Get tax reports
export async function getTaxReports(limit: number = 50): Promise<TaxReport[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, report_type as "reportType", period_start as "periodStart", period_end as "periodEnd", 
              total_taxable_amount as "totalTaxableAmount", total_tax_amount as "totalTaxAmount", 
              report_data as "reportData", generated_by as "generatedBy", generated_at as "generatedAt", status
       FROM tax_reports
       ORDER BY generated_at DESC
       LIMIT $1`,
      [limit]
    );
    
    return result.rows.map(row => ({
      ...row,
      periodStart: new Date(row.periodStart),
      periodEnd: new Date(row.periodEnd),
      totalTaxableAmount: parseFloat(row.totalTaxableAmount),
      totalTaxAmount: parseFloat(row.totalTaxAmount),
      generatedAt: new Date(row.generatedAt)
    }));
  } finally {
    client.release();
  }
}

// Get tax report by ID
export async function getTaxReportById(id: string): Promise<TaxReport | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, report_type as "reportType", period_start as "periodStart", period_end as "periodEnd", 
              total_taxable_amount as "totalTaxableAmount", total_tax_amount as "totalTaxAmount", 
              report_data as "reportData", generated_by as "generatedBy", generated_at as "generatedAt", status
       FROM tax_reports
       WHERE id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      periodStart: new Date(row.periodStart),
      periodEnd: new Date(row.periodEnd),
      totalTaxableAmount: parseFloat(row.totalTaxableAmount),
      totalTaxAmount: parseFloat(row.totalTaxAmount),
      generatedAt: new Date(row.generatedAt)
    };
  } finally {
    client.release();
  }
}

// Update tax report status
export async function updateTaxReportStatus(id: string, status: string): Promise<TaxReport> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE tax_reports SET status = $1 WHERE id = $2
       RETURNING id, report_type as "reportType", period_start as "periodStart", period_end as "periodEnd", 
                total_taxable_amount as "totalTaxableAmount", total_tax_amount as "totalTaxAmount", 
                report_data as "reportData", generated_by as "generatedBy", generated_at as "generatedAt", status`,
      [status, id]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      periodStart: new Date(row.periodStart),
      periodEnd: new Date(row.periodEnd),
      totalTaxableAmount: parseFloat(row.totalTaxableAmount),
      totalTaxAmount: parseFloat(row.totalTaxAmount),
      generatedAt: new Date(row.generatedAt)
    };
  } finally {
    client.release();
  }
}