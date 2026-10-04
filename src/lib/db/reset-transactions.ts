import fs from 'fs';
import path from 'path';
import os from 'os';
import { pool } from '@/lib/db';

/**
 * "Reset Transactions"
 * ─────────────────────────────────────────────────────────────────────────────
 * Deletes every sale / purchase / accounting transaction and restores the
 * system to its post-setup state:
 *   • KEEPS  company info, users, settings, fiscal years, chart of accounts,
 *            items, customers, suppliers and the OPENING STOCK.
 *   • STOCK  every batch goes back to its opening-stock quantity; batches that
 *            only came from purchases are removed; item stock = Σ batch stock.
 *   • NUMBERS all document counters restart → next bill INV-00001, PO-0001 …
 * A JSON backup of every touched table is written before anything changes and
 * the whole operation runs in ONE transaction (all-or-nothing).
 */

// Child → parent order
const TRANSACTION_TABLES = [
  'sale_items',
  'purchase_order_items',
  'purchase_requisition_items',
  'grn_items',
  'quotation_items',
  'sales',
  'purchase_orders',
  'purchase_requisitions',
  'grns',
  'quotations',
  'journal_entries',
  'journal_vouchers',
  'accounts_receivable',
  'accounts_payable',
  'customer_transactions',
  'serial_numbers',
  'tax_reports',
  'price_history',
] as const;

const SEQUENCES_TO_RESTART = [
  'sale_items_id_seq',
  'journal_entries_id_seq',
  'purchase_order_items_id_seq',
  'price_history_id_seq',
];

const BACKUP_TABLES = [
  ...TRANSACTION_TABLES,
  'stock_movements',
  'batch_inventory',
  'items',
  'customers',
  'suppliers',
  'counters',
  'document_numbering_configs',
];

export interface ResetTransactionsResult {
  backupDirectory: string;
  deleted: Record<string, number>;
  restoredBatches: number;
  removedBatches: number;
  nextBillNumber: string;
}

async function tableExists(client: { query: typeof pool.query }, table: string) {
  const r = await client.query(`SELECT to_regclass($1) AS t`, [`public.${table}`]);
  return !!r.rows[0]?.t;
}

export async function getTransactionCounts(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const t of ['sales', 'purchase_orders', 'grns', 'journal_vouchers']) {
    if (await tableExists(pool, t)) {
      const r = await pool.query(`SELECT COUNT(*)::int AS c FROM "${t}"`);
      counts[t] = r.rows[0].c;
    }
  }
  const sm = await pool.query(
    `SELECT COUNT(*)::int AS c FROM stock_movements WHERE COALESCE(reference_type,'') <> 'OPENING_STOCK'`
  );
  counts.stock_movements = sm.rows[0].c;
  return counts;
}

