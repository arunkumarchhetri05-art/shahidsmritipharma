import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { pool } from '@/lib/db';
import type { PoolClient } from 'pg';

export interface TemplateManifest {
  templateName: string;
  description: string;
  mode: 'current_live' | 'generic_empty';
  vertical: string;
  storeName: string;
  createdAt: string;
  createdBy: string;
  totalTables: number;
  totalRows: number;
  tableRowCounts: Record<string, number>;
  files: string[];
  sqlFile?: string;
}

export interface ExportTemplateOptions {
  templateName: string;
  description: string;
  mode: 'current_live' | 'generic_empty';
  performedByUserId?: string;
  performedByUserName?: string;
}

// All tables to be captured in a complete deployment template snapshot
export const TEMPLATE_TABLES = [
  // Configuration & Master
  'accounts_chart',
  'company_info',
  'tax_configurations',
  'tax_categories',
  'fiscal_years',
  'locations',
  'pricing_tiers',
  'loyalty_tiers',
  'alert_settings',
  'business_types',
  'system_settings',
  'api_integrations',
  'users',
  'document_numbering_configs',
  'counters',
  'category_settings',
  'unit_master',
  'item_attribute_definitions',
  'promotions',
  // Operational tables (should be empty in clean/new deployment templates)
  'items',
  'customers',
  'suppliers',
  'sales',
  'sale_items',
  'purchase_orders',
  'purchase_order_items',
  'purchase_requisitions',
  'purchase_requisition_items',
  'grns',
  'grn_items',
  'quotations',
  'quotation_items',
  'journal_entries',
  'journal_vouchers',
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
  'item_attribute_values',
  'uom_conversions',
] as const;

/**
 * Exports a snapshot of the database state to a timestamped template directory.
 * - 'current_live': snapshots the current database as-is (e.g. Electric Shop preset with 8 categories).
 * - 'generic_empty': produces a pristine generic baseline (0 categories, neutral units, generic company name)
 *   WITHOUT mutating or rolling back the live database.
 */
export async function exportDeploymentTemplate(options: ExportTemplateOptions): Promise<{
  success: boolean;
  backupDir: string;
  manifest: TemplateManifest;
}> {
  const client = await pool.connect();
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const sanitizedName = options.templateName.replace(/[^a-zA-Z0-9_-]/g, '_');
    const baseTemplatesDir = path.join(process.cwd(), 'backups', 'templates');
    const targetDir = path.join(baseTemplatesDir, `${sanitizedName}-${timestamp}`);

    fs.mkdirSync(targetDir, { recursive: true });

    const tableRowCounts: Record<string, number> = {};
    const generatedFiles: string[] = [];
    let totalRows = 0;

    let activeVertical = 'generic';
    let storeName = 'Generic Template';

    for (const table of TEMPLATE_TABLES) {
      try {
        let rows: any[] = [];

        // Check if table exists
        const res = await client.query(`SELECT * FROM "${table}"`);
        rows = res.rows || [];

        // If mode is 'generic_empty', apply template transformations in-memory
        if (options.mode === 'generic_empty') {
          if (table === 'category_settings') {
            rows = []; // 0 vertical categories
          } else if (table === 'item_attribute_definitions') {
            rows = []; // 0 vertical attributes
          } else if (table === 'company_info') {
            rows = [{
              name: 'Generic Client Store',
              currency: 'Rs',
              pan: '',
              address: '',
              registrationNumber: '',
              fiscalYearStart: '2026-07-16',
            }];
          } else if (table === 'system_settings') {
            // Unset business_type lock
            rows = rows.filter(r => r.key !== 'business_type');
          } else if (table === 'unit_master') {
            // Restore neutral master units with universal count/length units active
            rows = rows.map(u => ({
              ...u,
              is_active: ['piece', 'box', 'set', 'meter', 'roll', 'pack', 'kg', 'ltr'].includes(u.unit_name),
            }));
          }
        } else {
          // Current live mode: detect live store name and vertical
          if (table === 'company_info' && rows.length > 0) {
            storeName = rows[0].name || storeName;
          }
          if (table === 'system_settings') {
            const bt = rows.find(r => r.key === 'business_type');
            if (bt?.value?.typeId) {
              activeVertical = bt.value.typeId;
            }
          }
        }

        const jsonPath = path.join(targetDir, `${table}.json`);
        fs.writeFileSync(jsonPath, JSON.stringify(rows, null, 2), 'utf-8');
        generatedFiles.push(`${table}.json`);
        tableRowCounts[table] = rows.length;
        totalRows += rows.length;
      } catch (err: any) {
        // If table doesn't exist, write empty array
        const jsonPath = path.join(targetDir, `${table}.json`);
        fs.writeFileSync(jsonPath, JSON.stringify([], null, 2), 'utf-8');
        generatedFiles.push(`${table}.json`);
        tableRowCounts[table] = 0;
      }
    }

    const sqlFileName = `${sanitizedName}.sql`;
    const sqlTargetPath = path.join(targetDir, sqlFileName);
    const sqlRootPath = path.join(baseTemplatesDir, sqlFileName);

    try {
      await generateSqlTemplateFile(sanitizedName, options.mode, [sqlTargetPath, sqlRootPath]);
      generatedFiles.push(sqlFileName);
    } catch (sqlErr) {
      console.error('Warning: could not generate .sql file with pg_dump:', sqlErr);
    }

    const manifest: TemplateManifest = {
      templateName: options.templateName,
      description: options.description,
      mode: options.mode,
      vertical: options.mode === 'generic_empty' ? 'generic_blank' : (activeVertical || 'electric_shop'),
      storeName: options.mode === 'generic_empty' ? 'Generic Template Store' : storeName,
      createdAt: new Date().toISOString(),
      createdBy: options.performedByUserName || 'System Administrator',
      totalTables: TEMPLATE_TABLES.length,
      totalRows,
      tableRowCounts,
      files: generatedFiles,
      sqlFile: sqlFileName,
    };

    const manifestPath = path.join(targetDir, 'manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');
    generatedFiles.push('manifest.json');

    // Record audit trail entry
    const auditId = `audit-template-${Date.now()}`;
    await client.query(`
      INSERT INTO audit_trail (
        id, user_id, user_name, table_name, action, record_id, old_value, new_value, timestamp
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
    `, [
      auditId,
      options.performedByUserId || 'user-admin',
      options.performedByUserName || 'System Administrator',
      'deployment_templates',
      'DEPLOYMENT_TEMPLATE_EXPORTED',
      sanitizedName,
      JSON.stringify({ templateName: options.templateName, mode: options.mode, sqlFile: sqlFileName }),
      JSON.stringify({
        targetDir,
        manifestSummary: {
          templateName: manifest.templateName,
          vertical: manifest.vertical,
          totalTables: manifest.totalTables,
          totalRows: manifest.totalRows,
          sqlFile: manifest.sqlFile,
        }
      })
    ]);

    return {
      success: true,
      backupDir: targetDir,
      manifest,
    };
  } finally {
    client.release();
  }
}

