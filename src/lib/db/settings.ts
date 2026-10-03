import { pool } from '@/lib/db';

/**
 * Generic key-value store for system-wide configuration settings
 * Stored in PostgreSQL table `system_settings`
 */

let tableInitialized = false;

async function ensureTable() {
  if (tableInitialized) return;
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
        key TEXT PRIMARY KEY,
        value JSONB NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    tableInitialized = true;
  } finally {
    client.release();
  }
}

export async function getSystemSetting<T>(key: string): Promise<T | undefined>;
export async function getSystemSetting<T>(key: string, defaultValue: T): Promise<T>;
export async function getSystemSetting<T>(key: string, defaultValue?: T): Promise<T | undefined> {
  await ensureTable();
  const client = await pool.connect();
  try {
    const res = await client.query('SELECT value FROM system_settings WHERE key = $1', [key]);
    if (res.rows.length === 0) return defaultValue;
    return res.rows[0].value as T;
  } catch (err) {
    console.error(`Error reading system setting "${key}":`, err);
    return defaultValue;
  } finally {
    client.release();
  }
}

export async function setSystemSetting<T>(key: string, value: T): Promise<T> {
  await ensureTable();
  const client = await pool.connect();
  try {
    const valJson = JSON.stringify(value);
    await client.query(`
      INSERT INTO system_settings (key, value, updated_at)
      VALUES ($1, $2::jsonb, CURRENT_TIMESTAMP)
      ON CONFLICT (key)
      DO UPDATE SET value = EXCLUDED.value, updated_at = CURRENT_TIMESTAMP
    `, [key, valJson]);
    return value;
  } finally {
    client.release();
  }
}
