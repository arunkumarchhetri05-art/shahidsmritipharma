import { pool } from '../lib/db';
import { 
  createFiscalYear, 
  getFiscalYearById, 
  closeFiscalYear, 
  reopenFiscalYear, 
  carryForwardOpeningBalances, 
  assertPeriodOpen,
  getAllFiscalYears
} from '../lib/db/fiscal-years';
import { createSale } from '../lib/db/sales';
import { createJournalVoucher } from '../lib/db/accounting';
import { getAuditTrailEntriesByRecord } from '../lib/db/audit-trail';
import { hasPermission } from '../lib/auth-permissions';

async function runFiscalYearVerification() {
  console.log('===============================================================');
  console.log('  STARTING FISCAL YEAR, PERIOD LOCK & SAFEGUARD VERIFICATION');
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
  let testFYClosedId = '';
  let testFYOpenId = '';

  try {
    // ------------------------------------------------------------------------
    // TEST 1: Fiscal Year Creation & Retrieval
    // ------------------------------------------------------------------------
    console.log('\n[1] Verifying Fiscal Year Creation and Retrieval...');
    const fyClosed = await createFiscalYear({
      name: 'Test Closed FY 2023/24',
      startDate: '2023-07-16',
      endDate: '2024-07-15',
      isCurrent: false,
    });
    testFYClosedId = fyClosed.id;
    assert(!!fyClosed.id && fyClosed.name === 'Test Closed FY 2023/24', 'Created historical test fiscal year');

    const fyOpen = await createFiscalYear({
      name: 'Test Active FY 2024/25',
      startDate: '2024-07-16',
      endDate: '2025-07-15',
      isCurrent: true,
    });
    testFYOpenId = fyOpen.id;
    assert(!!fyOpen.id && fyOpen.isCurrent === true, 'Created active open test fiscal year');

    // ------------------------------------------------------------------------
    // TEST 2: Closing & Sealing Fiscal Period
    // ------------------------------------------------------------------------
    console.log('\n[2] Sealing and Locking Fiscal Period...');
    const closedFY = await closeFiscalYear(testFYClosedId, 'admin-1', 'Administrator');
    assert(closedFY.isClosed === true, 'Fiscal period is marked is_closed = true');

    // ------------------------------------------------------------------------
    // TEST 3: Backdating Prevention (Period Lock Enforcement)
    // ------------------------------------------------------------------------
    console.log('\n[3] Testing Backdating Prevention into Closed Period (2023-11-20)...');
    let assertBlocked = false;
    let errorMessage = '';
    try {
      await assertPeriodOpen('2023-11-20');
    } catch (err: any) {
      assertBlocked = true;
      errorMessage = err.message;
    }
    assert(assertBlocked, 'assertPeriodOpen blocked transaction dated inside closed period');
    assert(errorMessage.includes('closed and locked'), `Error message correctly identifies locked period: "${errorMessage}"`);

    // Test backdated sale rejection
    let saleBlocked = false;
    try {
      await createSale({
        date: '2023-11-20T10:00:00.000Z' as any,
        subtotal: 500,
        tax: 65,
        total: 565,
        customerInfo: 'Backdate Test Customer',
        items: []
      });
    } catch (err: any) {
      saleBlocked = err.message.includes('closed and locked');
    }
    assert(saleBlocked, 'Sale dated inside closed period was blocked by period lock guard');

    // Test backdated accounting journal voucher rejection
    let voucherBlocked = false;
    try {
      await createJournalVoucher({
        voucherNumber: 'JV-BACKDATE-TEST',
        voucherType: 'JOURNAL',
        date: '2023-11-20',
        narration: 'Backdate attempt into closed period',
        totalAmount: 1000,
        entries: [
          { accountCode: '1010', accountName: 'Cash in Hand', debit: 1000, credit: 0, description: 'Debit' },
          { accountCode: '4010', accountName: 'Sales Revenue', debit: 0, credit: 1000, description: 'Credit' }
        ]
      });
    } catch (err: any) {
      voucherBlocked = err.message.includes('closed and locked');
    }
    assert(voucherBlocked, 'Journal voucher dated inside closed period was blocked by period lock guard');

    // Valid date inside open period should succeed
    let openDateBlocked = false;
    try {
      await assertPeriodOpen('2024-10-15');
    } catch {
      openDateBlocked = true;
    }
    assert(!openDateBlocked, 'Transaction dated inside active open period (2024-10-15) is permitted');

    // ------------------------------------------------------------------------
    // TEST 4: Admin-Only Reopen with Audit Trail
    // ------------------------------------------------------------------------
    console.log('\n[4] Testing Admin Reopen with Mandatory Reason & Audit Trail...');
    const reopenReason = 'Authorized statutory audit year-end adjustment approved by auditor';
    const reopenedFY = await reopenFiscalYear(testFYClosedId, 'admin-1', reopenReason, 'Administrator');
    assert(reopenedFY.isClosed === false, 'Fiscal period is unlocked (is_closed = false)');

    // Check audit trail record
    const auditEntries = await getAuditTrailEntriesByRecord('fiscal_years', testFYClosedId);
    assert(auditEntries.length >= 2, `Audit trail recorded entries for close and reopen actions (count: ${auditEntries.length})`);
    const reopenAudit = auditEntries.find((a: any) => {
      const val = typeof a.new_value === 'string' ? JSON.parse(a.new_value) : a.new_value;
      return val && val.reopenReason;
    });
    assert(!!reopenAudit, 'Audit trail contains detailed reopen entry with mandatory reason');

    // Once reopened, assertPeriodOpen now permits entry
    let reopenedDateBlocked = false;
    try {
      await assertPeriodOpen('2023-11-20');
    } catch {
      reopenedDateBlocked = true;
    }
    assert(!reopenedDateBlocked, 'Transaction into reopened period is now permitted');

    // Re-close period for carry-forward test
    await closeFiscalYear(testFYClosedId, 'admin-1', 'Administrator');

    // ------------------------------------------------------------------------
    // TEST 5: Opening Balance Carry-Forward
    // ------------------------------------------------------------------------
    console.log('\n[5] Testing Opening Balance Carry-Forward into Target Period...');
    const carryResult = await carryForwardOpeningBalances(testFYClosedId, testFYOpenId, 'admin-1', 'Administrator');
    assert(carryResult.success === true, 'Carry-forward executed successfully');
    assert(carryResult.toFiscalYear === 'Test Active FY 2024/25', 'Target fiscal year identified correctly');

    const updatedClosedFY = await getFiscalYearById(testFYClosedId);
    assert(!!updatedClosedFY?.carriedForwardAt, 'Source fiscal year marked with carriedForwardAt timestamp');

    // ------------------------------------------------------------------------
    // TEST 6: Strict Single Current Fiscal Year Constraint (is_current uniqueness)
    // ------------------------------------------------------------------------
    console.log('\n[6] Testing Database-Level is_current Uniqueness Constraint...');
    let dupCurrentBlocked = false;
    let dupCurrentError = '';
    try {
      // Attempting to directly insert a second row with is_current = true
      await client.query(`
        INSERT INTO fiscal_years (id, name, start_date, end_date, is_current)
        VALUES ('fy_test_dup_current', 'Duplicate Current FY', '2029-01-01', '2029-12-31', true)
      `);
    } catch (err: any) {
      dupCurrentBlocked = true;
      dupCurrentError = err.message;
    }
    assert(dupCurrentBlocked, 'Database rejected inserting second fiscal year with is_current = true');
    assert(
      dupCurrentError.includes('idx_fiscal_years_single_current') || dupCurrentError.includes('unique constraint'),
      `Constraint violation confirmed at database level: "${dupCurrentError.slice(0, 70)}..."`
    );

    // ------------------------------------------------------------------------
    // TEST 7: Extended Transaction Creation Enforcement (PO, GRN, Quotation, PR, Batch)
    // ------------------------------------------------------------------------
    console.log('\n[7] Testing Extended Creation Enforcement in Closed Period...');
    
    // Purchase Order creation inside closed period
    const { createPurchaseOrder, updatePurchaseOrder, deletePurchaseOrder } = await import('../lib/db/purchase-orders');
    let poBlocked = false;
    try {
      await createPurchaseOrder({
        date: '2023-11-20',
        supplierId: 'sup-1',
        supplierName: 'Test Supplier',
        supplierPan: '123456789',
        supplierContact: '9800000000',
        subtotal: 1000,
        discount: 0,
        vat: 130,
        total: 1130,
        items: []
      });
    } catch (err: any) {
      poBlocked = err.message.includes('closed and locked');
    }
    assert(poBlocked, 'Purchase Order dated inside closed period rejected by period lock');

    // GRN creation inside closed period
    const { createGRN } = await import('../lib/db/grn');
    let grnBlocked = false;
    try {
      await createGRN({
        purchaseOrderId: 'po-test',
        supplierId: 'sup-1',
        supplierName: 'Test Supplier',
        receivedDate: '2023-11-20' as any,
        receivedBy: 'Storekeeper',
        status: 'received',
        notes: 'Test note',
        totalItems: 1,
        receivedItems: 1
      });
    } catch (err: any) {
      grnBlocked = err.message.includes('closed and locked');
    }
    assert(grnBlocked, 'GRN dated inside closed period rejected by period lock');

    // Quotation creation inside closed period
    const { createQuotation, updateQuotation, deleteQuotation } = await import('../lib/db/quotations');
    let quoteBlocked = false;
    try {
      await createQuotation({
        customerId: 'cust-1',
        customerName: 'Test Customer',
        customerContact: '9800000000',
        customerAddress: 'Kathmandu',
        date: '2023-11-20' as any,
        validUntil: '2023-12-20' as any,
        status: 'draft',
        subtotal: 500,
        discount: 0,
        tax: 65,
        total: 565,
        notes: '',
        terms: '',
        preparedBy: 'Admin'
      });
    } catch (err: any) {
      quoteBlocked = err.message.includes('closed and locked');
    }
    assert(quoteBlocked, 'Quotation dated inside closed period rejected by period lock');

    // Purchase Requisition creation inside closed period
    const { createPurchaseRequisition } = await import('../lib/db/supplier-management');
    let prBlocked = false;
    try {
      await createPurchaseRequisition({
        requisitionNumber: 'REQ-TEST',
        requestedBy: 'Doctor',
        department: 'Pharmacy',
        status: 'pending',
        priority: 'high',
        requiredByDate: '2023-11-20' as any,
        notes: 'Urgent'
      });
    } catch (err: any) {
      prBlocked = err.message.includes('closed and locked');
    }
    assert(prBlocked, 'Purchase Requisition dated inside closed period rejected by period lock');

    // Batch inventory adjustment inside closed period
    const { addBatchToInventory } = await import('../lib/db/batch-inventory');
    let batchBlocked = false;
    try {
      await addBatchToInventory({
        medicineId: 'med-test',
        batchNumber: 'BATCH-LOCKED',
        expiryDate: '2026-01-01',
        quantity: 10,
        costPrice: 50,
        receivedDate: '2023-11-20',
        supplierId: 'sup-1',
        location: 'Main'
      });
    } catch (err: any) {
      batchBlocked = err.message.includes('closed and locked');
    }
    assert(batchBlocked, 'Batch inventory adjustment dated inside closed period rejected by period lock');

    // ------------------------------------------------------------------------
    // TEST 8: UPDATE & DELETE Enforcement on Closed Period (with Admin Override Test)
    // ------------------------------------------------------------------------
    console.log('\n[8] Testing UPDATE & DELETE Enforcement on Closed Period...');
    
    // Step A: Create a transaction while the period is open
    const { updateSale, deleteSale } = await import('../lib/db/sales');
    const openSale = await createSale({
      date: '2024-10-15T10:00:00.000Z' as any,
      subtotal: 200,
      tax: 26,
      total: 226,
      customerInfo: 'Open Period Sale for Mod Test',
      items: []
    });
    assert(!!openSale.id, 'Created transaction successfully while period is open');

    // Step B: Close that fiscal period
    await closeFiscalYear(testFYOpenId, 'admin-1', 'Administrator');
    const fyOpenNowClosed = await getFiscalYearById(testFYOpenId);
    assert(fyOpenNowClosed?.isClosed === true, 'Closed the fiscal period containing the transaction');

    // Step C: Attempt to update transaction in now-closed period without override -> MUST FAIL
    let updateBlocked = false;
    try {
      await updateSale({
        id: openSale.id,
        date: openSale.date,
        subtotal: 300,
        tax: 39,
        total: 339,
        customerInfo: 'Attempted Update in Closed Period',
        items: []
      });
    } catch (err: any) {
      updateBlocked = err.message.includes('closed and locked');
    }
    assert(updateBlocked, 'Updating a record in now-closed period without Admin override was rejected');

    // Step D: Attempt to delete transaction in now-closed period without override -> MUST FAIL
    let deleteBlocked = false;
    try {
      await deleteSale(openSale.id);
    } catch (err: any) {
      deleteBlocked = err.message.includes('closed and locked');
    }
    assert(deleteBlocked, 'Deleting a record in now-closed period without Admin override was rejected');

    // Step E: Attempt update with explicit Admin override -> MUST SUCCEED & LOG AUDIT TRAIL
    let overrideSuccess = false;
    try {
      const updated = await updateSale({
        id: openSale.id,
        date: openSale.date,
        subtotal: 250,
        tax: 32.5,
        total: 282.5,
        customerInfo: 'Authorized Admin Edit',
        items: []
      }, {
        isOverride: true,
        userId: 'admin-1',
        userName: 'Administrator'
      });
      overrideSuccess = !!updated;
    } catch (err: any) {
      console.error('Unexpected override failure:', err);
    }
    assert(overrideSuccess, 'Admin override permitted update on record in closed period');

    // Verify audit trail logged the Admin override
    const overrideAudits = await getAuditTrailEntriesByRecord('fiscal_years', testFYOpenId);
    const hasOverrideLog = overrideAudits.some((a: any) => {
      const val = typeof a.new_value === 'string' ? JSON.parse(a.new_value) : a.new_value;
      return val && val.reason === 'Admin period lock override';
    });
    assert(hasOverrideLog, 'Admin override was recorded in the immutable audit trail');

    // Clean up test sale using override
    await deleteSale(openSale.id, { isOverride: true, userId: 'admin-1', userName: 'Administrator' });

    // Reopen period for subsequent operations
    await reopenFiscalYear(testFYOpenId, 'admin-1', 'Reopening test period after test completion', 'Administrator');

    // ------------------------------------------------------------------------
    // TEST 9: Permission Editor Safeguards Confirmation
    // ------------------------------------------------------------------------
    console.log('\n[9] Confirming Permission Editor Security & Safeguards...');
    assert(hasPermission('admin', 'users', 'edit') === true, 'Admin always has users:edit permission');
    assert(hasPermission('admin', 'settings', 'edit') === true, 'Admin always has settings:edit permission');
    assert(hasPermission('cashier', 'users', 'edit') === false, 'Cashier does not have users:edit permission');

  } finally {
    // ------------------------------------------------------------------------
    // CLEANUP
    // ------------------------------------------------------------------------
    console.log('\n[7] Cleaning up temporary fiscal test records...');
    if (testFYClosedId) {
      await client.query('DELETE FROM fiscal_years WHERE id = $1', [testFYClosedId]);
    }
    if (testFYOpenId) {
      await client.query('DELETE FROM fiscal_years WHERE id = $1', [testFYOpenId]);
    }
    // Clean up temporary opening balance voucher if created
    await client.query("DELETE FROM journal_vouchers WHERE voucher_number LIKE 'OB-TestActiveFY%'");
    // Ensure default current fiscal year remains
    await client.query("UPDATE fiscal_years SET is_current = true WHERE id = (SELECT id FROM fiscal_years ORDER BY start_date DESC LIMIT 1)");
    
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

runFiscalYearVerification().catch(err => {
  console.error('Fatal error during fiscal year verification:', err);
  process.exit(1);
});
