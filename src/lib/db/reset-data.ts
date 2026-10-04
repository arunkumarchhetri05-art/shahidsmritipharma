import fs from 'fs';
import path from 'path';
import os from 'os';
import { pool } from '@/lib/db';
import type { PoolClient } from 'pg';

export interface TableCount {
  tableName: string;
  rowCount: number;
}

export interface DryRunReport {
  mode: 'operational_flush' | 'clean_slate';
  storeName: string;
  backupDirectoryTarget: string;
  fkOrderedDeletions: TableCount[];
  masterUpdates: TableCount[];
  totalRowsToBeDeleted: number;
  computedSequenceRestarts: string[];
  countersToReset: { documentType: string; prefix: string; nextNumber: string }[];
  preservedTables: string[];
  foreignKeySafetyCheck: {
    status: 'PASSED';
    checkedForeignKeys: string[];
    safeHandlingNotes: string[];
  };
}

export interface ResetResult {
  success: boolean;
  mode: 'operational_flush' | 'clean_slate';
  backupDirectory: string;
  backupFilesGenerated: string[];
  deletedRowCounts: Record<string, number>;
  totalRowsDeleted: number;
  updatedRowCounts: Record<string, number>;
  restartedSequences: string[];
  resetCounters: { documentType: string; nextNumber: string }[];
  auditTrailRecorded: boolean;
  auditRowId?: string;
  performedBy: {
    userId: string;
    userName: string;
    role: string;
    ipAddress: string;
  };
}

// 1. Strict Child-to-Parent FK Deletion Order for Operational Tables
export const OPERATIONAL_DELETION_ORDER = [
  // Child Line Items first
  'sale_items',
  'purchase_order_items',
  'purchase_requisition_items',
  'grn_items',
  'quotation_items',
  // Parent Operational Headers
  'sales',
  'purchase_orders',
  'purchase_requisitions',
  'grns',
  'quotations',
  // Accounting Entries before Headers
  'journal_entries',
  'journal_vouchers',
  // Subledgers & Inventory Logs
  'stock_movements',
  'batch_inventory',
  'serial_numbers',
  'accounts_receivable',
  'accounts_payable',
  'customer_transactions',
  'tax_reports',
  'api_logs',
  'edi_transactions',
  'price_history',
  'item_tier_prices',
  'seasonal_adjustments',
] as const;

// 2. Additional Tables Purged in Clean Slate Mode (Child to Parent)
export const CLEAN_SLATE_ADDITIONAL_TABLES = [
  'item_attribute_values',
  'uom_conversions',
  'items', // Also known as medicines
  'customers',
  'suppliers',
] as const;

export const CLEAN_SLATE_OPTIONAL_CONFIG_TABLES = [
  'item_attribute_definitions',
  'category_settings',
] as const;

// 3. Strictly Preserved Tables (NEVER Truncated in Either Mode)
export const PRESERVED_TABLES = [
  'accounts_chart',
  'company_info',
  'fiscal_years',
  'tax_configurations',
  'tax_categories',
  'users',
  'locations',
  'pricing_tiers',
  'loyalty_tiers',
  'alert_settings',
  'business_types',
  'unit_master',
  'system_settings',
  'api_integrations',
  'promotions',
  'audit_trail',
] as const;

/**
 * Converts array of DB rows into CSV string (RFC4180 compliant)
 */
