/**
 * Deletes download tokens that expired more than a day ago (default) — used and unused —
 * and ad sessions older than 8 days (the admin stats cover 7 days).
 * Safe to run any time (e.g. a daily cron/Task Scheduler job). Download counts are not affected.
 * Usage: npm run db:cleanup-tokens            (older than 24 hours)
 *        npm run db:cleanup-tokens -- --hours=6
 */
import mysql from 'mysql2/promise';
import { dbConfig, loadEnv } from './lib/env.mjs';

loadEnv();
const arg = process.argv.find((value) => value.startsWith('--hours='));
const hours = Math.max(0, Number.parseInt(arg?.split('=')[1] ?? '24', 10) || 0);
const connection = await mysql.createConnection(dbConfig());
try {
  const [result] = await connection.query('DELETE FROM download_tokens WHERE expires_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? HOUR)', [hours]);
  console.log(`Removed ${result.affectedRows} expired download token(s) older than ${hours} hour(s).`);
  try {
    const [ads] = await connection.query('DELETE FROM ad_sessions WHERE started_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 8 DAY)');
    console.log(`Removed ${ads.affectedRows} ad session(s) older than 8 days.`);
  } catch (error) {
    if (error.code !== 'ER_NO_SUCH_TABLE') throw error; // migration 003 not applied yet
  }
} catch (error) {
  console.error(`Cleanup failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await connection.end();
}
