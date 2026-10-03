import { pool } from '../lib/db';
import { 
  getAllDocumentNumberingConfigs, 
  updateDocumentNumberingConfig, 
  generateNextDocumentNumber,
  formatDocumentNumber,
  resetDocumentNumberingOnFiscalYear
} from '../lib/db/document-numbering';
import { createSale } from '../lib/db/sales';
import { createPurchaseOrder } from '../lib/db/purchase-orders';
import { createGRN } from '../lib/db/grn';
import { createQuotation } from '../lib/db/quotations';
import { createPurchaseRequisition } from '../lib/db/supplier-management';
import { getAuditTrailEntriesByRecord } from '../lib/db/audit-trail';
import { createFiscalYear, getCurrentFiscalYear, closeFiscalYear } from '../lib/db/fiscal-years';

async function runDocumentNumberingVerification() {
  console.log('===============================================================');
  console.log('   STARTING DOCUMENT NUMBERING & SEQUENCE ENGINE VERIFICATION  ');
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

  try {
    // ------------------------------------------------------------------------
    // TEST 1: Default Configuration Seeding & Retrieval
    // ------------------------------------------------------------------------
    console.log('\n[1] Verifying Default Configuration Seeding...');
    const configs = await getAllDocumentNumberingConfigs('main');
    assert(configs.length === 5, `Seeded 5 standard document types for main branch (count: ${configs.length})`);
    
    const types = configs.map(c => c.documentType);
    assert(types.includes('INVOICE'), 'Includes INVOICE configuration');
    assert(types.includes('QUOTATION'), 'Includes QUOTATION configuration');
    assert(types.includes('PURCHASE_ORDER'), 'Includes PURCHASE_ORDER configuration');
    assert(types.includes('GRN'), 'Includes GRN configuration');
    assert(types.includes('PURCHASE_REQUISITION'), 'Includes PURCHASE_REQUISITION configuration');

    // ------------------------------------------------------------------------
    // TEST 2: Sequential Numbering Across All Document Types
    // ------------------------------------------------------------------------
    console.log('\n[2] Testing Sequential Document Number Generation...');
    
    // Test sequential invoice numbers
    const inv1 = await generateNextDocumentNumber('INVOICE', 'main');
    const inv2 = await generateNextDocumentNumber('INVOICE', 'main');
    assert(inv1.startsWith('INV-'), `Invoice #1 format is correct: ${inv1}`);
    assert(inv2.startsWith('INV-'), `Invoice #2 format is correct: ${inv2}`);
    const num1 = parseInt(inv1.replace('INV-', ''), 10);
    const num2 = parseInt(inv2.replace('INV-', ''), 10);
    assert(num2 === num1 + 1, `Invoice numbers strictly increment (${num1} -> ${num2})`);

    // Test sequential PO numbers
    const po1 = await generateNextDocumentNumber('PURCHASE_ORDER', 'main');
    const po2 = await generateNextDocumentNumber('PURCHASE_ORDER', 'main');
    assert(po1.startsWith('PO-') && po2.startsWith('PO-'), `PO sequence works: ${po1} -> ${po2}`);

    // Test sequential GRN numbers
    const grn1 = await generateNextDocumentNumber('GRN', 'main');
    const grn2 = await generateNextDocumentNumber('GRN', 'main');
    assert(grn1.startsWith('GRN-') && grn2.startsWith('GRN-'), `GRN sequence works: ${grn1} -> ${grn2}`);

    // Test sequential Quotation numbers
    const qt1 = await generateNextDocumentNumber('QUOTATION', 'main');
    const qt2 = await generateNextDocumentNumber('QUOTATION', 'main');
    assert(qt1.startsWith('QT-') && qt2.startsWith('QT-'), `Quotation sequence works: ${qt1} -> ${qt2}`);

    // Test sequential Purchase Requisition numbers
    const req1 = await generateNextDocumentNumber('PURCHASE_REQUISITION', 'main');
    const req2 = await generateNextDocumentNumber('PURCHASE_REQUISITION', 'main');
    assert(req1.startsWith('REQ-') && req2.startsWith('REQ-'), `Requisition sequence works: ${req1} -> ${req2}`);

    // ------------------------------------------------------------------------
    // TEST 3: Custom Prefix, Starting Sequence & Padding Customization
    // ------------------------------------------------------------------------
    console.log('\n[3] Testing Custom Prefix, Starting Sequence & Padding...');
    const quoteConfig = configs.find(c => c.documentType === 'QUOTATION')!;
    
    // Update quotation prefix to PHARM-QT, starting at 500, padding 6
    await updateDocumentNumberingConfig(
      quoteConfig.id, 
      {
        prefix: 'PHARM-QT',
        startingNumber: 500,
        currentNumber: 0, // Reset to force start
        paddingDigits: 6,
        resetOnFiscalYear: true
      },
      'admin-1',
      'Administrator'
    );

    const customQt = await generateNextDocumentNumber('QUOTATION', 'main');
    assert(customQt === 'PHARM-QT-000500', `Generated custom padded number: ${customQt}`);

    // Verify format helper
    assert(formatDocumentNumber('BILL', 42, 5) === 'BILL-00042', 'Format helper pads correctly');

    // Verify audit trail logged the config change
    const auditEntries = await getAuditTrailEntriesByRecord('document_numbering_configs', quoteConfig.id);
    assert(auditEntries.length > 0, 'Audit trail recorded numbering configuration update');

    // Restore Quotation config back to QT default
    await updateDocumentNumberingConfig(quoteConfig.id, {
      prefix: 'QT',
      startingNumber: 1,
      currentNumber: 0,
      paddingDigits: 4,
      resetOnFiscalYear: true
    });

    // ------------------------------------------------------------------------
    // TEST 4: Live Integration in Creation Routes
    // ------------------------------------------------------------------------
    console.log('\n[4] Testing Live Integration with Creation Routes...');

    // Live Sale creation
    const currentFY = await getCurrentFiscalYear();
    const validDate = currentFY ? currentFY.startDate : '2024-08-01';

    const testSale = await createSale({
      date: `${validDate}T10:00:00.000Z` as any,
      subtotal: 100,
      tax: 13,
      total: 113,
      customerInfo: 'Doc Numbering Integration Test Customer',
      items: []
    });
    assert(testSale.id.startsWith('INV-'), `Sale created with standardized document number: ${testSale.id}`);

    // Live Purchase Order creation
    const testPO = await createPurchaseOrder({
      date: validDate,
      supplierId: 'sup-1',
      supplierName: 'Test Supplier',
      supplierPan: '123456789',
      supplierContact: '9800000000',
      subtotal: 500,
      discount: 0,
      vat: 65,
      total: 565,
      items: []
    });
    assert(testPO.id.startsWith('PO-'), `Purchase Order created with standardized document number: ${testPO.id}`);

    // Live GRN creation
    const testGRN = await createGRN({
      purchaseOrderId: testPO.id,
      supplierId: 'sup-1',
      supplierName: 'Test Supplier',
      receivedDate: validDate as any,
      receivedBy: 'Storekeeper',
      status: 'received',
      notes: 'Live numbering test',
      totalItems: 1,
      receivedItems: 1
    });
    assert(testGRN.grnNumber.startsWith('GRN-'), `GRN created with standardized document number: ${testGRN.grnNumber}`);

    // Live Quotation creation
    const testQuote = await createQuotation({
      customerId: 'cust-1',
      customerName: 'Test Customer',
      customerContact: '9800000000',
      customerAddress: 'Kathmandu',
      date: validDate as any,
      validUntil: validDate as any,
      status: 'draft',
      subtotal: 300,
      discount: 0,
      tax: 39,
      total: 339,
      notes: '',
      terms: '',
      preparedBy: 'Admin'
    });
    assert(testQuote.quotationNumber.startsWith('QT-'), `Quotation created with standardized document number: ${testQuote.quotationNumber}`);

    // Live Purchase Requisition creation
    const testPR = await createPurchaseRequisition({
      requisitionNumber: '', // Let engine generate
      requestedBy: 'Doctor',
      department: 'Pharmacy',
      status: 'pending',
      priority: 'medium',
      requiredByDate: validDate as any,
      notes: 'Live numbering test'
    });
    assert(testPR.requisitionNumber.startsWith('REQ-'), `Purchase Requisition created with standardized document number: ${testPR.requisitionNumber}`);

    // ------------------------------------------------------------------------
    // TEST 5: Fiscal Year Auto-Reset Toggle Behavior
    // ------------------------------------------------------------------------
    console.log('\n[5] Testing Fiscal Year Auto-Reset Toggle Behavior...');

    // Case A: With resetOnFiscalYear = true (e.g. INVOICE)
    const invConfig = configs.find(c => c.documentType === 'INVOICE')!;
    assert(invConfig.resetOnFiscalYear === true, 'INVOICE is configured with resetOnFiscalYear = true');
    
    // Simulate activation of a new fiscal year
    const resetCount = await resetDocumentNumberingOnFiscalYear('fy_test_new_year_2026', 'admin-1', 'Administrator');
    assert(resetCount >= 5, `Auto-reset triggered for all ${resetCount} enabled document types`);

    const nextInvAfterReset = await generateNextDocumentNumber('INVOICE', 'main');
    assert(nextInvAfterReset === 'INV-00001', `Invoice sequence successfully reset to starting number on new FY: ${nextInvAfterReset}`);

    // Case B: With resetOnFiscalYear = false (Continuous across years)
    const poConfig = configs.find(c => c.documentType === 'PURCHASE_ORDER')!;
    await updateDocumentNumberingConfig(poConfig.id, { resetOnFiscalYear: false });

    // Generate a PO to advance counter
    const currentPO = await generateNextDocumentNumber('PURCHASE_ORDER', 'main');
    const currentPONum = parseInt(currentPO.replace('PO-', ''), 10);

    // Trigger fiscal year reset again
    await resetDocumentNumberingOnFiscalYear('fy_test_another_year_2027', 'admin-1', 'Administrator');

    // PO should NOT have reset because resetOnFiscalYear is false!
    const nextPOContinuous = await generateNextDocumentNumber('PURCHASE_ORDER', 'main');
    const nextPONum = parseInt(nextPOContinuous.replace('PO-', ''), 10);
    assert(nextPONum === currentPONum + 1, `Continuous mode preserved sequence across fiscal year (${currentPONum} -> ${nextPONum})`);

    // Restore PO back to resetOnFiscalYear = true
    await updateDocumentNumberingConfig(poConfig.id, { resetOnFiscalYear: true });

    // ------------------------------------------------------------------------
    // TEST 6: Zero Data-Loss Confirmation
    // ------------------------------------------------------------------------
    console.log('\n[6] Verifying Zero Data-Loss Guarantee...');
    const salesCheck = await client.query('SELECT COUNT(*) as count FROM sales WHERE id = $1', [testSale.id]);
    assert(parseInt(salesCheck.rows[0].count) === 1, 'Existing sale record remains untouched by counter resets');

    const poCheck = await client.query('SELECT COUNT(*) as count FROM purchase_orders WHERE id = $1', [testPO.id]);
    assert(parseInt(poCheck.rows[0].count) === 1, 'Existing PO record remains untouched by counter resets');

  } finally {
    console.log('\n[7] Cleaning up test records...');
    // Clean up test transactions
    await client.query("DELETE FROM sales WHERE customer_info = 'Doc Numbering Integration Test Customer'");
    await client.query("DELETE FROM grns WHERE notes = 'Live numbering test'");
    await client.query("DELETE FROM purchase_orders WHERE supplier_name = 'Test Supplier'");
    await client.query("DELETE FROM quotations WHERE customer_name = 'Test Customer'");
    await client.query("DELETE FROM purchase_requisitions WHERE notes = 'Live numbering test'");

    console.log('    Temporary records deleted. Database clean.');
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

runDocumentNumberingVerification().catch(err => {
  console.error('Fatal error during document numbering verification:', err);
  process.exit(1);
});
