import { pool } from '@/lib/db';
import { addAuditTrailEntry } from './audit-trail';
import { AlertSettings, AlertSettingsResponse } from '@/lib/alert-types';

export async function ensureAlertSettingsTable() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS alert_settings (
        id VARCHAR(50) PRIMARY KEY DEFAULT 'default',
        global_low_stock_threshold INTEGER NOT NULL DEFAULT 10,
        expiry_alert_lead_days INTEGER NOT NULL DEFAULT 30,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_by VARCHAR(100) DEFAULT 'system'
      );
    `);

    // Ensure default row exists
    await client.query(`
      INSERT INTO alert_settings (id, global_low_stock_threshold, expiry_alert_lead_days, updated_by)
      VALUES ('default', 10, 30, 'system')
      ON CONFLICT (id) DO NOTHING;
    `);
  } finally {
    client.release();
  }
}

export async function getAlertSettings(): Promise<AlertSettings> {
  await ensureAlertSettingsTable();
  const client = await pool.connect();
  try {
    const res = await client.query(`
      SELECT id, 
             global_low_stock_threshold as "globalLowStockThreshold",
             expiry_alert_lead_days as "expiryAlertLeadDays",
             updated_at as "updatedAt",
             updated_by as "updatedBy"
      FROM alert_settings
      WHERE id = 'default'
    `);

    if (res.rows.length === 0) {
      return {
        id: 'default',
        globalLowStockThreshold: 10,
        expiryAlertLeadDays: 30,
      };
    }

    return {
      id: res.rows[0].id,
      globalLowStockThreshold: Number(res.rows[0].globalLowStockThreshold),
      expiryAlertLeadDays: Number(res.rows[0].expiryAlertLeadDays),
      updatedAt: res.rows[0].updatedAt ? new Date(res.rows[0].updatedAt).toISOString() : undefined,
      updatedBy: res.rows[0].updatedBy,
    };
  } finally {
    client.release();
  }
}

export async function hasExpiryTrackedCategories(): Promise<boolean> {
  const client = await pool.connect();
  try {
    const res = await client.query(`
      SELECT COUNT(*)::int as count 
      FROM category_settings 
      WHERE track_batch_expiry = true
    `);
    return (res.rows[0]?.count || 0) > 0;
  } catch (e) {
    // If category_settings does not exist or errors, default to true
    return true;
  } finally {
    client.release();
  }
}

export async function getAlertSettingsWithCategoryStatus(): Promise<AlertSettingsResponse> {
  const [settings, hasExpiry] = await Promise.all([
    getAlertSettings(),
    hasExpiryTrackedCategories(),
  ]);

  return {
    settings,
    hasExpiryTrackedCategories: hasExpiry,
  };
}

export async function updateAlertSettings(
  data: {
    globalLowStockThreshold?: number;
    expiryAlertLeadDays?: number;
  },
  userId: string = 'admin',
  userName: string = 'Administrator'
): Promise<AlertSettings> {
  await ensureAlertSettingsTable();
  const client = await pool.connect();
  try {
    const current = await getAlertSettings();

    const lowStock = data.globalLowStockThreshold !== undefined
      ? Math.max(0, Math.round(data.globalLowStockThreshold))
      : current.globalLowStockThreshold;

    const leadDays = data.expiryAlertLeadDays !== undefined
      ? Math.max(1, Math.round(data.expiryAlertLeadDays))
      : current.expiryAlertLeadDays;

    const res = await client.query(
      `UPDATE alert_settings
       SET global_low_stock_threshold = $1,
           expiry_alert_lead_days = $2,
           updated_at = NOW(),
           updated_by = $3
       WHERE id = 'default'
       RETURNING id,
                 global_low_stock_threshold as "globalLowStockThreshold",
                 expiry_alert_lead_days as "expiryAlertLeadDays",
                 updated_at as "updatedAt",
                 updated_by as "updatedBy"`,
      [lowStock, leadDays, userName || userId]
    );

    const updated = {
      id: res.rows[0].id,
      globalLowStockThreshold: Number(res.rows[0].globalLowStockThreshold),
      expiryAlertLeadDays: Number(res.rows[0].expiryAlertLeadDays),
      updatedAt: res.rows[0].updatedAt ? new Date(res.rows[0].updatedAt).toISOString() : undefined,
      updatedBy: res.rows[0].updatedBy,
    };

    await addAuditTrailEntry({
      userId,
      userName,
      tableName: 'alert_settings',
      recordId: 'default',
      action: 'UPDATE',
      oldValue: current,
      newValue: updated,
    });

    return updated;
  } finally {
    client.release();
  }
}
