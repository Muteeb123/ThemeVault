/**
 * Database core shared by the Next.js app (via src/lib/db.js) and the CLI scripts.
 *
 * DB_CLIENT selects the driver:
 *   - "mysql" (default): MySQL / MariaDB via mysql2 — DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME.
 *   - "postgres": PostgreSQL (e.g. Supabase) via pg — DATABASE_URL (use the Supabase pooler URL on Vercel).
 *
 * Application SQL is written once in the MySQL dialect with `?` placeholders. For Postgres it is
 * translated by `toPostgres()` below (placeholders, `SET ?` objects, bulk `VALUES ?`, UTC_TIMESTAMP,
 * DATE_ADD/DATE_SUB intervals, `<=>`, LIKE → ILIKE, insertId via RETURNING id). Queries that cannot be
 * translated mechanically branch on `dialect()` at the call site.
 *
 * This file has no Next.js-only imports so plain Node scripts can use it.
 */

export function dialectFromEnv(env = process.env) {
  const value = String(env.DB_CLIENT || 'mysql').trim().toLowerCase();
  if (['postgres', 'postgresql', 'pg', 'supabase'].includes(value)) return 'postgres';
  return 'mysql';
}

export function isConfigured(env = process.env) {
  if (dialectFromEnv(env) === 'postgres') return Boolean(env.DATABASE_URL);
  return ['DB_HOST', 'DB_USER', 'DB_NAME'].every((key) => Boolean(env[key]));
}

export function missingConfigMessage(env = process.env) {
  return dialectFromEnv(env) === 'postgres'
    ? 'Database is not configured. Set DATABASE_URL (DB_CLIENT=postgres; see docs/DEPLOY.md).'
    : 'Database is not configured. Set DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and DB_NAME (see README › Phase 2 setup).';
}

/* ------------------------------------------------------------------ */
/* MySQL                                                               */
/* ------------------------------------------------------------------ */

async function createMysql(env, { pool = true } = {}) {
  const { default: mysql } = await import('mysql2/promise');
  const config = {
    host: env.DB_HOST,
    port: Number(env.DB_PORT || 3306),
    user: env.DB_USER,
    password: env.DB_PASSWORD || '',
    database: env.DB_NAME,
    dateStrings: true,
    charset: 'utf8mb4',
    timezone: 'Z',
  };
  const target = pool
    ? mysql.createPool({ ...config, connectionLimit: Number(env.DB_POOL_SIZE || 10), waitForConnections: true })
    : await mysql.createConnection({ ...config, multipleStatements: true });

  return {
    dialect: 'mysql',
    async query(sql, params = []) {
      const [rows] = await target.query(sql, params);
      return rows;
    },
    async transaction(work) {
      const connection = pool ? await target.getConnection() : target;
      try {
        await connection.beginTransaction();
        const result = await work(connection);
        await connection.commit();
        return result;
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        if (pool) connection.release();
      }
    },
    /** Runs a multi-statement script (migrations). */
    async exec(sql) {
      await target.query(sql);
    },
    async close() {
      await target.end();
    },
  };
}

/* ------------------------------------------------------------------ */
/* PostgreSQL                                                          */
/* ------------------------------------------------------------------ */

const PG_NOW = "(now() AT TIME ZONE 'UTC')";
const NO_ID_TABLES = new Set(['schema_migrations']);

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date) && !Buffer.isBuffer(value);
}

const pad = (n, width = 2) => String(n).padStart(width, '0');
function utcString(date) {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}.${pad(date.getUTCMilliseconds(), 3)}`;
}

/** Converts a JS value the way mysql2 would before sending it (booleans → 1/0, Dates → UTC). */
function normalizeValue(value) {
  if (value === undefined) return null;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (value instanceof Date) return utcString(value);
  if (isPlainObject(value)) return JSON.stringify(value);
  return value;
}

const quoteIdent = (name) => `"${String(name).replace(/"/g, '""')}"`;

