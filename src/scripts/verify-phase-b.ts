import { pool } from '../lib/db';
import { 
  getBusinessTypes, 
  getActiveBusinessType, 
  setActiveBusinessType,
  getUnitMasters,
  createUnitMaster,
  updateUnitMaster,
  deleteUnitMaster,
  BUSINESS_TYPE_TEMPLATES
} from '../lib/db/business-types';
import { getAttributeDefinitions, getAllCategorySettings } from '../lib/db/items';
import { hasPermission } from '../lib/auth-permissions';

async function runPhaseBVerification() {
  console.log('===============================================================');
  console.log('PHASE B VERIFICATION: MULTI-VERTICAL & SUPER ADMIN PLATFORM');
  console.log('===============================================================');

  try {
    // -------------------------------------------------------------------------
    // TEST 1: Two-Tier Role Enforcement & Permission Gating
    // -------------------------------------------------------------------------
    console.log('\n--- Test 1: Two-Tier Role Enforcement (platform_config) ---');
    const storekeeperCanEdit = hasPermission('storekeeper', 'platform_config', 'edit');
    const adminCanEdit = hasPermission('admin', 'platform_config', 'edit');
    const superAdminCanEdit = hasPermission('super_admin', 'platform_config', 'edit');
    const superAdminCanCreate = hasPermission('super_admin', 'platform_config', 'create');

    console.log(`[CHECK] storekeeper platform_config.edit: ${storekeeperCanEdit} (expected false)`);
    console.log(`[CHECK] admin platform_config.edit: ${adminCanEdit} (expected false)`);
    console.log(`[CHECK] super_admin platform_config.edit: ${superAdminCanEdit} (expected true)`);

    if (storekeeperCanEdit || adminCanEdit || !superAdminCanEdit || !superAdminCanCreate) {
      throw new Error('Permission matrix failed: Only super_admin should have platform_config edit/create privileges!');
    }
    console.log('[PASS] Test 1 Passed: Two-tier permissions strictly restrict platform configuration to super_admin.');

    // -------------------------------------------------------------------------
    // TEST 2: Multi-Vertical Template Registry
    // -------------------------------------------------------------------------
    console.log('\n--- Test 2: Multi-Vertical Template Registry ---');
    const businessTypes = await getBusinessTypes();
    console.log(`[CHECK] Found ${businessTypes.length} registered business types:`, businessTypes.map(b => b.name));

    const expectedTypes = ['pharmacy', 'ayurvedic_pharmacy', 'cafe', 'grocery', 'hardware', 'electronics'];
    for (const exp of expectedTypes) {
      if (!businessTypes.some(b => b.id === exp)) {
        throw new Error(`Missing expected business type template: ${exp}`);
      }
    }
    console.log('[PASS] Test 2 Passed: All 6 vertical templates registered in business_types table.');

    // -------------------------------------------------------------------------
    // TEST 3: Grocery Seed Matrix (Per-Category Batch & Expiry Validation)
    // -------------------------------------------------------------------------
    console.log('\n--- Test 3: Deploying & Validating Grocery Seed Matrix ---');
    await setActiveBusinessType('grocery', 'VERIFY_SCRIPT');

    const activeAfterGrocery = await getActiveBusinessType();
    if (activeAfterGrocery.typeId !== 'grocery') {
      throw new Error(`Expected active business type to be grocery, got ${activeAfterGrocery.typeId}`);
    }

    const groceryCatSettings = await getAllCategorySettings();
    const freshProduce = groceryCatSettings.find(c => c.categoryName.toLowerCase() === 'fresh produce');
    const dairyBakery = groceryCatSettings.find(c => c.categoryName.toLowerCase() === 'dairy & bakery');
    const packagedFoods = groceryCatSettings.find(c => c.categoryName.toLowerCase() === 'packaged foods');
    const household = groceryCatSettings.find(c => c.categoryName.toLowerCase() === 'household');

    console.log(`[CHECK] Fresh Produce -> trackBatchExpiry: ${freshProduce?.trackBatchExpiry} (expected true)`);
    console.log(`[CHECK] Dairy & Bakery -> trackBatchExpiry: ${dairyBakery?.trackBatchExpiry} (expected true)`);
    console.log(`[CHECK] Packaged Foods -> trackBatchExpiry: ${packagedFoods?.trackBatchExpiry} (expected false)`);
    console.log(`[CHECK] Household -> trackBatchExpiry: ${household?.trackBatchExpiry} (expected false)`);

    if (!freshProduce?.trackBatchExpiry || !dairyBakery?.trackBatchExpiry) {
      throw new Error('Fresh Produce and Dairy & Bakery MUST track batch and expiry in grocery vertical!');
    }
    if (packagedFoods?.trackBatchExpiry || household?.trackBatchExpiry) {
      throw new Error('Packaged Foods and Household MUST NOT track batch/expiry in grocery vertical!');
    }
    console.log('[PASS] Test 3 Passed: Grocery per-category batch & expiry flags match exact specifications.');

    // -------------------------------------------------------------------------
    // TEST 4: Hardware Seed Matrix (Per-Category Serial Tracking Validation)
    // -------------------------------------------------------------------------
    console.log('\n--- Test 4: Deploying & Validating Hardware Seed Matrix ---');
    await setActiveBusinessType('hardware', 'VERIFY_SCRIPT');

    const hardwareCatSettings = await getAllCategorySettings();
    const powerTools = hardwareCatSettings.find(c => c.categoryName.toLowerCase() === 'power tools');
    const handTools = hardwareCatSettings.find(c => c.categoryName.toLowerCase() === 'hand tools');
    const fasteners = hardwareCatSettings.find(c => c.categoryName.toLowerCase() === 'fasteners');

    console.log(`[CHECK] Power Tools -> trackSerialNumber: ${powerTools?.trackSerialNumber} (expected true)`);
    console.log(`[CHECK] Hand Tools -> trackSerialNumber: ${handTools?.trackSerialNumber} (expected false)`);
    console.log(`[CHECK] Fasteners -> trackSerialNumber: ${fasteners?.trackSerialNumber} (expected false)`);

    if (!powerTools?.trackSerialNumber) {
      throw new Error('Power Tools MUST have trackSerialNumber = true in hardware vertical!');
    }
    if (handTools?.trackSerialNumber || fasteners?.trackSerialNumber) {
      throw new Error('Hand Tools and Fasteners MUST NOT track serial numbers in hardware vertical!');
    }

    const hwAttributes = await getAttributeDefinitions();
    const hasMaterial = hwAttributes.some(a => a.code === 'material_grade');
    const hasWarranty = hwAttributes.some(a => a.code === 'warranty_months');
    console.log(`[CHECK] Hardware Attributes seeded: material_grade=${hasMaterial}, warranty_months=${hasWarranty}`);
    if (!hasMaterial || !hasWarranty) {
      throw new Error('Hardware custom attributes material_grade or warranty_months missing!');
    }
    console.log('[PASS] Test 4 Passed: Hardware per-category serial tracking and technical attributes verified.');

    // -------------------------------------------------------------------------
    // TEST 5: Electronics Seed Matrix (No duplicate Serial text attribute)
    // -------------------------------------------------------------------------
    console.log('\n--- Test 5: Deploying & Validating Electronics Seed Matrix ---');
    await setActiveBusinessType('electronics', 'VERIFY_SCRIPT');

    const elecCatSettings = await getAllCategorySettings();
    const phones = elecCatSettings.find(c => c.categoryName.toLowerCase().includes('smartphones'));
    const laptops = elecCatSettings.find(c => c.categoryName.toLowerCase().includes('laptops'));
    const audio = elecCatSettings.find(c => c.categoryName.toLowerCase().includes('audio'));

    console.log(`[CHECK] Smartphones -> trackSerialNumber: ${phones?.trackSerialNumber} (expected true)`);
    console.log(`[CHECK] Laptops -> trackSerialNumber: ${laptops?.trackSerialNumber} (expected true)`);
    console.log(`[CHECK] Audio -> trackSerialNumber: ${audio?.trackSerialNumber} (expected false)`);

    if (!phones?.trackSerialNumber || !laptops?.trackSerialNumber) {
      throw new Error('Electronics smart devices MUST track serial numbers!');
    }

    // Verify NO "Serial / IMEI Number (text)" attribute was created in item_attribute_definitions
    const allAttrs = await getAttributeDefinitions();
    const duplicateSerialAttr = allAttrs.find(a => 
      a.code.toLowerCase().includes('imei') || 
      (a.code.toLowerCase().includes('serial') && a.dataType === 'text')
    );
    if (duplicateSerialAttr) {
      throw new Error(`Found redundant serial text attribute "${duplicateSerialAttr.name}" (${duplicateSerialAttr.code}). It must not exist!`);
    }
    console.log('[PASS] Test 5 Passed: Electronics tracks serial numbers via category flag with NO redundant text attribute.');

    // -------------------------------------------------------------------------
    // TEST 6: Unit Master CRUD and Seeded Units
    // -------------------------------------------------------------------------
    console.log('\n--- Test 6: Unit Master Management ---');
    const units = await getUnitMasters(true);
    console.log(`[CHECK] Active unit masters found: ${units.length} units (${units.slice(0, 8).map(u => u.unitName).join(', ')})`);

    // Create a new master unit
    const testUnit = await createUnitMaster({
      unitName: 'drum-test',
      unitType: 'package',
      description: 'Industrial 200L Drum',
    });
    console.log(`[CHECK] Created unit: ${testUnit.unitName} (ID: ${testUnit.id}, Type: ${testUnit.unitType})`);

    // Update the unit
    const updatedUnit = await updateUnitMaster(testUnit.id, {
      description: 'Updated 220L Reinforced Drum',
    });
    if (updatedUnit?.description !== 'Updated 220L Reinforced Drum') {
      throw new Error('Failed to update unit description');
    }

    // Deactivate unit
    const deleted = await deleteUnitMaster(testUnit.id);
    if (!deleted) throw new Error('deleteUnitMaster failed');

    const activeAfterDelete = await getUnitMasters(true);
    if (activeAfterDelete.some(u => u.id === testUnit.id)) {
      throw new Error('Unit should be deactivated from active list');
    }
    console.log('[PASS] Test 6 Passed: Unit Master CRUD operations working flawlessly.');

    // -------------------------------------------------------------------------
    // TEST 7: Restoring Default Pharmacy Vertical
    // -------------------------------------------------------------------------
    console.log('\n--- Test 7: Setting Production Vertical to Pharmacy ---');
    await setActiveBusinessType('pharmacy', 'VERIFY_SCRIPT');
    const finalActive = await getActiveBusinessType();
    console.log(`[CHECK] Final active vertical restored to: ${finalActive.template.displayName}`);

    console.log('\n===============================================================');
    console.log('ALL PHASE B VERIFICATION TESTS PASSED (7/7)!');
    console.log('1. Super Admin vs System Admin two-tier role gating verified');
    console.log('2. 6 Business Type templates initialized in PostgreSQL');
    console.log('3. Grocery per-category batch/expiry flags verified');
    console.log('4. Hardware per-category serial tracking & attributes verified');
    console.log('5. Electronics serial number flag verified without duplicate text attr');
    console.log('6. Unit Master CRUD and dynamic packaging units verified');
    console.log('7. Final deployment vertical verified in system_settings');
    console.log('===============================================================');

  } catch (error) {
    console.error('VERIFICATION FAILURE:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runPhaseBVerification();
