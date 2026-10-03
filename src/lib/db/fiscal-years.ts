import { pool } from '@/lib/db';
import { addAuditTrailEntry } from '@/lib/db/audit-trail';
import { createJournalVoucher } from '@/lib/db/accounting';

export interface FiscalYear {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  isClosed: boolean;
  closedAt?: string | null;
  closedBy?: string | null;
  reopenedAt?: string | null;
  reopenedBy?: string | null;
  reopenReason?: string | null;
  carriedForwardAt?: string | null;
  carriedForwardBy?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

let tableInitialized = false;

export async function ensureFiscalYearTable() {
  if (tableInitialized) return;
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS fiscal_years (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        is_current BOOLEAN DEFAULT false,
        is_closed BOOLEAN DEFAULT false,
        closed_at TIMESTAMP NULL,
        closed_by TEXT NULL,
        reopened_at TIMESTAMP NULL,
        reopened_by TEXT NULL,
        reopen_reason TEXT NULL,
        carried_forward_at TIMESTAMP NULL,
        carried_forward_by TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Strict database-level single current fiscal year uniqueness
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_fiscal_years_single_current 
      ON fiscal_years (is_current) WHERE is_current = true;
    `);

    // Seed default current fiscal year if table is empty
    const countRes = await client.query('SELECT COUNT(*) as count FROM fiscal_years');
    if (parseInt(countRes.rows[0].count, 10) === 0) {
      const now = new Date();
      const currentYear = now.getFullYear();
      const nextYear = currentYear + 1;
      
      // Default standard/BS fiscal year (mid-July to mid-July or Jan-Dec)
      await client.query(`
        INSERT INTO fiscal_years (
          id, name, start_date, end_date, is_current, is_closed
        ) VALUES (
          $1, $2, $3, $4, true, false
        )
      `, [
        `fy_${currentYear}_${nextYear}`,
        `FY ${currentYear}/${nextYear}`,
        `${currentYear}-07-16`,
        `${nextYear}-07-15`
      ]);
    }

    tableInitialized = true;
  } finally {
    client.release();
  }
}

export async function getAllFiscalYears(): Promise<FiscalYear[]> {
  await ensureFiscalYearTable();
  const client = await pool.connect();
  try {
    const res = await client.query(`
      SELECT 
        id, 
        name, 
        TO_CHAR(start_date, 'YYYY-MM-DD') as "startDate", 
        TO_CHAR(end_date, 'YYYY-MM-DD') as "endDate", 
        is_current as "isCurrent", 
        is_closed as "isClosed", 
        closed_at as "closedAt", 
        closed_by as "closedBy", 
        reopened_at as "reopenedAt", 
        reopened_by as "reopenedBy", 
        reopen_reason as "reopenReason", 
        carried_forward_at as "carriedForwardAt", 
        carried_forward_by as "carriedForwardBy", 
        created_at as "createdAt", 
        updated_at as "updatedAt"
      FROM fiscal_years 
      ORDER BY start_date DESC
    `);
    return res.rows;
  } finally {
    client.release();
  }
}

export async function getFiscalYearById(id: string): Promise<FiscalYear | null> {
  await ensureFiscalYearTable();
  const client = await pool.connect();
  try {
    const res = await client.query(`
      SELECT 
        id, 
        name, 
        TO_CHAR(start_date, 'YYYY-MM-DD') as "startDate", 
        TO_CHAR(end_date, 'YYYY-MM-DD') as "endDate", 
        is_current as "isCurrent", 
        is_closed as "isClosed", 
        closed_at as "closedAt", 
        closed_by as "closedBy", 
        reopened_at as "reopenedAt", 
        reopened_by as "reopenedBy", 
        reopen_reason as "reopenReason", 
        carried_forward_at as "carriedForwardAt", 
        carried_forward_by as "carriedForwardBy", 
        created_at as "createdAt", 
        updated_at as "updatedAt"
      FROM fiscal_years 
      WHERE id = $1
    `, [id]);
    return res.rows[0] || null;
  } finally {
    client.release();
  }
}

export async function getCurrentFiscalYear(): Promise<FiscalYear | null> {
  await ensureFiscalYearTable();
  const client = await pool.connect();
  try {
    const res = await client.query(`
      SELECT 
        id, 
        name, 
        TO_CHAR(start_date, 'YYYY-MM-DD') as "startDate", 
        TO_CHAR(end_date, 'YYYY-MM-DD') as "endDate", 
        is_current as "isCurrent", 
        is_closed as "isClosed", 
        closed_at as "closedAt", 
        closed_by as "closedBy", 
        reopened_at as "reopenedAt", 
        reopened_by as "reopenedBy", 
        reopen_reason as "reopenReason", 
        carried_forward_at as "carriedForwardAt", 
        carried_forward_by as "carriedForwardBy", 
        created_at as "createdAt", 
        updated_at as "updatedAt"
      FROM fiscal_years 
      WHERE is_current = true
      LIMIT 1
    `);
    return res.rows[0] || null;
  } finally {
    client.release();
  }
}

export async function createFiscalYear(data: {
  name: string;
  startDate: string;
  endDate: string;
  isCurrent?: boolean;
}): Promise<FiscalYear> {
  await ensureFiscalYearTable();
  const client = await pool.connect();
  try {
    const id = `fy_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    
    if (data.isCurrent) {
      await client.query('UPDATE fiscal_years SET is_current = false WHERE is_current = true');
      const { resetDocumentNumberingOnFiscalYear } = await import('./document-numbering');
      await resetDocumentNumberingOnFiscalYear(id);
    }

    const res = await client.query(`
      INSERT INTO fiscal_years (
        id, name, start_date, end_date, is_current, is_closed
      ) VALUES (
        $1, $2, $3, $4, $5, false
      ) RETURNING 
        id, 
        name, 
        TO_CHAR(start_date, 'YYYY-MM-DD') as "startDate", 
        TO_CHAR(end_date, 'YYYY-MM-DD') as "endDate", 
        is_current as "isCurrent", 
        is_closed as "isClosed"
    `, [
      id,
      data.name,
      data.startDate,
      data.endDate,
      data.isCurrent || false
    ]);

    return res.rows[0];
  } finally {
    client.release();
  }
}

export async function updateFiscalYear(id: string, data: {
  name?: string;
  startDate?: string;
  endDate?: string;
  isCurrent?: boolean;
}): Promise<FiscalYear> {
  await ensureFiscalYearTable();
  const client = await pool.connect();
  try {
    if (data.isCurrent) {
      await client.query('UPDATE fiscal_years SET is_current = false WHERE id != $1', [id]);
      const { resetDocumentNumberingOnFiscalYear } = await import('./document-numbering');
      await resetDocumentNumberingOnFiscalYear(id);
    }

    const res = await client.query(`
      UPDATE fiscal_years SET
        name = COALESCE($1, name),
        start_date = COALESCE($2, start_date),
        end_date = COALESCE($3, end_date),
        is_current = COALESCE($4, is_current),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $5
      RETURNING 
        id, 
        name, 
        TO_CHAR(start_date, 'YYYY-MM-DD') as "startDate", 
        TO_CHAR(end_date, 'YYYY-MM-DD') as "endDate", 
        is_current as "isCurrent", 
        is_closed as "isClosed",
        closed_at as "closedAt",
        closed_by as "closedBy",
        reopened_at as "reopenedAt",
        reopened_by as "reopenedBy",
        reopen_reason as "reopenReason"
    `, [
      data.name,
      data.startDate,
      data.endDate,
      data.isCurrent,
      id
    ]);

    return res.rows[0];
  } finally {
    client.release();
  }
}

/**
 * Close and Lock a Fiscal Period
 * Admin-only operation that seals the financial period
 */
export async function closeFiscalYear(id: string, userId: string, userName?: string): Promise<FiscalYear> {
  await ensureFiscalYearTable();
  const client = await pool.connect();
  try {
    const existing = await getFiscalYearById(id);
    if (!existing) {
      throw new Error(`Fiscal year with ID ${id} not found`);
    }

    if (existing.isClosed) {
      throw new Error(`Fiscal year "${existing.name}" is already closed`);
    }

    const res = await client.query(`
      UPDATE fiscal_years SET
        is_closed = true,
        closed_at = CURRENT_TIMESTAMP,
        closed_by = $1,
        reopened_at = NULL,
        reopened_by = NULL,
        reopen_reason = NULL,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING 
        id, 
        name, 
        TO_CHAR(start_date, 'YYYY-MM-DD') as "startDate", 
        TO_CHAR(end_date, 'YYYY-MM-DD') as "endDate", 
        is_current as "isCurrent", 
        is_closed as "isClosed",
        closed_at as "closedAt",
        closed_by as "closedBy"
    `, [userId, id]);

    // Record in audit trail
    await addAuditTrailEntry({
      userId,
      userName: userName || 'Administrator',
      tableName: 'fiscal_years',
      recordId: id,
      action: 'UPDATE',
      oldValue: { isClosed: false },
      newValue: { isClosed: true, closedBy: userId, period: existing.name },
    });

    return res.rows[0];
  } finally {
    client.release();
  }
}

/**
 * Reopen a Closed Fiscal Period
 * Admin-only operation with mandatory audit logging and reason
 */
export async function reopenFiscalYear(
  id: string, 
  userId: string, 
  reason: string,
  userName?: string
): Promise<FiscalYear> {
  await ensureFiscalYearTable();
  if (!reason || reason.trim().length < 5) {
    throw new Error('A detailed reason (minimum 5 characters) is mandatory to reopen a closed fiscal period');
  }

  const client = await pool.connect();
  try {
    const existing = await getFiscalYearById(id);
    if (!existing) {
      throw new Error(`Fiscal year with ID ${id} not found`);
    }

    if (!existing.isClosed) {
      throw new Error(`Fiscal year "${existing.name}" is not closed`);
    }

    const res = await client.query(`
      UPDATE fiscal_years SET
        is_closed = false,
        reopened_at = CURRENT_TIMESTAMP,
        reopened_by = $1,
        reopen_reason = $2,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING 
        id, 
        name, 
        TO_CHAR(start_date, 'YYYY-MM-DD') as "startDate", 
        TO_CHAR(end_date, 'YYYY-MM-DD') as "endDate", 
        is_current as "isCurrent", 
        is_closed as "isClosed",
        reopened_at as "reopenedAt",
        reopened_by as "reopenedBy",
        reopen_reason as "reopenReason"
    `, [userId, reason.trim(), id]);

    // Record in audit trail
    await addAuditTrailEntry({
      userId,
      userName: userName || 'Administrator',
      tableName: 'fiscal_years',
      recordId: id,
      action: 'UPDATE',
      oldValue: { isClosed: true, closedAt: existing.closedAt, closedBy: existing.closedBy },
      newValue: { isClosed: false, reopenedBy: userId, reopenReason: reason.trim(), period: existing.name },
    });

    return res.rows[0];
  } finally {
    client.release();
  }
}

/**
 * Carry Forward Opening Balances from Closed Fiscal Year into Target Fiscal Year
 */
export async function carryForwardOpeningBalances(
  fromFiscalYearId: string,
  toFiscalYearId: string,
  userId: string,
  userName?: string
) {
  await ensureFiscalYearTable();
  const client = await pool.connect();
  try {
    const fromFY = await getFiscalYearById(fromFiscalYearId);
    const toFY = await getFiscalYearById(toFiscalYearId);

    if (!fromFY) throw new Error(`Source fiscal year ${fromFiscalYearId} not found`);
    if (!toFY) throw new Error(`Target fiscal year ${toFiscalYearId} not found`);

    // Calculate account closing balances up to fromFY.endDate
    const balanceQuery = await client.query(`
      SELECT 
        ac.code,
        ac.name,
        ac.category,
        ac.normal_balance as "normalBalance",
        COALESCE(SUM(je.debit), 0) as "totalDebit",
        COALESCE(SUM(je.credit), 0) as "totalCredit"
      FROM accounts_chart ac
      LEFT JOIN journal_entries je ON je.account_code = ac.code
      LEFT JOIN journal_vouchers jv ON jv.id = je.voucher_id
      WHERE jv.date <= $1 OR jv.date IS NULL
      GROUP BY ac.code, ac.name, ac.category, ac.normal_balance
      ORDER BY ac.code
    `, [fromFY.endDate]);

    // Carry forward Balance Sheet accounts (ASSET, LIABILITY, EQUITY)
    const openingEntries: Array<{
      accountCode: string;
      accountName: string;
      debit: number;
      credit: number;
      description: string;
    }> = [];

    let totalDebit = 0;
    let totalCredit = 0;

    for (const row of balanceQuery.rows) {
      if (['ASSET', 'LIABILITY', 'EQUITY'].includes(row.category)) {
        const netBalance = row.normalBalance === 'DEBIT' 
          ? Number(row.totalDebit) - Number(row.totalCredit)
          : Number(row.totalCredit) - Number(row.totalDebit);

        if (netBalance !== 0) {
          if (row.normalBalance === 'DEBIT') {
            const deb = netBalance > 0 ? netBalance : 0;
            const cred = netBalance < 0 ? Math.abs(netBalance) : 0;
            openingEntries.push({
              accountCode: row.code,
              accountName: row.name,
              debit: deb,
              credit: cred,
              description: `Opening balance carried forward from ${fromFY.name}`,
            });
            totalDebit += deb;
            totalCredit += cred;
          } else {
            const cred = netBalance > 0 ? netBalance : 0;
            const deb = netBalance < 0 ? Math.abs(netBalance) : 0;
            openingEntries.push({
              accountCode: row.code,
              accountName: row.name,
              debit: deb,
              credit: cred,
              description: `Opening balance carried forward from ${fromFY.name}`,
            });
            totalDebit += deb;
            totalCredit += cred;
          }
        }
      }
    }

    // Retained Earnings adjustment if debit != credit
    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      const diff = totalDebit - totalCredit;
      if (diff > 0) {
        openingEntries.push({
          accountCode: '3020',
          accountName: 'Retained Earnings',
          debit: 0,
          credit: diff,
          description: `Net earnings carry-forward balance from ${fromFY.name}`,
        });
        totalCredit += diff;
      } else {
        openingEntries.push({
          accountCode: '3020',
          accountName: 'Retained Earnings',
          debit: Math.abs(diff),
          credit: 0,
          description: `Net loss carry-forward balance from ${fromFY.name}`,
        });
        totalDebit += Math.abs(diff);
      }
    }

    let createdVoucher = null;
    if (openingEntries.length > 0) {
      createdVoucher = await createJournalVoucher({
        voucherNumber: `OB-${toFY.name.replace(/[^a-zA-Z0-9]/g, '')}`,
        voucherType: 'JOURNAL',
        date: toFY.startDate,
        narration: `Opening balance voucher carried forward from ${fromFY.name} into ${toFY.name}`,
        totalAmount: totalDebit,
        createdBy: userId,
        entries: openingEntries,
      });
    }

    // Mark carried forward
    await client.query(`
      UPDATE fiscal_years 
      SET carried_forward_at = CURRENT_TIMESTAMP,
          carried_forward_by = $1
      WHERE id = $2
    `, [userId, fromFY.id]);

    // Record audit trail
    await addAuditTrailEntry({
      userId,
      userName: userName || 'Administrator',
      tableName: 'fiscal_years',
      recordId: fromFiscalYearId,
      action: 'UPDATE',
      oldValue: { carriedForwardAt: null },
      newValue: { 
        carriedForwardAt: new Date(), 
        toFiscalYear: toFY.name, 
        voucherId: createdVoucher?.id,
        entriesCount: openingEntries.length 
      },
    });

    return {
      success: true,
      fromFiscalYear: fromFY.name,
      toFiscalYear: toFY.name,
      voucher: createdVoucher,
      entriesCount: openingEntries.length,
    };
  } finally {
    client.release();
  }
}

