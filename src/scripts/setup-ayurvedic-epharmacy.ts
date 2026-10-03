import { pool } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { openingStockData } from './reset-and-import-stock';
import fs from 'fs';
import path from 'path';

export async function setupAyurvedicEPharmacy() {
  console.log('========================================================================');
  console.log('STARTING SETUP: Shahid Smiriti Ayurvedic Pharmacy Shop');
  console.log('Target Database: NeonDB (Unified Schema)');
  console.log('========================================================================');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Clear any existing transactional / stock data cleanly
    console.log('1. Clearing existing records for clean opening state...');
    await client.query('DELETE FROM sale_items');
    await client.query('DELETE FROM sales');
    await client.query('DELETE FROM grn_items');
    await client.query('DELETE FROM grns');
    await client.query('DELETE FROM quotation_items');
    await client.query('DELETE FROM quotations');
    await client.query('DELETE FROM purchase_requisition_items');
    await client.query('DELETE FROM purchase_requisitions');
    await client.query('DELETE FROM purchase_order_items');
    await client.query('DELETE FROM purchase_orders');
    await client.query('DELETE FROM stock_movements');
    await client.query('DELETE FROM serial_numbers');
    await client.query('DELETE FROM batch_inventory');
    await client.query('DELETE FROM items');
    await client.query('DELETE FROM company_info');
    await client.query('DELETE FROM counters');
    await client.query('DELETE FROM locations');

    // 2. Setup Company Profile
    console.log('2. Configuring Company Profile...');
    await client.query(`
      INSERT INTO company_info (
        name, logo, pan, address, currency, registration_number, fiscal_year_start
      ) VALUES (
        'Shahid Smiriti Ayurvedic Pharmacy',
        '',
        '304892145',
        'Main Road, Biratnagar, Morang, Nepal',
        'Rs',
        'SSAP-2081/82',
        '2024-07-16'
      )
    `);

    // 3. Setup Primary Location
    console.log('3. Setting up Primary Dispensary Location...');
    await client.query(`
      INSERT INTO locations (id, name, address, contact_person, phone, email, is_active, tax_rate)
      VALUES (
        'loc-main',
        'Main Dispensary Store',
        'Main Road, Biratnagar, Nepal',
        'Dispensary In-Charge',
        '+977-21-523456',
        'dispensary@shahidsmiriti.com',
        true,
        0.00
      )
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        address = EXCLUDED.address,
        phone = EXCLUDED.phone
    `);

    // 4. Setup Categories in category_settings
    console.log('4. Initializing Category Settings for Ayurvedic Dispensary...');
    const categories = [
      { name: 'Syrup & Tonic', trackBatch: true, trackSerial: false, hasVariants: false, margin: 25 },
      { name: 'Personal Care', trackBatch: true, trackSerial: false, hasVariants: false, margin: 25 },
      { name: 'Ointment & Cream', trackBatch: true, trackSerial: false, hasVariants: false, margin: 25 },
      { name: 'Capsule', trackBatch: true, trackSerial: false, hasVariants: false, margin: 25 },
      { name: 'Churna', trackBatch: true, trackSerial: false, hasVariants: false, margin: 30 },
      { name: 'Vati & Gutika', trackBatch: true, trackSerial: false, hasVariants: false, margin: 25 },
      { name: 'Bhasma & Pishti', trackBatch: true, trackSerial: false, hasVariants: false, margin: 30 },
      { name: 'Asava & Arishta', trackBatch: true, trackSerial: false, hasVariants: false, margin: 25 },
      { name: 'Taila & Oil', trackBatch: true, trackSerial: false, hasVariants: false, margin: 25 },
      { name: 'Ras & Rasayan', trackBatch: true, trackSerial: false, hasVariants: false, margin: 30 },
      { name: 'Tablet', trackBatch: true, trackSerial: false, hasVariants: false, margin: 20 },
      { name: 'Guggulu', trackBatch: true, trackSerial: false, hasVariants: false, margin: 25 },
      { name: 'Classical Formulations', trackBatch: true, trackSerial: false, hasVariants: false, margin: 25 },
      { name: 'Patent & Proprietary Medicines', trackBatch: true, trackSerial: false, hasVariants: false, margin: 25 },
      { name: 'Allopathic / OTC', trackBatch: true, trackSerial: false, hasVariants: false, margin: 20 },
      { name: 'Medicines', trackBatch: true, trackSerial: false, hasVariants: false, margin: 25 },
      { name: 'General', trackBatch: false, trackSerial: false, hasVariants: false, margin: 20 },
    ];

    for (const cat of categories) {
      await client.query(`
        INSERT INTO category_settings (category_name, track_batch_expiry, track_serial_number, has_variants)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (category_name) DO UPDATE SET
          track_batch_expiry = EXCLUDED.track_batch_expiry,
          track_serial_number = EXCLUDED.track_serial_number,
          has_variants = EXCLUDED.has_variants
      `, [cat.name, cat.trackBatch, cat.trackSerial, cat.hasVariants]);
    }

    // 5. Setup Unit Master
    console.log('5. Populating Unit Master...');
    const units = [
      { name: 'bottle', type: 'package', desc: 'Liquid / Syrup / Oil Bottle' },
      { name: 'tube', type: 'package', desc: 'Ointment Tube' },
      { name: 'packet', type: 'package', desc: 'Churna / Powder Packet' },
      { name: 'piece', type: 'count', desc: 'Single Piece / Soap' },
      { name: 'tablet', type: 'count', desc: 'Single Tablet / Vati' },
      { name: 'capsule', type: 'count', desc: 'Single Capsule' },
      { name: 'strip', type: 'package', desc: 'Blister Strip' },
      { name: 'box', type: 'package', desc: 'Box / Carton' },
      { name: 'jar', type: 'package', desc: 'Herbal Jar' },
      { name: 'kg', type: 'weight', desc: 'Kilogram' },
      { name: 'gm', type: 'weight', desc: 'Gram' },
      { name: 'ml', type: 'volume', desc: 'Milliliter' },
      { name: 'ltr', type: 'volume', desc: 'Liter' },
    ];

    for (const u of units) {
      const uId = `unit-${u.name}`;
      await client.query(`
        INSERT INTO unit_master (id, unit_name, unit_type, description, is_active)
        VALUES ($1, $2, $3, $4, true)
        ON CONFLICT (unit_name) DO UPDATE SET
          unit_type = EXCLUDED.unit_type,
          description = EXCLUDED.description
      `, [uId, u.name, u.type, u.desc]);
    }

    // 6. Setup Active Business Type in system_settings
    console.log('6. Configuring Active Business Type: Ayurvedic Pharmacy...');
    await client.query(`
      INSERT INTO system_settings (key, value)
      VALUES (
        'business_type',
        jsonb_build_object(
          'typeId', 'ayurvedic_pharmacy',
          'configuredAt', NOW()::text,
          'configuredBy', 'system_setup'
        )
      )
      ON CONFLICT (key) DO UPDATE SET
        value = EXCLUDED.value,
        updated_at = CURRENT_TIMESTAMP
    `);

    // 7. Setup Fiscal Years
    console.log('7. Configuring Fiscal Years...');
    await client.query(`
      INSERT INTO fiscal_years (id, name, start_date, end_date, is_current, is_closed)
      VALUES 
        ('fy-2081-82', 'FY 2081/82 (2024/2025)', '2024-07-16', '2025-07-15', false, true),
        ('fy-2082-83', 'FY 2082/83 (2025/2026)', '2025-07-16', '2026-07-15', false, false),
        ('fy-2083-84', 'FY 2083/84 (2026/2027)', '2026-07-16', '2027-07-15', true, false)
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        is_current = EXCLUDED.is_current,
        is_closed = EXCLUDED.is_closed
    `);

    // 8. Setup Document Numbering Configs
    console.log('8. Initializing Document Numbering Configs...');
    const docConfigs = [
      { id: 'cfg-inv-main', branch: 'main', type: 'invoice', prefix: 'INV-', start: 1, current: 0, padding: 4 },
      { id: 'cfg-po-main', branch: 'main', type: 'purchase_order', prefix: 'PO-', start: 1, current: 0, padding: 4 },
      { id: 'cfg-grn-main', branch: 'main', type: 'grn', prefix: 'GRN-', start: 1, current: 0, padding: 4 },
      { id: 'cfg-quo-main', branch: 'main', type: 'quotation', prefix: 'QUO-', start: 1, current: 0, padding: 4 },
      { id: 'cfg-jv-main', branch: 'main', type: 'journal_voucher', prefix: 'JV-', start: 1, current: 0, padding: 4 },
    ];

    for (const cfg of docConfigs) {
      await client.query(`
        INSERT INTO document_numbering_configs (
          id, branch_id, document_type, prefix, starting_number, current_number, padding_digits, reset_on_fiscal_year
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, true)
        ON CONFLICT (id) DO UPDATE SET
          prefix = EXCLUDED.prefix,
          starting_number = EXCLUDED.starting_number,
          current_number = EXCLUDED.current_number
      `, [cfg.id, cfg.branch, cfg.type, cfg.prefix, cfg.start, cfg.current, cfg.padding]);
    }

    // 9. Setup Counters
    await client.query(`
      INSERT INTO counters (id, value) VALUES ('sales', 1)
      ON CONFLICT (id) DO UPDATE SET value = 1;
    `);
    await client.query(`
      INSERT INTO counters (id, value) VALUES ('purchase_orders', 1)
      ON CONFLICT (id) DO UPDATE SET value = 1;
    `);

    // 10. Setup Chart of Accounts
    console.log('9. Initializing Chart of Accounts...');
    const accounts = [
      { code: '1010', name: 'Cash in Hand', category: 'ASSET', sub: 'Current Assets', normal: 'DEBIT' },
      { code: '1020', name: 'Bank Account', category: 'ASSET', sub: 'Current Assets', normal: 'DEBIT' },
      { code: '1030', name: 'Accounts Receivable', category: 'ASSET', sub: 'Current Assets', normal: 'DEBIT' },
      { code: '1040', name: 'Inventory Asset', category: 'ASSET', sub: 'Current Assets', normal: 'DEBIT' },
      { code: '2010', name: 'Accounts Payable', category: 'LIABILITY', sub: 'Current Liabilities', normal: 'CREDIT' },
      { code: '3010', name: "Owner's Equity", category: 'EQUITY', sub: 'Capital', normal: 'CREDIT' },
      { code: '4010', name: 'Pharmacy Sales Revenue', category: 'REVENUE', sub: 'Operating Revenue', normal: 'CREDIT' },
      { code: '5010', name: 'Cost of Goods Sold (COGS)', category: 'EXPENSE', sub: 'Direct Expenses', normal: 'DEBIT' },
      { code: '5020', name: 'Dispensary Operating Expense', category: 'EXPENSE', sub: 'Operating Expenses', normal: 'DEBIT' },
    ];

    for (const acc of accounts) {
      await client.query(`
        INSERT INTO accounts_chart (code, name, category, sub_category, normal_balance, description, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, true)
        ON CONFLICT (code) DO UPDATE SET
          name = EXCLUDED.name,
          category = EXCLUDED.category,
          sub_category = EXCLUDED.sub_category,
          normal_balance = EXCLUDED.normal_balance
      `, [acc.code, acc.name, acc.category, acc.sub, acc.normal, `${acc.name} Ledger`]);
    }

    // 11. Setup Standard User Accounts with Secure Bcrypt Passwords
    console.log('10. Provisioning Application Staff Users...');
    const salt = bcrypt.genSaltSync(10);
    const usersToCreate = [
      { id: 'user-admin', email: 'admin@pos.local', name: 'System Administrator', role: 'super_admin', pass: 'Admin@12345' },
      { id: 'user-manager', email: 'manager@pos.local', name: 'Pharmacy Manager', role: 'manager', pass: 'Manager@12345' },
      { id: 'user-cashier', email: 'cashier@pos.local', name: 'Dispensary Cashier', role: 'cashier', pass: 'Cashier@12345' },
      { id: 'user-storekeeper', email: 'storekeeper@pos.local', name: 'Warehouse Storekeeper', role: 'storekeeper', pass: 'Storekeeper@12345' },
      { id: 'user-accountant', email: 'accountant@pos.local', name: 'Dispensary Accountant', role: 'accountant', pass: 'Accountant@12345' },
    ];

    for (const u of usersToCreate) {
      const hash = bcrypt.hashSync(u.pass, salt);
      await client.query(`
        INSERT INTO users (
          id, email, name, role, is_active, password_hash, must_change_password, failed_login_attempts
        ) VALUES ($1, $2, $3, $4, true, $5, false, 0)
        ON CONFLICT (email) DO UPDATE SET
          name = EXCLUDED.name,
          role = EXCLUDED.role,
          password_hash = EXCLUDED.password_hash,
          is_active = true,
          must_change_password = false,
          failed_login_attempts = 0,
          locked_until = NULL
      `, [u.id, u.email, u.name, u.role, hash]);
    }

    // 12. Import 321 Ayurvedic Medicines from Opening Stock Record
    console.log(`11. Importing ${openingStockData.length} Ayurvedic Medicines as Opening Stock...`);
    let totalStockCount = 0;
    let batchInsertCount = 0;

    for (let i = 0; i < openingStockData.length; i++) {
      const item = openingStockData[i];
      const sellingPrice = Number(item.price) || 0;
      const initialStock = Math.max(0, Number(item.stock) || 0);
      const costPrice = Math.round(sellingPrice * 0.75 * 100) / 100;
      const category = item.category || 'Ayurvedic';
      const unit = item.unit || 'piece';
      const manufacturer = item.manufacturer || 'Ayurvedic Pharmacy';
      const batchNumber = item.id === 'med-001' ? 'A343' : `OP-${item.id.replace('med-', '')}`;
      const expiryDate = '2028-03-31';

      totalStockCount += initialStock;

      // Insert into items table
      await client.query(`
        INSERT INTO items (
          id, name, nepali_name, price, stock, manufacturer, batch, category,
          expiry_date, item_code, unit, cost_price, last_purchase_date,
          min_stock_level, max_stock_level, location, is_serialized,
          generic_name, brand, requires_prescription, is_controlled, mrp, wholesale_price
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8,
          $9, $10, $11, $12, NOW(),
          5, 100, 'Main Dispensary', false,
          $2, $6, false, false, $4, $13
        )
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          nepali_name = EXCLUDED.nepali_name,
          price = EXCLUDED.price,
          stock = EXCLUDED.stock,
          manufacturer = EXCLUDED.manufacturer,
          batch = EXCLUDED.batch,
          category = EXCLUDED.category,
          expiry_date = EXCLUDED.expiry_date,
          unit = EXCLUDED.unit,
          cost_price = EXCLUDED.cost_price,
          location = EXCLUDED.location
      `, [
        item.id,
        item.name,
        item.nepaliName,
        sellingPrice,
        initialStock,
        manufacturer,
        batchNumber,
        category,
        expiryDate,
        `ITEM-${item.id.replace('med-', '')}`,
        unit,
        costPrice,
        Math.round(sellingPrice * 0.9 * 100) / 100
      ]);

      // If initial stock > 0, track in batch_inventory and stock_movements
      if (initialStock > 0) {
        const batchRes = await client.query(`
          INSERT INTO batch_inventory (
            medicine_id, batch_number, expiry_date, quantity, cost_price, received_date, location
          ) VALUES ($1, $2, $3, $4, $5, NOW(), 'Main Dispensary')
          RETURNING id
        `, [item.id, batchNumber, expiryDate, initialStock, costPrice]);

        const batchId = batchRes.rows[0]?.id;

        // Record opening stock movement
        await client.query(`
          INSERT INTO stock_movements (
            medicine_id, batch_id, movement_type, quantity, reference_type, reference_id,
            cost_price, selling_price, uom, conversion_factor, location, created_by
          ) VALUES (
            $1, $2, 'IN', $3, 'OPENING_STOCK', 'INITIAL-IMPORT',
            $4, $5, $6, 1, 'Main Dispensary', 'System Administrator'
          )
        `, [item.id, batchId, initialStock, costPrice, sellingPrice, unit]);

        batchInsertCount++;
      }
    }

    await client.query('COMMIT');

    // Save credentials log for reference
    const credPath = path.join(process.cwd(), '.credentials-local.txt');
    const credContent = `========================================================================
SHAHID SMIRITI AYURVEDIC PHARMACY - SYSTEM CREDENTIALS
Database: NeonDB (Connected & Synchronized)
Configured: ${new Date().toISOString()}
========================================================================

Admin Login:
  URL: /login
  Email: admin@pos.local
  Password: Admin@12345
  Role: super_admin

Staff Logins:
  Manager:      manager@pos.local      / Manager@12345
  Cashier:      cashier@pos.local      / Cashier@12345
  Storekeeper:  storekeeper@pos.local  / Storekeeper@12345
  Accountant:   accountant@pos.local   / Accountant@12345

Opening Stock Summary:
  Total Items Registered: ${openingStockData.length}
  Items with Initial Stock: ${batchInsertCount}
  Total Opening Units: ${totalStockCount}
========================================================================
`;
    fs.writeFileSync(credPath, credContent, 'utf-8');

    console.log('========================================================================');
    console.log('SUCCESS: Shahid Smiriti Ayurvedic Pharmacy Setup Completed!');
    console.log(`- Total Medicines Loaded: ${openingStockData.length}`);
    console.log(`- Total Initial Stock Units: ${totalStockCount}`);
    console.log(`- Batch Inventory Records Created: ${batchInsertCount}`);
    console.log('- Company Profile & Business Vertical: Ayurvedic Pharmacy (Active)');
    console.log('- Credentials saved to .credentials-local.txt');
    console.log('========================================================================');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Setup failed! Rolling back changes:', error);
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module || process.argv[1]?.includes('setup-ayurvedic-epharmacy')) {
  setupAyurvedicEPharmacy()
    .then(() => {
      console.log('Ayurvedic ePharmacy Setup finished successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Ayurvedic ePharmacy Setup failed:', err);
      process.exit(1);
    });
}
