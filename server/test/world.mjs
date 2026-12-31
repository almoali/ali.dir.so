// One server with accounts, for the tests of accounts and payments. The database is a Postgres engine inside
// the test. With TEST_DATABASE_URL it is a real server instead, and each run uses a database of its own there.
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { start } from './helpers.mjs';
import { createAccounts } from '../src/accounts.js';
import { createUsage } from '../src/usage.js';

export const SITE = { origin: 'https://ali.dir.so' };
async function database() {
  if (!process.env.TEST_DATABASE_URL) return new PGlite();
  const { default: pg } = await import('pg'); const url = new URL(process.env.TEST_DATABASE_URL); const name = `test_${randomUUID().replaceAll('-', '')}`; const first = new pg.Client({ connectionString: url.href }); await first.connect(); await first.query(`CREATE DATABASE ${name}`);
  url.pathname = `/${name}`; const pool = new pg.Pool({ connectionString: url.href, max: 5 }); return { query: (...a) => pool.query(...a), connect: () => pool.connect(), async close() { await pool.end(); await first.query(`DROP DATABASE ${name}`); await first.end(); } };
}
export async function world({ env = {}, guide, payments, extra, port } = {}) {
  const db = await database(); const sent = []; const mailer = { sent, async send(m) { if (mailer.broken) throw new Error('mail is down'); sent.push(m); return true; } }; const time = { now: Date.now() }; const now = () => time.now;
  const accounts = await createAccounts({ db, mailer, secret: 's'.repeat(40), admins: ['chief@example.com'], contact: 'help@example.com', now }); const usage = await createUsage({ db, now });
  const server = await start({ accounts, mailer, usage, guide, payments: typeof payments === 'function' ? payments(now) : payments, env: { RENDER: '1', ...env }, extra, port });
  let from = 0; const call = (m, p, b, h) => server.call(m, p, b, { 'cf-connecting-ip': `10.2.${from >> 8}.${from++ & 255}`, ...h }); // every call from another address
  const code = (to) => /(\d{6})/.exec(sent.filter((m) => !to || m.to === to).at(-1).text)[1];
  const sign = (token) => ({ ...SITE, authorization: `Bearer ${token}` });
  async function enter(email, more = {}) {
    time.now += 61_000; await accounts.sendCode(email); const r = await call('POST', '/api/account/session', { email, code: code(email), create: true, adult: true, terms: true, ...more }, SITE); if (r.status !== 200) throw new Error(r.json?.error?.message);
    const h = sign(r.json.token); const id = (await db.query('SELECT id FROM users WHERE email = $1', [email])).rows[0].id; return { h, id, email, token: r.json.token, call: (m, p, b) => call(m, p, b, h) };
  }
  const settled = () => new Promise((ok) => { setTimeout(ok, 40); });
  return { db, sent, mailer, time, now, accounts, usage, server, app: server.app, call, code, sign, enter, settled, async stop() { await server.close(); await db.close(); } };
}
