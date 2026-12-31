// Optional accounts, so progress can follow a person between devices.
// The email address is always proved with a six-digit code. A password is a convenience on top of
// that, never a replacement: creating an account and resetting a password both need the code.
// Stored: the email address, a password hash if one was chosen, and the progress the person syncs.
import { createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { invalid, PublicError } from './errors.js';
import { checkNew, hashPassword, verifyPassword } from './passwords.js';
import { PLANS, planNow } from './plans.js';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (id uuid PRIMARY KEY, email text UNIQUE NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS login_codes (email text PRIMARY KEY, code_hash text NOT NULL, attempts int NOT NULL DEFAULT 0, sent_at timestamptz NOT NULL, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token_hash text PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS progress (user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'member';
ALTER TABLE users ADD COLUMN IF NOT EXISTS seen_on date;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS method text NOT NULL DEFAULT 'old';
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS started_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE progress ADD COLUMN IF NOT EXISTS rev text NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS password_tries (email text PRIMARY KEY, fails int NOT NULL, until timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS entitlements (user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, plan text NOT NULL, source text NOT NULL, expires_at timestamptz);
CREATE TABLE IF NOT EXISTS settings (key text PRIMARY KEY, value jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS audit (id uuid PRIMARY KEY, at timestamptz NOT NULL, actor text NOT NULL, action text NOT NULL, detail text NOT NULL DEFAULT '')`;
const MINUTE = 60_000; const HOUR = 60 * MINUTE; const DAY = 24 * HOUR;
export const MAX_PROGRESS = 262144;
export const ROLES = ['member', 'support', 'editor', 'admin'];
export const emailOk = (v) => typeof v === 'string' && v.length <= 200 && /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/.test(v);

/** db needs one method: query(sql, params) returning { rows }. `admins` are addresses from the server's settings. */
export async function createAccounts({ db, mailer, secret, admins = [], now = () => Date.now() }) {
  for (const s of SCHEMA.split(';')) if (s.trim()) await db.query(s);
  const hash = (kind, v) => createHmac('sha256', secret).update(`${kind}:${v}`).digest('hex');
  const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
  const at = (ms) => new Date(ms).toISOString(); const day = () => at(now()).slice(0, 10);
  const wrong = () => new PublicError(400, 'invalid', 'That code is not right or has expired. Please ask for a new one.');
  const refused = () => new PublicError(400, 'invalid', 'That email address or password is not right. You can also sign in with a code.');
  const roleOf = (u) => (admins.includes(u.email) ? 'admin' : ROLES.includes(u.role) ? u.role : 'member');
  const one = async (sql, p) => (await db.query(sql, p)).rows[0];

  async function begin(user, method) {
    const token = randomBytes(32).toString('base64url');
    await db.query('INSERT INTO sessions (token_hash, user_id, expires_at, method, started_at) VALUES ($1,$2,$3,$4,$5)', [hash('session', token), user, at(now() + 90 * DAY), method, at(now())]);
    return token;
  }
  /** Uses up a code. Counting the attempt first means parallel guesses cannot get past the limit. */
  async function useCode(raw, code) {
    if (!emailOk(raw) || !/^\d{6}$/.test(code ?? '')) throw wrong();
    const email = raw.trim().toLowerCase();
    const row = await one('UPDATE login_codes SET attempts = attempts + 1 WHERE email = $1 AND expires_at > $2 AND attempts < 5 RETURNING code_hash', [email, at(now())]);
    if (!row || !same(row.code_hash, hash('code', `${email}:${code}`))) throw wrong();
    await db.query('DELETE FROM login_codes WHERE email = $1', [email]);
    return email;
  }

  return {
    db,
    async sendCode(raw) {
      if (!emailOk(raw)) throw invalid('Enter an email address, for example name@example.com.');
      const email = raw.trim().toLowerCase(); const t = now();
      await db.query('DELETE FROM login_codes WHERE expires_at < $1', [at(t)]); await db.query('DELETE FROM sessions WHERE expires_at < $1', [at(t)]); await db.query('DELETE FROM password_tries WHERE until < $1', [at(t)]);
      const last = await one('SELECT sent_at FROM login_codes WHERE email = $1', [email]);
      if (last && t - new Date(last.sent_at).getTime() < MINUTE) return; // one a minute, and no hint that a code exists
      const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
      await db.query('INSERT INTO login_codes (email, code_hash, attempts, sent_at, expires_at) VALUES ($1,$2,0,$3,$4) ON CONFLICT (email) DO UPDATE SET code_hash = $2, attempts = 0, sent_at = $3, expires_at = $4', [email, hash('code', `${email}:${code}`), at(t), at(t + 10 * MINUTE)]);
      try { await mailer.send({ to: email, subject: `${code} is your A.D.S Islam code`, text: `Your code is ${code}\n\nIt works for ten minutes. Never share it: we will not ask you for it. If you did not ask for it, you can ignore this email.\n\nA.D.S Islam\nhttps://ali.dir.so` }); } catch (e) { await db.query('DELETE FROM login_codes WHERE email = $1', [email]); throw e; }
    },
    /**
     * Signs in with an emailed code. With `create` it also opens an account. With `password` it sets
     * that password, and signs out every other device, because this is also how a password is reset.
     */
    async signIn(raw, code, { password, create = true } = {}) {
      if (password !== undefined) checkNew(password, String(raw).trim().toLowerCase());
      const email = await useCode(raw, code); let user = await one('SELECT id, password_hash FROM users WHERE email = $1', [email]); let made = false;
      if (!user) {
        if (!create) throw new PublicError(404, 'no_account', 'There is no account with this address yet. You can create one.');
        user = await one('INSERT INTO users (id, email, created_at) VALUES ($1,$2,$3) ON CONFLICT (email) DO UPDATE SET email = $2 RETURNING id, password_hash', [randomUUID(), email, at(now())]); made = true;
      }
      if (password !== undefined) {
        await db.query('UPDATE users SET password_hash = $2 WHERE id = $1', [user.id, await hashPassword(password)]); await db.query('DELETE FROM sessions WHERE user_id = $1', [user.id]); await db.query('DELETE FROM password_tries WHERE email = $1', [email]);
        if (!made) mailer.send({ to: email, subject: 'Your A.D.S Islam password was changed', text: 'The password of your account was just changed, and other devices were signed out.\n\nIf this was not you, choose “Forgot your password?” on https://ali.dir.so/account to take your account back.\n\nA.D.S Islam' }).catch(() => {});
      }
      return { token: await begin(user.id, 'code'), made };
    },
    async signInWithPassword(raw, password) {
      if (!emailOk(raw) || typeof password !== 'string' || !password) throw refused();
      const email = raw.trim().toLowerCase(); const t = now();
      const tries = await one('INSERT INTO password_tries (email, fails, until) VALUES ($1,1,$2) ON CONFLICT (email) DO UPDATE SET fails = CASE WHEN password_tries.until < $3 THEN 1 ELSE password_tries.fails + 1 END, until = $2 RETURNING fails', [email, at(t + 15 * MINUTE), at(t)]);
      if (tries.fails > 8) throw new PublicError(429, 'use_code', 'There were too many attempts with a password. Please sign in with an emailed code.');
      const user = await one('SELECT id, password_hash FROM users WHERE email = $1', [email]);
      if (!(await verifyPassword(password, user?.password_hash))) throw refused();
      await db.query('DELETE FROM password_tries WHERE email = $1', [email]);
      return begin(user.id, 'password');
    },
    /** Who a token belongs to. The last visit is kept by day, not by the minute. */
    async session(token) {
      if (!token) return null;
      const r = await one('SELECT s.user_id AS id, s.method, s.started_at, u.email, u.role, u.created_at, u.seen_on::text AS seen_on, u.password_hash IS NOT NULL AS has_password, e.plan, e.expires_at FROM sessions s JOIN users u ON u.id = s.user_id LEFT JOIN entitlements e ON e.user_id = u.id WHERE s.token_hash = $1 AND s.expires_at > $2', [hash('session', token), at(now())]);
      if (!r) return null; if (r.seen_on !== day()) await db.query('UPDATE users SET seen_on = $2 WHERE id = $1', [r.id, day()]);
      return { id: r.id, email: r.email, role: roleOf(r), created: new Date(r.created_at).toISOString(), hasPassword: r.has_password, plan: planNow(r, now()), method: r.method, started: new Date(r.started_at).getTime() };
    },
    async userFor(token) { return (await this.session(token))?.id ?? null; },
    async signOut(token) { await db.query('DELETE FROM sessions WHERE token_hash = $1', [hash('session', token)]); },
    async signOutOthers(user, token) { await db.query('DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2', [user, hash('session', token)]); },
    async devices(user) { return Number((await one('SELECT count(*) AS n FROM sessions WHERE user_id = $1 AND expires_at > $2', [user, at(now())])).n); },
    async progress(user) { return (await this.synced(user)).data; },
    /** `rev` changes with every save, so a device can tell whether another one wrote in the meantime. */
    async synced(user) { const r = await one('SELECT data, rev FROM progress WHERE user_id = $1', [user]); return { data: r?.data ?? {}, rev: r?.rev ?? '' }; },
    async saveProgress(user, data, base) {
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw invalid('That progress could not be read.');
      const json = JSON.stringify(data); if (Buffer.byteLength(json) > MAX_PROGRESS) throw invalid('That is more progress than an account can hold.');
      const rev = randomBytes(9).toString('base64url');
      const saved = await one(`INSERT INTO progress (user_id, data, updated_at, rev) VALUES ($1,$2,$3,$4) ON CONFLICT (user_id) DO UPDATE SET data = $2, updated_at = $3, rev = $4 ${base === undefined ? '' : 'WHERE progress.rev = $5'} RETURNING rev`, [user, json, at(now()), rev, ...(base === undefined ? [] : [String(base)])]);
      if (!saved) throw new PublicError(409, 'changed', 'Another device saved something in the meantime.');
      return rev;
    },
    /** Everything the server holds about someone. The password hash is not included, only that there is one. */
    async everything(user) {
      const u = await one('SELECT email, created_at, seen_on::text AS seen_on, role, password_hash IS NOT NULL AS has_password FROM users WHERE id = $1', [user]); const { rows } = await db.query('SELECT method, started_at, expires_at FROM sessions WHERE user_id = $1', [user]); const e = await one('SELECT plan, source, expires_at FROM entitlements WHERE user_id = $1', [user]);
      return { account: { email: u.email, created: u.created_at, lastVisitDay: u.seen_on, role: roleOf(u), hasPassword: u.has_password }, membership: e ?? { plan: 'free' }, devices: rows, progress: await this.progress(user) };
    },
    async remove(user) { await db.query('DELETE FROM users WHERE id = $1', [user]); },

    // ---- For administrators. None of these can reach anyone's progress.
    async counts() {
      const r = await one('SELECT count(*) AS total, count(*) FILTER (WHERE created_at > $1) AS week, count(*) FILTER (WHERE created_at > $2) AS month, count(*) FILTER (WHERE seen_on >= $3) AS active FROM users', [at(now() - 7 * DAY), at(now() - 30 * DAY), at(now() - 30 * DAY).slice(0, 10)]);
      return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Number(v)]));
    },
    async members({ q = '', page = 1 } = {}) {
      const like = `%${String(q).slice(0, 100).toLowerCase().replace(/[\\%_]/g, '\\$&')}%`; const size = 25; const n = Math.min(4000, Math.max(1, Math.floor(Number(page)) || 1));
      const { rows } = await db.query('SELECT u.id, u.email, u.role, u.created_at, u.seen_on::text AS seen_on, e.plan, e.expires_at FROM users u LEFT JOIN entitlements e ON e.user_id = u.id WHERE u.email LIKE $1 ORDER BY u.created_at DESC, u.id LIMIT $2 OFFSET $3', [like, size + 1, (n - 1) * size]);
      return { more: rows.length > size, rows: rows.slice(0, size).map((r) => ({ id: r.id, email: r.email, role: roleOf(r), fixed: admins.includes(r.email), created: new Date(r.created_at).toISOString().slice(0, 10), seen: r.seen_on, plan: planNow(r, now()) })) };
    },
    async setRole(id, role) {
      if (!ROLES.includes(role)) throw invalid('That is not a role.'); const u = await one('SELECT email FROM users WHERE id = $1', [id]); if (!u) throw invalid('That member was not found.');
      if (admins.includes(u.email)) throw invalid('This administrator is set in the server’s settings and can only be changed there.');
      await db.query('UPDATE users SET role = $2 WHERE id = $1', [id, role]);
      await db.query('DELETE FROM sessions WHERE user_id = $1', [id]); // the new role starts with a new sign-in
    },
    async grant(id, plan, days) {
      if (!PLANS.includes(plan)) throw invalid('That is not a plan.'); const u = await one('SELECT email FROM users WHERE id = $1', [id]); if (!u) throw invalid('That member was not found.');
      if (plan === 'free') await db.query('DELETE FROM entitlements WHERE user_id = $1', [id]); else await db.query('INSERT INTO entitlements (user_id, plan, source, expires_at) VALUES ($1,$2,$3,$4) ON CONFLICT (user_id) DO UPDATE SET plan = $2, source = $3, expires_at = $4', [id, plan, 'granted', at(now() + Math.min(366, Math.max(1, Math.floor(Number(days)) || 30)) * DAY)]);
    },
    async settings() { return Object.fromEntries((await db.query('SELECT key, value FROM settings', [])).rows.map((r) => [r.key, r.value])); },
    async set(key, value) { await db.query('INSERT INTO settings (key, value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value = $2', [key, JSON.stringify(value)]); },
    /** Members appear by id only, so that nothing personal is left here after an account is deleted. */
    async record(actor, action, detail = '') { await db.query('DELETE FROM audit WHERE at < $1', [at(now() - 365 * DAY)]); await db.query('INSERT INTO audit (id, at, actor, action, detail) VALUES ($1,$2,$3,$4,$5)', [randomUUID(), at(now()), actor, action, detail]); },
    async audit() { return (await db.query('SELECT at, actor, action, detail FROM audit ORDER BY at DESC LIMIT 100', [])).rows; },
  };
}
