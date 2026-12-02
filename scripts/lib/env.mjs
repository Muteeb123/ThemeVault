/** Loads .env.local then .env (if present) for CLI scripts, mirroring Next.js precedence. */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createDb, dialectFromEnv, isConfigured, missingConfigMessage } from '../../src/lib/db/core.mjs';

export const ROOT = resolve(import.meta.dirname, '..', '..');

export function loadEnv() {
  for (const file of ['.env.local', '.env']) {
    const path = resolve(ROOT, file);
    if (existsSync(path)) process.loadEnvFile(path); // does not override variables that are already set
  }
}

/** MySQL connection settings for local-only tools (import, demo removal, media optimisation, reset). */
export function dbConfig() {
  if (dialectFromEnv(process.env) === 'postgres') {
    console.error('This script works with the local MySQL database and disk storage only (DB_CLIENT=mysql). It is disabled for DB_CLIENT=postgres.');
    process.exit(1);
  }
  const { DB_HOST, DB_PORT = '3306', DB_USER, DB_PASSWORD = '', DB_NAME } = process.env;
  const missing = ['DB_HOST', 'DB_USER', 'DB_NAME'].filter((key) => !process.env[key]);
  if (missing.length) {
    console.error(`Missing ${missing.join(', ')}. Copy .env.example to .env.local and fill in your MySQL details (see README › Phase 2 setup).`);
    process.exit(1);
  }
  return { host: DB_HOST, port: Number(DB_PORT), user: DB_USER, password: DB_PASSWORD, database: DB_NAME };
}

/** Opens a single DB connection for CLI scripts using DB_CLIENT (mysql | postgres). Exits with a hint if not configured. */
export async function openDb() {
  if (!isConfigured(process.env)) {
    console.error(`${missingConfigMessage(process.env)} Copy .env.example to .env.local and fill it in.`);
    process.exit(1);
  }
  return createDb(process.env, { pool: false });
}
