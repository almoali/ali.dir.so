// Optional accounts, so progress can follow a person between devices. No passwords: a six-digit
// code is emailed. Stored: the email address, and the progress the person chose to sync.
import { createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { invalid, PublicError } from './errors.js';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (id uuid PRIMARY KEY, email text UNIQUE NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS login_codes (email text PRIMARY KEY, code_hash text NOT NULL, attempts int NOT NULL DEFAULT 0, sent_at timestamptz NOT NULL, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token_hash text PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS progress (user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());`;
const MINUTE = 60_000; const DAY = 86_400_000;
export const MAX_PROGRESS = 65536;
export const emailOk = (v) => typeof v === 'string' && v.length <= 200 && /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/.test(v);

/** db needs one method: query(sql, params) returning { rows }. */
export async function createAccounts({ db, mailer, secret, now = () => Date.now() }) {
  for (const s of SCHEMA.split(';')) if (s.trim()) await db.query(s);
  const hash = (kind, v) => createHmac('sha256', secret).update(`${kind}:${v}`).digest('hex');
  const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
  const at = (ms) => new Date(ms).toISOString();
  const wrong = () => new PublicError(400, 'invalid', 'That code is not right or has expired. Please ask for a new one.');

  return {
    async sendCode(raw) {
      if (!emailOk(raw)) throw invalid('Enter an email address, for example name@example.com.');
      const email = raw.trim().toLowerCase(); const t = now();
      await db.query('DELETE FROM login_codes WHERE expires_at < $1', [at(t)]); await db.query('DELETE FROM sessions WHERE expires_at < $1', [at(t)]);
      const { rows: [last] } = await db.query('SELECT sent_at FROM login_codes WHERE email = $1', [email]);
      if (last && t - new Date(last.sent_at).getTime() < MINUTE) return; // one a minute, and no hint that a code exists
      const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
      await db.query('INSERT INTO login_codes (email, code_hash, attempts, sent_at, expires_at) VALUES ($1,$2,0,$3,$4) ON CONFLICT (email) DO UPDATE SET code_hash = $2, attempts = 0, sent_at = $3, expires_at = $4', [email, hash('code', `${email}:${code}`), at(t), at(t + 10 * MINUTE)]);
      try { await mailer.send({ to: email, subject: `${code} is your A.D.S Islam code`, text: `Your sign-in code is ${code}\n\nIt works for ten minutes. If you did not ask for it, you can ignore this email.\n\nA.D.S Islam\nhttps://ali.dir.so` }); } catch (e) { await db.query('DELETE FROM login_codes WHERE email = $1', [email]); throw e; }
    },
    async signIn(raw, code) {
      if (!emailOk(raw) || !/^\d{6}$/.test(code ?? '')) throw wrong();
      const email = raw.trim().toLowerCase();
      // Counting the attempt first means parallel guesses cannot get past the limit.
      const { rows: [row] } = await db.query('UPDATE login_codes SET attempts = attempts + 1 WHERE email = $1 AND expires_at > $2 AND attempts < 5 RETURNING code_hash', [email, at(now())]);
      if (!row || !same(row.code_hash, hash('code', `${email}:${code}`))) throw wrong();
      await db.query('DELETE FROM login_codes WHERE email = $1', [email]);
      const { rows: [user] } = await db.query('INSERT INTO users (id, email) VALUES ($1,$2) ON CONFLICT (email) DO UPDATE SET email = $2 RETURNING id', [randomUUID(), email]);
      const token = randomBytes(32).toString('base64url');
      await db.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1,$2,$3)', [hash('session', token), user.id, at(now() + 90 * DAY)]);
      return token;
    },
    async userFor(token) {
      if (!token) return null;
      const { rows: [r] } = await db.query('SELECT user_id FROM sessions WHERE token_hash = $1 AND expires_at > $2', [hash('session', token), at(now())]);
      return r?.user_id ?? null;
    },
    async signOut(token) { await db.query('DELETE FROM sessions WHERE token_hash = $1', [hash('session', token)]); },
    async progress(user) { const { rows: [r] } = await db.query('SELECT data FROM progress WHERE user_id = $1', [user]); return r?.data ?? {}; },
    async saveProgress(user, data) {
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw invalid('That progress could not be read.');
      const json = JSON.stringify(data); if (Buffer.byteLength(json) > MAX_PROGRESS) throw invalid('That is more progress than an account can hold.');
      await db.query('INSERT INTO progress (user_id, data, updated_at) VALUES ($1,$2,$3) ON CONFLICT (user_id) DO UPDATE SET data = $2, updated_at = $3', [user, json, at(now())]);
    },
    async remove(user) { await db.query('DELETE FROM users WHERE id = $1', [user]); },
  };
}
