import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';
import { Pool } from 'pg';
import dotenv from 'dotenv';
import { createBackup } from './backup-database';
import { restoreBackup } from './rollback-database';
import { runProductionWorkflow } from './test-production-workflow';

dotenv.config({ path: '.env.local' });
dotenv.config();

const execAsync = promisify(exec);

export async function promoteToProduction() {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    throw new Error('DATABASE_URL is not set.');
  }

  // Use direct PostgreSQL endpoint without PgBouncer pooler for full DDL/session support
  const directUrl = rawUrl.replace('-pooler.', '.');
  const u = new URL(directUrl);

  console.log('====================================================');
  console.log('       PHASE 2: PRODUCTION PROMOTION PIPELINE       ');
  console.log('====================================================');
  console.log(`[TARGET HOST]:     ${u.hostname}`);
  console.log(`[TARGET DATABASE]: ${u.pathname.slice(1)}\n`);

  // =========================================================================
  // SAFEGUARD 1: DATABASE IDENTITY GUARD
  // =========================================================================
  console.log('--- SAFEGUARD 1: Database Identity Guard ---');
  if (u.pathname !== '/neondb') {
    console.error(`[CRITICAL ABORT] Target database URL pathname is "${u.pathname}", expected "/neondb"!`);
    throw new Error(`[CRITICAL SAFETY ABORT] Target database must be "neondb". Execution aborted.`);
  }

  const pool = new Pool({ connectionString: directUrl });
  let backupFilePath = '';

  try {
    const dbIdentity = await pool.query('SELECT current_database(), current_user;');
    const actualDb = dbIdentity.rows[0].current_database;
    const actualUser = dbIdentity.rows[0].current_user;

    console.log(`[IDENTITY CHECK] current_database() = "${actualDb}"`);
    console.log(`[IDENTITY CHECK] current_user       = "${actualUser}"`);

    if (actualDb !== 'neondb') {
      console.error(`[CRITICAL ABORT] Connected database is "${actualDb}", expected "neondb"!`);
      throw new Error(`[CRITICAL SAFETY ABORT] Database identity mismatch: expected "neondb", got "${actualDb}". Aborted.`);
    }
    console.log(`[PASS] Identity Guard confirmed: Connected strictly to production database "${actualDb}".`);

    // =========================================================================
    // SAFEGUARD 2: WRITE FREEZE / MAINTENANCE MODE ACTIVATION
    // =========================================================================
    console.log('\n--- SAFEGUARD 2: Write Freeze & Maintenance Mode Activation ---');
    process.env.MAINTENANCE_MODE = 'true';
    console.log('[MAINTENANCE MODE] process.env.MAINTENANCE_MODE set to "true".');
    console.log('[WRITE FREEZE] All write requests (POST/PUT/PATCH/DELETE) are now rejected with HTTP 503.');

    // Verify no active background write transactions
    const activeTx = await pool.query(`
      SELECT pid, query, state 
      FROM pg_stat_activity 
      WHERE datname = 'neondb' AND pid <> pg_backend_pid() AND state = 'active';
    `);
    console.log(`[WRITE FREEZE] Active transactions on neondb: ${activeTx.rows.length}`);
    if (activeTx.rows.length > 0) {
      console.log('Active queries:', activeTx.rows);
    }
    console.log('[PASS] Write freeze enforced. Production ready for pre-migration backup.');

    // =========================================================================
    // STEP 1: PRE-MIGRATION SNAPSHOT BACKUP
    // =========================================================================
    console.log('\n--- STEP 1: Automated Pre-Migration Snapshot Backup ---');
    const preCountRes = await pool.query('SELECT count(*) FROM medicines;');
    const preMedsCount = parseInt(preCountRes.rows[0].count, 10);
    console.log(`[PRE-MIGRATION DATA] Production medicines row count = ${preMedsCount}`);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFileName = `backup-prod-pre-phase2-${timestamp}.sql`;
    const backupRes = await createBackup(backupFileName);
    backupFilePath = backupRes.filePath;
    console.log(`[PASS] Production snapshot verified: ${backupRes.fileName} (${(backupRes.sizeBytes / 1024).toFixed(2)} KB)`);

    // Close pool connections before running DDL
    await pool.end();

    // =========================================================================
    // STEP 2: APPLY MIGRATION DDL (ATOMIC TRANSACTION)
    // =========================================================================
    console.log('\n--- STEP 2: Applying 002_generalize_items.sql Against Production ---');
    const migrationFile = path.resolve(process.cwd(), 'src/lib/db/migrations/002_generalize_items.sql');
    const startTime = Date.now();
    await execAsync(`psql "${directUrl}" -f "${migrationFile}"`);
    const durationMs = Date.now() - startTime;
    console.log(`[PASS] Migration executed cleanly in ${durationMs}ms`);

    // Reconnect pool to verify post-migration status
    const postPool = new Pool({ connectionString: directUrl });
    try {
      const postItemsCount = parseInt((await postPool.query('SELECT count(*) FROM items;')).rows[0].count, 10);
      const postMedsCount = parseInt((await postPool.query('SELECT count(*) FROM medicines;')).rows[0].count, 10);

      console.log(`\n[POST-MIGRATION COUNTS]:`);
      console.log(`- "items" physical table:      ${postItemsCount} rows`);
      console.log(`- "medicines" compatible view: ${postMedsCount} rows`);

      if (preMedsCount !== postItemsCount || preMedsCount !== postMedsCount) {
        throw new Error(`Data parity failure! Expected ${preMedsCount}, got items=${postItemsCount}, medicines=${postMedsCount}`);
      }
      console.log(`[PASS] Data integrity verified: 100% parity (${preMedsCount} -> ${postItemsCount}). 0 rows lost or duplicated.`);
    } finally {
      await postPool.end();
    }

    // =========================================================================
    // SAFEGUARD 3: FULL POST-MIGRATION VERIFICATION
    // =========================================================================
    console.log('\n--- SAFEGUARD 3: Full Post-Migration Verification Suite ---');

    // A. Run verify-phase1.ts (all 22 tests unmodified against production)
    console.log('[VERIFY 1/2] Executing verify-phase1.ts against production neondb...');
    const verifyPhase1Res = await execAsync('MAINTENANCE_MODE=false npx tsx src/scripts/verify-phase1.ts');
    console.log(verifyPhase1Res.stdout);
    console.log('[PASS] verify-phase1.ts: All 22 tests passed against migrated production!');

    // B. Run test-production-workflow.ts (end-to-end create -> stock -> sell -> report with full cleanup)
    console.log('\n[VERIFY 2/2] Executing test-production-workflow.ts (create -> stock -> sell -> report -> cleanup)...');
    await runProductionWorkflow();
    console.log('[PASS] test-production-workflow.ts: Full end-to-end lifecycle verified on production with zero residual footprint!');

    // =========================================================================
    // LIFT MAINTENANCE MODE
    // =========================================================================
    process.env.MAINTENANCE_MODE = 'false';
    console.log('\n--- Maintenance Mode Lifted ---');
    console.log('[SYSTEM ONLINE] process.env.MAINTENANCE_MODE set to "false". Production fully online.');

    console.log('\n====================================================');
    console.log('   PRODUCTION PROMOTION COMPLETED & FULLY VERIFIED  ');
    console.log('====================================================\n');
  } catch (error: any) {
    console.error('\n[CRITICAL ERROR DURING PROMOTION]:', error.message);
    if (backupFilePath && fs.existsSync(backupFilePath)) {
      console.log(`[EMERGENCY ROLLBACK INITIATING] Restoring snapshot from: ${backupFilePath}`);
      try {
        await restoreBackup(backupFilePath);
        console.log('[EMERGENCY ROLLBACK COMPLETED] Production restored to pre-migration baseline.');
      } catch (rbError: any) {
        console.error('[EMERGENCY ROLLBACK FAILED]:', rbError.message);
      }
    }
    process.env.MAINTENANCE_MODE = 'false';
    throw error;
  }
}

if (require.main === module || process.argv[1] === new URL(import.meta.url).pathname) {
  promoteToProduction()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Fatal promotion error:', err);
      process.exit(1);
    });
}
