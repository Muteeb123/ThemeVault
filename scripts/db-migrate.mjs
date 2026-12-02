/**
 * Applies pending SQL migrations in filename order and records them in `schema_migrations`.
 *   DB_CLIENT=mysql (default) → db/migrations       (MySQL / MariaDB)
 *   DB_CLIENT=postgres        → db/migrations-pg    (PostgreSQL / Supabase; each file runs in a transaction)
 * Each file runs once; re-running is safe. Never drops or resets anything.
 * Usage: npm run db:migrate            (apply pending)
 *        npm run db:migrate -- --status (list applied / pending)
 */
import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { ROOT, loadEnv, openDb } from './lib/env.mjs';

loadEnv();
const statusOnly = process.argv.includes('--status');
const db = await openDb();
const pg = db.dialect === 'postgres';
const dir = resolve(ROOT, 'db', pg ? 'migrations-pg' : 'migrations');

try {
  await db.exec(
    pg
      ? `CREATE TABLE IF NOT EXISTS schema_migrations (
           version VARCHAR(190) NOT NULL PRIMARY KEY,
           applied_at TIMESTAMP(0) NOT NULL DEFAULT (now() AT TIME ZONE 'UTC'))`
      : `CREATE TABLE IF NOT EXISTS schema_migrations (
           version VARCHAR(190) NOT NULL PRIMARY KEY,
           applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
         ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  );
  if (pg) await db.query('SELECT pg_advisory_lock(?)', [7305000]); // one migrator at a time
  const rows = await db.query('SELECT version FROM schema_migrations');
  const applied = new Set(rows.map((row) => row.version));
  const files = (await readdir(dir)).filter((name) => /^\d{3,}_[\w-]+\.sql$/.test(name)).sort();
  const pending = files.filter((name) => !applied.has(name));

  console.log(`Driver: ${db.dialect} (${pg ? 'db/migrations-pg' : 'db/migrations'})`);
  if (statusOnly) {
    files.forEach((name) => console.log(`${applied.has(name) ? 'applied ' : 'pending '} ${name}`));
  } else if (!pending.length) {
    console.log('Database is up to date.');
  } else {
    for (const name of pending) {
      const sql = await readFile(resolve(dir, name), 'utf8');
      process.stdout.write(`Applying ${name} … `);
      if (pg) {
        // Postgres DDL is transactional: a failed file leaves nothing behind and is not recorded.
        await db.exec('BEGIN');
        try {
          await db.exec(sql);
          await db.query('INSERT INTO schema_migrations (version) VALUES (?)', [name]);
          await db.exec('COMMIT');
        } catch (error) {
          await db.exec('ROLLBACK').catch(() => {});
          throw error;
        }
      } else {
        // MySQL DDL auto-commits, so a failed file stops here and is NOT recorded; fix it and re-run.
        await db.exec(sql);
        await db.query('INSERT INTO schema_migrations (version) VALUES (?)', [name]);
      }
      console.log('done');
    }
  }
} catch (error) {
  console.error(`\nMigration failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await db.close();
}
