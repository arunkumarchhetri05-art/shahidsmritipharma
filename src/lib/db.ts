import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

// Parse the DATABASE_URL to extract connection parameters
const databaseUrl = process.env.DATABASE_URL || '';

console.log('Database URL:', databaseUrl ? 'Provided' : 'Not provided');

// Create a PostgreSQL connection pool
export const pool = new Pool({
  connectionString: databaseUrl,
  ssl: {
    rejectUnauthorized: false
  }
});

// Test the database connection
export const testConnection = async () => {
  try {
    const client = await pool.connect();
    console.log('Database connected successfully!');
    client.release();
    return true;
  } catch (err) {
    console.error('Database connection failed:', err);
    return false;
  }
};

// Initialize tables if they don't exist
export const initializeTables = async () => {
  const client = await pool.connect();
  try {
    // Set search path to public schema
    await client.query('SET search_path TO public');
    
    // Create medicines table
    await client.query(`
      CREATE TABLE IF NOT EXISTS medicines (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        nepali_name TEXT,
        price DECIMAL(10, 2) NOT NULL,
        stock INTEGER NOT NULL,
        manufacturer TEXT,
        batch TEXT,
        category TEXT,
        expiry_date DATE,
        item_code TEXT,
        unit TEXT,
        cost_price DECIMAL(10, 2),
        last_purchase_date TIMESTAMP,
        min_stock_level INTEGER,
        max_stock_level INTEGER,
        location TEXT,
        is_serialized BOOLEAN DEFAULT FALSE
      )
    `);

    // Add new columns if they don't exist (for existing databases)
    try {
      await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS unit TEXT`);
      await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS cost_price DECIMAL(10, 2)`);
      await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS last_purchase_date TIMESTAMP`);
      await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS min_stock_level INTEGER`);
      await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS max_stock_level INTEGER`);
      await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS location TEXT`);
      await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS is_serialized BOOLEAN DEFAULT FALSE`);
      // Phase 1 medicines extensions
      await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS generic_name TEXT`);
      await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS brand TEXT`);
      await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS requires_prescription BOOLEAN DEFAULT FALSE`);
      await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS is_controlled BOOLEAN DEFAULT FALSE`);
      await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS mrp DECIMAL(10, 2)`);
      await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS wholesale_price DECIMAL(10, 2)`);

      // Phase 1 constraints
      await client.query(`ALTER TABLE medicines DROP CONSTRAINT IF EXISTS medicines_stock_check`);
      await client.query(`ALTER TABLE medicines ADD CONSTRAINT medicines_stock_check CHECK (stock >= 0)`);
      await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS idx_medicines_item_code_unique ON medicines(item_code) WHERE item_code IS NOT NULL AND item_code != ''`);
    } catch (err) {
      console.log('Columns already exist or error adding them:', err);
    }

    // Create sales table
    await client.query(`
      CREATE TABLE IF NOT EXISTS sales (
        id TEXT PRIMARY KEY,
        date TIMESTAMP NOT NULL,
        subtotal DECIMAL(10, 2) NOT NULL,
        tax DECIMAL(10, 2) NOT NULL,
        total DECIMAL(10, 2) NOT NULL,
        customer_info TEXT,
        doctor_name TEXT
      )
    `);

    // Create sale_items table
    await client.query(`
      CREATE TABLE IF NOT EXISTS sale_items (
        id SERIAL PRIMARY KEY,
        sale_id TEXT REFERENCES sales(id),
        medicine_id TEXT,
        quantity INTEGER NOT NULL,
        price DECIMAL(10, 2) NOT NULL
      )
    `);

    // Create purchase_orders table
    await client.query(`
      CREATE TABLE IF NOT EXISTS purchase_orders (
        id TEXT PRIMARY KEY,
        date TIMESTAMP NOT NULL,
        supplier_id TEXT,
        supplier_name TEXT,
        supplier_pan TEXT,
        supplier_contact TEXT,
        subtotal DECIMAL(10, 2) NOT NULL,
        discount DECIMAL(10, 2) NOT NULL,
        vat DECIMAL(10, 2) NOT NULL,
        total DECIMAL(10, 2) NOT NULL
      )
    `);

    // Create purchase_order_items table
    await client.query(`
      CREATE TABLE IF NOT EXISTS purchase_order_items (
        id SERIAL PRIMARY KEY,
        purchase_order_id TEXT REFERENCES purchase_orders(id),
        medicine_id TEXT,
        quantity INTEGER NOT NULL,
        cost_price DECIMAL(10, 2) NOT NULL,
        price DECIMAL(10, 2) NOT NULL,
        gross DECIMAL(10, 2) NOT NULL
      )
    `);

    // Create company_info table
    await client.query(`
      CREATE TABLE IF NOT EXISTS company_info (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        logo TEXT,
        pan TEXT,
        address TEXT,
        currency TEXT DEFAULT 'Rs',
        registration_number TEXT,
        fiscal_year_start DATE DEFAULT '2024-07-16'
      )
    `);

    try {
      await client.query(`ALTER TABLE company_info ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'Rs'`);
      await client.query(`ALTER TABLE company_info ADD COLUMN IF NOT EXISTS registration_number TEXT`);
      await client.query(`ALTER TABLE company_info ADD COLUMN IF NOT EXISTS fiscal_year_start DATE DEFAULT '2024-07-16'`);
    } catch (err) {
      console.log('Company info columns already exist or error adding them:', err);
    }

    // Create counter table for bill numbers
    await client.query(`
      CREATE TABLE IF NOT EXISTS counters (
        id TEXT PRIMARY KEY,
        value INTEGER NOT NULL DEFAULT 1
      )
    `);

    // Create uom_conversions table for UOM hierarchy and packaging conversions
    await client.query(`
      CREATE TABLE IF NOT EXISTS uom_conversions (
        id SERIAL PRIMARY KEY,
        medicine_id TEXT NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
        base_uom TEXT NOT NULL,
        package_uom TEXT NOT NULL,
        conversion_factor INTEGER NOT NULL CHECK (conversion_factor > 0),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_uom_conversions_medicine_id ON uom_conversions(medicine_id)`);

    // Phase 1 Performance Indexes
    await client.query(`CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_sale_items_medicine_id ON sale_items(medicine_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(date)`);

    // Create batch-wise inventory tracking table
    await client.query(`
      CREATE TABLE IF NOT EXISTS batch_inventory (
        id SERIAL PRIMARY KEY,
        medicine_id TEXT REFERENCES medicines(id),
        batch_number TEXT NOT NULL,
        expiry_date DATE,
        quantity INTEGER NOT NULL,
        cost_price DECIMAL(10, 2),
        received_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        supplier_id TEXT,
        location TEXT
      )
    `);

    // Add new columns if they don't exist (for existing databases)
    try {
      await client.query(`ALTER TABLE batch_inventory ADD COLUMN IF NOT EXISTS supplier_id TEXT`);
      await client.query(`ALTER TABLE batch_inventory ADD COLUMN IF NOT EXISTS location TEXT`);
    } catch (err) {
      console.log('Batch inventory columns already exist or error adding them:', err);
    }

    // Create stock movement history table
    await client.query(`
      CREATE TABLE IF NOT EXISTS stock_movements (
        id SERIAL PRIMARY KEY,
        medicine_id TEXT REFERENCES medicines(id),
        batch_id INTEGER REFERENCES batch_inventory(id),
        movement_type TEXT NOT NULL, -- IN/OUT/ADJUSTMENT
        quantity INTEGER NOT NULL,
        reference_type TEXT, -- SALE, PURCHASE, ADJUSTMENT, TRANSFER
        reference_id TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        created_by TEXT,
        cost_price DECIMAL(10, 2),
        selling_price DECIMAL(10, 2)
      )
    `);

    // Add new columns if they don't exist (for existing databases)
    try {
      await client.query(`ALTER TABLE stock_movements ADD COLUMN IF NOT EXISTS cost_price DECIMAL(10, 2)`);
      await client.query(`ALTER TABLE stock_movements ADD COLUMN IF NOT EXISTS selling_price DECIMAL(10, 2)`);
    } catch (err) {
      console.log('Stock movement columns already exist or error adding them:', err);
    }

    // Create serial numbers table for serialized inventory items
    await client.query(`
      CREATE TABLE IF NOT EXISTS serial_numbers (
        id TEXT PRIMARY KEY,
        medicine_id TEXT REFERENCES medicines(id),
        serial_number TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'IN_STOCK', -- IN_STOCK, SOLD, RETURNED, DAMAGED, EXPIRED
        purchase_order_id TEXT,
        sale_id TEXT,
        received_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        sold_date TIMESTAMP,
        warranty_expiry_date DATE,
        supplier_id TEXT,
        location TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create index on serial numbers for faster lookups
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_serial_numbers_medicine_id ON serial_numbers(medicine_id)
    `);
    
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_serial_numbers_serial_number ON serial_numbers(serial_number)
    `);
    
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_serial_numbers_status ON serial_numbers(status)
    `);

    // Create locations table for multi-location support
    await client.query(`
      CREATE TABLE IF NOT EXISTS locations (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        address TEXT,
        contact_person TEXT,
        phone TEXT,
        email TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create suppliers table
    await client.query(`
      CREATE TABLE IF NOT EXISTS suppliers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        pan TEXT,
        contact TEXT,
        address TEXT,
        email TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create customers table
    await client.query(`
      CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        contact TEXT,
        address TEXT,
        email TEXT,
        credit_limit DECIMAL(10, 2) DEFAULT 0,
        current_balance DECIMAL(10, 2) DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create accounts_receivable table
    await client.query(`
      CREATE TABLE IF NOT EXISTS accounts_receivable (
        id TEXT PRIMARY KEY,
        customer_id TEXT REFERENCES customers(id),
        invoice_id TEXT,
        amount DECIMAL(10, 2) NOT NULL,
        due_date DATE,
        status TEXT NOT NULL DEFAULT 'PENDING', -- PENDING, PAID, OVERDUE
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create accounts_payable table
    await client.query(`
      CREATE TABLE IF NOT EXISTS accounts_payable (
        id TEXT PRIMARY KEY,
        supplier_id TEXT REFERENCES suppliers(id),
        purchase_order_id TEXT,
        amount DECIMAL(10, 2) NOT NULL,
        due_date DATE,
        status TEXT NOT NULL DEFAULT 'PENDING', -- PENDING, PAID, OVERDUE
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create users table for multi-user access control
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        name TEXT,
        role TEXT NOT NULL DEFAULT 'user', -- admin, manager, user
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_login TIMESTAMP
      )
    `);

    // Create API integrations table for third-party API connectivity
    await client.query(`
      CREATE TABLE IF NOT EXISTS api_integrations (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        endpoint TEXT NOT NULL,
        method TEXT NOT NULL,
        headers JSONB,
        auth_type TEXT NOT NULL DEFAULT 'none', -- none, basic, bearer, apiKey
        auth_value TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create API logs table for tracking API calls
    await client.query(`
      CREATE TABLE IF NOT EXISTS api_logs (
        id TEXT PRIMARY KEY,
        integration_id TEXT REFERENCES api_integrations(id),
        request TEXT,
        response TEXT,
        status INTEGER,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create indexes for better performance
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_api_logs_integration_id ON api_logs(integration_id)
    `);

    // Create EDI transactions table for EDI support
    await client.query(`
      CREATE TABLE IF NOT EXISTS edi_transactions (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL, -- 850, 810, 820, 856
        direction TEXT NOT NULL, -- inbound, outbound
        status TEXT NOT NULL DEFAULT 'pending', -- pending, processed, error
        content TEXT,
        parsed_data JSONB,
        error TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        processed_at TIMESTAMP
      )
    `);

    // Create indexes for EDI transactions
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_edi_transactions_type ON edi_transactions(type)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_edi_transactions_status ON edi_transactions(status)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_edi_transactions_created_at ON edi_transactions(created_at)
    `);

    // Create seasonal adjustments table for seasonal demand forecasting
    await client.query(`
      CREATE TABLE IF NOT EXISTS seasonal_adjustments (
        id TEXT PRIMARY KEY,
        category TEXT NOT NULL,
        month INTEGER NOT NULL CHECK (month >= 1 AND month <= 12),
        adjustment_factor DECIMAL(5,2) NOT NULL DEFAULT 1.0,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create indexes for seasonal adjustments
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_seasonal_adjustments_category ON seasonal_adjustments(category)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_seasonal_adjustments_month ON seasonal_adjustments(month)
    `);

    // Add extended fields to suppliers table if they don't exist
    try {
      await client.query(`ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS phone TEXT`);
      await client.query(`ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS website TEXT`);
      await client.query(`ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS payment_terms TEXT`);
      await client.query(`ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS credit_limit DECIMAL(10, 2) DEFAULT 0`);
      await client.query(`ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS current_balance DECIMAL(10, 2) DEFAULT 0`);
      await client.query(`ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS rating DECIMAL(3, 2) DEFAULT 0`);
      await client.query(`ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS category TEXT`);
      await client.query(`ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true`);
      await client.query(`ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`);
    } catch (err) {
      console.log('Supplier columns already exist or error adding them:', err);
    }

    // Create purchase requisitions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS purchase_requisitions (
        id TEXT PRIMARY KEY,
        requisition_number TEXT UNIQUE NOT NULL,
        requested_by TEXT NOT NULL,
        department TEXT,
        status TEXT NOT NULL DEFAULT 'pending', -- pending, approved, rejected, ordered
        priority TEXT NOT NULL DEFAULT 'medium', -- low, medium, high, urgent
        required_by_date DATE,
        notes TEXT,
        approved_by TEXT,
        approved_at TIMESTAMP,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create purchase requisition items table
    await client.query(`
      CREATE TABLE IF NOT EXISTS purchase_requisition_items (
        id TEXT PRIMARY KEY,
        requisition_id TEXT REFERENCES purchase_requisitions(id),
        medicine_id TEXT,
        medicine_name TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        unit TEXT,
        estimated_price DECIMAL(10, 2),
        purpose TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create indexes for purchase requisitions
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_purchase_requisitions_status ON purchase_requisitions(status)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_purchase_requisitions_priority ON purchase_requisitions(priority)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_purchase_requisition_items_requisition_id ON purchase_requisition_items(requisition_id)
    `);

    // Create GRNs table
    await client.query(`
      CREATE TABLE IF NOT EXISTS grns (
        id TEXT PRIMARY KEY,
        grn_number TEXT UNIQUE NOT NULL,
        purchase_order_id TEXT REFERENCES purchase_orders(id),
        supplier_id TEXT,
        supplier_name TEXT,
        received_date TIMESTAMP,
        received_by TEXT,
        status TEXT NOT NULL DEFAULT 'pending', -- pending, received, partially_received, cancelled
        notes TEXT,
        total_items INTEGER DEFAULT 0,
        received_items INTEGER DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create GRN items table
    await client.query(`
      CREATE TABLE IF NOT EXISTS grn_items (
        id TEXT PRIMARY KEY,
        grn_id TEXT REFERENCES grns(id),
        purchase_order_item_id INTEGER REFERENCES purchase_order_items(id),
        medicine_id TEXT REFERENCES medicines(id),
        medicine_name TEXT NOT NULL,
        batch_number TEXT,
        expiry_date DATE,
        ordered_quantity INTEGER NOT NULL,
        received_quantity INTEGER NOT NULL DEFAULT 0,
        rejected_quantity INTEGER NOT NULL DEFAULT 0,
        unit TEXT,
        cost_price DECIMAL(10, 2),
        selling_price DECIMAL(10, 2),
        location TEXT,
        remarks TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create indexes for GRNs
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_grns_purchase_order_id ON grns(purchase_order_id)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_grns_status ON grns(status)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_grn_items_grn_id ON grn_items(grn_id)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_grn_items_medicine_id ON grn_items(medicine_id)
    `);

    // Add extended fields to customers table if they don't exist
    try {
      await client.query(`ALTER TABLE customers ADD COLUMN IF NOT EXISTS phone TEXT`);
      await client.query(`ALTER TABLE customers ADD COLUMN IF NOT EXISTS date_of_birth DATE`);
      await client.query(`ALTER TABLE customers ADD COLUMN IF NOT EXISTS gender TEXT`);
      await client.query(`ALTER TABLE customers ADD COLUMN IF NOT EXISTS membership_type TEXT DEFAULT 'regular'`);
      await client.query(`ALTER TABLE customers ADD COLUMN IF NOT EXISTS loyalty_points INTEGER DEFAULT 0`);
      await client.query(`ALTER TABLE customers ADD COLUMN IF NOT EXISTS total_purchases INTEGER DEFAULT 0`);
      await client.query(`ALTER TABLE customers ADD COLUMN IF NOT EXISTS total_spent DECIMAL(10, 2) DEFAULT 0`);
      await client.query(`ALTER TABLE customers ADD COLUMN IF NOT EXISTS last_purchase_date TIMESTAMP`);
    } catch (err) {
      console.log('Customer columns already exist or error adding them:', err);
    }

    // Create loyalty tiers table
    await client.query(`
      CREATE TABLE IF NOT EXISTS loyalty_tiers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        min_spent DECIMAL(10, 2) NOT NULL DEFAULT 0,
        min_purchases INTEGER NOT NULL DEFAULT 0,
        discount_rate DECIMAL(5, 2) NOT NULL DEFAULT 0, -- Percentage discount
        points_multiplier DECIMAL(5, 2) NOT NULL DEFAULT 1, -- Points per rupee
        benefits TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create customer transactions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS customer_transactions (
        id TEXT PRIMARY KEY,
        customer_id TEXT REFERENCES customers(id),
        transaction_type TEXT NOT NULL, -- purchase, redemption, adjustment
        amount DECIMAL(10, 2) NOT NULL,
        points INTEGER NOT NULL,
        balance_after INTEGER NOT NULL,
        reference_id TEXT, -- Invoice ID or other reference
        notes TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create indexes for customer loyalty
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_customers_membership_type ON customers(membership_type)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_customers_loyalty_points ON customers(loyalty_points)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_customer_transactions_customer_id ON customer_transactions(customer_id)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_customer_transactions_type ON customer_transactions(transaction_type)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_loyalty_tiers_active ON loyalty_tiers(is_active)
    `);

    // Create quotations table
    await client.query(`
      CREATE TABLE IF NOT EXISTS quotations (
        id TEXT PRIMARY KEY,
        quotation_number TEXT UNIQUE NOT NULL,
        customer_id TEXT,
        customer_name TEXT,
        customer_contact TEXT,
        customer_address TEXT,
        date TIMESTAMP NOT NULL,
        valid_until TIMESTAMP,
        status TEXT NOT NULL DEFAULT 'draft', -- draft, sent, accepted, rejected, expired
        subtotal DECIMAL(10, 2) NOT NULL,
        discount DECIMAL(10, 2) NOT NULL DEFAULT 0,
        tax DECIMAL(10, 2) NOT NULL DEFAULT 0,
        total DECIMAL(10, 2) NOT NULL,
        notes TEXT,
        terms TEXT,
        prepared_by TEXT,
        approved_by TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create quotation items table
    await client.query(`
      CREATE TABLE IF NOT EXISTS quotation_items (
        id TEXT PRIMARY KEY,
        quotation_id TEXT REFERENCES quotations(id),
        medicine_id TEXT REFERENCES medicines(id),
        medicine_name TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        unit TEXT,
        unit_price DECIMAL(10, 2) NOT NULL,
        discount DECIMAL(10, 2) NOT NULL DEFAULT 0,
        tax DECIMAL(10, 2) NOT NULL DEFAULT 0,
        total DECIMAL(10, 2) NOT NULL
      )
    `);

    // Create indexes for quotations
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_quotations_customer_id ON quotations(customer_id)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_quotations_status ON quotations(status)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_quotation_items_quotation_id ON quotation_items(quotation_id)
    `);

    // Create tax configurations table for GST/VAT handling
    await client.query(`
      CREATE TABLE IF NOT EXISTS tax_configurations (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        rate DECIMAL(5, 2) NOT NULL,
        type TEXT NOT NULL, -- GST, VAT, CST, etc.
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create tax categories table
    await client.query(`
      CREATE TABLE IF NOT EXISTS tax_categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        tax_config_id TEXT REFERENCES tax_configurations(id),
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Add tax category to medicines table
    try {
      await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS tax_category_id TEXT REFERENCES tax_categories(id)`);
    } catch (err) {
      console.log('Tax category column already exists or error adding it:', err);
    }

    // Create tax reports table for regulatory reporting
    await client.query(`
      CREATE TABLE IF NOT EXISTS tax_reports (
        id TEXT PRIMARY KEY,
        report_type TEXT NOT NULL, -- GSTR-1, GSTR-3B, etc.
        period_start DATE NOT NULL,
        period_end DATE NOT NULL,
        total_taxable_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
        total_tax_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
        report_data JSONB,
        generated_by TEXT,
        generated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        status TEXT NOT NULL DEFAULT 'generated' -- generated, filed, approved
      )
    `);

    // Create indexes for tax reports
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_tax_reports_type ON tax_reports(report_type)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_tax_reports_period ON tax_reports(period_start, period_end)
    `);

    console.log('Tables initialized successfully!');
  } catch (err) {
    console.error('Error initializing tables:', err);
  } finally {
    client.release();
  }
};
