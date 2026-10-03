import { pool } from '../db';
import { PoolClient } from 'pg';

export interface PriceHistoryEntry {
  id?: number;
  medicineId: string;
  medicineName?: string;
  oldCostPrice?: number | null;
  newCostPrice?: number | null;
  oldSellingPrice?: number | null;
  newSellingPrice?: number | null;
  changeReason: 'GRN_RECEIPT' | 'MANUAL_UPDATE' | 'ITEM_CREATION' | 'MARGIN_SUGGESTION' | 'BULK_IMPORT';
  changedBy?: string;
  referenceType?: 'GRN' | 'PO' | 'ITEM_MASTER' | 'MANUAL';
  referenceId?: string;
  createdAt?: string;
}

let tableChecked = false;
export async function ensurePriceHistoryTable(client?: PoolClient) {
  if (tableChecked) return;
  const runner = client || pool;
  await runner.query(`
    CREATE TABLE IF NOT EXISTS price_history (
      id SERIAL PRIMARY KEY,
      medicine_id TEXT NOT NULL,
      old_cost_price NUMERIC(12, 2),
      new_cost_price NUMERIC(12, 2),
      old_selling_price NUMERIC(12, 2),
      new_selling_price NUMERIC(12, 2),
      change_reason TEXT NOT NULL,
      changed_by TEXT DEFAULT 'system',
      reference_type TEXT,
      reference_id TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_price_history_medicine ON price_history (medicine_id, created_at DESC);
  `);
  tableChecked = true;
}

export async function recordPriceChange(
  entry: Omit<PriceHistoryEntry, 'id' | 'createdAt'>,
  externalClient?: PoolClient
): Promise<PriceHistoryEntry | null> {
  // Only record if at least one price actually changed or it's a new item creation
  const costChanged = entry.oldCostPrice !== entry.newCostPrice;
  const sellingChanged = entry.oldSellingPrice !== entry.newSellingPrice;

  if (!costChanged && !sellingChanged && entry.changeReason !== 'ITEM_CREATION') {
    return null;
  }

  const client = externalClient || await pool.connect();
  try {
    await ensurePriceHistoryTable(client);

    const res = await client.query(
      `INSERT INTO price_history (
        medicine_id, 
        old_cost_price, 
        new_cost_price, 
        old_selling_price, 
        new_selling_price, 
        change_reason, 
        changed_by, 
        reference_type, 
        reference_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id, 
                medicine_id as "medicineId",
                old_cost_price::float as "oldCostPrice",
                new_cost_price::float as "newCostPrice",
                old_selling_price::float as "oldSellingPrice",
                new_selling_price::float as "newSellingPrice",
                change_reason as "changeReason",
                changed_by as "changedBy",
                reference_type as "referenceType",
                reference_id as "referenceId",
                created_at as "createdAt"`,
      [
        entry.medicineId,
        entry.oldCostPrice !== undefined ? entry.oldCostPrice : null,
        entry.newCostPrice !== undefined ? entry.newCostPrice : null,
        entry.oldSellingPrice !== undefined ? entry.oldSellingPrice : null,
        entry.newSellingPrice !== undefined ? entry.newSellingPrice : null,
        entry.changeReason,
        entry.changedBy || 'system',
        entry.referenceType || null,
        entry.referenceId || null,
      ]
    );

    return res.rows[0];
  } finally {
    if (!externalClient) {
      (client as PoolClient).release();
    }
  }
}

export async function getPriceHistory(
  medicineId: string,
  limit: number = 50
): Promise<PriceHistoryEntry[]> {
  await ensurePriceHistoryTable();
  const client = await pool.connect();
  try {
    const res = await client.query(
      `SELECT ph.id,
              ph.medicine_id as "medicineId",
              m.name as "medicineName",
              ph.old_cost_price::float as "oldCostPrice",
              ph.new_cost_price::float as "newCostPrice",
              ph.old_selling_price::float as "oldSellingPrice",
              ph.new_selling_price::float as "newSellingPrice",
              ph.change_reason as "changeReason",
              ph.changed_by as "changedBy",
              ph.reference_type as "referenceType",
              ph.reference_id as "referenceId",
              ph.created_at as "createdAt"
       FROM price_history ph
       LEFT JOIN medicines m ON ph.medicine_id = m.id
       WHERE ph.medicine_id = $1
       ORDER BY ph.created_at DESC, ph.id DESC
       LIMIT $2`,
      [medicineId, limit]
    );

    return res.rows;
  } finally {
    client.release();
  }
}

export async function getRecentPriceChanges(
  limit: number = 25
): Promise<PriceHistoryEntry[]> {
  await ensurePriceHistoryTable();
  const client = await pool.connect();
  try {
    const res = await client.query(
      `SELECT ph.id,
              ph.medicine_id as "medicineId",
              m.name as "medicineName",
              ph.old_cost_price::float as "oldCostPrice",
              ph.new_cost_price::float as "newCostPrice",
              ph.old_selling_price::float as "oldSellingPrice",
              ph.new_selling_price::float as "newSellingPrice",
              ph.change_reason as "changeReason",
              ph.changed_by as "changedBy",
              ph.reference_type as "referenceType",
              ph.reference_id as "referenceId",
              ph.created_at as "createdAt"
       FROM price_history ph
       LEFT JOIN medicines m ON ph.medicine_id = m.id
       ORDER BY ph.created_at DESC, ph.id DESC
       LIMIT $1`,
      [limit]
    );

    return res.rows;
  } finally {
    client.release();
  }
}