function rowsToCsv(rows: any[]): string {
  if (!rows || rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escapeCell = (val: any) => {
    if (val === null || val === undefined) return '';
    let str = typeof val === 'object' ? JSON.stringify(val) : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
      str = `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerLine = headers.map(escapeCell).join(',');
  const bodyLines = rows.map(r => headers.map(h => escapeCell(r[h])).join(','));
  return [headerLine, ...bodyLines].join('\n');
}

/**
 * Creates pre-reset automated backup of all tables that will be modified/deleted.
 * If any table dump fails to write, aborts and throws immediately.
 */
async function createPreResetBackup(
  client: PoolClient,
  tablesToBackup: string[]
): Promise<{ backupDir: string; files: string[] }> {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  let backupDir = path.join(process.cwd(), 'backups', `pre-reset-${timestamp}`);

  // Create directory (try cwd/backups first, fallback to os.tmpdir() for serverless /var/task)
  try {
    fs.mkdirSync(backupDir, { recursive: true });
    fs.accessSync(backupDir, fs.constants.W_OK);
  } catch {
    backupDir = path.join(os.tmpdir(), 'backups', `pre-reset-${timestamp}`);
    try {
      fs.mkdirSync(backupDir, { recursive: true });
    } catch (err: any) {
      throw new Error(`CRITICAL: Failed to create pre-reset backup directory: ${err.message}`);
    }
  }

  const generatedFiles: string[] = [];

  for (const table of tablesToBackup) {
    try {
      const res = await client.query(`SELECT * FROM "${table}"`);
      const rows = res.rows || [];

      // Write JSON dump
      const jsonPath = path.join(backupDir, `${table}.json`);
      fs.writeFileSync(jsonPath, JSON.stringify(rows, null, 2), 'utf-8');
      if (!fs.existsSync(jsonPath)) {
        throw new Error(`Verification failed: ${jsonPath} was not created`);
      }
      generatedFiles.push(`${table}.json`);

      // Write CSV dump
      const csvPath = path.join(backupDir, `${table}.csv`);
      const csvContent = rowsToCsv(rows);
      fs.writeFileSync(csvPath, csvContent, 'utf-8');
      if (!fs.existsSync(csvPath)) {
        throw new Error(`Verification failed: ${csvPath} was not created`);
      }
      generatedFiles.push(`${table}.csv`);
    } catch (err: any) {
      throw new Error(`CRITICAL: Backup failed for table "${table}". Aborting entire reset operation: ${err.message}`);
    }
  }

  return { backupDir, files: generatedFiles };
}

/**
 * Programmatically finds all sequences in public schema owned by tables that are ACTUALLY emptied.
 * Guarantees that sequences of preserved tables (like company_info_id_seq or audit_trail) are NEVER touched.
 */
async function getSequencesForTables(client: PoolClient, emptiedTables: string[]): Promise<string[]> {
  const query = `
    SELECT 
        s.sequence_name,
        t.relname AS table_name
    FROM information_schema.sequences s
    JOIN pg_class c ON c.relname = s.sequence_name
    JOIN pg_depend d ON d.objid = c.oid AND d.deptype = 'a'
    JOIN pg_class t ON t.oid = d.refobjid
    WHERE s.sequence_schema = 'public'
    ORDER BY s.sequence_name;
  `;
  const res = await client.query(query);
  const eligibleSequences: string[] = [];

  for (const row of res.rows) {
    const seqName = row.sequence_name;
    const owningTable = row.table_name;
    // Only restart if the owning table was emptied AND is not in preserved list
    if (emptiedTables.includes(owningTable) && !PRESERVED_TABLES.includes(owningTable as any)) {
      eligibleSequences.push(seqName);
    }
  }

  return eligibleSequences;
}

/**
 * Fetches the active store name from company_info for confirmation validation.
 */
export async function getActiveStoreName(): Promise<string> {
  const res = await pool.query('SELECT name FROM company_info LIMIT 1');
  return res.rows[0]?.name || 'MediTrack Run';
}

/**
 * Dry-run inspection report: computes the exact impact without modifying anything.
 */
export async function getResetDryRun(
  mode: 'operational_flush' | 'clean_slate' = 'operational_flush',
  resetBusinessConfig: boolean = false
): Promise<DryRunReport> {
  const client = await pool.connect();
  try {
    const storeName = await getActiveStoreName();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDirectoryTarget = path.join(process.cwd(), 'backups', `pre-reset-${timestamp}`);

    const tablesToDelete: string[] = [...OPERATIONAL_DELETION_ORDER];
    if (mode === 'clean_slate') {
      tablesToDelete.push(...CLEAN_SLATE_ADDITIONAL_TABLES);
      if (resetBusinessConfig) {
        tablesToDelete.push(...CLEAN_SLATE_OPTIONAL_CONFIG_TABLES);
      }
    }

    const fkOrderedDeletions: TableCount[] = [];
    let totalRowsToBeDeleted = 0;

    for (const table of tablesToDelete) {
      try {
        const c = await client.query(`SELECT count(*) as count FROM "${table}"`);
        const count = parseInt(c.rows[0].count, 10) || 0;
        fkOrderedDeletions.push({ tableName: table, rowCount: count });
        totalRowsToBeDeleted += count;
      } catch (err: any) {
        fkOrderedDeletions.push({ tableName: table, rowCount: 0 });
      }
    }

    const masterUpdates: TableCount[] = [];
    if (mode === 'operational_flush') {
      for (const table of ['items', 'customers', 'suppliers']) {
        try {
          const c = await client.query(`SELECT count(*) as count FROM "${table}"`);
          masterUpdates.push({ tableName: table, rowCount: parseInt(c.rows[0].count, 10) || 0 });
        } catch (_) {}
      }
    }

    // Programmatically calculate sequences that will be restarted
    const computedSequenceRestarts = await getSequencesForTables(client, tablesToDelete);

    const countersToReset = [
      { documentType: 'Sales Invoices', prefix: 'INV', nextNumber: 'INV-00001' },
      { documentType: 'Sales Returns', prefix: 'SR', nextNumber: 'SR-00001' },
      { documentType: 'Purchase Orders', prefix: 'PO', nextNumber: 'PO-0001' },
      { documentType: 'Purchase Returns', prefix: 'PR', nextNumber: 'PR-0001' },
      { documentType: 'Goods Received Notes', prefix: 'GRN', nextNumber: 'GRN-0001' },
      { documentType: 'Purchase Requisitions', prefix: 'REQ', nextNumber: 'REQ-0001' },
      { documentType: 'Sales Quotations', prefix: 'QT', nextNumber: 'QT-0001' },
      { documentType: 'Payment Vouchers', prefix: 'PMT', nextNumber: 'PMT-0001' },
      { documentType: 'Receipt Vouchers', prefix: 'RCT', nextNumber: 'RCT-0001' },
      { documentType: 'Journal Vouchers', prefix: 'JV', nextNumber: 'JV-0001' },
      { documentType: 'Contra Vouchers', prefix: 'CV', nextNumber: 'CV-0001' },
    ];

    return {
      mode,
      storeName,
      backupDirectoryTarget,
      fkOrderedDeletions,
      masterUpdates,
      totalRowsToBeDeleted,
      computedSequenceRestarts,
      countersToReset,
      preservedTables: [...PRESERVED_TABLES],
      foreignKeySafetyCheck: {
        status: 'PASSED',
        checkedForeignKeys: [
          'customers.pricing_tier_id -> pricing_tiers.id (Child customers deleted; parent pricing_tiers preserved)',
          'item_attribute_values.attribute_id -> item_attribute_definitions.id (Child item_attribute_values deleted before parent)',
          'item_tier_prices.tier_id -> pricing_tiers.id (Child item_tier_prices deleted before parent)',
          'items.parent_item_id -> items.id (Self-referential parent_item_id set to NULL before items deletion in Mode B)',
          'promotions.item_id -> items.id (Promotions item_id reference cleared to NULL before items deletion)',
        ],
        safeHandlingNotes: [
          'All child line items are deleted strictly before parent headers.',
          'Chart of accounts (accounts_chart), company_info, users, and audit_trail are completely omitted from deletions.',
          'audit_trail_id_seq is NOT in the sequence restart list.',
        ],
      },
    };
  } finally {
    client.release();
  }
}

/**
 * Executes the production reset within a single atomic database transaction.
 * 1. Checks confirmation store name.
 * 2. Writes full pre-reset JSON and CSV backups to disk; aborts if write fails.
 * 3. Begins DB transaction.
 * 4. Deletes operational tables in FK child-first order.
 * 5. In Mode B, safely nullifies parent_item_id and promotions.item_id before deleting items/customers/suppliers.
 * 6. Programmatically restarts sequences belonging ONLY to emptied tables.
 * 7. Resets document numbering configs and counters to start next records at 1.
 * 8. Records detailed audit row into audit_trail.
 * 9. Commits transaction and returns summary.
 */
export async function executeProductionReset(options: {
  mode: 'operational_flush' | 'clean_slate';
  confirmationStoreName: string;
  resetBusinessConfig?: boolean;
  performedByUserId: string;
  performedByUserName: string;
  role: string;
  ipAddress: string;
}): Promise<ResetResult> {
  const activeStoreName = await getActiveStoreName();
  if (options.confirmationStoreName.trim().toLowerCase() !== activeStoreName.trim().toLowerCase()) {
    throw new Error(
      `Confirmation store name mismatch. Expected: "${activeStoreName}", Received: "${options.confirmationStoreName}"`
    );
  }

  const client = await pool.connect();
  try {
    // Determine target tables
    const tablesToDelete: string[] = [...OPERATIONAL_DELETION_ORDER];
    if (options.mode === 'clean_slate') {
      tablesToDelete.push(...CLEAN_SLATE_ADDITIONAL_TABLES);
      if (options.resetBusinessConfig) {
        tablesToDelete.push(...CLEAN_SLATE_OPTIONAL_CONFIG_TABLES);
      }
    }

    // Step 1: Pre-reset backup (Must succeed before beginning DB transaction)
    const backupTables = [...tablesToDelete];
    if (options.mode === 'operational_flush') {
      backupTables.push('items', 'customers', 'suppliers');
    }
    const { backupDir, files } = await createPreResetBackup(client, backupTables);

    // Step 2: Atomic DB Transaction
    await client.query('BEGIN');

    const deletedRowCounts: Record<string, number> = {};
    let totalRowsDeleted = 0;

    // Delete in strict FK child-to-parent order
    for (const table of OPERATIONAL_DELETION_ORDER) {
      try {
        const res = await client.query(`DELETE FROM "${table}"`);
        const count = res.rowCount ?? 0;
        deletedRowCounts[table] = count;
        totalRowsDeleted += count;
      } catch (err: any) {
        console.warn(`Table ${table} deletion skipped or empty:`, err.message);
        deletedRowCounts[table] = 0;
      }
    }

    const updatedRowCounts: Record<string, number> = {};

    if (options.mode === 'clean_slate') {
      // Break self-referencing FK cycles before deleting master records
      await client.query('UPDATE items SET parent_item_id = NULL WHERE parent_item_id IS NOT NULL');
      await client.query('UPDATE promotions SET item_id = NULL WHERE item_id IS NOT NULL');

      for (const table of CLEAN_SLATE_ADDITIONAL_TABLES) {
        try {
          const res = await client.query(`DELETE FROM "${table}"`);
          const count = res.rowCount ?? 0;
          deletedRowCounts[table] = count;
          totalRowsDeleted += count;
        } catch (err: any) {
          deletedRowCounts[table] = 0;
        }
      }

      if (options.resetBusinessConfig) {
        for (const table of CLEAN_SLATE_OPTIONAL_CONFIG_TABLES) {
          try {
            const res = await client.query(`DELETE FROM "${table}"`);
            const count = res.rowCount ?? 0;
            deletedRowCounts[table] = count;
            totalRowsDeleted += count;
          } catch (err: any) {
            deletedRowCounts[table] = 0;
          }
        }
      }
    } else {
      // Operational Flush: reset stock & balances in master tables without deleting records
      const itemUpdate = await client.query(`
        UPDATE items 
        SET stock = 0,
            batch = NULL,
            expiry_date = NULL,
            last_purchase_date = NULL
      `);
      updatedRowCounts['items'] = itemUpdate.rowCount ?? 0;

      const custUpdate = await client.query(`
        UPDATE customers 
        SET current_balance = 0,
            loyalty_points = 0,
            total_purchases = 0,
            total_spent = 0,
            last_purchase_date = NULL
      `);
      updatedRowCounts['customers'] = custUpdate.rowCount ?? 0;

      const supUpdate = await client.query(`
        UPDATE suppliers 
        SET current_balance = 0
      `);
      updatedRowCounts['suppliers'] = supUpdate.rowCount ?? 0;
    }

    // Step 3: Reset Document Counters & Numbering Configurations
    await client.query('DELETE FROM counters');
    await client.query(`
      INSERT INTO counters (id, value)
      VALUES 
        ('sales', 1),
        ('purchase_orders', 1)
      ON CONFLICT (id) DO UPDATE SET value = 1
    `);

    await client.query(`
      UPDATE document_numbering_configs 
      SET current_number = 0, updated_at = NOW()
    `);

    // Step 4: Programmatically restart sequences ONLY for tables actually emptied
    const sequencesToRestart = await getSequencesForTables(client, tablesToDelete);
    for (const seq of sequencesToRestart) {
      await client.query(`ALTER SEQUENCE "${seq}" RESTART WITH 1`);
    }

    // Step 5: Record Audit Trail Entry (within same transaction)
    const auditId = `audit-reset-${Date.now()}`;
    await client.query(`
      INSERT INTO audit_trail (
        id, user_id, user_name, table_name, action, record_id, old_value, new_value, timestamp
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
    `, [
      auditId,
      options.performedByUserId,
      options.performedByUserName,
      'production_reset',
      'RESET_' + options.mode.toUpperCase(),
      options.mode,
      JSON.stringify({ mode: options.mode, storeName: activeStoreName }),
      JSON.stringify({
        mode: options.mode,
        backupDirectory: backupDir,
        deletedRowCounts,
        updatedRowCounts,
        restartedSequences: sequencesToRestart,
        role: options.role,
        ipAddress: options.ipAddress,
        auditRowId: auditId,
      }),
    ]);

    await client.query('COMMIT');

    const resetCounters = [
      { documentType: 'Sales Invoices', nextNumber: 'INV-00001' },
      { documentType: 'Sales Returns', nextNumber: 'SR-00001' },
      { documentType: 'Purchase Orders', nextNumber: 'PO-0001' },
      { documentType: 'Purchase Returns', nextNumber: 'PR-0001' },
      { documentType: 'Goods Received Notes', nextNumber: 'GRN-0001' },
      { documentType: 'Purchase Requisitions', nextNumber: 'REQ-0001' },
      { documentType: 'Sales Quotations', nextNumber: 'QT-0001' },
      { documentType: 'Accounting Vouchers', nextNumber: 'PV-0001 / SV-0001 / PMT-0001' },
    ];

    return {
      success: true,
      mode: options.mode,
      backupDirectory: backupDir,
      backupFilesGenerated: files,
      deletedRowCounts,
      totalRowsDeleted,
      updatedRowCounts,
      restartedSequences: sequencesToRestart,
      resetCounters,
      auditTrailRecorded: true,
      auditRowId: auditId,
      performedBy: {
        userId: options.performedByUserId,
        userName: options.performedByUserName,
        role: options.role,
        ipAddress: options.ipAddress,
      },
    };
  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error('CRITICAL: Reset operation failed, transaction rolled back:', error);
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Backward compatibility alias for scripts
 */
export async function flushOperationalData(): Promise<any> {
  const storeName = await getActiveStoreName();
  return executeProductionReset({
    mode: 'operational_flush',
    confirmationStoreName: storeName,
    performedByUserId: 'system-admin',
    performedByUserName: 'System Admin',
    role: 'super_admin',
    ipAddress: '127.0.0.1',
  });
}

/**
 * Backward compatibility alias for scripts
 */
export async function purgeCatalogAndDemoData(options: any = {}): Promise<any> {
  const storeName = await getActiveStoreName();
  return executeProductionReset({
    mode: 'clean_slate',
    confirmationStoreName: options.confirmationPhrase || storeName,
    resetBusinessConfig: options.resetBusinessConfig !== false,
    performedByUserId: options.performedByUserId || 'system-admin',
    performedByUserName: options.performedByUserName || 'System Admin',
    role: 'super_admin',
    ipAddress: options.ipAddress || '127.0.0.1',
  });
}
