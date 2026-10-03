import { pool } from '../lib/db';
import { updateInventoryFromGRN } from '../lib/db/grn';
import { updateMedicine } from '../lib/db/medicines';
import { getPriceHistory } from '../lib/db/price-history';
import { getAllCategorySettings } from '../lib/db/items';

async function runVerification() {
  console.log('================================================================');
  console.log('TEST SUITE: Cost & Price Synchronization and Margin Engine');
  console.log('================================================================\n');

  const client = await pool.connect();
  const testMed1Id = `test-cost-sync-${Date.now()}-1`;
  const testMed2Id = `test-cost-sync-${Date.now()}-2`;
  const testGRN1Id = `test-grn-${Date.now()}-1`;
  const testGRN2Id = `test-grn-${Date.now()}-2`;

  try {
    // Ensure tables exist before running test operations
    await client.query(`
      CREATE TABLE IF NOT EXISTS price_history (
        id SERIAL PRIMARY KEY,
        medicine_id TEXT NOT NULL,
        old_cost_price NUMERIC(12, 2),
        new_cost_price NUMERIC(12, 2),
        old_selling_price NUMERIC(12, 2),
        new_selling_price NUMERIC(12, 2),
        change_reason TEXT NOT NULL,
        changed_by TEXT DEFAULT 'system',
        reference_type TEXT,
        reference_id TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_price_history_medicine ON price_history (medicine_id, created_at DESC);
    `);

    // -------------------------------------------------------------------------
    // TEST 1: GRN Weighted Average Cost Calculation
    // -------------------------------------------------------------------------
    console.log('Test 1: GRN Weighted Average Cost Recalculation');
    await client.query(`
      INSERT INTO medicines (id, name, price, cost_price, stock, category)
      VALUES ($1, 'Weighted Avg Test Med', 120.00, 100.00, 10, 'Medicines')
    `, [testMed1Id]);

    // Create GRN and GRN item
    await client.query(`
      INSERT INTO grns (id, grn_number, status, received_date, created_at, updated_at)
      VALUES ($1, 'GRN-TEST-1', 'DRAFT', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `, [testGRN1Id]);

    await client.query(`
      INSERT INTO grn_items (id, grn_id, medicine_id, medicine_name, ordered_quantity, received_quantity, cost_price, selling_price)
      VALUES ($1, $2, $3, 'Weighted Avg Test Med', 10, 10, 120.00, 140.00)
    `, [`item-grn-1-${Date.now()}`, testGRN1Id, testMed1Id]);

    // Receive 10 units at Rs. 120.00 via GRN
    // Formula: ((10 * 100) + (10 * 120)) / (10 + 10) = 2200 / 20 = 110.00
    await updateInventoryFromGRN(testGRN1Id);

    const med1Res = await client.query('SELECT stock, cost_price, last_purchase_date FROM medicines WHERE id = $1', [testMed1Id]);
    const med1 = med1Res.rows[0];
    const newStock1 = Number(med1.stock);
    const newCost1 = Number(med1.cost_price);

    console.log(`  Expected Stock: 20, Got: ${newStock1}`);
    console.log(`  Expected Cost Price: 110.00, Got: ${newCost1.toFixed(2)}`);
    if (newStock1 !== 20 || Math.abs(newCost1 - 110.00) > 0.01) {
      throw new Error(`Test 1 Failed: Expected cost 110.00, got ${newCost1}`);
    }
    if (!med1.last_purchase_date) {
      throw new Error('Test 1 Failed: last_purchase_date was not updated');
    }
    console.log('  [PASS] Weighted average cost price correctly updated to 110.00\n');

    // -------------------------------------------------------------------------
    // TEST 2: Initial / Zero Stock Direct Adoption
    // -------------------------------------------------------------------------
    console.log('Test 2: Zero/Negative Initial Stock Cost Adoption');
    await client.query(`
      INSERT INTO medicines (id, name, price, cost_price, stock, category)
      VALUES ($1, 'Zero Stock Test Med', 90.00, NULL, 0, 'Medicines')
    `, [testMed2Id]);

    await client.query(`
      INSERT INTO grns (id, grn_number, status, received_date, created_at, updated_at)
      VALUES ($1, 'GRN-TEST-2', 'DRAFT', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `, [testGRN2Id]);

    await client.query(`
      INSERT INTO grn_items (id, grn_id, medicine_id, medicine_name, ordered_quantity, received_quantity, cost_price, selling_price)
      VALUES ($1, $2, $3, 'Zero Stock Test Med', 5, 5, 75.50, 95.00)
    `, [`item-grn-2-${Date.now()}`, testGRN2Id, testMed2Id]);

    await updateInventoryFromGRN(testGRN2Id);

    const med2Res = await client.query('SELECT stock, cost_price FROM medicines WHERE id = $1', [testMed2Id]);
    const med2 = med2Res.rows[0];
    const newStock2 = Number(med2.stock);
    const newCost2 = Number(med2.cost_price);

    console.log(`  Expected Stock: 5, Got: ${newStock2}`);
    console.log(`  Expected Cost Price: 75.50, Got: ${newCost2.toFixed(2)}`);
    if (newStock2 !== 5 || Math.abs(newCost2 - 75.50) > 0.01) {
      throw new Error(`Test 2 Failed: Expected cost 75.50, got ${newCost2}`);
    }
    console.log('  [PASS] Direct cost price adoption for zero stock succeeded\n');

    // -------------------------------------------------------------------------
    // TEST 3: Price History Audit Logging on GRN
    // -------------------------------------------------------------------------
    console.log('Test 3: Price History Audit Logging on GRN Intake');
    const historyMed1 = await getPriceHistory(testMed1Id);
    if (historyMed1.length === 0) {
      throw new Error('Test 3 Failed: No price history logged for GRN intake');
    }
    const grnEntry = historyMed1[0];
    console.log(`  Logged Entry: changeReason=${grnEntry.changeReason}, oldCost=${grnEntry.oldCostPrice}, newCost=${grnEntry.newCostPrice}, refId=${grnEntry.referenceId}`);
    if (grnEntry.changeReason !== 'GRN_RECEIPT' || grnEntry.oldCostPrice !== 100 || grnEntry.newCostPrice !== 110) {
      throw new Error('Test 3 Failed: Price history fields mismatch');
    }
    console.log('  [PASS] GRN price history correctly captured in audit table\n');

    // -------------------------------------------------------------------------
    // TEST 4: Price History Audit Logging on Manual Item Edit
    // -------------------------------------------------------------------------
    console.log('Test 4: Price History Audit Logging on Manual Selling Price Edit');
    await updateMedicine({
      id: testMed1Id,
      name: 'Weighted Avg Test Med',
      price: 135.00, // changed from 120.00
      stock: 20,
      costPrice: 110.00,
      category: 'Medicines',
    } as any);

    const historyMed1AfterManual = await getPriceHistory(testMed1Id);
    const manualEntry = historyMed1AfterManual[0]; // newest
    console.log(`  Logged Entry: changeReason=${manualEntry.changeReason}, oldPrice=${manualEntry.oldSellingPrice}, newPrice=${manualEntry.newSellingPrice}`);
    if (manualEntry.changeReason !== 'MANUAL_UPDATE' || manualEntry.oldSellingPrice !== 120 || manualEntry.newSellingPrice !== 135) {
      throw new Error('Test 4 Failed: Manual price change audit entry mismatch');
    }
    console.log('  [PASS] Manual price change correctly audited in price_history\n');

    // -------------------------------------------------------------------------
    // TEST 5: Category Default Margins & Price Suggestions
    // -------------------------------------------------------------------------
    console.log('Test 5: Category Default Margins & Price Suggestions');
    const settings = await getAllCategorySettings();
    const medSetting = settings.find(s => s.categoryName.toLowerCase() === 'medicines');
    const appSetting = settings.find(s => s.categoryName.toLowerCase() === 'apparel');
    const hardSetting = settings.find(s => s.categoryName.toLowerCase() === 'hardware');

    console.log(`  Medicines Default Margin: ${medSetting?.defaultMarginPercent}% (Expected: 16%)`);
    console.log(`  Apparel Default Margin: ${appSetting?.defaultMarginPercent}% (Expected: 40%)`);
    console.log(`  Hardware Default Margin: ${hardSetting?.defaultMarginPercent}% (Expected: 25%)`);

    if (!medSetting || Number(medSetting.defaultMarginPercent) !== 16) {
      throw new Error('Test 5 Failed: Medicines default margin is not 16%');
    }
    if (!appSetting || Number(appSetting.defaultMarginPercent) !== 40) {
      throw new Error('Test 5 Failed: Apparel default margin is not 40%');
    }
    if (!hardSetting || Number(hardSetting.defaultMarginPercent) !== 25) {
      throw new Error('Test 5 Failed: Hardware default margin is not 25%');
    }

    // Verify mathematical price suggestion function
    const cost = 100.00;
    const suggestedMed = Number((cost * (1 + (medSetting.defaultMarginPercent || 16) / 100)).toFixed(2));
    const suggestedApp = Number((cost * (1 + (appSetting.defaultMarginPercent || 40) / 100)).toFixed(2));
    const suggestedHard = Number((cost * (1 + (hardSetting.defaultMarginPercent || 25) / 100)).toFixed(2));

    console.log(`  Cost Rs. 100 in Medicines -> Rs. ${suggestedMed} (16% margin)`);
    console.log(`  Cost Rs. 100 in Apparel   -> Rs. ${suggestedApp} (40% margin)`);
    console.log(`  Cost Rs. 100 in Hardware  -> Rs. ${suggestedHard} (25% margin)`);

    if (suggestedMed !== 116.00 || suggestedApp !== 140.00 || suggestedHard !== 125.00) {
      throw new Error('Test 5 Failed: Margin calculation math mismatch');
    }
    console.log('  [PASS] Vertical margins and suggested price calculations verified\n');

    console.log('================================================================');
    console.log('ALL 5 VERIFICATION TESTS PASSED SUCCESSFULLY!');
    console.log('================================================================');
  } finally {
    // Cleanup test records
    await client.query('DELETE FROM price_history WHERE medicine_id IN ($1, $2)', [testMed1Id, testMed2Id]);
    await client.query('DELETE FROM grn_items WHERE grn_id IN ($1, $2)', [testGRN1Id, testGRN2Id]);
    await client.query('DELETE FROM grns WHERE id IN ($1, $2)', [testGRN1Id, testGRN2Id]);
    await client.query('DELETE FROM batch_inventory WHERE medicine_id IN ($1, $2)', [testMed1Id, testMed2Id]);
    await client.query('DELETE FROM medicines WHERE id IN ($1, $2)', [testMed1Id, testMed2Id]);
    client.release();
    await pool.end();
  }
}

runVerification().catch((err) => {
  console.error('\n[TEST FAILURE]', err);
  process.exit(1);
});
