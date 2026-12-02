/**
 * Applies pending SQL migrations from db/migrations in filename order.
 * Applied versions are recorded in `schema_migrations`; each file runs once.
 * Usage: npm run db:migrate            (apply pending)
 *        npm run db:migrate -- --status (list applied / pending)
 */
import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import mysql from 'mysql2/promise';
import { ROOT, dbConfig, loadEnv } from './lib/env.mjs';

loadEnv();
const dir = resolve(ROOT, 'db', 'migrations');
const statusOnly = process.argv.includes('--status');

const connection = await mysql.createConnection({ ...dbConfig(), multipleStatements: true });
try {
  await connection.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(190) NOT NULL PRIMARY KEY,
    applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  const [rows] = await connection.query('SELECT version FROM schema_migrations');
  const applied = new Set(rows.map((row) => row.version));
  const files = (await readdir(dir)).filter((name) => /^\d{3,}_[\w-]+\.sql$/.test(name)).sort();
  const pending = files.filter((name) => !applied.has(name));

  if (statusOnly) {
    files.forEach((name) => console.log(`${applied.has(name) ? 'applied ' : 'pending '} ${name}`));
  } else if (!pending.length) {
    console.log('Database is up to date.');
  } else {
    for (const name of pending) {
      const sql = await readFile(resolve(dir, name), 'utf8');
      process.stdout.write(`Applying ${name} … `);
      // MySQL DDL auto-commits, so a failed file stops here and is NOT recorded; fix it and re-run.
      await connection.query(sql);
      await connection.query('INSERT INTO schema_migrations (version) VALUES (?)', [name]);
      console.log('done');
    }
  }
} catch (error) {
  console.error(`\nMigration failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await connection.end();
}
