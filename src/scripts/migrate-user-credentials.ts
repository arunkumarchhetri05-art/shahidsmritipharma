import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { pool } from '../lib/db';

async function migrateUserCredentials() {
  console.log('================================================================');
  console.log('STEP 1: Applying Migration 003_add_user_credentials.sql...');
  console.log('================================================================');

  const migrationSqlPath = path.join(__dirname, '..', 'lib', 'db', 'migrations', '003_add_user_credentials.sql');
  const migrationSql = fs.readFileSync(migrationSqlPath, 'utf-8');

  const client = await pool.connect();
  try {
    await client.query(migrationSql);
    console.log('✓ Migration 003 applied successfully (schema updated with credential columns).');

    console.log('\n================================================================');
    console.log('STEP 2: Provisioning Credentials for Existing Live Users...');
    console.log('================================================================');

    const usersRes = await client.query(`
      SELECT id, email, name, role, is_active, password_hash
      FROM public.users
      ORDER BY id
    `);

    const credentialsLog: Array<{ id: string; email: string; role: string; tempPassword: string }> = [];

    for (const user of usersRes.rows) {
      // Generate a strong, secure temporary password
      const randomSuffix = crypto.randomBytes(4).toString('hex');
      const rolePrefix = user.role.charAt(0).toUpperCase() + user.role.slice(1);
      const tempPassword = `${rolePrefix}@${randomSuffix}2026!`;

      const salt = bcrypt.genSaltSync(12);
      const passwordHash = bcrypt.hashSync(tempPassword, salt);

      await client.query(`
        UPDATE public.users
        SET password_hash = $1,
            must_change_password = true,
            failed_login_attempts = 0,
            locked_until = NULL
        WHERE id = $2
      `, [passwordHash, user.id]);

      credentialsLog.push({
        id: user.id,
        email: user.email,
        role: user.role,
        tempPassword,
      });
    }

    const credFilePath = path.join(process.cwd(), '.credentials-local.txt');
    const fileContent = [
      '========================================================================',
      'ROTATED CREDENTIALS FOR LIVE DATABASE ACCOUNTS',
      'Generated: ' + new Date().toISOString(),
      'Status: must_change_password = TRUE (Mandatory reset on first login)',
      '========================================================================\n',
      ...credentialsLog.map(c => `Account: ${c.email} (${c.role})\nUser ID: ${c.id}\nPassword: ${c.tempPassword}\n------------------------------------------------------------------------\n`)
    ].join('\n');

    fs.writeFileSync(credFilePath, fileContent, { mode: 0o600 });
    console.log('\n✓ Credentials provisioned and securely saved to .credentials-local.txt (permissions 0600).');
    console.log('NOTE: All users have must_change_password = TRUE.');

  } finally {
    client.release();
    await pool.end();
  }
}

migrateUserCredentials().catch((err) => {
  console.error('Fatal error migrating user credentials:', err);
  process.exit(1);
});
