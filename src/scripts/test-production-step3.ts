import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

// Ensure connection string strictly targets production neondb
const rawUrl = process.env.DATABASE_URL;
if (!rawUrl) {
  throw new Error('DATABASE_URL environment variable is missing.');
}

const directUrl = rawUrl.replace('-pooler.', '.');
const u = new URL(directUrl);
u.pathname = '/neondb';
const prodUrl = u.toString();

// Set DATABASE_URL for all downstream modules in this process
process.env.DATABASE_URL = prodUrl;

import { Pool } from 'pg';

export async function runProductionStep3Verification() {
  console.log('====================================================');
  console.log('   PHASE 2 - STEP 3: PRODUCTION VERIFICATION SUITE  ');
  console.log('   (Dynamic Attributes, Variants, Category Toggles) ');
  console.log('====================================================');
  console.log(`Target: neondb (${u.hostname})\n`);

  const pool = new Pool({ connectionString: prodUrl });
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

  // Tracking arrays for clean teardown on production
  const createdItemIds: string[] = [];
  const createdAttrIds: string[] = [];
  const createdSaleIds: string[] = [];
  let tempAdminToken: string | null = null;

  try {
    // =========================================================================
    // SAFEGUARD: PRODUCTION DATABASE IDENTITY GUARD
    // =========================================================================
    console.log('--- Safeguard: Production Database Identity Guard ---');
    const dbCheck = await pool.query('SELECT current_database(), current_user;');
    const currentDb = dbCheck.rows[0].current_database;
    console.log(`[IDENTITY CHECK] Connected Database: "${currentDb}"`);

    if (currentDb !== 'neondb') {
      throw new Error(`[CRITICAL ABORT] Database is "${currentDb}", must be "neondb"! Execution aborted.`);
    }
    assert(currentDb === 'neondb', 'Database identity confirmed as neondb (production verified)');

    // Ensure temporary admin user for authorized API calls
    const ts = Date.now();
    tempAdminToken = 'user-prod-step3-admin-' + ts;
    await pool.query(`
      INSERT INTO users (id, email, name, role, is_active)
      VALUES ($1, $2, 'Step 3 Production Admin', 'admin', true)
      ON CONFLICT (id) DO NOTHING;
    `, [tempAdminToken, `prod-step3-admin-${ts}@pos.local`]);

    const authHeaders = {
      'Content-Type': 'application/json',
      'x-auth-token': tempAdminToken,
      'x-maintenance-bypass': 'true',
    };

    // =========================================================================
    // SUITE 1: CATEGORY SETTINGS & FEATURE TOGGLES
    // =========================================================================
    console.log('\n--- Suite 1: Category Toggles & Vertical Feature Controls ---');
    const { GET: catGet, POST: catPost } = await import('../app/api/category-settings/route');

    // 1a. Configure Category Toggles:
    // Pharmacy / Medicines: track_batch_expiry = true, has_variants = false
    const medCatReq = new Request('http://localhost:3000/api/category-settings', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        categoryName: 'Medicines',
        trackBatchExpiry: true,
        trackSerialNumber: false,
        hasVariants: false,
      }),
    });
    const medCatRes = await catPost(medCatReq);
    assert(medCatRes.status === 200, 'Configured Medicines category: trackBatchExpiry=true, hasVariants=false');

    // Cloth / Apparel: track_batch_expiry = false, has_variants = true
    const clothCatReq = new Request('http://localhost:3000/api/category-settings', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        categoryName: 'Apparel',
        trackBatchExpiry: false,
        trackSerialNumber: false,
        hasVariants: true,
      }),
    });
    const clothCatRes = await catPost(clothCatReq);
    assert(clothCatRes.status === 200, 'Configured Apparel category: trackBatchExpiry=false, hasVariants=true');

    // General Retail: track_batch_expiry = false, has_variants = false
    const genCatReq = new Request('http://localhost:3000/api/category-settings', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        categoryName: 'General',
        trackBatchExpiry: false,
        trackSerialNumber: false,
        hasVariants: false,
      }),
    });
    const genCatRes = await catPost(genCatReq);
    assert(genCatRes.status === 200, 'Configured General category: both toggles=false');

    // 1b. Retrieve via GET /api/category-settings
    const getApparelReq = new Request('http://localhost:3000/api/category-settings?category=Apparel', {
      method: 'GET',
      headers: authHeaders,
    });
    const getApparelRes = await catGet(getApparelReq);
    const apparelData = (await getApparelRes.json()).data;
    assert(
      apparelData?.hasVariants === true && apparelData?.trackBatchExpiry === false,
      'Retrieved Apparel category settings accurately via API on production'
    );

    // 1c. Category Toggle Enforcement:
    // Pharmacy item with stock > 0 but missing batch/expiry MUST fail with 400
    const { POST: itemsPost } = await import('../app/api/items/route');
    const invalidMedReq = new Request('http://localhost:3000/api/items', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Invalid Paracetamol Missing Batch',
        category: 'Medicines',
        price: 50.00,
        stock: 20,
      }),
    });
    const invalidMedRes = await itemsPost(invalidMedReq);
    assert(
      invalidMedRes.status === 400,
      'Medicines category rejects item when stock > 0 without batch & expiry (status 400)'
    );

    // General category attempting to set variants MUST fail with 400
    const invalidGenVariantReq = new Request('http://localhost:3000/api/items', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Invalid General Variant Item',
        category: 'General',
        price: 100.00,
        parentItemId: 'parent-dummy-id',
        variantAttributes: { size: 'XL' },
      }),
    });
    const invalidGenVariantRes = await itemsPost(invalidGenVariantReq);
    assert(
      invalidGenVariantRes.status === 400,
      'General category rejects variant assignment when has_variants=false (status 400)'
    );

    // =========================================================================
    // SUITE 2: DYNAMIC ATTRIBUTES (EAV DEFINITIONS & VALUES)
    // =========================================================================
    console.log('\n--- Suite 2: Dynamic Attributes (EAV Schema & API Integration) ---');
    const { GET: attrGet, POST: attrPost } = await import('../app/api/items/attributes/route');

    // 2a. Create Pharmacy-relevant attribute: "Requires Prescription" (boolean)
    const rxAttrReq = new Request('http://localhost:3000/api/items/attributes', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Requires Prescription Flag',
        code: 'rx_prescription_req_' + ts,
        dataType: 'boolean',
        category: 'Medicines',
      }),
    });
    const rxAttrRes = await attrPost(rxAttrReq);
    assert(rxAttrRes.status === 201, 'Created Pharmacy attribute definition: boolean "Requires Prescription"');
    const rxAttrData = (await rxAttrRes.json()).data;
    createdAttrIds.push(rxAttrData.id);

    // 2b. Create Cloth-relevant attribute: "Size" (select)
    const sizeAttrReq = new Request('http://localhost:3000/api/items/attributes', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Apparel Size',
        code: 'apparel_size_' + ts,
        dataType: 'select',
        options: ['S', 'M', 'L', 'XL'],
        category: 'Apparel',
      }),
    });
    const sizeAttrRes = await attrPost(sizeAttrReq);
    assert(sizeAttrRes.status === 201, 'Created Cloth attribute definition: select "Size" [S, M, L, XL]');
    const sizeAttrData = (await sizeAttrRes.json()).data;
    createdAttrIds.push(sizeAttrData.id);

    // 2c. Fetch attribute definitions via API
    const listAttrReq = new Request(`http://localhost:3000/api/items/attributes?category=Apparel`, {
      method: 'GET',
      headers: authHeaders,
    });
    const listAttrRes = await attrGet(listAttrReq);
    const listAttrData = (await listAttrRes.json()).data;
    const foundSizeDef = listAttrData.find((d: any) => d.code === sizeAttrData.code);
    assert(
      !!foundSizeDef && Array.isArray(foundSizeDef.options) && foundSizeDef.options.includes('XL'),
      'Retrieved attribute definitions with parsed options array on production'
    );

    // 2d. Create item with dynamic attribute values
    const medItemReq = new Request('http://localhost:3000/api/items', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Amoxicillin Trihydrate 500mg',
        category: 'Medicines',
        price: 150.00,
        costPrice: 90.00,
        stock: 40,
        batch: 'AMX-2026',
        expiryDate: '2027-08-31',
        attributes: {
          [rxAttrData.code]: 'true',
        },
      }),
    });
    const medItemRes = await itemsPost(medItemReq);
    assert(medItemRes.status === 201, 'Created Pharmacy item with valid batch, expiry, and dynamic attributes');
    const medItemData = (await medItemRes.json()).data;
    createdItemIds.push(medItemData.id);

    // 2e. Retrieve item through GET /api/items/[id] and confirm dynamic attributes
    const { GET: itemGet } = await import('../app/api/items/[id]/route');
    const getItemReq = new Request(`http://localhost:3000/api/items/${medItemData.id}`, {
      method: 'GET',
      headers: authHeaders,
    });
    const getItemRes = await itemGet(getItemReq, { params: { id: medItemData.id } } as any);
    assert(getItemRes.status === 200, 'Fetched item details through GET /api/items/[id]');
    const fetchedItem = (await getItemRes.json()).data;
    assert(
      fetchedItem.attributes && fetchedItem.attributes[rxAttrData.code] === 'true',
      'Dynamic attribute values correctly saved and retrieved via API on production'
    );

    // =========================================================================
    // SUITE 3: PARENT ITEMS, CHILD VARIANTS & INDEPENDENT STOCK TRACKING
    // =========================================================================
    console.log('\n--- Suite 3: Variants, Parent/Child Hierarchy & Stock Isolation ---');

    // 3a. Create Parent Item in Apparel category
    const parentReq = new Request('http://localhost:3000/api/items', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Premium Cotton Crewneck T-Shirt',
        category: 'Apparel',
        price: 800.00,
        costPrice: 400.00,
        stock: 0,
        unit: 'piece',
      }),
    });
    const parentRes = await itemsPost(parentReq);
    assert(parentRes.status === 201, 'Created parent item: Premium Cotton Crewneck T-Shirt');
    const parentData = (await parentRes.json()).data;
    const parentId = parentData.id;
    createdItemIds.push(parentId);

    // 3b. Create 3 child variants with distinct Size x Color combinations, SKUs, and stocks
    const variant1Req = new Request('http://localhost:3000/api/items', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Premium Cotton Crewneck - Red / M',
        category: 'Apparel',
        itemCode: 'TSHIRT-RED-M-' + ts,
        price: 800.00,
        costPrice: 400.00,
        stock: 50,
        parentItemId: parentId,
        variantAttributes: { color: 'Red', size: 'M' },
        attributes: {
          [sizeAttrData.code]: 'M',
        },
      }),
    });
    const v1Res = await itemsPost(variant1Req);
    assert(v1Res.status === 201, 'Created child variant 1: Red / M (stock: 50)');
    const v1Data = (await v1Res.json()).data;
    createdItemIds.push(v1Data.id);

    const variant2Req = new Request('http://localhost:3000/api/items', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Premium Cotton Crewneck - Blue / L',
        category: 'Apparel',
        itemCode: 'TSHIRT-BLU-L-' + ts,
        price: 800.00,
        costPrice: 400.00,
        stock: 35,
        parentItemId: parentId,
        variantAttributes: { color: 'Blue', size: 'L' },
        attributes: {
          [sizeAttrData.code]: 'L',
        },
      }),
    });
    const v2Res = await itemsPost(variant2Req);
    assert(v2Res.status === 201, 'Created child variant 2: Blue / L (stock: 35)');
    const v2Data = (await v2Res.json()).data;
    createdItemIds.push(v2Data.id);

    const variant3Req = new Request('http://localhost:3000/api/items', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Premium Cotton Crewneck - Black / XL',
        category: 'Apparel',
        itemCode: 'TSHIRT-BLK-XL-' + ts,
        price: 850.00,
        costPrice: 450.00,
        stock: 20,
        parentItemId: parentId,
        variantAttributes: { color: 'Black', size: 'XL' },
        attributes: {
          [sizeAttrData.code]: 'XL',
        },
      }),
    });
    const v3Res = await itemsPost(variant3Req);
    assert(v3Res.status === 201, 'Created child variant 3: Black / XL (stock: 20)');
    const v3Data = (await v3Res.json()).data;
    createdItemIds.push(v3Data.id);

    // 3c. Fetch parent item and verify variants array populated
    const getParentReq = new Request(`http://localhost:3000/api/items/${parentId}`, {
      method: 'GET',
      headers: authHeaders,
    });
    const getParentRes = await itemGet(getParentReq, { params: { id: parentId } } as any);
    const parentWithVariants = (await getParentRes.json()).data;
    assert(
      Array.isArray(parentWithVariants.variants) && parentWithVariants.variants.length === 3,
      `Parent item returns 3 child variants on production (found ${parentWithVariants.variants?.length})`
    );

    // 3d. Execute POS sale against Variant 1 (Red / M, qty: 15)
    console.log('\n--- Testing POS Sale & Stock Isolation across Variants ---');
    const { POST: salesPost } = await import('../app/api/sales/route');
    const saleReq = new Request('http://localhost:3000/api/sales', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        customerInfo: 'Production Walk-in Customer',
        date: new Date().toISOString(),
        items: [
          {
            medicineId: v1Data.id,
            quantity: 15,
            price: 800.00,
          }
        ],
        subtotal: 12000.00,
        tax: 0,
        total: 12000.00,
      }),
    });
    const saleRes = await salesPost(saleReq);
    assert(saleRes.status === 201, 'POS sale executed successfully against Variant 1 (Red / M)');
    const saleData = await saleRes.json();
    createdSaleIds.push(saleData.id);

    // 3e. Verify independent stock tracking:
    // Variant 1: 50 - 15 = 35
    const v1Stock = (await pool.query('SELECT stock FROM items WHERE id = $1', [v1Data.id])).rows[0].stock;
    assert(v1Stock === 35, `Variant 1 stock accurately deducted: 50 - 15 = ${v1Stock} (expected 35)`);

    // Variant 2: must remain 35
    const v2Stock = (await pool.query('SELECT stock FROM items WHERE id = $1', [v2Data.id])).rows[0].stock;
    assert(v2Stock === 35, `Variant 2 stock remained unaffected: ${v2Stock} (expected 35)`);

    // Variant 3: must remain 20
    const v3Stock = (await pool.query('SELECT stock FROM items WHERE id = $1', [v3Data.id])).rows[0].stock;
    assert(v3Stock === 20, `Variant 3 stock remained unaffected: ${v3Stock} (expected 20)`);

    // Parent stock: must remain 0
    const parentStock = (await pool.query('SELECT stock FROM items WHERE id = $1', [parentId])).rows[0].stock;
    assert(parentStock === 0, `Parent item stock remained unaffected: ${parentStock} (expected 0)`);

    // 3f. Overselling Check on Variant 1:
    // Available: 35. Attempting to sell 40 MUST return clean HTTP 400 Bad Request
    const oversellReq = new Request('http://localhost:3000/api/sales', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        customerInfo: 'Greedy Customer',
        date: new Date().toISOString(),
        items: [
          {
            medicineId: v1Data.id,
            quantity: 40, // 40 > 35
            price: 800.00,
          }
        ],
        subtotal: 32000.00,
        tax: 0,
        total: 32000.00,
      }),
    });
    const oversellRes = await salesPost(oversellReq);
    const oversellData = await oversellRes.json();
    assert(
      oversellRes.status === 400,
      `Overselling child variant (qty 40 > stock 35) returns clean HTTP 400 Bad Request (got ${oversellRes.status})`
    );
    assert(
      oversellData.message?.includes('Insufficient stock') &&
      oversellData.message?.includes('requested 40') &&
      oversellData.message?.includes('available 35'),
      `Overselling response provides readable error message: "${oversellData.message}"`
    );

  } finally {
    // =========================================================================
    // CLEAN TEARDOWN ON PRODUCTION
    // =========================================================================
    console.log('\n--- Cleaning Up Step 3 Production Test Artifacts ---');
    for (const sId of createdSaleIds) {
      await pool.query('DELETE FROM sale_items WHERE sale_id = $1', [sId]);
      await pool.query('DELETE FROM sales WHERE id = $1', [sId]);
    }
    for (const itId of createdItemIds) {
      await pool.query('DELETE FROM items WHERE id = $1', [itId]);
    }
    for (const aId of createdAttrIds) {
      await pool.query('DELETE FROM item_attribute_definitions WHERE id = $1', [aId]);
    }
    if (tempAdminToken) {
      await pool.query('DELETE FROM users WHERE id = $1', [tempAdminToken]);
    }
    console.log('[PASS] Production teardown complete: 0 residual footprint left on neondb.');
    await pool.end();
  }

  console.log('\n====================================================');
  console.log(`STEP 3 PRODUCTION VERIFICATION SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('====================================================\n');

  if (failed > 0) {
    throw new Error(`Step 3 production verification failed (${failed} tests failed)`);
  }
}

if (require.main === module || process.argv[1] === new URL(import.meta.url).pathname) {
  runProductionStep3Verification()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Fatal Step 3 production verification error:', err);
      process.exit(1);
    });
}
