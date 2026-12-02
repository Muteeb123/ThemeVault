/** Loads .env.local then .env (if present) for CLI scripts, mirroring Next.js precedence. */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export const ROOT = resolve(import.meta.dirname, '..', '..');

export function loadEnv() {
  for (const file of ['.env.local', '.env']) {
    const path = resolve(ROOT, file);
    if (existsSync(path)) process.loadEnvFile(path); // does not override variables that are already set
  }
}

export function dbConfig() {
  const { DB_HOST, DB_PORT = '3306', DB_USER, DB_PASSWORD = '', DB_NAME } = process.env;
  const missing = ['DB_HOST', 'DB_USER', 'DB_NAME'].filter((key) => !process.env[key]);
  if (missing.length) {
    console.error(`Missing ${missing.join(', ')}. Copy .env.example to .env.local and fill in your MySQL details (see README › Phase 2 setup).`);
    process.exit(1);
  }
  return { host: DB_HOST, port: Number(DB_PORT), user: DB_USER, password: DB_PASSWORD, database: DB_NAME };
}
