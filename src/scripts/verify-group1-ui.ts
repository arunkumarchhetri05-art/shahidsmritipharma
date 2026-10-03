import { pool } from '../lib/db';
import { 
  createItem, 
  getItemById, 
  updateItem, 
  deleteItem, 
  upsertCategorySetting,
  getCategorySetting,
  getItemAttributeValues
} from '../lib/db/items';
import {
  createLocation,
  getLocationById,
  updateLocation,
  deleteLocation,
  getAllLocations
} from '../lib/db/locations';
import { getSystemSetting, setSystemSetting } from '../lib/db/settings';
import { PERMISSION_MATRIX, updateRuntimePermissions, hasPermission } from '../lib/auth-permissions';
import { getCompanyInfo, updateCompanyInfo } from '../lib/db/company';

async function runGroup1Verification() {
  console.log('===============================================================');
  console.log('  STARTING PHASE 3 GROUP 1 AUTOMATED VERIFICATION SUITE');
  console.log('===============================================================');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, message: string) {
    if (condition) {
      console.log(`  ✓ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${message}`);
      failed++;
    }
  }

  const client = await pool.connect();
  const testItemIds: string[] = [];

  try {
    // ------------------------------------------------------------------------
    // TEST 1: Category Settings API & Profile Verification
    // ------------------------------------------------------------------------
    console.log('\n[1] Verifying Category Settings Profiles...');
    const medSetting = await getCategorySetting('Medicines');
    assert(!!medSetting && medSetting.trackBatchExpiry === true && medSetting.hasVariants === false, 
      'Medicines category requires batch/expiry and disables variants');

    const appSetting = await getCategorySetting('Apparel');
    assert(!!appSetting && appSetting.trackBatchExpiry === false && appSetting.hasVariants === true, 
      'Apparel category disables batch/expiry and enables variants');

    const hwSetting = await getCategorySetting('Hardware');
    assert(!!hwSetting && hwSetting.trackBatchExpiry === false && hwSetting.trackSerialNumber === true, 
      'Hardware category enables serial numbers and disables batch/expiry');

    // ------------------------------------------------------------------------
    // TEST 2: Category Toggle Validation
    // ------------------------------------------------------------------------
    console.log('\n[2] Verifying Category Toggle Validation Enforcement...');
    let batchBlocked = false;
    try {
      await createItem({
        name: 'Test Medicine Missing Batch',
        category: 'Medicines',
        price: 100,
        stock: 10, // stock > 0 requires batch & expiry
      });
    } catch (err: any) {
      batchBlocked = err.message.includes('requires Batch Number and Expiry Date');
    }
    assert(batchBlocked, 'Creating medicine with stock > 0 without batch/expiry was rejected as expected');

    let variantBlocked = false;
    try {
      await createItem({
        name: 'Test General Item With Variant',
        category: 'General',
        price: 50,
        stock: 5,
        variantAttributes: { Size: 'M' } // General does not support variants
      });
    } catch (err: any) {
      variantBlocked = err.message.includes('does not support variants');
    }
    assert(variantBlocked, 'Creating General item with variant attributes was rejected as expected');

    // ------------------------------------------------------------------------
    // TEST 3: Create Item Under Apparel with Dynamic Attributes
    // ------------------------------------------------------------------------
    console.log('\n[3] Creating Apparel Item with Dynamic EAV Attributes...');
    const apparelItem = await createItem({
      name: 'Men Slim Fit Denim Jeans',
      category: 'Apparel',
      price: 2499,
      stock: 50,
      unit: 'piece',
      itemCode: 'JEAN-SLIM-01',
      attributes: {
        apparel_size: 'L',
        fabric_material: 'Denim',
        fit_type: 'Slim Fit',
      }
    });
    testItemIds.push(apparelItem.id);

    const fetchedApparel = await getItemById(apparelItem.id, true);
    assert(!!fetchedApparel, 'Apparel item created and fetched successfully');
    assert(fetchedApparel?.attributes?.apparel_size === 'L', 'Apparel dynamic attribute "apparel_size" is "L"');
    assert(fetchedApparel?.attributes?.fabric_material === 'Denim', 'Apparel dynamic attribute "fabric_material" is "Denim"');
    assert(fetchedApparel?.attributes?.fit_type === 'Slim Fit', 'Apparel dynamic attribute "fit_type" is "Slim Fit"');

    // ------------------------------------------------------------------------
    // TEST 4: Category Switch & Attribute Reconciliation (CRITICAL REQUIREMENT)
    // ------------------------------------------------------------------------
    console.log('\n[4] Verifying Attribute Reconciliation on Category Switch (Apparel -> Medicines)...');
    // Change category to Medicines with valid batch/expiry and medicine-specific dynamic attribute
    const updatedToMedicine = await updateItem(apparelItem.id, {
      name: 'Denim Brand Antiseptic Lotion',
      category: 'Medicines',
      batch: 'BTH-RECON-99',
      expiryDate: '2028-12-31',
      attributes: {
        dosage_form: 'Ointment',
        storage_condition: 'Room Temperature (15-25°C)'
      }
    });

    assert(!!updatedToMedicine, 'Item successfully updated to Medicines category');
    assert(updatedToMedicine?.category === 'Medicines', 'Item category is now "Medicines"');
    assert(updatedToMedicine?.batch === 'BTH-RECON-99', 'Batch number persisted for medicine');
    assert(updatedToMedicine?.attributes?.dosage_form === 'Ointment', 'New attribute "dosage_form" is "Ointment"');

    // Direct Database SQL Query to verify zero orphaned apparel attributes exist in item_attribute_values
    const dbValuesRes = await client.query(`
      SELECT v.id, v.value, d.code, d.name, d.category
      FROM item_attribute_values v
      JOIN item_attribute_definitions d ON v.attribute_id = d.id
      WHERE v.item_id = $1
    `, [apparelItem.id]);

    const activeCodes = dbValuesRes.rows.map(r => r.code);
    console.log('    Attributes remaining in DB after reconciliation:', activeCodes);

    const hasStaleSize = activeCodes.includes('apparel_size');
    const hasStaleMaterial = activeCodes.includes('fabric_material');
    const hasStaleFit = activeCodes.includes('fit_type');
    const hasNewDosage = activeCodes.includes('dosage_form');

    assert(!hasStaleSize, 'Stale attribute "apparel_size" was REMOVED from item_attribute_values');
    assert(!hasStaleMaterial, 'Stale attribute "fabric_material" was REMOVED from item_attribute_values');
    assert(!hasStaleFit, 'Stale attribute "fit_type" was REMOVED from item_attribute_values');
    assert(hasNewDosage, 'Valid new attribute "dosage_form" was stored in item_attribute_values');
    assert(dbValuesRes.rows.every(r => !r.category || r.category === 'Medicines'), 
      'All remaining attributes belong exclusively to the new category (zero cross-vertical orphans)');

    // ------------------------------------------------------------------------
    // TEST 5: Switching from Medicines to General clears batch & expiry in DB
    // ------------------------------------------------------------------------
    console.log('\n[5] Verifying Batch & Expiry Cleared When Switching to General Retail...');
    const updatedToGeneral = await updateItem(apparelItem.id, {
      name: 'General Cotton Towel',
      category: 'General',
      attributes: {}
    });

    assert(updatedToGeneral?.category === 'General', 'Item updated to General category');
    assert(updatedToGeneral?.batch === null, 'Batch number was automatically cleared for non-batch category');
    assert(updatedToGeneral?.expiryDate === null, 'Expiry date was automatically cleared for non-batch category');

    // ------------------------------------------------------------------------
    // TEST 6: Parent / Child Variant Hierarchy in Apparel
    // ------------------------------------------------------------------------
    console.log('\n[6] Verifying Variant Creation and Querying in Apparel...');
    const parentShirt = await createItem({
      name: 'Premium Oxford Cotton Shirt',
      category: 'Apparel',
      price: 1800,
      stock: 0,
      unit: 'piece',
      itemCode: 'SHIRT-OXF',
      attributes: {
        fabric_material: '100% Cotton',
        fit_type: 'Regular Fit'
      }
    });
    testItemIds.push(parentShirt.id);

    const variantM = await createItem({
      name: 'Premium Oxford Cotton Shirt - Medium / White',
      category: 'Apparel',
      price: 1800,
      stock: 15,
      unit: 'piece',
      itemCode: 'SHIRT-OXF-M-WHT',
      parentItemId: parentShirt.id,
      variantAttributes: { Size: 'M', Color: 'White' }
    });
    testItemIds.push(variantM.id);

    const variantL = await createItem({
      name: 'Premium Oxford Cotton Shirt - Large / White',
      category: 'Apparel',
      price: 1800,
      stock: 20,
      unit: 'piece',
      itemCode: 'SHIRT-OXF-L-WHT',
      parentItemId: parentShirt.id,
      variantAttributes: { Size: 'L', Color: 'White' }
    });
    testItemIds.push(variantL.id);

    const parentWithVariants = await getItemById(parentShirt.id, true);
    assert(!!parentWithVariants?.variants && parentWithVariants.variants.length === 2, 
      'Parent item successfully links 2 child variants');
    assert(parentWithVariants?.variants?.[0]?.itemCode === 'SHIRT-OXF-L-WHT' || parentWithVariants?.variants?.[0]?.itemCode === 'SHIRT-OXF-M-WHT',
      'Child variant SKU preserved');

    // ------------------------------------------------------------------------
    // TEST 7: Branch / Locations CRUD & Branch-Specific Tax Rate Override
    // ------------------------------------------------------------------------
    console.log('\n[7] Verifying Branch/Location Settings with branch tax rate override...');
    const testLoc = await createLocation({
      name: 'Test Pokhara Branch Outlet',
      address: 'Lakeside Road, Pokhara',
      contactPerson: 'Bikash Sharma',
      phone: '+977-61-555123',
      email: 'pokhara@example.com',
      isActive: true,
      taxRate: 15.5
    });
    assert(!!testLoc.id, 'Branch location created successfully');
    assert(Number(testLoc.taxRate) === 15.5, 'Branch-specific tax rate override stored correctly');

    const fetchedLoc = await getLocationById(testLoc.id);
    assert(fetchedLoc?.name === 'Test Pokhara Branch Outlet', 'Branch fetched by ID matches name');
    assert(Number(fetchedLoc?.taxRate) === 15.5, 'Branch fetched by ID preserves taxRate override');

    // Update branch
    const updatedLoc = await updateLocation({
      ...fetchedLoc!,
      name: 'Updated Pokhara Superstore',
      taxRate: 13.0
    });
    assert(updatedLoc.name === 'Updated Pokhara Superstore', 'Branch name updated');
    assert(Number(updatedLoc.taxRate) === 13.0, 'Branch tax rate updated to 13%');

    // Delete branch
    const locDeleted = await deleteLocation(testLoc.id);
    assert(locDeleted, 'Test branch location cleanly deleted');
    const verifyDeletedLoc = await getLocationById(testLoc.id);
    assert(verifyDeletedLoc === null, 'Deleted branch confirms null lookup');

    // ------------------------------------------------------------------------
    // TEST 8: Tax/VAT Configuration System Settings Persistence
    // ------------------------------------------------------------------------
    console.log('\n[8] Verifying Tax/VAT System Settings persistence...');
    await setSystemSetting('tax_config', {
      isVatRegistered: true,
      defaultRate: 13,
      pricesInclusive: true,
      taxNumber: 'VAT-987654321'
    });

    const taxSetting = await getSystemSetting<{
      isVatRegistered: boolean;
      defaultRate: number;
      pricesInclusive: boolean;
      taxNumber: string;
    }>('tax_config');

    assert(taxSetting?.isVatRegistered === true, 'VAT Registered flag persisted');
    assert(taxSetting?.defaultRate === 13, 'VAT default rate 13% persisted');
    assert(taxSetting?.pricesInclusive === true, 'Prices inclusive toggle persisted');
    assert(taxSetting?.taxNumber === 'VAT-987654321', 'PAN/VAT number persisted');

    // ------------------------------------------------------------------------
    // TEST 9: Admin-Editable Permission Matrix & Runtime Role Enforcement
    // ------------------------------------------------------------------------
    console.log('\n[9] Verifying Admin-Editable Permission Matrix...');
    // Initial check: cashier cannot edit inventory by default
    const cashierCanEditBefore = hasPermission('cashier', 'inventory', 'edit');
    assert(!cashierCanEditBefore, 'Cashier initially cannot edit inventory');

    // Admin edits matrix to grant cashier permission to edit inventory
    updateRuntimePermissions({
      inventory: {
        edit: ['admin', 'manager', 'storekeeper', 'cashier']
      }
    });
    const cashierCanEditAfter = hasPermission('cashier', 'inventory', 'edit');
    assert(cashierCanEditAfter, 'Admin-edited permission matrix dynamically grants cashier inventory:edit');

    // Admin edits matrix to revoke again
    updateRuntimePermissions({
      inventory: {
        edit: ['admin', 'manager', 'storekeeper']
      }
    });
    const cashierCanEditRevoked = hasPermission('cashier', 'inventory', 'edit');
    assert(!cashierCanEditRevoked, 'Admin-edited permission matrix dynamically revokes cashier inventory:edit');

    // ------------------------------------------------------------------------
    // TEST 10: Company Setup Information Persistence
    // ------------------------------------------------------------------------
    console.log('\n[10] Verifying Company Setup Data Integrity...');
    const originalCompany = await getCompanyInfo();
    const updatedCompany = await updateCompanyInfo({
      name: 'MediTrack Healthcare & Retail Systems',
      pan: '600123456',
      address: 'Durbar Marg, Kathmandu, Nepal',
      currency: 'NPR',
      logo: 'https://example.com/logo.png',
      registrationNumber: 'REG-991188',
      fiscalYearStart: '2026-04-01'
    });
    assert(updatedCompany.name === 'MediTrack Healthcare & Retail Systems', 'Company name updated');
    assert(updatedCompany.pan === '600123456', 'Company PAN updated');
    assert(updatedCompany.currency === 'NPR', 'Company currency updated to NPR');

    // Restore original company if existed
    if (originalCompany) {
      await updateCompanyInfo(originalCompany);
    }

  } finally {
    // ------------------------------------------------------------------------
    // CLEANUP & TEARDOWN: Clean up test items
    // ------------------------------------------------------------------------
    console.log('\n[11] Cleaning up temporary test records...');
    for (const id of testItemIds) {
      await deleteItem(id);
    }
    console.log(`     Deleted ${testItemIds.length} test records. Database clean.`);
    client.release();
    await pool.end();
  }

  console.log('\n===============================================================');
  console.log(`  VERIFICATION RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('===============================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runGroup1Verification().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
