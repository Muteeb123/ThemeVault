/**
 * DEVELOPMENT ONLY: drops every ThemeVault table, then re-runs migrations and seeds.
 * Refuses to run unless NODE_ENV=development AND DB_HOST is localhost/127.0.0.1/::1,
 * and requires the --yes flag. Never point this at a shared, staging or production database.
 * Usage: NODE_ENV=development npm run db:reset -- --yes
 */
import { execFileSync } from 'node:child_process';
import mysql from 'mysql2/promise';
import { dbConfig, loadEnv } from './lib/env.mjs';

loadEnv();
const config = dbConfig();
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);
if (process.env.NODE_ENV !== 'development' || !LOCAL_HOSTS.has(config.host)) {
  console.error('Refusing to reset: db:reset only runs with NODE_ENV=development against a local database (localhost).');
  process.exit(1);
}
if (!process.argv.includes('--yes')) {
  console.error(`This deletes ALL data in database "${config.database}" on ${config.host}. Re-run with --yes to confirm.`);
  process.exit(1);
}

const TABLES = ['ad_sessions', 'ad_settings', 'download_events', 'download_tokens', 'login_attempts', 'admin_sessions', 'admins', 'theme_files', 'theme_screenshots', 'theme_features', 'themes', 'categories', 'technologies', 'schema_migrations'];
const connection = await mysql.createConnection(config);
try {
  await connection.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const table of TABLES) await connection.query(`DROP TABLE IF EXISTS \`${table}\``);
  await connection.query('SET FOREIGN_KEY_CHECKS = 1');
  console.log('Dropped ThemeVault tables.');
} finally {
  await connection.end();
}
execFileSync(process.execPath, ['scripts/db-migrate.mjs'], { stdio: 'inherit' });
execFileSync(process.execPath, ['scripts/db-seed.mjs'], { stdio: 'inherit' });