function escapeSql(val: any): string {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
  if (typeof val === 'number') return val.toString();
  if (typeof val === 'object') return `'${JSON.stringify(val).replace(/'/g, "''")}'::jsonb`;
  return `'${String(val).replace(/'/g, "''")}'`;
}

export async function generateSqlTemplateFile(
  templateName: string,
  mode: 'current_live' | 'generic_empty',
  outSqlPaths: string[]
): Promise<string> {
  const rawSchema = execSync(`pg_dump --schema-only --no-owner --no-acl "${process.env.DATABASE_URL}"`, {
    maxBuffer: 20 * 1024 * 1024
  }).toString();

  const schemaClean = rawSchema
    .replace(/^\\restrict.*$/gm, '')
    .replace(/^\\unrestrict.*$/gm, '')
    .replace(/^-- Dumped by pg_dump.*/m, '-- Dumped for Clean Production Deployment Template')
    .replace(/^-- Dumped from database version.*/m, '-- PostgreSQL 15+ compatible')
    .replace(/neondb\w*/gi, '')
    .trim();

  const client = await pool.connect();
  try {
    const accountsRes = await client.query('SELECT * FROM accounts_chart ORDER BY code');
    const btRes = await client.query('SELECT * FROM business_types ORDER BY id');
    const unitsRes = await client.query('SELECT * FROM unit_master ORDER BY unit_name');
    const catsRes = await client.query('SELECT * FROM category_settings ORDER BY category_name');
    const attrsRes = await client.query('SELECT * FROM item_attribute_definitions ORDER BY name');

    function makeInserts(table: string, columns: string[], rows: any[]): string {
      if (!rows || rows.length === 0) return '';
      const lines: string[] = [];
      lines.push(`-- Seed data for ${table} (${rows.length} rows)`);
      for (const row of rows) {
        const vals = columns.map(c => escapeSql(row[c]));
        lines.push(`INSERT INTO public.${table} (${columns.join(', ')}) VALUES (${vals.join(', ')}); `);
      }
      return lines.join('\n');
    }

    const generalizedAccounts = accountsRes.rows.map(a => {
      let desc = a.description || '';
      if (a.code === '1010') desc = 'Liquid cash in cash register / drawer';
      if (a.code === '1030') desc = 'Merchandise inventory stock value';
      if (a.code === '4010') desc = 'Gross revenue from merchandise sales';
      if (a.code === '5010') desc = 'Direct purchase cost of merchandise';
      if (a.code === '5020') desc = 'goods returned to vendors';
      return { ...a, description: desc };
    });

    const accountsSql = makeInserts('accounts_chart', ['code', 'name', 'category', 'sub_category', 'description', 'normal_balance', 'is_active'], generalizedAccounts);
    const businessTypesSql = makeInserts('business_types', ['id', 'name', 'display_name', 'description', 'icon', 'requires_batch_tracking', 'requires_expiry_tracking', 'requires_serial_tracking'], btRes.rows);

    const taxSql = [
      '-- ============================================================================',
      '-- TAX CONFIGURATION',
      '-- TEMPLATE DEFAULT: review and set correct VAT/PAN status per new client',
      '-- ============================================================================',
      "INSERT INTO public.tax_categories (id, name, rate_percent, is_default, is_active, created_at) VALUES ('tax-cat-standard', 'Standard VAT Rate', 13.00, true, true, NOW()) ON CONFLICT (id) DO NOTHING;",
      "INSERT INTO public.tax_categories (id, name, rate_percent, is_default, is_active, created_at) VALUES ('tax-cat-exempt', 'VAT Exempt / PAN', 0.00, false, true, NOW()) ON CONFLICT (id) DO NOTHING;",
      "INSERT INTO public.tax_configurations (id, tax_name, rate_percent, is_active, applies_to, created_at) VALUES ('tax-cfg-vat-standard', 'VAT 13%', 13.00, true, 'all', NOW()) ON CONFLICT (id) DO NOTHING;",
      "INSERT INTO public.tax_configurations (id, tax_name, rate_percent, is_active, applies_to, created_at) VALUES ('tax-cfg-pan-zero', 'PAN 0%', 0.00, false, 'all', NOW()) ON CONFLICT (id) DO NOTHING;",
    ].join('\n');

    let unitsSql = '';
    let catsSql = '';
    let attrsSql = '';
    let systemSettingsSql = '';

    if (mode === 'generic_empty') {
      const genericUnits = unitsRes.rows.map(u => ({ ...u, is_active: true }));
      unitsSql = makeInserts('unit_master', ['id', 'unit_name', 'unit_type', 'description', 'is_active'], genericUnits);
    } else {
      unitsSql = makeInserts('unit_master', ['id', 'unit_name', 'unit_type', 'description', 'is_active'], unitsRes.rows);
      catsSql = makeInserts('category_settings', ['id', 'category_name', 'default_margin_percent', 'is_active'], catsRes.rows);
      attrsSql = makeInserts('item_attribute_definitions', ['id', 'name', 'code', 'data_type', 'options', 'is_required', 'category'], attrsRes.rows);
      systemSettingsSql = [
        "-- System settings: locked to electric_shop vertical",
        "INSERT INTO public.system_settings (key, value, updated_at) VALUES ('business_type', '{\"typeId\": \"electric_shop\", \"configuredBy\": \"template-seed\"}'::jsonb, NOW()) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;"
      ].join('\n');
    }

    const genericCompanySql = [
      '-- ============================================================================',
      '-- COMPANY INFO (Generic placeholder)',
      '-- ============================================================================',
      "INSERT INTO public.company_info (id, name, currency, registration_number, pan, address, fiscal_year_start, logo) VALUES (1, 'Generic Client Store', 'Rs', '', '', '', '2026-07-16', '') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;"
    ].join('\n');

    const userSql = [
      '-- ============================================================================',
      '-- USERS (Template default super administrator only - all client data excluded)',
      '-- Note: password_hash is NULL; setup runner generates dynamic bootstrap secret',
      '-- ============================================================================',
      "INSERT INTO public.users (id, email, name, role, is_active, password_hash, must_change_password, created_at, last_login) VALUES ('user-admin', 'admin@template.local', 'System Administrator', 'super_admin', true, NULL, true, NOW(), NULL);"
    ].join('\n');

    const docNumberingSql = [
      '-- Document numbering configs reset to 0',
      'UPDATE public.document_numbering_configs SET current_number = 0;',
      "INSERT INTO public.counters (id, value) VALUES ('sales', 1), ('purchase_orders', 1) ON CONFLICT (id) DO UPDATE SET value = 1;"
    ].join('\n');

    const seqResetSql = [
      '-- ============================================================================',
      '-- SEQUENCE RESTART (All sequences restart at 1)',
      '-- ============================================================================',
      "SELECT setval('public.batch_inventory_id_seq', 1, false);",
      "SELECT setval('public.company_info_id_seq', 1, true);",
      "SELECT setval('public.journal_entries_id_seq', 1, false);",
      "SELECT setval('public.price_history_id_seq', 1, false);",
      "SELECT setval('public.purchase_order_items_id_seq', 1, false);",
      "SELECT setval('public.sale_items_id_seq', 1, false);",
      "SELECT setval('public.stock_movements_id_seq', 1, false);",
      "SELECT setval('public.uom_conversions_id_seq', 1, false);"
    ].join('\n');

    const fullSql = [
      '-- ============================================================================',
      `-- ${templateName}.sql`,
      `-- Clean Slate Deployment Template for PostgreSQL (${mode})`,
      '-- Contains: Full Schema (49 Tables + 1 View), Standard COA, Master Verticals,',
      mode === 'generic_empty'
        ? '--           Neutral Universal Units, 0 Categories, 0 Operational Records.'
        : '--           8 Electric Shop Categories, 7 Active Electric Units, 0 Operational Records.',
      '-- Generated: ' + new Date().toISOString(),
      '-- ============================================================================',
      '',
      schemaClean,
      '',
      '-- ============================================================================',
      `-- SEED DATA SECTION (${mode === 'generic_empty' ? 'Generic Empty Baseline' : 'Electric Shop Preset'})`,
      '-- ============================================================================',
      'BEGIN;',
      '',
      accountsSql,
      taxSql,
      businessTypesSql,
      unitsSql,
      catsSql,
      attrsSql,
      systemSettingsSql,
      genericCompanySql,
      userSql,
      docNumberingSql,
      seqResetSql,
      'COMMIT;',
      ''
    ].filter(Boolean).join('\n');

    for (const outPath of outSqlPaths) {
      fs.writeFileSync(outPath, fullSql, 'utf-8');
    }

    return fullSql;
  } finally {
    client.release();
  }
}

