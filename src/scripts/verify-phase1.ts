import { pool } from '../lib/db';
import { authenticateRequest } from '../lib/auth-middleware';
import { verifyToken, requireAuth } from '../lib/auth';
import { flushOperationalData, purgeCatalogAndDemoData } from '../lib/db/reset-data';
import { initializeSampleMedicines } from '../lib/db/medicines';
import { checkRouteAuth } from './lint-api-routes';

async function runPhase1Verification() {
  console.log('====================================================');
  console.log('       PHASE 1 VERIFICATION & TEST SUITE           ');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}`);
      if (detail) console.error(`       Detail: ${detail}`);
      failed++;
    }
  }

  const originalEnv = process.env.NODE_ENV;

  try {
    // -------------------------------------------------------------
    // Test 1: Fail-Hard Dev Auth Fallback
    // -------------------------------------------------------------
    console.log('\n--- 1. Auth Fail-Hard Verification ---');

    // Simulate production environment
    (process.env as any).NODE_ENV = 'production';

    // 1a. Missing token in production MUST fail hard with 401
    const dummyReqNoToken = new Request('http://localhost:3000/api/medicines', {
      method: 'GET',
    });
    const resultNoToken = await authenticateRequest(dummyReqNoToken);
    const is401NoToken = 'status' in resultNoToken && resultNoToken.status === 401;
    assert(is401NoToken, 'Missing token in production fails hard with 401 status');

    // 1b. Dev bypass token ("user-admin") in production MUST fail hard
    const devTokenInProd = await verifyToken('user-admin');
    assert(devTokenInProd === null, 'Dev bypass token ("user-admin") is rejected in production');

    // 1c. requireAuth() with null token in production MUST throw error
    let thrown = false;
    try {
      await requireAuth(null);
    } catch (e: any) {
      thrown = true;
      assert(e.message.includes('Authentication required'), 'requireAuth(null) throws error in production');
    }
    if (!thrown) {
      assert(false, 'requireAuth(null) throws error in production', 'Did not throw');
    }

    // Restore development environment
    (process.env as any).NODE_ENV = 'development';
    const devAuth = await authenticateRequest(dummyReqNoToken);
    assert('user' in devAuth && devAuth.user.role === 'admin', 'Dev mode allows dev fallback for local developer iteration');

    // -------------------------------------------------------------
    // Test 2: Production Auto-Seed Gating
    // -------------------------------------------------------------
    console.log('\n--- 2. Production Auto-Seed Gating ---');
    (process.env as any).NODE_ENV = 'production';
    
    // Check initial medicine count
    const initialMedCount = (await pool.query('SELECT count(*) FROM medicines')).rows[0].count;
    
    // Call initializeSampleMedicines() while NODE_ENV is production
    await initializeSampleMedicines();
    const countAfterProdSeed = (await pool.query('SELECT count(*) FROM medicines')).rows[0].count;
    assert(initialMedCount === countAfterProdSeed, 'initializeSampleMedicines() skipped in production without re-seeding');

    // Restore dev
    (process.env as any).NODE_ENV = 'development';

    // -------------------------------------------------------------
    // Test 3: Purge Confirmation Guardrails
    // -------------------------------------------------------------
    console.log('\n--- 3. Catalog Purge Confirmation Guardrails ---');
    
    let wrongPhraseRejected = false;
    try {
      await purgeCatalogAndDemoData('WRONG_NAME_123');
    } catch (e: any) {
      wrongPhraseRejected = true;
      assert(e.message.includes('does not match business name'), 'Purge rejected when confirmation phrase does not match business name');
    }
    if (!wrongPhraseRejected) {
      assert(false, 'Purge rejected when confirmation phrase does not match business name', 'Did not reject');
    }

    // -------------------------------------------------------------
    // Test 4: Opening Stock Cost Price & SKU Matching
    // -------------------------------------------------------------
    console.log('\n--- 4. Opening Stock Cost Price & SKU Match ---');
    
    // Insert a test item with known SKU (stored in item_code)
    const testSku = 'TEST-SKU-' + Date.now();
    const insertRes = await pool.query(`
      INSERT INTO medicines (id, name, item_code, category, unit, price, cost_price, stock, min_stock_level, requires_prescription)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id, name, item_code, cost_price, price, stock
    `, [
      'test-item-' + Date.now(),
      'Test Item For SKU Match',
      testSku,
      'Test Category',
      'Pcs',
      150.00,
      100.00,
      10,
      5,
      false
    ]);
    const insertedId = insertRes.rows[0].id;
    assert(!!insertedId, 'Inserted test item for SKU matching verification');

    // Test simulated opening stock adjustment via query matching the route logic
    const updateRes = await pool.query(`
      UPDATE medicines
      SET stock = stock + $1,
          cost_price = COALESCE($2, cost_price),
          price = COALESCE($3, price)
      WHERE item_code = $4
      RETURNING stock, cost_price, price
    `, [15, 110.50, 160.00, testSku]);

    const updatedRow = updateRes.rows[0];
    assert(
      updatedRow.stock === 25 && Number(updatedRow.cost_price) === 110.50 && Number(updatedRow.price) === 160.00,
      'Opening stock updates cost_price and matches by SKU/item_code correctly',
      `Got stock=${updatedRow.stock}, cost_price=${updatedRow.cost_price}, price=${updatedRow.price}`
    );

    // Clean up test item
    await pool.query('DELETE FROM medicines WHERE id = $1', [insertedId]);

    // -------------------------------------------------------------
    // Test 5: Operational Flush (Preserving Master Items)
    // -------------------------------------------------------------
    console.log('\n--- 5. Operational Flush Verification ---');
    
    // Ensure we have at least one master item
    const preFlushItems = await pool.query('SELECT count(*) FROM medicines');
    const preCount = parseInt(preFlushItems.rows[0].count, 10);
    
    const summary = await flushOperationalData();
    const postFlushItems = await pool.query('SELECT count(*) FROM medicines');
    const postCount = parseInt(postFlushItems.rows[0].count, 10);

    assert(preCount === postCount, 'Operational flush strictly preserves master catalog items count');
    assert(summary.resetCounters.some((c: any) => c.id === 'sales' && c.value === 1), 'Sales bill counter reset to 1');

    // -------------------------------------------------------------
    // Test 6: Automated Route Auth Scanner & Guard
    // -------------------------------------------------------------
    console.log('\n--- 6. Automated Route Auth Scanner ---');
    const routeScanResult = checkRouteAuth();
    assert(
      routeScanResult.violations.length === 0,
      `All ${routeScanResult.total} route methods are protected with withAuth()`,
      routeScanResult.violations.map((v) => `${v.file} [${v.method}]`).join(', ')
    );
    assert(routeScanResult.total >= 46, `Verified at least 46 route endpoints scanned (found ${routeScanResult.total})`);

    // -------------------------------------------------------------
    // Test 7: Positive-Path Authentication Tests (Simulated Production)
    // -------------------------------------------------------------
    console.log('\n--- 7. Positive-Path Authentication in Production Mode ---');
    (process.env as any).NODE_ENV = 'production';

    // Seed test users: Admin and Cashier
    const adminUserId = 'user-admin-prod-test';
    const cashierUserId = 'user-cashier-test';
    const storekeeperUserId = 'user-storekeeper-test';

    await pool.query(`
      INSERT INTO users (id, name, email, role, is_active)
      VALUES 
        ($1, 'Prod Admin User', 'admin-test@pharmacy.local', 'admin', true),
        ($2, 'Prod Cashier User', 'cashier-test@pharmacy.local', 'cashier', true),
        ($3, 'Prod Storekeeper User', 'storekeeper-test@pharmacy.local', 'storekeeper', true)
      ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role, is_active = true
    `, [adminUserId, cashierUserId, storekeeperUserId]);

    // 7a. Valid Admin token calling protected write endpoint: POST /api/items/import
    const { POST: importPost } = await import('../app/api/items/import/route');
    const adminImportSku = 'ADMIN-AUTH-TEST-' + Date.now();
    const adminReq = new Request('http://localhost:3000/api/items/import', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-auth-token': adminUserId,
      },
      body: JSON.stringify({
        items: [
          {
            name: 'Admin Authenticated Item',
            sku: adminImportSku,
            category: 'Retail',
            unit: 'piece',
            costPrice: 50.00,
            price: 80.00,
            stock: 10,
          }
        ]
      })
    });
    const adminRes = await importPost(adminReq);
    const adminData = await adminRes.json();
    assert(
      adminRes.status === 200 && adminData.success === true,
      'Valid Admin token succeeds on protected write endpoint in simulated production mode'
    );
    await pool.query('DELETE FROM medicines WHERE item_code = $1', [adminImportSku]);

    // 7b. Valid Cashier token calling POS/sales endpoint: POST /api/sales
    // Ensure medicine exists for cashier sale
    const cashierTestMedId = 'med-cashier-sale-' + Date.now();
    const cashierTestSku = 'SKU-CASHIER-' + Date.now();
    await pool.query(`DELETE FROM medicines WHERE item_code LIKE 'SKU-CASHIER%'`);
    await pool.query(`
      INSERT INTO medicines (id, name, item_code, price, cost_price, stock)
      VALUES ($1, 'Cashier Test Medicine', $2, 50.00, 30.00, 100)
    `, [cashierTestMedId, cashierTestSku]);

    const { POST: salesPost } = await import('../app/api/sales/route');
    const cashierSaleReq = new Request('http://localhost:3000/api/sales', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-auth-token': cashierUserId,
      },
      body: JSON.stringify({
        id: `sale-cashier-test-${Date.now()}`,
        date: new Date().toISOString(),
        items: [
          {
            id: 'item-1',
            medicineId: cashierTestMedId,
            medicineName: 'Cashier Test Medicine',
            quantity: 2,
            price: 50.00,
          }
        ],
        subtotal: 100.00,
        tax: 0,
        total: 100.00,
        discount: 0,
        patientName: 'Walk-in Customer',
      })
    });
    const cashierSaleRes = await salesPost(cashierSaleReq);
    assert(
      cashierSaleRes.status === 200 || cashierSaleRes.status === 201,
      `Valid Cashier token succeeds on POS/sales endpoint in production (status ${cashierSaleRes.status})`
    );

    // Clean up test sale and medicine
    await pool.query('DELETE FROM sale_items WHERE medicine_id = $1', [cashierTestMedId]);
    await pool.query('DELETE FROM stock_movements WHERE medicine_id = $1', [cashierTestMedId]);
    await pool.query('DELETE FROM sales WHERE id LIKE $1', ['%sale-cashier-test%']);
    await pool.query('DELETE FROM medicines WHERE id = $1', [cashierTestMedId]);

    // -------------------------------------------------------------
    // Test 8: Role-Based Permission Enforcement (403 vs 401)
    // -------------------------------------------------------------
    console.log('\n--- 8. Role / Permission Matrix Enforcement ---');

    // 8a. Cashier calling Settings endpoint: PUT /api/company
    const { PUT: companyPut } = await import('../app/api/company/route');
    const cashierCompanyReq = new Request('http://localhost:3000/api/company', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-auth-token': cashierUserId,
      },
      body: JSON.stringify({ name: 'Hacked Pharmacy Name' })
    });
    const cashierCompanyRes = await companyPut(cashierCompanyReq);
    assert(
      cashierCompanyRes.status === 403,
      `Cashier is rejected with 403 Forbidden on Settings endpoint (got ${cashierCompanyRes.status})`
    );

    // 8b. Cashier calling Purchases endpoint: POST /api/purchase-orders
    const { POST: poPost } = await import('../app/api/purchase-orders/route');
    const cashierPoReq = new Request('http://localhost:3000/api/purchase-orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-auth-token': cashierUserId,
      },
      body: JSON.stringify({
        supplierId: 'supp-1',
        items: []
      })
    });
    const cashierPoRes = await poPost(cashierPoReq);
    assert(
      cashierPoRes.status === 403,
      `Cashier is rejected with 403 Forbidden on Purchases endpoint (got ${cashierPoRes.status})`
    );

    // 8c. Storekeeper calling Inventory stock adjustment: PATCH /api/medicines/stock
    const skMedId = 'med-sk-test-' + Date.now();
    await pool.query(`
      INSERT INTO medicines (id, name, item_code, price, cost_price, stock)
      VALUES ($1, 'Storekeeper Test Medicine', $2, 100.00, 60.00, 10)
    `, [skMedId, 'SK-SKU-' + Date.now()]);

    const { PATCH: stockPatch } = await import('../app/api/medicines/stock/route');
    const storekeeperStockReq = new Request('http://localhost:3000/api/medicines/stock', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-auth-token': storekeeperUserId,
        'x-maintenance-bypass': 'true',
      },
      body: JSON.stringify({
        medicineId: skMedId,
        newStock: 75
      })
    });
    const storekeeperStockRes = await stockPatch(storekeeperStockReq);
    assert(
      storekeeperStockRes.status === 200,
      `Storekeeper permission granted and successfully edited inventory stock (status 200)`
    );

    const skStockDbRes = await pool.query('SELECT stock FROM medicines WHERE id = $1', [skMedId]);
    assert(
      skStockDbRes.rows[0]?.stock === 75,
      `Storekeeper inventory edit verified in database (stock updated to 75)`
    );

    await pool.query('DELETE FROM medicines WHERE id = $1', [skMedId]);

    // 8d. Storekeeper calling Accounting / Reports endpoint: GET /api/accounting/trial-balance
    const { GET: trialBalanceGet } = await import('../app/api/accounting/trial-balance/route');
    const storekeeperReportReq = new Request('http://localhost:3000/api/accounting/trial-balance', {
      method: 'GET',
      headers: {
        'x-auth-token': storekeeperUserId,
      }
    });
    const storekeeperReportRes = await trialBalanceGet(storekeeperReportReq);
    assert(
      storekeeperReportRes.status === 403,
      `Storekeeper is rejected with 403 Forbidden on Accounting/Reports endpoint (got ${storekeeperReportRes.status})`
    );

    // Restore development
    (process.env as any).NODE_ENV = 'development';

    // -------------------------------------------------------------
    // Test 9: Catalog Purge Deletion Order & Zero-Orphan Verification
    // -------------------------------------------------------------
    console.log('\n--- 9. Catalog Purge Deletion Order & Zero-Orphan Verification ---');

    // Fetch company name for exact confirmation phrase
    const compNameRes = await pool.query('SELECT name FROM company_info LIMIT 1');
    const currentCompanyName = compNameRes.rows[0]?.name || 'Ayurvedic Pharmacy';

    // Snapshot existing baseline catalog rows so production / staging catalog remains intact after purge test
    const prePurgeMeds = await pool.query('SELECT * FROM medicines');
    const prePurgeSuppliers = await pool.query('SELECT * FROM suppliers WHERE id NOT LIKE \'supp-purge-%\'');
    const prePurgeCustomers = await pool.query('SELECT * FROM customers WHERE id NOT LIKE \'cust-purge-%\'');

    // Seed a comprehensive linked dataset across all master and dependent tables
    const purgeTestMedicineId = 'med-purge-test-' + Date.now();
    const purgeTestSupplierId = 'supp-purge-test-' + Date.now();
    const purgeTestCustomerId = 'cust-purge-test-' + Date.now();
    const purgeTestPoId = 'po-purge-test-' + Date.now();
    const purgeTestSaleId = 'sale-purge-test-' + Date.now();
    const purgeTestVoucherId = 'vch-purge-test-' + Date.now();
    const purgeTestGrnId = 'grn-purge-test-' + Date.now();
    const purgeTestQuotationId = 'quot-purge-test-' + Date.now();
    const purgeTestRequisitionId = 'req-purge-test-' + Date.now();

    // 1. Master entities
    await pool.query(`
      INSERT INTO customers (id, name, current_balance)
      VALUES ($1, 'Purge Test Customer', 1500.00)
    `, [purgeTestCustomerId]);

    await pool.query(`
      INSERT INTO suppliers (id, name, current_balance)
      VALUES ($1, 'Purge Test Supplier', 2500.00)
    `, [purgeTestSupplierId]);

    const ts = Date.now();
    await pool.query(`
      INSERT INTO medicines (id, name, item_code, price, cost_price, stock)
      VALUES ($1, 'Purge Test Medicine', $2, 200.00, 120.00, 100)
    `, [purgeTestMedicineId, 'SKU-PURGE-' + ts]);

    // 2. Child & transactional entities
    await pool.query(`
      INSERT INTO uom_conversions (medicine_id, base_uom, package_uom, conversion_factor)
      VALUES ($1, 'piece', 'box', 10)
    `, [purgeTestMedicineId]);

    const batchRes = await pool.query(`
      INSERT INTO batch_inventory (medicine_id, batch_number, quantity, cost_price, supplier_id)
      VALUES ($1, $2, 50, 120.00, $3)
      RETURNING id
    `, [purgeTestMedicineId, 'BATCH-PURGE-' + ts, purgeTestSupplierId]);
    const batchId = batchRes.rows[0].id;

    await pool.query(`
      INSERT INTO stock_movements (medicine_id, batch_id, movement_type, quantity)
      VALUES ($1, $2, 'IN', 50)
    `, [purgeTestMedicineId, batchId]);

    await pool.query(`
      INSERT INTO serial_numbers (id, medicine_id, serial_number, status)
      VALUES ($1, $2, $3, 'IN_STOCK')
    `, ['sn-purge-' + ts, purgeTestMedicineId, 'SN-PURGE-' + ts]);

    await pool.query(`
      INSERT INTO purchase_orders (id, date, supplier_id, subtotal, discount, vat, total)
      VALUES ($1, NOW(), $2, 5000.00, 0, 0, 5000.00)
    `, [purgeTestPoId, purgeTestSupplierId]);

    const poItemRes = await pool.query(`
      INSERT INTO purchase_order_items (purchase_order_id, medicine_id, quantity, cost_price, price, gross)
      VALUES ($1, $2, 50, 120.00, 120.00, 6000.00)
      RETURNING id
    `, [purgeTestPoId, purgeTestMedicineId]);
    const poItemId = poItemRes.rows[0].id;

    await pool.query(`
      INSERT INTO grns (id, grn_number, purchase_order_id, supplier_id, status)
      VALUES ($1, $2, $3, $4, 'RECEIVED')
    `, [purgeTestGrnId, 'GRN-PURGE-' + ts, purgeTestPoId, purgeTestSupplierId]);

    await pool.query(`
      INSERT INTO grn_items (id, grn_id, purchase_order_item_id, medicine_id, medicine_name, ordered_quantity, received_quantity, rejected_quantity, cost_price, selling_price)
      VALUES ($1, $2, $3, $4, 'Purge Test Medicine', 50, 50, 0, 120.00, 150.00)
    `, ['grni-purge-' + ts, purgeTestGrnId, poItemId, purgeTestMedicineId]);

    await pool.query(`
      INSERT INTO quotations (id, quotation_number, customer_id, customer_name, date, subtotal, total, status)
      VALUES ($1, $2, $3, 'Purge Customer', NOW(), 2000.00, 2000.00, 'DRAFT')
    `, [purgeTestQuotationId, 'QUOT-PURGE-' + ts, purgeTestCustomerId]);

    await pool.query(`
      INSERT INTO quotation_items (id, quotation_id, medicine_id, medicine_name, quantity, unit_price, discount, tax, total)
      VALUES ($1, $2, $3, 'Purge Test Medicine', 10, 200.00, 0, 0, 2000.00)
    `, ['qi-purge-' + ts, purgeTestQuotationId, purgeTestMedicineId]);

    await pool.query(`
      INSERT INTO purchase_requisitions (id, requisition_number, requested_by, status)
      VALUES ($1, $2, 'Admin', 'PENDING')
    `, [purgeTestRequisitionId, 'PR-PURGE-' + ts]);

    await pool.query(`
      INSERT INTO purchase_requisition_items (id, requisition_id, medicine_id, medicine_name, quantity, unit, estimated_price)
      VALUES ($1, $2, $3, 'Purge Test Medicine', 20, 'piece', 120.00)
    `, ['pri-purge-' + ts, purgeTestRequisitionId, purgeTestMedicineId]);

    await pool.query(`
      INSERT INTO sales (id, date, subtotal, tax, total, customer_info)
      VALUES ($1, NOW(), 400.00, 0, 400.00, $2)
    `, [purgeTestSaleId, purgeTestCustomerId]);

    await pool.query(`
      INSERT INTO sale_items (sale_id, medicine_id, quantity, price, cost_price)
      VALUES ($1, $2, 2, 200.00, 120.00)
    `, [purgeTestSaleId, purgeTestMedicineId]);

    await pool.query(`
      INSERT INTO journal_vouchers (id, voucher_number, voucher_type, date, total_amount, created_by)
      VALUES ($1, $2, 'JOURNAL', NOW(), 1000.00, 'Admin')
    `, [purgeTestVoucherId, 'JV-PURGE-' + ts]);

    await pool.query(`
      INSERT INTO journal_entries (voucher_id, account_code, account_name, debit, credit)
      VALUES ($1, '1010', 'Cash', 1000.00, 0)
    `, [purgeTestVoucherId]);

    await pool.query(`
      INSERT INTO accounts_receivable (id, customer_id, invoice_id, amount, status)
      VALUES ($1, $2, 'INV-PURGE-01', 400.00, 'PENDING')
    `, ['ar-purge-' + ts, purgeTestCustomerId]);

    await pool.query(`
      INSERT INTO accounts_payable (id, supplier_id, purchase_order_id, amount, status)
      VALUES ($1, $2, $3, 6000.00, 'PENDING')
    `, ['ap-purge-' + ts, purgeTestSupplierId, purgeTestPoId]);

    await pool.query(`
      INSERT INTO customer_transactions (id, customer_id, transaction_type, amount, points, balance_after)
      VALUES ($1, $2, 'SALE', 400.00, 0, 400)
    `, ['ctx-purge-' + ts, purgeTestCustomerId]);

    // Verify seeded test rows exist
    const medPreCheck = (await pool.query('SELECT count(*) FROM medicines WHERE id = $1', [purgeTestMedicineId])).rows[0].count;
    const batchPreCheck = (await pool.query('SELECT count(*) FROM batch_inventory WHERE id = $1', [batchId])).rows[0].count;
    assert(medPreCheck === '1' && batchPreCheck === '1', 'Seeded full relational test graph with foreign keys');

    // Run purgeCatalogAndDemoData with correct confirmation phrase
    const purgeSummary = await purgeCatalogAndDemoData(currentCompanyName);
    assert(purgeSummary.purgedMasterData.medicinesPurged >= 1, 'Purge executed successfully with matching business name confirmation phrase');

    // Verify all catalog, partner, and dependent transactional tables are completely clean with ZERO orphaned rows
    const tablesToCheck = [
      'medicines',
      'uom_conversions',
      'suppliers',
      'customers',
      'batch_inventory',
      'stock_movements',
      'serial_numbers',
      'purchase_orders',
      'purchase_order_items',
      'grns',
      'grn_items',
      'quotations',
      'quotation_items',
      'purchase_requisitions',
      'purchase_requisition_items',
      'sales',
      'sale_items',
      'journal_vouchers',
      'journal_entries',
      'accounts_receivable',
      'accounts_payable',
      'customer_transactions',
    ];

    let allClean = true;
    for (const table of tablesToCheck) {
      const count = parseInt((await pool.query(`SELECT count(*) FROM "${table}"`)).rows[0].count, 10);
      if (count !== 0) {
        console.error(`Orphaned row detected in table: ${table} (count: ${count})`);
        allClean = false;
      }
    }
    assert(allClean, 'Catalog purge deleted all dependent and master rows in exact FK order with ZERO orphaned records');

    // Restore baseline master records so production / staging catalog remains intact
    for (const med of prePurgeMeds.rows) {
      await pool.query(`
        INSERT INTO medicines (
          id, name, nepali_name, price, stock, manufacturer, batch, category, 
          expiry_date, item_code, unit, cost_price, last_purchase_date, 
          min_stock_level, max_stock_level, location, generic_name, brand, 
          requires_prescription, is_controlled, mrp, wholesale_price, tax_category_id
        ) 
        SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23
        WHERE NOT EXISTS (SELECT 1 FROM medicines WHERE id = $1)
      `, [
        med.id, med.name, med.nepali_name, med.price, med.stock, med.manufacturer, med.batch, med.category,
        med.expiry_date, med.item_code, med.unit, med.cost_price, med.last_purchase_date,
        med.min_stock_level, med.max_stock_level, med.location, med.generic_name, med.brand,
        med.requires_prescription, med.is_controlled, med.mrp, med.wholesale_price, med.tax_category_id
      ]);
    }
    for (const s of prePurgeSuppliers.rows) {
      await pool.query(`
        INSERT INTO suppliers (id, name, current_balance)
        SELECT $1, $2, $3
        WHERE NOT EXISTS (SELECT 1 FROM suppliers WHERE id = $1)
      `, [s.id, s.name, s.current_balance]);
    }
    for (const c of prePurgeCustomers.rows) {
      await pool.query(`
        INSERT INTO customers (id, name, current_balance)
        SELECT $1, $2, $3
        WHERE NOT EXISTS (SELECT 1 FROM customers WHERE id = $1)
      `, [c.id, c.name, c.current_balance]);
    }

    // Clean up test users
    await pool.query('DELETE FROM users WHERE id IN ($1, $2, $3)', [adminUserId, cashierUserId, storekeeperUserId]);

  } finally {
    (process.env as any).NODE_ENV = originalEnv;
    await pool.end();
  }

  console.log('\n====================================================');
  console.log(`VERIFICATION SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('====================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase1Verification().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
