import { pool } from '../lib/db';
import { 
  ensureAlertSettingsTable, 
  getAlertSettings, 
  updateAlertSettings, 
  hasExpiryTrackedCategories,
  getAlertSettingsWithCategoryStatus 
} from '../lib/db/alerts';
import { getLowStockItems } from '../lib/db/inventory-analysis';
import { getLowStockMedicines } from '../lib/db/medicines';

async function main() {
  console.log('--- STARTING ALERTS & THRESHOLDS VERIFICATION SUITE ---');

  let passed = 0;
  let total = 0;

  function assert(condition: boolean, msg: string) {
    total++;
    if (condition) {
      console.log(`  [PASS] ${msg}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${msg}`);
      throw new Error(`Assertion failed: ${msg}`);
    }
  }

  try {
    // 0. Clean any remnant test items
    await pool.query("DELETE FROM medicines WHERE id LIKE 'test_alert_%'");

    // 1. Schema and Default Initialization
    console.log('\n1. Testing Schema and Default Alert Settings...');
    await ensureAlertSettingsTable();
    const settings = await getAlertSettings();
    assert(settings.id === 'default', 'Default alert settings row exists');
    assert(typeof settings.globalLowStockThreshold === 'number', `Global low stock threshold is numeric: ${settings.globalLowStockThreshold}`);
    assert(typeof settings.expiryAlertLeadDays === 'number', `Expiry lead days is numeric: ${settings.expiryAlertLeadDays}`);

    // 2. Update Thresholds and Audit Trail
    console.log('\n2. Testing Threshold Update & Audit Trail...');
    const originalThreshold = settings.globalLowStockThreshold;
    const originalLeadDays = settings.expiryAlertLeadDays;

    const updated = await updateAlertSettings(
      { globalLowStockThreshold: 12, expiryAlertLeadDays: 45 },
      'test-alerts-admin',
      'Alert Admin'
    );
    assert(updated.globalLowStockThreshold === 12, 'Updated globalLowStockThreshold to 12');
    assert(updated.expiryAlertLeadDays === 45, 'Updated expiryAlertLeadDays to 45');

    const auditRes = await pool.query(`
      SELECT table_name, action, new_value 
      FROM audit_trail 
      WHERE table_name = 'alert_settings' 
      ORDER BY id DESC LIMIT 1
    `);
    assert(auditRes.rows.length > 0, 'Audit trail captured alert_settings update');
    assert(auditRes.rows[0].action === 'UPDATE', 'Audit trail entry has action UPDATE');

    // 3. Low-Stock Fallback Mechanism Verification
    console.log('\n3. Testing Low-Stock Fallback Mechanism in Inventory Reports...');
    // We set globalLowStockThreshold to 10 for clean predictable math
    await updateAlertSettings({ globalLowStockThreshold: 10, expiryAlertLeadDays: 30 });

    // Insert 3 test medicines:
    // Item 1: Custom min_stock_level = 25, stock = 18 -> MUST BE FLAGGED (18 < 25)
    // Item 2: Unset min_stock_level = 0, stock = 7 -> MUST BE FLAGGED via global fallback (7 < 10)
    // Item 3: Unset min_stock_level = 0, stock = 15 -> MUST NOT BE FLAGGED (15 >= 10)
    await pool.query(`
      INSERT INTO medicines (id, name, price, stock, category, min_stock_level)
      VALUES 
        ('test_alert_custom', 'Alert Test Custom Threshold Item', 50, 18, 'Medicines', 25),
        ('test_alert_fallback', 'Alert Test Fallback Shortage Item', 50, 7, 'Medicines', 0),
        ('test_alert_safe', 'Alert Test Fallback Safe Item', 50, 15, 'Medicines', 0)
    `);

    // Test getLowStockItems (inventory-analysis.ts)
    const lowStockAnalysis = await getLowStockItems();
    const flaggedCustom = lowStockAnalysis.find(i => i.id === 'test_alert_custom');
    const flaggedFallback = lowStockAnalysis.find(i => i.id === 'test_alert_fallback');
    const flaggedSafe = lowStockAnalysis.find(i => i.id === 'test_alert_safe');

    assert(!!flaggedCustom, 'Item with custom min_stock_level (25) correctly flagged when stock=18');
    assert(flaggedCustom?.shortage === 7, `Custom item shortage calculated correctly (25 - 18 = 7): got ${flaggedCustom?.shortage}`);

    assert(!!flaggedFallback, 'Item with min_stock_level=0 correctly flagged via global threshold (10) when stock=7');
    assert(flaggedFallback?.shortage === 3, `Fallback item shortage calculated against global threshold (10 - 7 = 3): got ${flaggedFallback?.shortage}`);

    assert(!flaggedSafe, 'Item with min_stock_level=0 and stock=15 NOT flagged (above global threshold 10)');

    // Test getLowStockMedicines (medicines.ts)
    const lowStockMedicines = await getLowStockMedicines();
    assert(lowStockMedicines.some(m => m.id === 'test_alert_custom'), 'getLowStockMedicines() includes custom threshold item');
    assert(lowStockMedicines.some(m => m.id === 'test_alert_fallback'), 'getLowStockMedicines() includes global fallback item');
    assert(!lowStockMedicines.some(m => m.id === 'test_alert_safe'), 'getLowStockMedicines() excludes safe item');

    // 4. Category-Gated Expiry Lead Tracking
    console.log('\n4. Testing Category Expiry Tracking Status...');
    const hasExpiry = await hasExpiryTrackedCategories();
    assert(typeof hasExpiry === 'boolean', `hasExpiryTrackedCategories returned boolean: ${hasExpiry}`);

    const fullStatus = await getAlertSettingsWithCategoryStatus();
    assert(fullStatus.hasExpiryTrackedCategories === hasExpiry, 'Combined status response includes hasExpiryTrackedCategories flag');

    // 5. Cleanup Test Items and Restore Settings
    console.log('\n5. Cleaning Up Test Data & Restoring Thresholds...');
    await pool.query("DELETE FROM medicines WHERE id LIKE 'test_alert_%'");
    await updateAlertSettings({
      globalLowStockThreshold: originalThreshold,
      expiryAlertLeadDays: originalLeadDays,
    });
    console.log('   Test fixtures cleaned up successfully.');

    console.log(`\n--- ALERTS SUITE SUMMARY: ${passed}/${total} PASSED (100%) ---`);
  } finally {
    await pool.end();
  }
}

main().catch(err => {
  console.error('Alerts Test Suite Failed:', err);
  process.exit(1);
});
