import { pool } from '@/lib/db';
import { getCurrentFiscalYear } from './fiscal-years';
import { addAuditTrailEntry } from './audit-trail';
import type { PoolClient } from 'pg';
export type { DocumentType, DocumentNumberingConfig } from '@/lib/document-numbering-types';
export { formatDocumentNumber } from '@/lib/document-numbering-types';
import type { DocumentType, DocumentNumberingConfig } from '@/lib/document-numbering-types';
import { formatDocumentNumber } from '@/lib/document-numbering-types';

const DEFAULT_CONFIGS: Array<{
  documentType: DocumentType;
  prefix: string;
  startingNumber: number;
  paddingDigits: number;
  resetOnFiscalYear: boolean;
}> = [
  { documentType: 'INVOICE', prefix: 'INV', startingNumber: 1, paddingDigits: 5, resetOnFiscalYear: true },
  { documentType: 'SALES_RETURN', prefix: 'SR', startingNumber: 1, paddingDigits: 5, resetOnFiscalYear: true },
  { documentType: 'QUOTATION', prefix: 'QT', startingNumber: 1, paddingDigits: 4, resetOnFiscalYear: true },
  { documentType: 'PURCHASE_ORDER', prefix: 'PO', startingNumber: 1, paddingDigits: 4, resetOnFiscalYear: true },
  { documentType: 'PURCHASE_RETURN', prefix: 'PR', startingNumber: 1, paddingDigits: 4, resetOnFiscalYear: true },
  { documentType: 'GRN', prefix: 'GRN', startingNumber: 1, paddingDigits: 4, resetOnFiscalYear: true },
  { documentType: 'PURCHASE_REQUISITION', prefix: 'REQ', startingNumber: 1, paddingDigits: 4, resetOnFiscalYear: true },
];

let tableInitialized = false;

