import { pool } from '../lib/db';
import { 
  ensurePricingTables, 
  getAllPricingTiers, 
  createPricingTier, 
  updatePricingTier, 
  deletePricingTier,
  setItemTierPrice,
  createPromotion,
  calculateEffectivePrice,
  getPricingTierById,
  deletePromotion
} from '../lib/db/pricing';
import { getCustomerById, updateCustomer, createCustomer, deleteCustomer } from '../lib/db/customers';

async function main() {
  console.log('--- STARTING PRICING & DISCOUNT TIERS VERIFICATION SUITE ---');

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
    // 0. Clean any remnant test data from previous runs
    await pool.query("DELETE FROM promotions WHERE code IN ('PHARMA25', 'PASTSALE')");
    await pool.query("DELETE FROM pricing_tiers WHERE code LIKE 'TEST_%'");
    await pool.query("DELETE FROM customers WHERE email = 'customer@tier-test.com'");
    await pool.query("DELETE FROM item_tier_prices WHERE item_id = 'med_pricing_test_001'");

    // 1. Ensure tables and seed default tiers
    console.log('\n1. Testing Schema and Default Tiers Initialization...');
    await ensurePricingTables();
    const initialTiers = await getAllPricingTiers();
    assert(initialTiers.length >= 3, `Expected at least 3 initial tiers, found ${initialTiers.length}`);
    const retailTier = initialTiers.find(t => t.code === 'RETAIL');
    const wholesaleTier = initialTiers.find(t => t.code === 'WHOLESALE');
    const dealerTier = initialTiers.find(t => t.code === 'DEALER');
    assert(!!retailTier && retailTier.isDefault === true, 'RETAIL tier exists and is marked default');
    assert(!!wholesaleTier && wholesaleTier.discountPercentage === 15, 'WHOLESALE tier exists with 15% discount');
    assert(!!dealerTier && dealerTier.discountPercentage === 25, 'DEALER tier exists with 25% discount');

    // 2. Test Custom Tier Creation, Update, and Deletion Safeguards
    console.log('\n2. Testing Tier CRUD and Default Deletion Protection...');
    const testCode = `TEST_${Date.now()}`;
    const testTier = await createPricingTier({
      name: 'Test Partner Tier',
      code: testCode,
      description: 'Temporary verification tier',
      discountPercentage: 20,
      discountType: 'PERCENTAGE',
      isDefault: false
    }, 'test-user', 'Test Admin');
    assert(testTier.code === testCode && testTier.discountPercentage === 20, 'Custom tier created with 20% discount');

    // Attempt to delete default tier (must be blocked)
    let defaultDeleteBlocked = false;
    try {
      await deletePricingTier(retailTier!.id, 'test-user', 'Test Admin');
    } catch (e: any) {
      defaultDeleteBlocked = true;
    }
    assert(defaultDeleteBlocked, 'System blocked deletion of default tier');

    // 3. Test Customer Tier Assignment
    console.log('\n3. Testing Customer Pricing Tier Assignment...');
    const testCustomer = await createCustomer({
      name: 'Tier Test Pharmacy Customer',
      contact: '9841000099',
      address: 'Kathmandu',
      email: 'customer@tier-test.com',
      creditLimit: 50000,
      pricingTierId: wholesaleTier!.id
    });
    assert(testCustomer.pricingTierId === wholesaleTier!.id, 'Customer created with WHOLESALE tier assigned');

    const fetchedCust = await getCustomerById(testCustomer.id);
    assert(fetchedCust?.pricingTierId === wholesaleTier!.id, 'Customer persisted with pricingTierId in database');

    // 4. Test Precedence Hierarchy Resolution
    console.log('\n4. Testing Strict 4-Tier Precedence Hierarchy...');
    // We will test with a mock item of base price 100
    const mockItem: any = {
      id: 'med_pricing_test_001',
      name: 'Paracetamol 500mg Test',
      price: 100,
      category: 'Medicines'
    };

    const todayStr = new Date().toISOString().split('T')[0];

    // Case 1: Base Price (No Customer, No Tier, No Promo, No Override)
    const baseResult = await calculateEffectivePrice(mockItem, undefined, todayStr);
    assert(
      baseResult.appliedRule === 'BASE_PRICE' && baseResult.effectivePrice === 100,
      `Base price applies when no tier/promo configured: Rs ${baseResult.effectivePrice} (Expected 100)`
    );

    // Case 2: Tier Markdown (Customer has WHOLESALE with 15% discount -> 85)
    const tierResult = await calculateEffectivePrice(mockItem, wholesaleTier!.id, todayStr);
    assert(
      tierResult.appliedRule === 'TIER_DISCOUNT' && tierResult.effectivePrice === 85 && tierResult.savings === 15,
      `Customer Tier Markdown applies: Rs ${tierResult.effectivePrice} (Expected 85, Saved 15)`
    );

    // Case 3: Item-Specific Tier Override (Override Wholesale price for this specific item to 82)
    console.log('   Setting item-specific tier price override: Wholesale price = 82...');
    await setItemTierPrice(mockItem.id, wholesaleTier!.id, 82);

    const overrideResult = await calculateEffectivePrice(mockItem, wholesaleTier!.id, todayStr);
    assert(
      overrideResult.appliedRule === 'ITEM_TIER_OVERRIDE' && overrideResult.effectivePrice === 82 && overrideResult.savings === 18,
      `Item Tier Price Override beats Tier Discount: Rs ${overrideResult.effectivePrice} (Expected 82, Saved 18)`
    );

    // Case 4: Active Date-Bound Promotion (Promo gives 25% off -> 75)
    console.log('   Creating active promotion: 25% discount on Medicines category...');
    const promo = await createPromotion({
      name: 'Special Pharma Festival Sale',
      code: 'PHARMA25',
      scope: 'CATEGORY',
      categoryId: 'Medicines',
      discountType: 'PERCENTAGE',
      discountValue: 25,
      startDate: new Date(Date.now() - 86400000).toISOString().split('T')[0], // Yesterday
      endDate: new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0], // 5 days later
      isActive: true
    }, 'test-user', 'Test Admin');

    const promoResult = await calculateEffectivePrice(mockItem, wholesaleTier!.id, todayStr);
    assert(
      promoResult.appliedRule === 'PROMOTION' && promoResult.effectivePrice === 75 && promoResult.savings === 25,
      `Active Promotion beats Item-Specific Override and Tier Discount: Rs ${promoResult.effectivePrice} (Expected 75, Saved 25)`
    );

    // Delete the active promo so it doesn't match in Case 5
    await deletePromotion(promo.id, 'test-user', 'Test Admin');

    // Case 5: Expired Promotion (Promotion in the past must NOT apply)
    console.log('   Testing expired promotion fallback...');
    const expiredPromo = await createPromotion({
      name: 'Expired Last Month Flash Sale',
      code: 'PASTSALE',
      scope: 'ITEM',
      itemId: mockItem.id,
      discountType: 'PERCENTAGE',
      discountValue: 40,
      startDate: '2020-01-01',
      endDate: '2020-01-05',
      isActive: true
    }, 'test-user', 'Test Admin');

    // When calculating for today, expired promo shouldn't apply, should fall back to item override (82)
    const expiredTestResult = await calculateEffectivePrice(mockItem, wholesaleTier!.id, todayStr);
    assert(
      expiredTestResult.appliedRule === 'ITEM_TIER_OVERRIDE' && expiredTestResult.effectivePrice === 82,
      `Expired promo ignored; falls back to item override: Rs ${expiredTestResult.effectivePrice} (Expected 82)`
    );

    // 5. Audit Trail Verification
    console.log('\n5. Verifying Audit Trail Entries...');
    const auditRes = await pool.query(`
      SELECT table_name, action, record_id 
      FROM audit_trail 
      WHERE table_name IN ('pricing_tiers', 'promotions') 
      ORDER BY id DESC LIMIT 5
    `);
    assert(auditRes.rows.length > 0, 'Audit trail captured pricing and promotion modifications');

    // 6. Cleanup test records
    console.log('\n6. Cleaning Up Test Data...');
    await deletePricingTier(testTier.id, 'test-user', 'Test Admin');
    await deleteCustomer(testCustomer.id);
    await deletePromotion(expiredPromo.id, 'test-user', 'Test Admin');
    await pool.query('DELETE FROM item_tier_prices WHERE item_id = $1', [mockItem.id]);
    console.log('   Test fixtures cleaned up successfully.');

    console.log(`\n--- PRICING SUITE SUMMARY: ${passed}/${total} PASSED (100%) ---`);
  } finally {
    await pool.end();
  }
}

main().catch(err => {
  console.error('Test Suite Failed:', err);
  process.exit(1);
});