/** Rewrites MySQL-dialect SQL with `?` placeholders into Postgres SQL with $n placeholders. */
export function toPostgres(sql, params = []) {
  let text = String(sql);
  const values = [];
  const bind = (value) => {
    values.push(normalizeValue(value));
    return `$${values.length}`;
  };

  // INSERT INTO t SET ?  →  INSERT INTO t ("a", "b") VALUES ($1, $2)
  const insertSet = /^\s*INSERT\s+INTO\s+([\w.]+)\s+SET\s+\?\s*$/i.exec(text);
  if (insertSet && params.length === 1 && isPlainObject(params[0])) {
    const entries = Object.entries(params[0]);
    const columns = entries.map(([key]) => quoteIdent(key)).join(', ');
    const placeholders = entries.map(([, value]) => bind(value)).join(', ');
    text = `INSERT INTO ${insertSet[1]} (${columns}) VALUES (${placeholders})`;
    return finishInsert(text, values);
  }

  text = text
    .replace(/DATE_(ADD|SUB)\(\s*UTC_TIMESTAMP\(\d*\)\s*,\s*INTERVAL\s+(\?|\d+|[a-z_][\w.]*)\s+(MICROSECOND|SECOND|MINUTE|HOUR|DAY)\s*\)/gi, (_m, op, amount, unit) => {
      const n = amount === '?' ? '?::double precision' : amount;
      return `(${PG_NOW} ${op.toUpperCase() === 'ADD' ? '+' : '-'} (${n}) * INTERVAL '1 ${unit.toLowerCase()}')`;
    })
    .replace(/TIMESTAMPDIFF\(\s*MICROSECOND\s*,\s*([a-z_][\w.]*)\s*,\s*UTC_TIMESTAMP\(\d*\)\s*\)/gi, (_m, from) => `(EXTRACT(EPOCH FROM (${PG_NOW} - ${from})) * 1000000)`)
    .replace(/UTC_TIMESTAMP\(\d*\)/gi, PG_NOW)
    .replace(/<=>/g, 'IS NOT DISTINCT FROM')
    .replace(/\bAS\s+UNSIGNED\s*\)/gi, 'AS BIGINT)')
    .replace(/\bLIKE\b/g, 'ILIKE');

  if (/^\s*DELETE\b/i.test(text)) text = text.replace(/\s+LIMIT\s+\d+\s*$/i, '');

  // Placeholders (skipping quoted strings).
  let out = '';
  let index = 0;
  let quote = null;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quote) {
      out += char;
      if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === '"') {
      quote = char;
      out += char;
      continue;
    }
    if (char !== '?') {
      out += char;
      continue;
    }
    if (index >= params.length) throw new Error('Not enough query parameters.');
    const value = params[index];
    index += 1;
    if (isPlainObject(value)) {
      out += Object.entries(value).map(([key, v]) => `${quoteIdent(key)} = ${bind(v)}`).join(', ');
    } else if (Array.isArray(value)) {
      if (!value.length) out += 'NULL';
      else if (Array.isArray(value[0])) out += value.map((row) => `(${row.map(bind).join(', ')})`).join(', ');
      else out += value.map(bind).join(', ');
    } else {
      out += bind(value);
    }
  }
  return /^\s*INSERT\b/i.test(out) ? finishInsert(out, values) : { text: out, values };
}

function finishInsert(text, values) {
  const table = /^\s*INSERT\s+INTO\s+([\w.]+)/i.exec(text)?.[1]?.toLowerCase();
  if (!/\bRETURNING\b/i.test(text) && table && !NO_ID_TABLES.has(table)) text = `${text} RETURNING id`;
  return { text, values };
}

