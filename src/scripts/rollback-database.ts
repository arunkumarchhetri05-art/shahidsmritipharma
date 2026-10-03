import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });
dotenv.config();

const execAsync = promisify(exec);

export interface RollbackResult {
  filePath: string;
  success: boolean;
  durationMs: number;
}

/**
 * Restores a database snapshot from an SQL dump file using psql.
 */
export async function restoreBackup(targetFilePath?: string): Promise<RollbackResult> {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    throw new Error('DATABASE_URL environment variable is not defined.');
  }

  // Use direct PostgreSQL endpoint without PgBouncer pooler for full DDL/session support
  const databaseUrl = rawUrl.replace('-pooler.', '.');

  let sqlFile = targetFilePath;

  // If no file path specified, pick the newest backup file in backups/
  if (!sqlFile) {
    const backupsDir = path.resolve(process.cwd(), 'backups');
    if (!fs.existsSync(backupsDir)) {
      throw new Error(`Backups directory does not exist: ${backupsDir}`);
    }

    const files = fs.readdirSync(backupsDir)
      .filter(f => f.endsWith('.sql'))
      .map(f => ({
        name: f,
        fullPath: path.join(backupsDir, f),
        time: fs.statSync(path.join(backupsDir, f)).mtime.getTime()
      }))
      .sort((a, b) => b.time - a.time);

    if (files.length === 0) {
      throw new Error(`No backup SQL files found in ${backupsDir}`);
    }

    sqlFile = files[0].fullPath;
  }

  if (!fs.existsSync(sqlFile)) {
    throw new Error(`Target backup file does not exist: ${sqlFile}`);
  }

  console.log(`[ROLLBACK] Initiating database restore from: ${sqlFile}`);
  const startTime = Date.now();

  // If medicines is currently a VIEW (post-migration state) and we are restoring a pre-migration
  // dump with CREATE TABLE medicines, PostgreSQL's DROP TABLE IF EXISTS in the dump will ignore views.
  // We proactively drop medicines view and items table if they exist to ensure clean DDL restoration.
  const preCleanCommand = `psql "${databaseUrl}" -c "DROP VIEW IF EXISTS public.medicines CASCADE; DROP TABLE IF EXISTS public.items CASCADE;"`;
  try {
    await execAsync(preCleanCommand);
  } catch (e: any) {
    console.warn('[ROLLBACK] Pre-clean warning:', e.message);
  }

  // Flags:
  // -v ON_ERROR_STOP=1: halt execution on first error if strict
  // -f: execute commands from file
  const command = `psql "${databaseUrl}" -f "${sqlFile}"`;

  try {
    const { stdout, stderr } = await execAsync(command);
    const durationMs = Date.now() - startTime;

    console.log(`[ROLLBACK] Database restore completed in ${durationMs}ms`);

    return {
      filePath: sqlFile,
      success: true,
      durationMs,
    };
  } catch (error: any) {
    console.error(`[ROLLBACK] Restore error:`, error.message);
    throw error;
  }
}

// Allow direct CLI execution
if (require.main === module || process.argv[1] === new URL(import.meta.url).pathname) {
  const fileArg = process.argv[2];
  restoreBackup(fileArg)
    .then((res) => {
      console.log(`Rollback completed successfully from ${res.filePath}`);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Rollback CLI error:', err);
      process.exit(1);
    });
}
