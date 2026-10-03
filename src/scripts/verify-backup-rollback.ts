import { Pool } from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { createBackup } from './backup-database';
import { restoreBackup } from './rollback-database';

dotenv.config({ path: '.env.local' });
dotenv.config();

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`[FAIL] ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`[PASS] ${message}`);
}

export async function runBackupRollbackVerification() {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    throw new Error('DATABASE_URL is not set');
  }

  const directUrl = rawUrl.replace('-pooler.', '.');
  let pool = new Pool({ connectionString: directUrl });
  const canaryTestFile = 'backup-canary-verification.sql';
  const canaryTestFilePath = path.resolve(process.cwd(), 'backups', canaryTestFile);

  console.log('====================================================');
  console.log('    BACKUP & ROLLBACK ISOLATED VERIFICATION TEST   ');
  console.log('====================================================\n');

  try {
    // 1. Create canary test table and populate with controlled records
    console.log('--- Step A: Preparing Canary Test Table & Data ---');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS _canary_backup_test (
        id TEXT PRIMARY KEY,
        canary_token TEXT NOT NULL,
        numeric_value NUMERIC(10, 2) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    await pool.query('DELETE FROM _canary_backup_test;');

    const token1 = 'TOKEN-ALPHA-' + Date.now();
    const token2 = 'TOKEN-BETA-' + Date.now();
    const token3 = 'TOKEN-GAMMA-' + Date.now();

    await pool.query(`
      INSERT INTO _canary_backup_test (id, canary_token, numeric_value)
      VALUES 
        ('canary-1', $1, 1500.50),
        ('canary-2', $2, 3200.75),
        ('canary-3', $3, 9999.99);
    `, [token1, token2, token3]);

    const initialCheck = await pool.query('SELECT count(*) FROM _canary_backup_test;');
    assert(initialCheck.rows[0].count === '3', 'Canary test table created with 3 verified seed records');

    // 2. Perform automated pg_dump backup
    console.log('\n--- Step B: Executing Automated Database Backup ---');
    const backupResult = await createBackup(canaryTestFile);
    assert(fs.existsSync(backupResult.filePath), `Backup file created at: ${backupResult.filePath}`);
    assert(backupResult.sizeBytes > 1024, `Backup file size is non-trivial (${(backupResult.sizeBytes / 1024).toFixed(2)} KB)`);

    // 3. Deliberately corrupt and drop the test table
    console.log('\n--- Step C: Deliberately Corrupting / Dropping Table ---');
    await pool.query('DROP TABLE _canary_backup_test;');

    let tableDropped = false;
    try {
      await pool.query('SELECT * FROM _canary_backup_test;');
    } catch (err: any) {
      // Expect table relation error (42P01: undefined_table)
      tableDropped = true;
    }
    assert(tableDropped, 'Canary table confirmed dropped/missing from database (42P01 undefined_table)');

    // Close pool connections before restore to prevent any connection locks
    await pool.end();

    // 4. Run automated rollback / restoration
    console.log('\n--- Step D: Running Automated Database Rollback ---');
    const rollbackResult = await restoreBackup(canaryTestFilePath);
    assert(rollbackResult.success, `Database rollback executed cleanly in ${rollbackResult.durationMs}ms`);

    // Re-open pool to verify restored data
    pool = new Pool({ connectionString: directUrl });

    // 5. Verify restored table and exact row values
    console.log('\n--- Step E: Verifying Full Data Restoration ---');
    const restoredRowsRes = await pool.query('SELECT * FROM _canary_backup_test ORDER BY id ASC;');
    assert(restoredRowsRes.rows.length === 3, 'Canary table restored with exactly 3 records');

    const [row1, row2, row3] = restoredRowsRes.rows;
    assert(
      row1.id === 'canary-1' && row1.canary_token === token1 && parseFloat(row1.numeric_value) === 1500.50,
      `Canary Record 1 restored with exact token (${token1}) and value (1500.50)`
    );
    assert(
      row2.id === 'canary-2' && row2.canary_token === token2 && parseFloat(row2.numeric_value) === 3200.75,
      `Canary Record 2 restored with exact token (${token2}) and value (3200.75)`
    );
    assert(
      row3.id === 'canary-3' && row3.canary_token === token3 && parseFloat(row3.numeric_value) === 9999.99,
      `Canary Record 3 restored with exact token (${token3}) and value (9999.99)`
    );

    // 6. Cleanup canary test table & temp backup file
    console.log('\n--- Step F: Clean Up Canary Resources ---');
    await pool.query('DROP TABLE IF EXISTS _canary_backup_test;');
    if (fs.existsSync(canaryTestFilePath)) {
      fs.unlinkSync(canaryTestFilePath);
    }
    console.log('[PASS] Canary test table dropped and temp test backup file removed');

    console.log('\n====================================================');
    console.log('  BACKUP & ROLLBACK VERIFICATION: ALL CHECKS PASSED  ');
    console.log('====================================================\n');
  } finally {
    await pool.end();
  }
}

if (require.main === module || process.argv[1] === new URL(import.meta.url).pathname) {
  runBackupRollbackVerification()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Fatal backup-rollback verification error:', err);
      process.exit(1);
    });
}