export interface PeriodLockOptions {
  isOverride?: boolean;
  userId?: string;
  userName?: string;
  action?: 'CREATE' | 'UPDATE' | 'DELETE';
  entityType?: string;
  entityId?: string;
}

/**
 * Period Lock Guard:
 * Asserts whether a transaction date falls into an active, open fiscal period.
 * If the date falls within ANY closed fiscal year, it blocks the operation unless
 * explicit Admin override is provided, which is logged to the audit trail.
 */
export async function assertPeriodOpen(
  transactionDate: string | Date | undefined,
  options?: PeriodLockOptions
): Promise<void> {
  if (!transactionDate) return;
  await ensureFiscalYearTable();
  const client = await pool.connect();
  try {
    const formattedDate = typeof transactionDate === 'string' 
      ? transactionDate.split('T')[0] 
      : transactionDate.toISOString().split('T')[0];

    const res = await client.query(`
      SELECT id, name, TO_CHAR(start_date, 'YYYY-MM-DD') as "startDate", TO_CHAR(end_date, 'YYYY-MM-DD') as "endDate", is_closed as "isClosed"
      FROM fiscal_years
      WHERE start_date <= $1 AND end_date >= $1
      LIMIT 1
    `, [formattedDate]);

    if (res.rows.length > 0) {
      const fy = res.rows[0];
      if (fy.isClosed) {
        if (options?.isOverride && options?.userId) {
          // Explicit Admin override: log to audit trail and permit
          await addAuditTrailEntry({
            userId: options.userId,
            userName: options.userName || 'Administrator',
            tableName: 'fiscal_years',
            recordId: fy.id,
            action: 'UPDATE',
            oldValue: { isClosed: true },
            newValue: {
              overrideAction: options.action || 'MODIFY',
              entityType: options.entityType || 'transaction',
              entityId: options.entityId || 'unknown',
              period: fy.name,
              reason: 'Admin period lock override'
            }
          });
          return;
        }

        const actionVerb = options?.action === 'DELETE' 
          ? 'Deleting' 
          : options?.action === 'UPDATE' 
            ? 'Modifying' 
            : 'Backdated transactions into';

        throw new Error(
          `Fiscal period "${fy.name}" (${fy.startDate} to ${fy.endDate}) is closed and locked. ${actionVerb} this period is prohibited.`
        );
      }
    }
  } finally {
    client.release();
  }
}

