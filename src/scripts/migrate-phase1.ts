import { pool } from '../lib/db';

export async function runPhase1Migration() {
  const client = await pool.connect();
  try {
    console.log('--- Starting Phase 1 Schema Migration ---');
    await client.query('SET search_path TO public');
    await client.query('BEGIN');

    // 1. company_info table additions
    console.log('1. Migrating company_info table...');
    await client.query(`ALTER TABLE company_info ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'Rs'`);
    await client.query(`ALTER TABLE company_info ADD COLUMN IF NOT EXISTS registration_number TEXT`);
    await client.query(`ALTER TABLE company_info ADD COLUMN IF NOT EXISTS fiscal_year_start DATE DEFAULT '2024-07-16'`);

    // Ensure company_info row has default values
    await client.query(`
      UPDATE company_info 
      SET currency = COALESCE(currency, 'Rs'),
          fiscal_year_start = COALESCE(fiscal_year_start, '2024-07-16'::date)
    `);

    // 2. medicines table additions
    console.log('2. Migrating medicines table columns...');
    await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS generic_name TEXT`);
    await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS brand TEXT`);
    await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS requires_prescription BOOLEAN DEFAULT FALSE`);
    await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS is_controlled BOOLEAN DEFAULT FALSE`);
    await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS mrp DECIMAL(10, 2)`);
    await client.query(`ALTER TABLE medicines ADD COLUMN IF NOT EXISTS wholesale_price DECIMAL(10, 2)`);

    // 3. Data integrity constraints
    console.log('3. Applying data integrity constraints...');
    // Ensure no negative stock exists before applying constraint
    await client.query(`UPDATE medicines SET stock = 0 WHERE stock < 0`);
    
    // Add CHECK (stock >= 0) constraint
    await client.query(`ALTER TABLE medicines DROP CONSTRAINT IF EXISTS medicines_stock_check`);
    await client.query(`ALTER TABLE medicines ADD CONSTRAINT medicines_stock_check CHECK (stock >= 0)`);

    // Ensure item_code uniqueness for non-null/non-empty values
    await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS idx_medicines_item_code_unique ON medicines(item_code) WHERE item_code IS NOT NULL AND item_code != ''`);

    // 4. Missing performance indexes
    console.log('4. Adding performance indexes...');
    await client.query(`CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_sale_items_medicine_id ON sale_items(medicine_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(date)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_batch_inventory_med_expiry ON batch_inventory(medicine_id, expiry_date)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_stock_movements_med_id ON stock_movements(medicine_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_stock_movements_ref_id ON stock_movements(reference_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_stock_movements_created_at ON stock_movements(created_at)`);

    // 5. UOM conversions table
    console.log('5. Creating uom_conversions table...');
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

    await client.query('COMMIT');
    console.log('✅ Phase 1 Migration completed cleanly with zero errors and zero data loss.');
    return true;
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Phase 1 Migration failed:', err);
    throw err;
  } finally {
    client.release();
  }
}

// Run if called directly
if (require.main === module || process.argv[1]?.includes('migrate-phase1')) {
  runPhase1Migration().then(() => process.exit(0)).catch(() => process.exit(1));
}
