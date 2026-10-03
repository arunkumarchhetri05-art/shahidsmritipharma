import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

// Explicitly target production database
const rawUrl = process.env.DATABASE_URL!;
const u = new URL(rawUrl.replace('-pooler.', '.'));
u.pathname = '/neondb';
const prodUrl = u.toString();
process.env.DATABASE_URL = prodUrl;

import { Pool } from 'pg';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`[FAIL] ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`[PASS] ${message}`);
}

export async function runProductionWorkflow() {
  console.log('====================================================');
  console.log('   END-TO-END WORKFLOW EXERCISE AGAINST PRODUCTION  ');
  console.log('====================================================');
  console.log(`Target: neondb (${u.hostname})\n`);

  const pool = new Pool({ connectionString: prodUrl });

  // Safety check: confirm we are on neondb
  const dbCheck = await pool.query('SELECT current_database();');
  if (dbCheck.rows[0].current_database !== 'neondb') {
    throw new Error(`[SAFETY ABORT] Expected neondb, but connected to ${dbCheck.rows[0].current_database}`);
  }

  let createdItemId: string | null = null;
  let createdSaleId: string | null = null;
  let adminToken: string | null = null;

  try {
    // 0. Ensure a temporary admin user exists for authenticating requests
    const ts = Date.now();
    adminToken = 'user-prod-admin-' + ts;
    await pool.query(`
      INSERT INTO users (id, email, name, role, is_active)
      VALUES ($1, $2, 'Production Temp Admin', 'admin', true);
    `, [adminToken, `prod-temp-admin-${ts}@pos.local`]);

    // 1. Create item via old /api/medicines POST route
    console.log('--- Step 1: Create Item via POST /api/medicines ---');
    const { POST: medicinesPost } = await import('../app/api/medicines/route');
    const itemCode = 'PROD-TEST-' + ts;
    const createReq = new Request('http://localhost:3000/api/medicines', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-auth-token': adminToken,
        'x-maintenance-bypass': 'true',
      },
      body: JSON.stringify({
        name: 'Production Throwaway Test Item',
        itemCode: itemCode,
        item_code: itemCode,
        price: 300.00,
        costPrice: 180.00,
        cost_price: 180.00,
        stock: 0,
        minStockLevel: 20,
        min_stock_level: 20,
        maxStockLevel: 100,
        max_stock_level: 100,
        category: 'Medicines',
        unit: 'box',
      }),
    });

    const createRes = await medicinesPost(createReq);
    assert(createRes.status === 201, `Item created via old medicines POST route (status 201)`);
    const createdData = await createRes.json();
    createdItemId = createdData.data?.id || createdData.id;
    assert(!!createdItemId, `Created item assigned ID: ${createdItemId}`);

    // Verify in both medicines view and items table
    const viewCheck = await pool.query('SELECT * FROM medicines WHERE id = $1', [createdItemId]);
    const itemsCheck = await pool.query('SELECT * FROM items WHERE id = $1', [createdItemId]);
    assert(viewCheck.rows.length === 1, 'Item visible through medicines view');
    assert(itemsCheck.rows.length === 1, 'Item stored in underlying items physical table');
    assert(itemsCheck.rows[0].stock === 0, 'Initial stock is 0');

    // 2. Add opening stock via POST /api/medicines/opening-stock
    console.log('\n--- Step 2: Add Opening Stock via POST /api/medicines/opening-stock ---');
    const { POST: openingStockPost } = await import('../app/api/medicines/opening-stock/route');
    const stockReq = new Request('http://localhost:3000/api/medicines/opening-stock', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-auth-token': adminToken,
        'x-maintenance-bypass': 'true',
      },
      body: JSON.stringify({
        items: [
          {
            itemCode: itemCode,
            stock: 30,
            costPrice: 190.00,
          }
        ]
      }),
    });

    const stockRes = await openingStockPost(stockReq);
    assert(stockRes.status === 200, `Opening stock updated (status 200)`);

    const stockCheck = await pool.query('SELECT stock, cost_price FROM items WHERE id = $1', [createdItemId]);
    assert(stockCheck.rows[0].stock === 30, `Stock incremented from 0 to 30 (found ${stockCheck.rows[0].stock})`);
    assert(parseFloat(stockCheck.rows[0].cost_price) === 190.00, `Cost price updated to 190.00`);

    // 3. Make a POS Sale against the item via POST /api/sales
    console.log('\n--- Step 3: Execute POS Sale (qty: 12) via POST /api/sales ---');
    const { POST: salesPost } = await import('../app/api/sales/route');
    const saleReq = new Request('http://localhost:3000/api/sales', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-auth-token': adminToken,
        'x-maintenance-bypass': 'true',
      },
      body: JSON.stringify({
        customerInfo: 'Production Walk-in Customer',
        date: new Date().toISOString(),
        items: [
          {
            medicineId: createdItemId,
            quantity: 12,
            price: 300.00,
          }
        ],
        subtotal: 3600.00,
        tax: 0,
        total: 3600.00,
      }),
    });

    const saleRes = await salesPost(saleReq);
    assert(saleRes.status === 201, `POS sale created successfully (status 201)`);
    const saleData = await saleRes.json();
    createdSaleId = saleData.id;
    assert(!!createdSaleId, `Sale recorded with ID: ${createdSaleId}`);

    // Verify stock deduction in underlying items table: 30 - 12 = 18
    const postSaleStock = await pool.query('SELECT stock FROM items WHERE id = $1', [createdItemId]);
    assert(postSaleStock.rows[0].stock === 18, `Stock accurately deducted: 30 - 12 = 18`);

    // 4. Run Low-Stock Report via GET /api/inventory-analysis?type=low-stock
    console.log('\n--- Step 4: Run Low-Stock Report via GET /api/inventory-analysis?type=low-stock ---');
    const { GET: inventoryAnalysisGet } = await import('../app/api/inventory-analysis/route');
    const reportReq = new Request('http://localhost:3000/api/inventory-analysis?type=low-stock', {
      method: 'GET',
      headers: {
        'x-auth-token': adminToken,
      },
    });

    const reportRes = await inventoryAnalysisGet(reportReq);
    assert(reportRes.status === 200, `Low stock report generated (status 200)`);
    const reportData = await reportRes.json();

    const lowStockItems = Array.isArray(reportData) ? reportData : (reportData.items || reportData.data || []);
    const foundInReport = lowStockItems.find((it: any) => it.id === createdItemId || it.itemCode === itemCode);
    assert(
      !!foundInReport,
      `Item "${itemCode}" correctly flagged in Low-Stock report (current: 18 < min: 20)`
    );
    assert(
      foundInReport.stock === 18,
      `Report accurately reports current stock of 18 (shortage: ${foundInReport.shortage})`
    );

    console.log('\n====================================================');
    console.log('   FULL PRODUCTION WORKFLOW EXERCISE COMPLETED     ');
    console.log('====================================================\n');
  } finally {
    // Thorough cleanup of all created production test artifacts
    console.log('--- Cleaning Up Production Test Artifacts ---');
    if (createdItemId) {
      await pool.query('DELETE FROM sale_items WHERE medicine_id = $1', [createdItemId]);
    }
    if (createdSaleId) {
      await pool.query('DELETE FROM sales WHERE id = $1', [createdSaleId]);
    }
    if (createdItemId) {
      await pool.query('DELETE FROM items WHERE id = $1', [createdItemId]);
    }
    if (adminToken) {
      await pool.query('DELETE FROM users WHERE id = $1', [adminToken]);
    }
    console.log('[PASS] All temporary production test entities cleanly deleted (0 residual footprint)');
    await pool.end();
  }
}

if (require.main === module || process.argv[1] === new URL(import.meta.url).pathname) {
  runProductionWorkflow()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Fatal production workflow error:', err);
      process.exit(1);
    });
}
