import 'server-only';
import { createDb, dialectFromEnv, isConfigured, missingConfigMessage } from './db/core.mjs';

/**
 * Pooled database access (server-only). DB_CLIENT=mysql (default, XAMPP/MariaDB) or
 * DB_CLIENT=postgres (Supabase, DATABASE_URL). See src/lib/db/core.mjs and docs/DEPLOY.md.
 * The pool is cached on globalThis so dev hot reloads and warm serverless invocations reuse it.
 */
export function isDbConfigured() {
  return isConfigured(process.env);
}

/** "mysql" | "postgres" — for the few queries that need dialect-specific SQL. */
export function dialect() {
  return dialectFromEnv(process.env);
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(missingConfigMessage(process.env));
    this.name = 'DatabaseNotConfiguredError';
  }
}

function getDb() {
  if (!isDbConfigured()) throw new DatabaseNotConfiguredError();
  globalThis.__themevaultDb ??= createDb(process.env).catch((error) => {
    globalThis.__themevaultDb = undefined;
    throw error;
  });
  return globalThis.__themevaultDb;
}

/** Runs a parameterised query and returns the rows (or a result header for writes). */
export async function query(sql, params = []) {
  return (await getDb()).query(sql, params);
}

/** Runs `work(connection)` inside a transaction; `connection.query()` resolves to `[rows]`. */
export async function transaction(work) {
  return (await getDb()).transaction(work);
}

/** JSON may arrive as a string (MariaDB LONGTEXT) or already parsed (Postgres json). */
export function parseJson(value, fallback) {
  if (value == null) return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}
