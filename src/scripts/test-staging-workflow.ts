import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

// Point DATABASE_URL strictly to staging
const rawUrl = process.env.DATABASE_URL!;
const u = new URL(rawUrl.replace('-pooler.', '.'));
u.pathname = '/epharmacy_staging';
const stagingUrl = u.toString();
process.env.DATABASE_URL = stagingUrl;

import { Pool } from 'pg';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`[FAIL] ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`[PASS] ${message}`);
}

export async function runStagingWorkflow() {
  console.log('====================================================');
  console.log('   END-TO-END WORKFLOW EXERCISE AGAINST STAGING    ');
  console.log('====================================================');
  console.log(`Target: epharmacy_staging (${u.hostname})\n`);

  const pool = new Pool({ connectionString: stagingUrl });

  try {
    // 0. Ensure an admin user exists for authenticating requests
    const ts = Date.now();
    const adminToken = 'user-staging-admin-' + ts;
    await pool.query(`
      INSERT INTO users (id, email, name, role, is_active)
      VALUES ($1, $2, 'Staging Admin', 'admin', true);
    `, [adminToken, `stg-admin-${ts}@pos.local`]);

    // 1. Create item via old /api/medicines POST route
    console.log('--- Step 1: Create Item via POST /api/medicines ---');
    const { POST: medicinesPost } = await import('../app/api/medicines/route');
    const itemCode = 'HERB-STG-' + Date.now();
    const createReq = new Request('http://localhost:3000/api/medicines', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-auth-token': adminToken,
      },
      body: JSON.stringify({
        name: 'Staging Workflow Herb 500mg',
        itemCode: itemCode,
        item_code: itemCode,
        price: 250.00,
        costPrice: 150.00,
        cost_price: 150.00,
        stock: 0,
        minStockLevel: 20,
        min_stock_level: 20,
        maxStockLevel: 100,
        max_stock_level: 100,
        category: 'Ayurvedic',
        unit: 'box',
      }),
    });

    const createRes = await medicinesPost(createReq);
    assert(createRes.status === 201, `Item created via old medicines POST route (status 201)`);
    const createdData = await createRes.json();
    const itemId = createdData.data?.id || createdData.id;
    assert(!!itemId, `Created item assigned ID: ${itemId}`);

    // Verify in both medicines view and items table
    const viewCheck = await pool.query('SELECT * FROM medicines WHERE id = $1', [itemId]);
    const itemsCheck = await pool.query('SELECT * FROM items WHERE id = $1', [itemId]);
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
      },
      body: JSON.stringify({
        items: [
          {
            itemCode: itemCode,
            stock: 25,
            costPrice: 160.00,
          }
        ]
      }),
    });

    const stockRes = await openingStockPost(stockReq);
    assert(stockRes.status === 200, `Opening stock updated (status 200)`);

    const stockCheck = await pool.query('SELECT stock, cost_price FROM items WHERE id = $1', [itemId]);
    assert(stockCheck.rows[0].stock === 25, `Stock incremented from 0 to 25 (found ${stockCheck.rows[0].stock})`);
    assert(parseFloat(stockCheck.rows[0].cost_price) === 160.00, `Cost price updated to 160.00`);

    // 3. Make a POS Sale against the item via POST /api/sales
    console.log('\n--- Step 3: Execute POS Sale (qty: 10) via POST /api/sales ---');
    const { POST: salesPost } = await import('../app/api/sales/route');
    const saleReq = new Request('http://localhost:3000/api/sales', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-auth-token': adminToken,
      },
      body: JSON.stringify({
        customerInfo: 'Walk-in Customer',
        date: new Date().toISOString(),
        items: [
          {
            medicineId: itemId,
            quantity: 10,
            price: 250.00,
          }
        ],
        subtotal: 2500.00,
        tax: 0,
        total: 2500.00,
      }),
    });

    const saleRes = await salesPost(saleReq);
    assert(saleRes.status === 201, `POS sale created successfully (status 201)`);
    const saleData = await saleRes.json();
    assert(!!saleData.id, `Sale recorded with ID: ${saleData.id}`);

    // Verify stock deduction in underlying items table
    const postSaleStock = await pool.query('SELECT stock FROM items WHERE id = $1', [itemId]);
    assert(postSaleStock.rows[0].stock === 15, `Stock accurately deducted: 25 - 10 = 15`);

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
    const foundInReport = lowStockItems.find((it: any) => it.id === itemId || it.itemCode === itemCode);
    assert(
      !!foundInReport,
      `Item "${itemCode}" correctly flagged in Low-Stock report (current: 15 < min: 20)`
    );
    assert(
      foundInReport.stock === 15,
      `Report accurately reports current stock of 15 (shortage: ${foundInReport.shortage})`
    );

    // Clean up test data
    await pool.query('DELETE FROM sale_items WHERE medicine_id = $1', [itemId]);
    await pool.query('DELETE FROM sales WHERE id = $1', [saleData.id]);
    await pool.query('DELETE FROM items WHERE id = $1', [itemId]);
    await pool.query('DELETE FROM users WHERE id = $1', [adminToken]);

    console.log('\n====================================================');
    console.log('   FULL END-TO-END WORKFLOW VERIFIED SUCCESSFULLY   ');
    console.log('====================================================\n');
  } finally {
    await pool.end();
  }
}

if (require.main === module || process.argv[1] === new URL(import.meta.url).pathname) {
  runStagingWorkflow()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Fatal workflow error:', err);
      process.exit(1);
    });
}