export async function resetTransactions(performedBy: { id: string; name: string }): Promise<ResetTransactionsResult> {
  const client = await pool.connect();
  try {
    // 1. Backup: Collect all table data before making any changes
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupData: Record<string, any[]> = {};
    for (const t of BACKUP_TABLES) {
      if (!(await tableExists(client, t))) continue;
      const r = await client.query(`SELECT * FROM "${t}"`);
      backupData[t] = r.rows;
    }

    // 1a. Store backup in DB table 'system_backups' so it's permanently safe on serverless/cloud
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS system_backups (
          id SERIAL PRIMARY KEY,
          backup_type VARCHAR(100) NOT NULL,
          stamp VARCHAR(100) NOT NULL,
          performed_by JSONB,
          data JSONB NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        )
      `);
      await client.query(
        `INSERT INTO system_backups (backup_type, stamp, performed_by, data) VALUES ($1, $2, $3, $4)`,
        ['RESET_TRANSACTIONS', stamp, JSON.stringify(performedBy), JSON.stringify(backupData)]
      );
    } catch (dbBackupErr) {
      console.warn('Could not save backup to system_backups table:', dbBackupErr);
    }

    // 1b. Write to filesystem (try project backups/ first, fallback to os.tmpdir() for serverless /var/task)
    let backupDir = 'database:system_backups';
    try {
      let targetDir = path.join(process.cwd(), 'backups', `reset-transactions-${stamp}`);
      let canWrite = false;
      try {
        fs.mkdirSync(targetDir, { recursive: true });
        fs.accessSync(targetDir, fs.constants.W_OK);
        canWrite = true;
      } catch {
        // Fallback for Vercel / AWS Lambda read-only /var/task
        targetDir = path.join(os.tmpdir(), 'backups', `reset-transactions-${stamp}`);
        fs.mkdirSync(targetDir, { recursive: true });
        canWrite = true;
      }

      if (canWrite) {
        for (const [table, rows] of Object.entries(backupData)) {
          fs.writeFileSync(path.join(targetDir, `${table}.json`), JSON.stringify(rows, null, 2), 'utf-8');
        }
        backupDir = targetDir;
      }
    } catch (fsErr) {
      console.warn('Filesystem backup skipped, saved in database:', fsErr);
    }

    await client.query('BEGIN');
    const deleted: Record<string, number> = {};

    // 2. Restore stock to opening snapshot
    const restored = await client.query(`
      UPDATE batch_inventory b SET quantity = o.qty
      FROM (SELECT batch_id, SUM(quantity) AS qty FROM stock_movements
            WHERE reference_type = 'OPENING_STOCK' AND batch_id IS NOT NULL
            GROUP BY batch_id) o
      WHERE b.id = o.batch_id
    `);
    const sm = await client.query(`DELETE FROM stock_movements WHERE COALESCE(reference_type,'') <> 'OPENING_STOCK'`);
    deleted.stock_movements = sm.rowCount ?? 0;

    // 3. Delete transactions + accounting
    for (const t of TRANSACTION_TABLES) {
      if (!(await tableExists(client, t))) continue;
      const r = await client.query(`DELETE FROM "${t}"`);
      deleted[t] = r.rowCount ?? 0;
    }

    // Batches that never had opening stock came from purchases → remove
    const removed = await client.query(`
      DELETE FROM batch_inventory b
      WHERE NOT EXISTS (SELECT 1 FROM stock_movements m
                        WHERE m.batch_id = b.id AND m.reference_type = 'OPENING_STOCK')
    `);
    await client.query(`
      UPDATE items i SET stock = COALESCE(
        (SELECT SUM(quantity) FROM batch_inventory b WHERE b.medicine_id = i.id), 0)
    `);

    // Ledger balances of masters back to zero (their transactions are gone)
    await client.query(`UPDATE customers SET current_balance = 0, loyalty_points = 0, total_purchases = 0, total_spent = 0, last_purchase_date = NULL`);
    await client.query(`UPDATE suppliers SET current_balance = 0`);

    // 4. Numbering → start from 1
    await client.query(`UPDATE counters SET value = 0`);
    await client.query(`UPDATE document_numbering_configs SET current_number = 0, updated_at = NOW()`);
    for (const seq of SEQUENCES_TO_RESTART) {
      const exists = await client.query(`SELECT to_regclass($1) AS s`, [`public.${seq}`]);
      if (exists.rows[0]?.s) await client.query(`ALTER SEQUENCE "${seq}" RESTART WITH 1`);
    }
    await client.query(
      `SELECT setval('stock_movements_id_seq', GREATEST((SELECT COALESCE(MAX(id), 0) FROM stock_movements), 1), (SELECT COUNT(*) > 0 FROM stock_movements))`
    );

    // 5. Audit entry
    await client.query(
      `INSERT INTO audit_trail (id, user_id, user_name, table_name, action, record_id, old_value, new_value, timestamp)
       VALUES ($1, $2, $3, 'reset_transactions', 'RESET_TRANSACTIONS', 'all', $4, $5, NOW())`,
      [
        `audit-reset-tx-${Date.now()}`,
        performedBy.id,
        performedBy.name,
        JSON.stringify({ backupDirectory: backupDir }),
        JSON.stringify({ deleted, restoredBatches: restored.rowCount, removedBatches: removed.rowCount }),
      ]
    );

    await client.query('COMMIT');

    return {
      backupDirectory: backupDir,
      deleted,
      restoredBatches: restored.rowCount ?? 0,
      removedBatches: removed.rowCount ?? 0,
      nextBillNumber: 'INV-00001',
    };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}
