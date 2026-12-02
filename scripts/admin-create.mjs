/**
 * Creates (or resets the password of) an admin account.
 * Prompts for email, name and password; the password is never echoed, logged or stored in plain text.
 * Usage: npm run admin:create
 * Non-interactive (CI/tests): pipe three lines — email, name, password — into stdin.
 */
import { createInterface } from 'node:readline';
import mysql from 'mysql2/promise';
import { dbConfig, loadEnv } from './lib/env.mjs';
import { PASSWORD_MIN_LENGTH, hashPassword } from '../src/lib/auth/password.mjs';

loadEnv();
const interactive = process.stdin.isTTY;

function createPrompt() {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: interactive });
  const lines = [];
  const waiting = [];
  rl.on('line', (line) => (waiting.length ? waiting.shift()(line) : lines.push(line)));
  const next = () => (lines.length ? Promise.resolve(lines.shift()) : new Promise((resolve) => waiting.push(resolve)));

  return {
    async ask(question) {
      if (interactive) process.stdout.write(question);
      return (await next()).trim();
    },
    async askHidden(question) {
      if (!interactive) return next();
      process.stdout.write(question);
      const original = rl._writeToOutput;
      rl._writeToOutput = () => {}; // mute echo while typing
      const answer = await next();
      rl._writeToOutput = original;
      process.stdout.write('\n');
      return answer;
    },
    close: () => rl.close(),
  };
}

const prompt = createPrompt();
let connection;
try {
  const email = (await prompt.ask('Admin email: ')).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Please enter a valid email address.');
  const name = (await prompt.ask('Display name: ')) || email.split('@')[0];
  const password = await prompt.askHidden(`Password (min ${PASSWORD_MIN_LENGTH} characters): `);
  if (password.length < PASSWORD_MIN_LENGTH) throw new Error(`Password must be at least ${PASSWORD_MIN_LENGTH} characters.`);
  if (interactive) {
    const confirm = await prompt.askHidden('Repeat password: ');
    if (confirm !== password) throw new Error('Passwords do not match.');
  }

  const passwordHash = await hashPassword(password);
  connection = await mysql.createConnection(dbConfig());
  const [existing] = await connection.query('SELECT id FROM admins WHERE email = ?', [email]);
  if (existing.length) {
    await connection.query('UPDATE admins SET name = ?, password_hash = ?, failed_attempts = 0, locked_until = NULL WHERE id = ?', [name, passwordHash, existing[0].id]);
    await connection.query('DELETE FROM admin_sessions WHERE admin_id = ?', [existing[0].id]);
    console.log(`Updated password for ${email} and signed out its sessions.`);
  } else {
    await connection.query('INSERT INTO admins (email, name, password_hash) VALUES (?, ?, ?)', [email, name, passwordHash]);
    console.log(`Admin ${email} created. Sign in at /admin/login.`);
  }
} catch (error) {
  console.error(`admin:create failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  prompt.close();
  await connection?.end();
}
