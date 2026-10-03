import { pool } from '../lib/db';
import { purgeCatalogAndDemoData, flushOperationalData } from '../lib/db/reset-data';
import { 
  getActiveBusinessType, 
  setActiveBusinessType, 
  getBusinessTypes, 
  getUnitMasters 
} from '../lib/db/business-types';
import { getAllCategorySettings, getAttributeDefinitions } from '../lib/db/items';
import { ensureDocumentNumberingTable } from '../lib/db/document-numbering';

async function runPhaseCVerification() {
  console.log('===============================================================');
  console.log('PHASE C VERIFICATION: PRODUCTION-GRADE FACTORY RESET & SEEDING');
  console.log('===============================================================');

  const client = await pool.connect();
  try {
    await ensureDocumentNumberingTable();

    // -------------------------------------------------------------------------
    // STEP 1: PRE-POPULATE DUMMY DATA ACROSS ALL DOMAINS
    // -------------------------------------------------------------------------
    console.log('\n--- Step 1: Pre-populating test catalog, counters & numbering ---');
    
    // Insert dummy item
    await client.query(`
      INSERT INTO items (id, name, price, stock, category, unit)
      VALUES ('test-item-purge-1', 'Test Drill 500W', 4500, 10, 'Hardware', 'piece')
      ON CONFLICT (id) DO UPDATE SET stock = 10
    `);

    // Insert dummy batch
    await client.query(`
      INSERT INTO batch_inventory (medicine_id, batch_number, quantity, cost_price, expiry_date, location)
      VALUES ('test-item-purge-1', 'BATCH-PURGE-01', 10, 3000, NOW() + INTERVAL '1 year', 'main')
    `);

    // Advance counters
    await client.query(`
      INSERT INTO counters (id, value)
      VALUES ('sales', 88), ('purchase_orders', 44)
      ON CONFLICT (id) DO UPDATE SET value = 88
    `);

    // Advance document numbering for ALL FIVE document types
    const ALL_FIVE_DOC_TYPES = ['QUOTATION', 'PURCHASE_REQUISITION', 'INVOICE', 'PURCHASE_ORDER', 'GRN'];
    for (const docType of ALL_FIVE_DOC_TYPES) {
      await client.query(`
        INSERT INTO document_numbering_configs (
          id, branch_id, document_type, prefix, starting_number, current_number, padding_digits, reset_on_fiscal_year
        ) VALUES ($1, 'main', $2, $3, 1, 25, 4, true)
        ON CONFLICT (branch_id, document_type) 
        DO UPDATE SET current_number = 25, updated_at = NOW()
      `, [`docnum_main_${docType.toLowerCase()}`, docType, docType.substring(0, 3)]);
    }

    const countersBefore = await client.query(`SELECT id, value FROM counters ORDER BY id`);
    console.log('[CHECK] Counters before purge:', countersBefore.rows);

    const docNumsBefore = await client.query(`
      SELECT document_type, current_number 
      FROM document_numbering_configs 
      WHERE document_type = ANY($1)
      ORDER BY document_type
    `, [ALL_FIVE_DOC_TYPES]);
    console.log('[CHECK] ALL FIVE Document numbering configs before purge:', docNumsBefore.rows);
    if (docNumsBefore.rows.length !== 5 || docNumsBefore.rows.some(d => d.current_number !== 25)) {
      throw new Error('Step 1 Failed: Not all 5 document numbering rows were pre-seeded with current_number = 25!');
    }

    // -------------------------------------------------------------------------
    // STEP 2: GUARDRAIL TEST - REJECT INVALID CONFIRMATION PHRASE
    // -------------------------------------------------------------------------
    console.log('\n--- Step 2: Testing Confirmation Phrase Guardrail ---');
    let rejectedAsExpected = false;
    try {
      await purgeCatalogAndDemoData({
        confirmationPhrase: 'some-random-text-definitely-not-matching',
        resetBusinessConfig: true,
      });
    } catch (err: any) {
      if (err.message.includes('does not match business name')) {
        rejectedAsExpected = true;
        console.log(`[PASS] Correctly rejected invalid phrase: "${err.message}"`);
      }
    }

    if (!rejectedAsExpected) {
      throw new Error('Security failure: purgeCatalogAndDemoData must reject non-matching confirmation phrases!');
    }

    // -------------------------------------------------------------------------
    // STEP 2b: ROLE-GATE TEST - CALL POST /api/admin/reset-data AS NON-SUPER_ADMIN IN PRODUCTION
    // -------------------------------------------------------------------------
    console.log('\n--- Step 2b: Testing POST /api/admin/reset-data Role-Gating in Production (NODE_ENV != development) ---');
    
    // Ensure test users exist in database with appropriate roles
    await client.query(`
      INSERT INTO users (id, email, name, role, is_active)
      VALUES 
        ('user-test-storekeeper', 'storekeeper@pos.local', 'Test Storekeeper', 'storekeeper', true),
        ('user-test-admin', 'admin@pos.local', 'Test Admin', 'admin', true),
        ('user-test-superadmin', 'superadmin@pos.local', 'Test Super Admin', 'super_admin', true)
      ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role, is_active = true
    `);

    const { POST: resetDataHandler } = await import('../app/api/admin/reset-data/route');
    const originalNodeEnv = process.env.NODE_ENV;
    try {
      // Simulate production environment
      (process.env as any).NODE_ENV = 'production';

      // 1. Test call with 'storekeeper' role in production
      const storekeeperReq = new Request('http://localhost:3000/api/admin/reset-data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'authorization': 'Bearer user-test-storekeeper',
        },
        body: JSON.stringify({ action: 'purge_catalog', confirmationPhrase: 'reset to factory defaults' }),
      });
      const storekeeperRes = await resetDataHandler(storekeeperReq);
      const storekeeperBody = await storekeeperRes.json();
      console.log(`[CHECK] Storekeeper in production response status: ${storekeeperRes.status} (expected 403)`);
      if (storekeeperRes.status !== 403) {
        throw new Error(`Expected 403 Forbidden for storekeeper in production, got ${storekeeperRes.status}: ${JSON.stringify(storekeeperBody)}`);
      }

      // 2. Test call with standard 'admin' role in production
      const adminReq = new Request('http://localhost:3000/api/admin/reset-data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'authorization': 'Bearer user-test-admin',
        },
        body: JSON.stringify({ action: 'purge_catalog', confirmationPhrase: 'reset to factory defaults' }),
      });
      const adminRes = await resetDataHandler(adminReq);
      const adminBody = await adminRes.json();
      console.log(`[CHECK] Admin in production response status: ${adminRes.status} (expected 403)`);
      if (adminRes.status !== 403) {
        throw new Error(`Expected 403 Forbidden for admin in production, got ${adminRes.status}: ${JSON.stringify(adminBody)}`);
      }

      // 3. Test call with 'super_admin' role in production (must NOT be 403)
      const superAdminReq = new Request('http://localhost:3000/api/admin/reset-data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'authorization': 'Bearer user-test-superadmin',
        },
        body: JSON.stringify({ action: 'flush' }),
      });
      const superAdminRes = await resetDataHandler(superAdminReq);
      console.log(`[CHECK] Super Admin in production response status: ${superAdminRes.status} (expected 200)`);
      if (superAdminRes.status !== 200) {
        const superAdminBody = await superAdminRes.json();
        throw new Error(`Expected 200 OK for super_admin in production, got ${superAdminRes.status}: ${JSON.stringify(superAdminBody)}`);
      }

      console.log('[PASS] Step 2b Passed: Non-super_admin users (storekeeper, admin) are strictly denied 403 in production, while super_admin succeeds.');
    } finally {
      (process.env as any).NODE_ENV = originalNodeEnv;
    }

    // -------------------------------------------------------------------------
    // STEP 3: EXECUTE SUPER ADMIN FACTORY RESET
    // -------------------------------------------------------------------------
    console.log('\n--- Step 3: Executing Super Admin Factory Reset (resetBusinessConfig = true) ---');
    const resetResult = await purgeCatalogAndDemoData({
      confirmationPhrase: 'reset to factory defaults',
      resetBusinessConfig: true,
      performedByUserId: 'user-super-admin',
      performedByUserName: 'Platform Super Administrator',
    });

    console.log('[INFO] Reset result summary:', {
      businessConfigReset: resetResult.businessConfigReset,
      purgedItems: resetResult.purgedMasterData.medicinesPurged,
      categorySettingsPurged: resetResult.purgedMasterData.categorySettingsPurged,
      attributeDefinitionsPurged: resetResult.purgedMasterData.attributeDefinitionsPurged,
      countersReset: resetResult.operationalReset.resetCounters,
      documentNumberingReset: resetResult.operationalReset.documentNumberingReset,
    });

    // -------------------------------------------------------------------------
    // STEP 4: VERIFY ZERO ROWS IN TRANSACTIONAL & CATALOG TABLES
    // -------------------------------------------------------------------------
    console.log('\n--- Step 4: Verifying Zero Rows in Catalog & Operational Tables ---');
    const tableChecks = [
      'items',
      'medicines',
      'batch_inventory',
      'stock_movements',
      'sales',
      'sale_items',
      'purchase_orders',
      'purchase_order_items',
      'quotations',
      'quotation_items',
      'grns',
      'grn_items',
      'purchase_requisitions',
      'purchase_requisition_items',
      'uom_conversions',
      'suppliers',
      'customers',
      'item_attribute_values',
    ];

    for (const tbl of tableChecks) {
      const res = await client.query(`SELECT count(*) FROM "${tbl}"`);
      const count = parseInt(res.rows[0].count, 10);
      console.log(`[CHECK] Table "${tbl}": ${count} rows (expected 0)`);
      if (count !== 0) {
        throw new Error(`Table "${tbl}" has ${count} rows after purge! Expected 0.`);
      }
    }
    console.log('[PASS] All catalog and transactional tables are 100% empty.');

    // -------------------------------------------------------------------------
    // STEP 5: VERIFY DUAL NUMBERING SYSTEM RESTARTED TO INITIAL VALUES
    // -------------------------------------------------------------------------
    console.log('\n--- Step 5: Verifying Dual Numbering Systems Reset ---');
    const countersAfter = await client.query(`SELECT id, value FROM counters ORDER BY id`);
    console.log('[CHECK] Counters after reset:', countersAfter.rows);
    for (const c of countersAfter.rows) {
      if (c.value !== 1) {
        throw new Error(`Counter ${c.id} value is ${c.value}, expected 1!`);
      }
    }

    const docNumsAfter = await client.query(`SELECT document_type, current_number FROM document_numbering_configs`);
    console.log('[CHECK] Document numbering configs after reset:', docNumsAfter.rows);
    for (const d of docNumsAfter.rows) {
      if (d.current_number !== 0) {
        throw new Error(`Document numbering ${d.document_type} current_number is ${d.current_number}, expected 0!`);
      }
    }
    console.log('[PASS] Dual numbering systems (counters=1, document_numbering_configs=0) successfully restarted.');

    // -------------------------------------------------------------------------
    // STEP 6: VERIFY BUSINESS CONFIGURATION IS BLANK SLATE
    // -------------------------------------------------------------------------
    console.log('\n--- Step 6: Verifying Business Config is in Blank-Slate State ---');
    const catSettings = await getAllCategorySettings();
    const attrDefs = await getAttributeDefinitions();
    const activeVertical = await getActiveBusinessType();

    console.log(`[CHECK] category_settings count: ${catSettings.length} (expected 0)`);
    console.log(`[CHECK] item_attribute_definitions count: ${attrDefs.length} (expected 0)`);
    console.log(`[CHECK] getActiveBusinessType().isConfigured: ${activeVertical.isConfigured} (expected false)`);

    if (catSettings.length !== 0 || attrDefs.length !== 0 || activeVertical.isConfigured !== false) {
      throw new Error('Business configuration was not properly reset to a blank slate!');
    }
    console.log('[PASS] Deployment is in a true pristine blank-slate state.');

    // -------------------------------------------------------------------------
    // STEP 7: VERIFY TEMPLATES & COMPANY INFO REMAIN PRESERVED
    // -------------------------------------------------------------------------
    console.log('\n--- Step 7: Verifying Master Templates & Company Info Preserved ---');
    const businessTypes = await getBusinessTypes();
    const units = await getUnitMasters();
    const compRes = await client.query(`SELECT name, pan FROM company_info LIMIT 1`);
    const auditRes = await client.query(`
      SELECT user_name, table_name, action, record_id, timestamp, old_value 
      FROM audit_trail 
      WHERE record_id = 'PURGE_ALL' 
      ORDER BY timestamp DESC LIMIT 1
    `);

    console.log(`[CHECK] business_types preserved: ${businessTypes.length} templates (expected >= 6)`);
    console.log(`[CHECK] unit_master preserved: ${units.length} units (expected > 0)`);
    console.log(`[CHECK] company_info preserved: ${compRes.rows[0]?.name} (PAN: ${compRes.rows[0]?.pan})`);
    console.log(`[CHECK] audit_trail logged:`, {
      user_name: auditRes.rows[0]?.user_name,
      table_name: auditRes.rows[0]?.table_name,
      action: auditRes.rows[0]?.action,
      affectedTablesCount: auditRes.rows[0]?.old_value?.affectedTables?.length,
      hasDeletedOperationalRecords: !!auditRes.rows[0]?.old_value?.deletedOperationalRecords,
      hasPurgedMasterData: !!auditRes.rows[0]?.old_value?.purgedMasterData,
    });

    const auditOldValue = auditRes.rows[0]?.old_value;
    if (!businessTypes.length || !units.length || !compRes.rows[0]?.name || !auditRes.rows[0]) {
      throw new Error('Preserved templates, company_info, or audit trail was missing or corrupted!');
    }

    if (
      !auditOldValue?.affectedTables ||
      auditOldValue.affectedTables.length < 20 ||
      auditOldValue.deletedOperationalRecords?.sales === undefined ||
      auditOldValue.deletedOperationalRecords?.purchaseOrders === undefined ||
      auditOldValue.deletedOperationalRecords?.grns === undefined ||
      auditOldValue.deletedOperationalRecords?.quotations === undefined ||
      auditOldValue.purgedMasterData?.suppliers === undefined ||
      auditOldValue.purgedMasterData?.customers === undefined ||
      auditOldValue.purgedMasterData?.items === undefined
    ) {
      throw new Error('Audit trail oldValue does not contain full breakdown of affected tables and purged records!');
    }
    console.log('[PASS] All template definitions, company info, and comprehensive audit trail are securely preserved.');

    // -------------------------------------------------------------------------
    // STEP 8: RESEED CLEAN VERTICAL (HARDWARE) FROM SETUP WIZARD SERVICE
    // -------------------------------------------------------------------------
    console.log('\n--- Step 8: Reseeding Fresh Vertical (Hardware) ---');
    const seedResult = await setActiveBusinessType('hardware', 'user-super-admin');
    console.log('[INFO] Hardware deployment result:', {
      success: seedResult.success,
      typeId: seedResult.typeId,
      template: seedResult.template.displayName,
    });

    const activeAfterHardware = await getActiveBusinessType();
    const hardwareCatSettings = await getAllCategorySettings();
    const hardwareAttrDefs = await getAttributeDefinitions();

    console.log(`[CHECK] Active Type: ${activeAfterHardware.typeId} (isConfigured: ${activeAfterHardware.isConfigured})`);
    console.log(`[CHECK] Hardware Categories Seeded: ${hardwareCatSettings.map(c => c.categoryName).join(', ')}`);
    console.log(`[CHECK] Hardware Attributes Seeded: ${hardwareAttrDefs.map(a => a.name).join(', ')}`);

    // Verify Hardware Specifics
    const powerTools = hardwareCatSettings.find(c => c.categoryName.toLowerCase() === 'power tools');
    if (!powerTools || !powerTools.trackSerialNumber) {
      throw new Error('Hardware Power Tools category must have trackSerialNumber = true!');
    }

    // Verify NO leftover pharmacy fields
    const hasDosageForm = hardwareAttrDefs.some(a => a.code === 'dosage_form');
    const hasStrength = hardwareAttrDefs.some(a => a.code === 'strength');
    if (hasDosageForm || hasStrength) {
      throw new Error('Leftover pharmacy attributes found in hardware deployment!');
    }

    console.log('[PASS] Hardware vertical seeded cleanly with zero leftover pharmacy conflicts.');

    console.log('\n===============================================================');
    console.log('✅ ALL PHASE C VERIFICATION TESTS PASSED SUCCESSFULLY!');
    console.log('===============================================================');
  } finally {
    client.release();
  }
}

runPhaseCVerification().catch((err) => {
  console.error('\n❌ PHASE C VERIFICATION FAILED:', err);
  process.exit(1);
});