export async function ensureDocumentNumberingTable(): Promise<void> {
  if (tableInitialized) return;
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS document_numbering_configs (
        id TEXT PRIMARY KEY,
        branch_id TEXT NOT NULL DEFAULT 'main',
        document_type TEXT NOT NULL,
        prefix TEXT NOT NULL,
        starting_number INTEGER NOT NULL DEFAULT 1,
        current_number INTEGER NOT NULL DEFAULT 0,
        padding_digits INTEGER NOT NULL DEFAULT 4,
        reset_on_fiscal_year BOOLEAN NOT NULL DEFAULT true,
        fiscal_year_id TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT uq_branch_doc_type UNIQUE (branch_id, document_type)
      )
    `);

    // Seed defaults for 'main' branch if absent
    for (const def of DEFAULT_CONFIGS) {
      await client.query(`
        INSERT INTO document_numbering_configs (
          id, branch_id, document_type, prefix, starting_number, current_number, padding_digits, reset_on_fiscal_year
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (branch_id, document_type) DO NOTHING
      `, [
        `docnum_main_${def.documentType.toLowerCase()}`,
        'main',
        def.documentType,
        def.prefix,
        def.startingNumber,
        0,
        def.paddingDigits,
        def.resetOnFiscalYear
      ]);
    }

    tableInitialized = true;
  } finally {
    client.release();
  }
}

export async function getAllDocumentNumberingConfigs(branchId: string = 'main'): Promise<DocumentNumberingConfig[]> {
  await ensureDocumentNumberingTable();
  const client = await pool.connect();
  try {
    const res = await client.query(`
      SELECT 
        id, 
        branch_id as "branchId", 
        document_type as "documentType", 
        prefix, 
        starting_number as "startingNumber", 
        current_number as "currentNumber", 
        padding_digits as "paddingDigits", 
        reset_on_fiscal_year as "resetOnFiscalYear", 
        fiscal_year_id as "fiscalYearId",
        created_at as "createdAt", 
        updated_at as "updatedAt"
      FROM document_numbering_configs
      WHERE branch_id = $1
      ORDER BY document_type
    `, [branchId]);

    // If branch has no records, initialize it by cloning defaults
    if (res.rows.length === 0 && branchId !== 'main') {
      for (const def of DEFAULT_CONFIGS) {
        await client.query(`
          INSERT INTO document_numbering_configs (
            id, branch_id, document_type, prefix, starting_number, current_number, padding_digits, reset_on_fiscal_year
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          ON CONFLICT (branch_id, document_type) DO NOTHING
        `, [
          `docnum_${branchId}_${def.documentType.toLowerCase()}`,
          branchId,
          def.documentType,
          def.prefix,
          def.startingNumber,
          0,
          def.paddingDigits,
          def.resetOnFiscalYear
        ]);
      }
      return getAllDocumentNumberingConfigs(branchId);
    }

    return res.rows;
  } finally {
    client.release();
  }
}

export async function updateDocumentNumberingConfig(
  id: string,
  updates: {
    prefix?: string;
    startingNumber?: number;
    paddingDigits?: number;
    resetOnFiscalYear?: boolean;
    currentNumber?: number;
  },
  userId?: string,
  userName?: string
): Promise<DocumentNumberingConfig> {
  await ensureDocumentNumberingTable();
  const client = await pool.connect();
  try {
    const existing = await client.query('SELECT * FROM document_numbering_configs WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      throw new Error(`Document numbering configuration with ID ${id} not found`);
    }

    const res = await client.query(`
      UPDATE document_numbering_configs SET
        prefix = COALESCE($1, prefix),
        starting_number = COALESCE($2, starting_number),
        padding_digits = COALESCE($3, padding_digits),
        reset_on_fiscal_year = COALESCE($4, reset_on_fiscal_year),
        current_number = COALESCE($5, current_number),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $6
      RETURNING 
        id, 
        branch_id as "branchId", 
        document_type as "documentType", 
        prefix, 
        starting_number as "startingNumber", 
        current_number as "currentNumber", 
        padding_digits as "paddingDigits", 
        reset_on_fiscal_year as "resetOnFiscalYear", 
        fiscal_year_id as "fiscalYearId",
        created_at as "createdAt", 
        updated_at as "updatedAt"
    `, [
      updates.prefix ? updates.prefix.trim().toUpperCase() : null,
      updates.startingNumber !== undefined ? Number(updates.startingNumber) : null,
      updates.paddingDigits !== undefined ? Number(updates.paddingDigits) : null,
      updates.resetOnFiscalYear !== undefined ? updates.resetOnFiscalYear : null,
      updates.currentNumber !== undefined ? Number(updates.currentNumber) : null,
      id
    ]);

    if (userId) {
      await addAuditTrailEntry({
        userId,
        userName: userName || 'Administrator',
        tableName: 'document_numbering_configs',
        recordId: id,
        action: 'UPDATE',
        oldValue: existing.rows[0],
        newValue: res.rows[0]
      });
    }

    return res.rows[0];
  } finally {
    client.release();
  }
}


/**
 * Read-only peek for the next document number.
 * Does NOT mutate database counters or produce sequence gaps.
 */
export async function peekNextDocumentNumber(
  documentType: DocumentType,
  branchId: string = 'main'
): Promise<{ formattedNumber: string; sequenceNumber: number }> {
  await ensureDocumentNumberingTable();
  const client = await pool.connect();
  try {
    let res = await client.query(`
      SELECT * FROM document_numbering_configs 
      WHERE branch_id = $1 AND document_type = $2
    `, [branchId, documentType]);

    const def = DEFAULT_CONFIGS.find(d => d.documentType === documentType) || DEFAULT_CONFIGS[0];
    const row = res.rows.length > 0 ? res.rows[0] : {
      prefix: def.prefix,
      starting_number: def.startingNumber,
      current_number: 0,
      padding_digits: def.paddingDigits,
      reset_on_fiscal_year: def.resetOnFiscalYear,
      fiscal_year_id: null
    };

    const currentFY = await getCurrentFiscalYear();
    let nextNumber = row.current_number;
    const isNewFY = row.reset_on_fiscal_year && currentFY && row.fiscal_year_id && row.fiscal_year_id !== currentFY.id;

    if (isNewFY || row.current_number < row.starting_number) {
      nextNumber = row.starting_number;
    } else {
      nextNumber = row.current_number + 1;
    }

    // Ensure preview is never less than or equal to existing saved records in database
    if (documentType === 'PURCHASE_ORDER') {
      const existingRes = await client.query(`
        SELECT COALESCE(MAX(CAST(SUBSTRING(id FROM '[0-9]+') AS INTEGER)), 0) as max_id 
        FROM purchase_orders 
        WHERE id ~ '^PO-[0-9]+'
      `);
      const maxExisting = Number(existingRes.rows[0]?.max_id || 0);
      if (maxExisting >= nextNumber) {
        nextNumber = maxExisting + 1;
      }
    } else if (documentType === 'PURCHASE_RETURN') {
      const existingRes = await client.query(`
        SELECT COALESCE(MAX(CAST(SUBSTRING(id FROM '[0-9]+') AS INTEGER)), 0) as max_id 
        FROM purchase_orders 
        WHERE id ~ '^PR-[0-9]+'
      `);
      const maxExisting = Number(existingRes.rows[0]?.max_id || 0);
      if (maxExisting >= nextNumber) {
        nextNumber = maxExisting + 1;
      }
    } else if (documentType === 'INVOICE') {
      const existingRes = await client.query(`
        SELECT COALESCE(MAX(CAST(SUBSTRING(id FROM '[0-9]+') AS INTEGER)), 0) as max_id 
        FROM sales 
        WHERE id ~ '^INV-[0-9]+'
      `);
      const maxExisting = Number(existingRes.rows[0]?.max_id || 0);
      if (maxExisting >= nextNumber) {
        nextNumber = maxExisting + 1;
      }
    } else if (documentType === 'SALES_RETURN') {
      const existingRes = await client.query(`
        SELECT COALESCE(MAX(CAST(SUBSTRING(id FROM '[0-9]+') AS INTEGER)), 0) as max_id 
        FROM sales 
        WHERE id ~ '^SR-[0-9]+'
      `);
      const maxExisting = Number(existingRes.rows[0]?.max_id || 0);
      if (maxExisting >= nextNumber) {
        nextNumber = maxExisting + 1;
      }
    }

    return {
      formattedNumber: formatDocumentNumber(row.prefix, nextNumber, row.padding_digits),
      sequenceNumber: nextNumber
    };
  } finally {
    client.release();
  }
}

/**
 * Atomic next document number generator
 * Safe for concurrent checkout and creation flows.
 * Only called upon actual database commit/save.
 */
export async function generateNextDocumentNumber(
  documentType: DocumentType,
  branchId: string = 'main',
  externalClient?: PoolClient
): Promise<string> {
  await ensureDocumentNumberingTable();
  const client = externalClient || await pool.connect();
  const shouldManageTransaction = !externalClient;

  try {
    if (shouldManageTransaction) {
      await client.query('BEGIN');
    }

    // Row lock on config
    let res = await client.query(`
      SELECT * FROM document_numbering_configs 
      WHERE branch_id = $1 AND document_type = $2 
      FOR UPDATE
    `, [branchId, documentType]);

    if (res.rows.length === 0) {
      // Fallback: seed row for this branch and re-lock
      const def = DEFAULT_CONFIGS.find(d => d.documentType === documentType) || DEFAULT_CONFIGS[0];
      await client.query(`
        INSERT INTO document_numbering_configs (
          id, branch_id, document_type, prefix, starting_number, current_number, padding_digits, reset_on_fiscal_year
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (branch_id, document_type) DO NOTHING
      `, [
        `docnum_${branchId}_${documentType.toLowerCase()}`,
        branchId,
        documentType,
        def.prefix,
        def.startingNumber,
        0,
        def.paddingDigits,
        def.resetOnFiscalYear
      ]);

      res = await client.query(`
        SELECT * FROM document_numbering_configs 
        WHERE branch_id = $1 AND document_type = $2 
        FOR UPDATE
      `, [branchId, documentType]);
    }

    const row = res.rows[0];
    const currentFY = await getCurrentFiscalYear();

    let nextNumber = row.current_number;

    // Check if fiscal year reset applies
    const isNewFY = row.reset_on_fiscal_year && currentFY && row.fiscal_year_id && row.fiscal_year_id !== currentFY.id;

    if (isNewFY || row.current_number < row.starting_number) {
      nextNumber = row.starting_number;
    } else {
      nextNumber = row.current_number + 1;
    }

    // Guard against sequence regression relative to existing committed records
    if (documentType === 'PURCHASE_ORDER') {
      const existingRes = await client.query(`
        SELECT COALESCE(MAX(CAST(SUBSTRING(id FROM '[0-9]+') AS INTEGER)), 0) as max_id 
        FROM purchase_orders 
        WHERE id ~ '^PO-[0-9]+'
      `);
      const maxExisting = Number(existingRes.rows[0]?.max_id || 0);
      if (maxExisting >= nextNumber) {
        nextNumber = maxExisting + 1;
      }
    } else if (documentType === 'PURCHASE_RETURN') {
      const existingRes = await client.query(`
        SELECT COALESCE(MAX(CAST(SUBSTRING(id FROM '[0-9]+') AS INTEGER)), 0) as max_id 
        FROM purchase_orders 
        WHERE id ~ '^PR-[0-9]+'
      `);
      const maxExisting = Number(existingRes.rows[0]?.max_id || 0);
      if (maxExisting >= nextNumber) {
        nextNumber = maxExisting + 1;
      }
    } else if (documentType === 'INVOICE') {
      const existingRes = await client.query(`
        SELECT COALESCE(MAX(CAST(SUBSTRING(id FROM '[0-9]+') AS INTEGER)), 0) as max_id 
        FROM sales 
        WHERE id ~ '^INV-[0-9]+'
      `);
      const maxExisting = Number(existingRes.rows[0]?.max_id || 0);
      if (maxExisting >= nextNumber) {
        nextNumber = maxExisting + 1;
      }
    } else if (documentType === 'SALES_RETURN') {
      const existingRes = await client.query(`
        SELECT COALESCE(MAX(CAST(SUBSTRING(id FROM '[0-9]+') AS INTEGER)), 0) as max_id 
        FROM sales 
        WHERE id ~ '^SR-[0-9]+'
      `);
      const maxExisting = Number(existingRes.rows[0]?.max_id || 0);
      if (maxExisting >= nextNumber) {
        nextNumber = maxExisting + 1;
      }
    }

    await client.query(`
      UPDATE document_numbering_configs SET
        current_number = $1,
        fiscal_year_id = $2,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
    `, [
      nextNumber,
      currentFY?.id || row.fiscal_year_id,
      row.id
    ]);

    // Keep legacy counters table synchronized with newly generated value
    if (documentType === 'PURCHASE_ORDER') {
      await client.query(`
        INSERT INTO counters (id, value) VALUES ('purchase_orders', $1)
        ON CONFLICT (id) DO UPDATE SET value = $1
      `, [nextNumber]);
    } else if (documentType === 'PURCHASE_RETURN') {
      await client.query(`
        INSERT INTO counters (id, value) VALUES ('purchase_returns', $1)
        ON CONFLICT (id) DO UPDATE SET value = $1
      `, [nextNumber]);
    } else if (documentType === 'INVOICE') {
      await client.query(`
        INSERT INTO counters (id, value) VALUES ('sales', $1)
        ON CONFLICT (id) DO UPDATE SET value = $1
      `, [nextNumber]);
    } else if (documentType === 'SALES_RETURN') {
      await client.query(`
        INSERT INTO counters (id, value) VALUES ('sales_returns', $1)
        ON CONFLICT (id) DO UPDATE SET value = $1
      `, [nextNumber]);
    }

    if (shouldManageTransaction) {
      await client.query('COMMIT');
    }

    return formatDocumentNumber(row.prefix, nextNumber, row.padding_digits);
  } catch (err) {
    if (shouldManageTransaction) {
      await client.query('ROLLBACK');
    }
    throw err;
  } finally {
    if (shouldManageTransaction) {
      client.release();
    }
  }
}

/**
 * Resets document sequence counter to starting number for a new fiscal year
 * (Settings-level counter reset, NEVER deletes or alters existing records)
 */
export async function resetDocumentNumberingOnFiscalYear(
  newFiscalYearId: string,
  userId?: string,
  userName?: string
): Promise<number> {
  await ensureDocumentNumberingTable();
  const client = await pool.connect();
  try {
    // Only reset configs where reset_on_fiscal_year = true
    const res = await client.query(`
      UPDATE document_numbering_configs SET
        current_number = 0,
        fiscal_year_id = $1,
        updated_at = CURRENT_TIMESTAMP
      WHERE reset_on_fiscal_year = true
      RETURNING id, branch_id, document_type, prefix, starting_number
    `, [newFiscalYearId]);

    if (userId && res.rows.length > 0) {
      await addAuditTrailEntry({
        userId,
        userName: userName || 'Administrator',
        tableName: 'document_numbering_configs',
        recordId: newFiscalYearId,
        action: 'UPDATE',
        oldValue: { resetTrigger: 'fiscal_year_transition' },
        newValue: { 
          resetCount: res.rows.length, 
          resetConfigs: res.rows.map(r => `${r.branch_id}:${r.document_type}`) 
        }
      });
    }

    return res.rows.length;
  } finally {
    client.release();
  }
}