/**
 * Lists all existing deployment template snapshots from /backups/templates.
 */
export async function listDeploymentTemplates(): Promise<TemplateManifest[]> {
  const baseTemplatesDir = path.join(process.cwd(), 'backups', 'templates');
  if (!fs.existsSync(baseTemplatesDir)) {
    return [];
  }

  const entries = fs.readdirSync(baseTemplatesDir, { withFileTypes: true });
  const manifests: TemplateManifest[] = [];

  for (const entry of entries) {
    if (entry.isDirectory()) {
      const manifestPath = path.join(baseTemplatesDir, entry.name, 'manifest.json');
      if (fs.existsSync(manifestPath)) {
        try {
          const content = fs.readFileSync(manifestPath, 'utf-8');
          manifests.push(JSON.parse(content));
        } catch (_) {}
      }
    }
  }

  // Also discover standalone .sql files in /backups/templates
  const standaloneSqlTemplates: Array<{ name: string; mode: 'generic_empty' | 'current_live'; vertical: string; desc: string }> = [
    {
      name: 'ProductionDeployEmptyDB',
      mode: 'generic_empty',
      vertical: 'generic_blank',
      desc: 'Self-contained .sql bootstrap template (49 tables schema + standard COA + 0 categories)',
    },
    {
      name: 'ElectricShopDeploymentTemplate',
      mode: 'current_live',
      vertical: 'electric_shop',
      desc: 'Self-contained .sql bootstrap template (49 tables schema + 8 categories + 7 active units)',
    },
  ];

  for (const tpl of standaloneSqlTemplates) {
    const sqlPath = path.join(baseTemplatesDir, `${tpl.name}.sql`);
    if (fs.existsSync(sqlPath)) {
      const stat = fs.statSync(sqlPath);
      const alreadyListed = manifests.some(m => m.templateName === tpl.name && m.sqlFile === `${tpl.name}.sql`);
      if (!alreadyListed) {
        manifests.push({
          templateName: tpl.name,
          description: tpl.desc,
          mode: tpl.mode,
          vertical: tpl.vertical,
          storeName: tpl.mode === 'generic_empty' ? 'Generic Template Store' : 'Gautam Hardware Shop',
          createdAt: stat.mtime.toISOString(),
          createdBy: 'System Administrator',
          totalTables: 49,
          totalRows: tpl.mode === 'generic_empty' ? 44 : 56,
          tableRowCounts: {},
          files: [`${tpl.name}.sql`],
          sqlFile: `${tpl.name}.sql`,
        });
      }
    }
  }

  return manifests.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
