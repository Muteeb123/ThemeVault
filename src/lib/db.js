import 'server-only';
import mysql from 'mysql2/promise';

/**
 * Pooled MySQL/MariaDB connection (server-only).
 * Configure with DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME (see .env.example).
 * The pool is cached on globalThis so dev hot reloads don't open new pools.
 */
const REQUIRED = ['DB_HOST', 'DB_USER', 'DB_NAME'];

export function isDbConfigured() {
  return REQUIRED.every((key) => Boolean(process.env[key]));
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super('Database is not configured. Set DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and DB_NAME (see README › Phase 2 setup).');
    this.name = 'DatabaseNotConfiguredError';
  }
}

export function getPool() {
  if (!isDbConfigured()) throw new DatabaseNotConfiguredError();
  globalThis.__themevaultPool ??= mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME,
    connectionLimit: Number(process.env.DB_POOL_SIZE || 10),
    waitForConnections: true,
    dateStrings: true,
    charset: 'utf8mb4',
    timezone: 'Z',
  });
  return globalThis.__themevaultPool;
}

/** Runs a parameterised query and returns the rows. */
export async function query(sql, params = []) {
  const [rows] = await getPool().query(sql, params);
  return rows;
}

/** Runs `work(connection)` inside a transaction. */
export async function transaction(work) {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/** MariaDB stores JSON as LONGTEXT, so values may arrive as strings. */
export function parseJson(value, fallback) {
  if (value == null) return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}