/** Shapes a pg result like mysql2 does: rows for reads, a result header for writes. */
function shapeResult(result) {
  if (result.command === 'SELECT' || (result.command !== 'INSERT' && result.command !== 'UPDATE' && result.command !== 'DELETE')) {
    return result.rows;
  }
  const header = { affectedRows: result.rowCount ?? 0, changedRows: result.rowCount ?? 0, insertId: undefined };
  if (result.command === 'INSERT' && result.rows?.length) header.insertId = result.rows[0].id;
  return header;
}

function pgSsl(env) {
  const mode = String(env.DATABASE_SSL || '').toLowerCase();
  const url = String(env.DATABASE_URL || '');
  if (mode === 'disable' || mode === 'false' || (!mode && /sslmode=disable/.test(url))) return false;
  if (!mode && /@(localhost|127\.0\.0\.1)[:/]/.test(url)) return false;
  if (mode === 'verify') return { rejectUnauthorized: true, ca: env.DATABASE_CA_CERT || undefined };
  // Supabase: encrypted, without CA pinning unless DATABASE_SSL=verify.
  return { rejectUnauthorized: false };
}

let pgTypesReady = false;
async function loadPg() {
  const { default: pg } = await import('pg');
  if (!pgTypesReady) {
    const { types } = pg;
    types.setTypeParser(20, (v) => (v == null ? v : Number(v))); // int8 (COUNT, BIGINT ids/sizes)
    types.setTypeParser(1700, (v) => (v == null ? v : Number(v))); // numeric (SUM)
    types.setTypeParser(1114, (v) => v); // timestamp → 'YYYY-MM-DD HH:MM:SS' like mysql2 dateStrings
    types.setTypeParser(1184, (v) => v); // timestamptz
    types.setTypeParser(1082, (v) => v); // date → 'YYYY-MM-DD'
    pgTypesReady = true;
  }
  return pg;
}

function stripSslParams(url) {
  // pg's own sslmode parsing would override our ssl object; we pass ssl explicitly.
  try {
    const parsed = new URL(url);
    ['sslmode', 'sslrootcert', 'sslcert', 'sslkey'].forEach((key) => parsed.searchParams.delete(key));
    return parsed.toString();
  } catch {
    return url;
  }
}

async function createPostgres(env, { pool = true } = {}) {
  const pg = await loadPg();
  const connectionString = stripSslParams(env.DATABASE_URL);
  const ssl = pgSsl(env);
  const target = pool
    ? new pg.Pool({
        connectionString,
        ssl,
        max: Number(env.DB_POOL_SIZE || 3), // small: serverless functions each hold their own pool
        idleTimeoutMillis: 10_000,
        connectionTimeoutMillis: 10_000,
        allowExitOnIdle: true,
      })
    : new pg.Client({ connectionString, ssl, connectionTimeoutMillis: 15_000 });
  if (!pool) await target.connect();
  if (pool) target.on('error', (error) => console.error(`[ThemeVault] Postgres pool error: ${error.message}`));

  const run = async (client, sql, params) => {
    const { text, values } = toPostgres(sql, params);
    return shapeResult(await client.query(text, values));
  };

  return {
    dialect: 'postgres',
    query: (sql, params = []) => run(target, sql, params),
    async transaction(work) {
      const client = pool ? await target.connect() : target;
      try {
        await client.query('BEGIN');
        // mysql2-compatible connection: query() resolves to [rows | header].
        const connection = { query: async (sql, params = []) => [await run(client, sql, params)] };
        const result = await work(connection);
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
      } finally {
        if (pool) client.release();
      }
    },
    /** Runs a multi-statement script with the simple query protocol (migrations). */
    async exec(sql) {
      await target.query(sql);
    },
    async close() {
      await target.end();
    },
  };
}

/** Creates a database handle. `pool: false` opens a single connection (CLI scripts). */
export async function createDb(env = process.env, options = {}) {
  if (!isConfigured(env)) throw new Error(missingConfigMessage(env));
  return dialectFromEnv(env) === 'postgres' ? createPostgres(env, options) : createMysql(env, options);
}
