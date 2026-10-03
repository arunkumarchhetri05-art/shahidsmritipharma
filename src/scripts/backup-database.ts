import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });
dotenv.config();

const execAsync = promisify(exec);

export interface BackupResult {
  filePath: string;
  fileName: string;
  sizeBytes: number;
  timestamp: string;
}

/**
 * Creates a complete database snapshot using pg_dump.
 * Emits clean drops and object creation without owner/privilege dependencies.
 */
export async function createBackup(customFileName?: string): Promise<BackupResult> {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    throw new Error('DATABASE_URL environment variable is not defined.');
  }

  // Use direct PostgreSQL endpoint without PgBouncer pooler for full DDL/session support
  const databaseUrl = rawUrl.replace('-pooler.', '.');

  const backupsDir = path.resolve(process.cwd(), 'backups');
  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = customFileName || `backup-${timestamp}.sql`;
  const filePath = path.join(backupsDir, fileName);

  console.log(`[BACKUP] Initiating database backup to: ${filePath}`);

  // Flags:
  // --clean: emit DROP commands before CREATE commands
  // --if-exists: add IF EXISTS to DROP commands
  // --no-owner: don't output commands to set ownership of objects
  // --no-acl: prevent dumping of access privileges (grant/revoke)
  // --inserts: dump data as INSERT commands rather than COPY (universal compatibility)
  const command = `pg_dump "${databaseUrl}" --clean --if-exists --no-owner --no-acl --inserts -f "${filePath}"`;

  try {
    await execAsync(command);
    const stats = fs.statSync(filePath);

    if (stats.size === 0) {
      throw new Error('Backup failed: Generated file is 0 bytes.');
    }

    console.log(`[BACKUP] Backup completed successfully!`);
    console.log(`[BACKUP] File: ${fileName} (${(stats.size / 1024).toFixed(2)} KB)`);

    return {
      filePath,
      fileName,
      sizeBytes: stats.size,
      timestamp,
    };
  } catch (error: any) {
    console.error(`[BACKUP] Backup failed:`, error.message);
    throw error;
  }
}

// Allow direct CLI execution
if (require.main === module || process.argv[1] === new URL(import.meta.url).pathname) {
  createBackup()
    .then((result) => {
      console.log(`Backup saved to ${result.filePath}`);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Backup CLI error:', err);
      process.exit(1);
    });
}
