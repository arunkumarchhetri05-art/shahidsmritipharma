import { pool } from '@/lib/db';

export interface AuditTrailEntry {
  id: string;
  userId: string;
  userName: string;
  tableName: string;
  recordId: string;
  action: 'INSERT' | 'UPDATE' | 'DELETE';
  oldValue: any;
  newValue: any;
  timestamp: Date;
}

export interface AuditTrailSummary {
  tableName: string;
  action: string;
  count: number;
  lastOccurrence: Date;
}

let tableInitialized = false;

export async function ensureAuditTrailTable() {
  if (tableInitialized) return;
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS audit_trail (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        user_name TEXT NOT NULL,
        table_name TEXT NOT NULL,
        record_id TEXT NOT NULL,
        action TEXT NOT NULL,
        old_value JSONB,
        new_value JSONB,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    tableInitialized = true;
  } finally {
    client.release();
  }
}

// Get audit trail entries with pagination
export async function getAuditTrailEntries(limit: number = 100, offset: number = 0) {
  await ensureAuditTrailTable();
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT * FROM audit_trail 
       ORDER BY timestamp DESC 
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    return result.rows;
  } finally {
    client.release();
  }
}

// Get audit trail entries by user
export async function getAuditTrailEntriesByUser(userId: string, limit: number = 100, offset: number = 0) {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT * FROM audit_trail 
       WHERE user_id = $1
       ORDER BY timestamp DESC 
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );
    return result.rows;
  } finally {
    client.release();
  }
}

// Get audit trail entries by table
export async function getAuditTrailEntriesByTable(tableName: string, limit: number = 100, offset: number = 0) {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT * FROM audit_trail 
       WHERE table_name = $1
       ORDER BY timestamp DESC 
       LIMIT $2 OFFSET $3`,
      [tableName, limit, offset]
    );
    return result.rows;
  } finally {
    client.release();
  }
}

// Get audit trail entries by record
export async function getAuditTrailEntriesByRecord(tableName: string, recordId: string) {
  await ensureAuditTrailTable();
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT * FROM audit_trail 
       WHERE table_name = $1 AND record_id = $2
       ORDER BY timestamp DESC`,
      [tableName, recordId]
    );
    return result.rows;
  } finally {
    client.release();
  }
}

// Get audit trail summary
export async function getAuditTrailSummary() {
  await ensureAuditTrailTable();
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT 
         table_name as "tableName",
         action,
         COUNT(*) as count,
         MAX(timestamp) as "lastOccurrence"
       FROM audit_trail 
       GROUP BY table_name, action
       ORDER BY "lastOccurrence" DESC`
    );
    return result.rows;
  } finally {
    client.release();
  }
}

// Add audit trail entry
export async function addAuditTrailEntry(entry: Omit<AuditTrailEntry, 'id' | 'timestamp'>, customClient?: any) {
  await ensureAuditTrailTable();
  const client = customClient || await pool.connect();
  try {
    const result = await client.query(
      `INSERT INTO audit_trail (
         id, user_id, user_name, table_name, record_id, action, old_value, new_value, timestamp
       ) VALUES (
         $1, $2, $3, $4, $5, $6, $7, $8, $9
       ) RETURNING *`,
      [
        `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        entry.userId,
        entry.userName,
        entry.tableName,
        entry.recordId,
        entry.action,
        entry.oldValue ? JSON.stringify(entry.oldValue) : null,
        entry.newValue ? JSON.stringify(entry.newValue) : null,
        new Date()
      ]
    );
    return result.rows[0];
  } finally {
    if (!customClient) client.release();
  }
}