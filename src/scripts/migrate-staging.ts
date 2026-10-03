import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';
import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });
dotenv.config();

const execAsync = promisify(exec);

export async function runStagingMigration() {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    throw new Error('DATABASE_URL is not set.');
  }

  // Strictly target staging database
  const directUrl = rawUrl.replace('-pooler.', '.');
  const u = new URL(directUrl);
  u.pathname = '/epharmacy_staging';
  const stagingUrl = u.toString();

  console.log('====================================================');
  console.log('       PHASE 2: STAGING DATABASE MIGRATION          ');
  console.log('====================================================');
  console.log(`[TARGET DATABASE]: ${u.pathname.slice(1)} (Host: ${u.hostname})`);

  // Safety check: ensure we are NOT touching production database
  if (u.pathname === '/neondb') {
    throw new Error('[CRITICAL SAFETY ABORT] Target database cannot be production "neondb"!');
  }

  const pool = new Pool({ connectionString: stagingUrl });
  try {
    // 1. Confirm database identity
    const dbIdentity = await pool.query('SELECT current_database(), current_user;');
    console.log(`[ISOLATION CONFIRMED]: Connected to DB: "${dbIdentity.rows[0].current_database}" as User: "${dbIdentity.rows[0].current_user}"`);

    // 2. Pre-migration counts
    const preMedsCount = parseInt((await pool.query('SELECT count(*) FROM medicines')).rows[0].count, 10);
    console.log(`\n[PRE-MIGRATION]: "medicines" table row count = ${preMedsCount}`);

    // 3. Run migration SQL file
    const migrationFile = path.resolve(process.cwd(), 'src/lib/db/migrations/002_generalize_items.sql');
    if (!fs.existsSync(migrationFile)) {
      throw new Error(`Migration file not found: ${migrationFile}`);
    }

    console.log(`[MIGRATING]: Executing ${path.basename(migrationFile)} against staging...`);
    const startTime = Date.now();
    await execAsync(`psql "${stagingUrl}" -f "${migrationFile}"`);
    console.log(`[MIGRATION SUCCESS]: Executed in ${Date.now() - startTime}ms`);

    // 4. Post-migration checks
    const postItemsCount = parseInt((await pool.query('SELECT count(*) FROM items')).rows[0].count, 10);
    const postMedsViewCount = parseInt((await pool.query('SELECT count(*) FROM medicines')).rows[0].count, 10);

    console.log(`\n[POST-MIGRATION COUNTS]:`);
    console.log(`- "items" physical table:      ${postItemsCount} rows`);
    console.log(`- "medicines" compatible view: ${postMedsViewCount} rows`);

    if (preMedsCount !== postItemsCount || preMedsCount !== postMedsViewCount) {
      throw new Error(`Data mismatch! Pre-migration: ${preMedsCount}, items: ${postItemsCount}, medicines view: ${postMedsViewCount}`);
    }
    console.log(`[DATA INTEGRITY]: Exact 1-to-1 parity maintained (${preMedsCount} -> ${postItemsCount}). Zero rows lost or duplicated!`);

    // 5. Test trigger functionality on view
    console.log(`\n[TESTING INSTEAD OF TRIGGERS ON VIEW]:`);
    const testItemId = 'test-view-item-' + Date.now();

    // A. INSERT via view
    await pool.query(`
      INSERT INTO medicines (id, name, item_code, price, cost_price, stock)
      VALUES ($1, 'View Insert Test Medicine', $2, 350.00, 200.00, 45)
    `, [testItemId, 'CODE-VIEW-' + Date.now()]);
    console.log(`[PASS] INSERT INTO medicines view succeeded`);

    // Verify it reached underlying items table
    const underRes = await pool.query('SELECT name, price, stock FROM items WHERE id = $1', [testItemId]);
    if (underRes.rows[0]?.name !== 'View Insert Test Medicine' || underRes.rows[0]?.stock !== 45) {
      throw new Error('INSTEAD OF INSERT trigger failed to persist to underlying items table');
    }
    console.log(`[PASS] Verified underlying items table contains inserted record`);

    // B. UPDATE via view
    await pool.query(`
      UPDATE medicines
      SET stock = 60, price = 375.00
      WHERE id = $1
    `, [testItemId]);
    const underUpRes = await pool.query('SELECT price, stock FROM items WHERE id = $1', [testItemId]);
    if (underUpRes.rows[0]?.stock !== 60 || parseFloat(underUpRes.rows[0]?.price) !== 375.00) {
      throw new Error('INSTEAD OF UPDATE trigger failed to update underlying items table');
    }
    console.log(`[PASS] UPDATE medicines view succeeded and reflected in items table`);

    // C. DELETE via view
    await pool.query('DELETE FROM medicines WHERE id = $1', [testItemId]);
    const underDelRes = await pool.query('SELECT count(*) FROM items WHERE id = $1', [testItemId]);
    if (underDelRes.rows[0]?.count !== '0') {
      throw new Error('INSTEAD OF DELETE trigger failed to delete from items table');
    }
    console.log(`[PASS] DELETE FROM medicines view succeeded and removed from items table`);

    console.log('\n====================================================');
    console.log('      STAGING MIGRATION FULLY VERIFIED & COMPLETE   ');
    console.log('====================================================\n');

    return {
      preMedsCount,
      postItemsCount,
      postMedsViewCount,
    };
  } finally {
    await pool.end();
  }
}

if (require.main === module || process.argv[1] === new URL(import.meta.url).pathname) {
  runStagingMigration()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Fatal staging migration error:', err);
      process.exit(1);
    });
}
