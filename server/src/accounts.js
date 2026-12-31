// Optional accounts, so progress can follow a person between devices.
// The email address is always proved with a six-digit code. A password is a convenience on top of
// that, never a replacement: creating an account and resetting a password both need the code.
// Google and Apple are two more ways in, connected to the same account (see oidc.js).
// Stored: the name and email address, a password hash if one was chosen, and the progress the person
// syncs, which is encrypted (see seal.js).
import { createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { migrate, tx } from './db.js';
import { letter } from './emails.js';
import { invalid, PublicError } from './errors.js';
import { createMembership } from './membership.js';
import { checkNew, hashPassword, verifyPassword } from './passwords.js';
import { PLANS } from './plans.js';
import { createSeal } from './seal.js';

const MINUTE = 60_000; const HOUR = 60 * MINUTE; const DAY = 24 * HOUR;
export const MAX_PROGRESS = 786432; const MAILS_A_DAY = 10;
export const ROLES = ['member', 'support', 'editor', 'membership', 'admin'];
export const emailOk = (v) => typeof v === 'string' && v.length <= 200 && /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/.test(v);

export const cleanName = (v) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
/** a***@example.com, for a notice that may be read by the wrong person. */
const mask = (email) => email.replace(/^(.)[^@]*/, '$1***');
/** "Safari, iPhone": enough to recognise a device in the list, and nothing more. */
export function deviceName(ua = '') {
  const app = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : '';
  const on = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /Linux|CrOS/.test(ua) ? 'Linux' : '';
  return [app, on].filter(Boolean).join(', ');
}

/** db needs query(sql, params) returning { rows }, and transactions. `admins` are addresses from the server's settings. */
export async function createAccounts({ db, mailer, secret, dataKeys = [], admins = [], site = 'https://ali.dir.so', contact, now = () => Date.now() }) {
  await migrate(db);
  const sealed = createSeal(dataKeys.length ? dataKeys : [secret]); const membership = createMembership({ db, now });
  const hash = (kind, v) => createHmac('sha256', secret).update(`${kind}:${v}`).digest('hex');
  const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
  const at = (ms) => new Date(ms).toISOString(); const day = () => at(now()).slice(0, 10);
  const wrong = () => new PublicError(400, 'invalid', 'That code is not right or has expired. Please ask for a new one.');
  const refused = () => new PublicError(400, 'invalid', 'That email address or password is not right. You can also sign in with a code.');
  const roleOf = (u) => (admins.includes(u.email) ? 'admin' : ROLES.includes(u.role) ? u.role : 'member');
  const one = async (sql, p) => (await db.query(sql, p)).rows[0];
  const page = (lang, path) => `${site}${lang === 'ar' ? '/ar' : ''}${path}`;
  const post = (to, kind, lang, values) => mailer.send({ to, ...letter(kind, lang, values), ...(contact ? { replyTo: contact } : {}) });
  const notify = (...a) => post(...a).catch(() => {}); // a notice that cannot be sent must not undo what it is about

  async function begin(user, method, device = '') {
    const token = randomBytes(32).toString('base64url');
    await db.query('INSERT INTO sessions (token_hash, user_id, expires_at, method, started_at, label, seen_on) VALUES ($1,$2,$3,$4,$5,$6,$7)', [hash('session', token), user, at(now() + 90 * DAY), method, at(now()), device.slice(0, 60), day()]);
    return token;
  }
  /** Counts an email to an address, and says whether one more may be sent today. The address itself is not kept. */
  async function mayMail(email) {
    await db.query('DELETE FROM mail_counts WHERE day < $1', [day()]);
    return (await one('INSERT INTO mail_counts (day, address, n) VALUES ($1,$2,1) ON CONFLICT (day, address) DO UPDATE SET n = mail_counts.n + 1 RETURNING n', [day(), hash('mail', email)])).n <= MAILS_A_DAY;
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
    membership, sealed, now,
    /** The same scrambled form every time, for recognising something without keeping it. */
    scramble: hash,
    /** `why` is in, create or reset. The answer is always the same, so it never says whether an account exists. */
    async sendCode(raw, { why = 'in', lang = 'en' } = {}) {
      if (!emailOk(raw)) throw invalid('Enter an email address, for example name@example.com.');
      const email = raw.trim().toLowerCase(); const t = now();
      for (const table of ['login_codes', 'sessions', 'email_links', 'email_changes']) await db.query(`DELETE FROM ${table} WHERE expires_at < $1`, [at(t)]);
      await db.query('DELETE FROM password_tries WHERE until < $1', [at(t)]);
      const last = await one('SELECT sent_at FROM login_codes WHERE email = $1', [email]);
      if (last && t - new Date(last.sent_at).getTime() < MINUTE) return; // one a minute, and no hint that a code exists
      if (!(await mayMail(email))) return;
      const exists = !!(await one('SELECT 1 FROM users WHERE email = $1', [email]));
      const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
      await db.query('INSERT INTO login_codes (email, code_hash, attempts, sent_at, expires_at) VALUES ($1,$2,0,$3,$4) ON CONFLICT (email) DO UPDATE SET code_hash = $2, attempts = 0, sent_at = $3, expires_at = $4', [email, hash('code', `${email}:${code}`), at(t), at(t + 10 * MINUTE)]);
      try {
        if (why === 'reset' && !exists) { await post(email, 'noAccount', lang, { link: page(lang, '/register') }); return; }
        if (why === 'reset') {
          const token = randomBytes(32).toString('base64url'); await db.query('DELETE FROM email_links WHERE email = $1', [email]); await db.query('INSERT INTO email_links (token_hash, email, expires_at) VALUES ($1,$2,$3)', [hash('link', token), email, at(t + 30 * MINUTE)]);
          await post(email, 'reset', lang, { code, link: page(lang, `/sign-in#reset=${token}`) });
        } else await post(email, 'code', lang, { code, exists: why === 'create' && exists });
      } catch (e) { await db.query('DELETE FROM login_codes WHERE email = $1', [email]); throw e; }
    },
    /** Sets a password and signs out every device, because this is also how an account is taken back. */
    async setPassword(user, email, password, { lang, told = true } = {}) {
      await db.query('UPDATE users SET password_hash = $2 WHERE id = $1', [user, await hashPassword(password)]); await db.query('DELETE FROM sessions WHERE user_id = $1', [user]); await db.query('DELETE FROM password_tries WHERE email = $1', [email]); await db.query('DELETE FROM email_links WHERE email = $1', [email]);
      if (told) notify(email, 'changed', lang);
    },
    /**
     * Signs in with an emailed code. With `create` it also opens an account, if there is none.
     * With `password` and no `create` it sets that password.
     */
    async signIn(raw, code, { password, create = true, name = '', lang = 'en', device } = {}) {
      if (password !== undefined) checkNew(password, String(raw).trim().toLowerCase());
      const email = await useCode(raw, code); let user = await one('SELECT id, lang FROM users WHERE email = $1', [email]); let made = false;
      if (!user) {
        if (!create) throw new PublicError(404, 'no_account', 'There is no account with this address yet. You can create one.');
        const hashed = password === undefined ? null : await hashPassword(password); const fresh = randomUUID();
        user = await one('INSERT INTO users (id, email, created_at, name, lang, terms_at, password_hash) VALUES ($1,$2,$3,$4,$5,$3,$6) ON CONFLICT (email) DO UPDATE SET email = $2 RETURNING id, lang', [fresh, email, at(now()), cleanName(name), lang === 'ar' ? 'ar' : 'en', hashed]); made = user.id === fresh;
      } else if (password !== undefined && !create) await this.setPassword(user.id, email, password, { lang: user.lang }); // an account that already exists keeps its password when someone registers again
      return { token: await begin(user.id, 'code', device), made, user: user.id };
    },
    /** Choosing a new password through the link in the email. The link works once. */
    async resetWithLink(token, password, { device } = {}) {
      const row = await one('SELECT l.email, u.id, u.lang FROM email_links l JOIN users u ON u.email = l.email WHERE l.token_hash = $1 AND l.expires_at > $2', [hash('link', String(token)), at(now())]);
      if (!row) throw new PublicError(400, 'link', 'This link has expired or was already used. Please ask for a new one.');
      checkNew(password, row.email); // before the link is used up, so that a weak password can be corrected
      if (!(await one('DELETE FROM email_links WHERE token_hash = $1 RETURNING email', [hash('link', String(token))]))) throw new PublicError(400, 'link', 'This link has expired or was already used. Please ask for a new one.');
      await this.setPassword(row.id, row.email, password, { lang: row.lang }); await db.query('DELETE FROM login_codes WHERE email = $1', [row.email]);
      return begin(row.id, 'code', device);
    },
    async signInWithPassword(raw, password, { device } = {}) {
      if (!emailOk(raw) || typeof password !== 'string' || !password) throw refused();
      const user = await this.checkPassword(raw.trim().toLowerCase(), password);
      return begin(user.id, 'password', device);
    },
    /** Who a token belongs to. The last visit is kept by day, not by the minute. */
    async session(token) {
      if (!token) return null;
      const r = await one('SELECT s.id AS sid, s.user_id AS id, s.method, s.started_at, s.seen_on::text AS s_seen, u.email, u.name, u.lang, u.role, u.created_at, u.seen_on::text AS seen_on, u.password_hash IS NOT NULL AS has_password FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > $2', [hash('session', token), at(now())]);
      if (!r) return null; if (r.seen_on !== day()) await db.query('UPDATE users SET seen_on = $2 WHERE id = $1', [r.id, day()]); if (r.s_seen !== day()) await db.query('UPDATE sessions SET seen_on = $2 WHERE id = $1', [r.sid, day()]);
      const { plan, via, until } = await membership.of(r.id);
      return { id: r.id, sid: r.sid, email: r.email, name: r.name, lang: r.lang, role: roleOf(r), created: new Date(r.created_at).toISOString(), hasPassword: r.has_password, plan, via, until, method: r.method, started: new Date(r.started_at).getTime() };
    },
    async userFor(token) { return (await this.session(token))?.id ?? null; },
    async signOut(token) { await db.query('DELETE FROM sessions WHERE token_hash = $1', [hash('session', token)]); },
    async signOutOthers(user, token) { await db.query('DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2', [user, hash('session', token)]); },
    async signOutOne(user, id) { await db.query('DELETE FROM sessions WHERE user_id = $1 AND id = $2', [user, id]); },
    async devices(user, current) { return (await db.query('SELECT id, label, method, started_at, seen_on::text AS seen_on FROM sessions WHERE user_id = $1 AND expires_at > $2 ORDER BY started_at DESC', [user, at(now())])).rows.map((r) => ({ id: r.id, label: r.label, method: r.method, started: new Date(r.started_at).toISOString(), seen: r.seen_on, current: r.id === current })); },
    async update(user, { name, lang }) {
      if (name !== undefined) await db.query('UPDATE users SET name = $2 WHERE id = $1', [user, cleanName(name)]);
      if (lang !== undefined) { if (!['en', 'ar'].includes(lang)) throw invalid('That language is not available.'); await db.query('UPDATE users SET lang = $2 WHERE id = $1', [user, lang]); }
    },

    // ---- Moving to another email address. It counts only when the new address has been proved.
    /** Needs the password, or a sign-in of the last fifteen minutes. */
    async startMove(s, raw, password) {
      if (!emailOk(raw)) throw invalid('Enter an email address, for example name@example.com.'); const email = raw.trim().toLowerCase(); if (email === s.email) throw invalid('That is already your address.');
      if (password) await this.checkPassword(s.email, password); else if (now() - s.started > 15 * MINUTE) throw new PublicError(403, 'prove', s.hasPassword ? 'Please type your password to confirm that it is you.' : 'Please sign out and in again, and then change the address straight away.');
      const last = await one('SELECT sent_at FROM email_changes WHERE user_id = $1', [s.id]); if (last && now() - new Date(last.sent_at).getTime() < MINUTE) throw new PublicError(429, 'rate_limited', 'Please wait a minute before asking for another code.');
      const code = String(randomInt(0, 1_000_000)).padStart(6, '0'); const link = randomBytes(32).toString('base64url');
      await db.query('INSERT INTO email_changes (user_id, email, code_hash, link_hash, attempts, sent_at, expires_at) VALUES ($1,$2,$3,$4,0,$5,$6) ON CONFLICT (user_id) DO UPDATE SET email = $2, code_hash = $3, link_hash = $4, attempts = 0, sent_at = $5, expires_at = $6', [s.id, email, hash('move', `${s.id}:${code}`), hash('link', link), at(now()), at(now() + 30 * MINUTE)]);
      if (!(await mayMail(email))) return; // the same answer as always
      if (await one('SELECT 1 FROM users WHERE email = $1', [email])) await post(email, 'moveTaken', s.lang); else await post(email, 'move', s.lang, { code, link: page(s.lang, `/account#move=${link}`) });
    },
    /** Only inside the account that asked, so that a link sent to someone else's mailbox does nothing there. */
    async finishMove(s, { code, link }) {
      const no = () => new PublicError(400, 'invalid', 'That code is not right or has expired. Please ask for a new one.');
      const row = await one('UPDATE email_changes SET attempts = attempts + 1 WHERE user_id = $1 AND expires_at > $2 AND attempts < 5 RETURNING email, code_hash, link_hash', [s.id, at(now())]);
      if (!row || !(typeof link === 'string' ? same(row.link_hash, hash('link', link)) : same(row.code_hash, hash('move', `${s.id}:${code}`)))) throw no();
      await db.query('DELETE FROM email_changes WHERE user_id = $1', [s.id]);
      try { await db.query('UPDATE users SET email = $2 WHERE id = $1', [s.id, row.email]); } catch { throw no(); } // taken in the meantime
      await db.query('DELETE FROM sessions WHERE user_id = $1 AND id <> $2', [s.id, s.sid]); notify(s.email, 'moved', s.lang, { masked: mask(row.email) });
      return row.email;
    },
    async checkPassword(email, password) {
      const tries = await one('INSERT INTO password_tries (email, fails, until) VALUES ($1,1,$2) ON CONFLICT (email) DO UPDATE SET fails = CASE WHEN password_tries.until < $3 THEN 1 ELSE password_tries.fails + 1 END, until = $2 RETURNING fails', [email, at(now() + 15 * MINUTE), at(now())]);
      if (tries.fails > 8) throw new PublicError(429, 'use_code', 'There were too many attempts with a password. Please sign in with an emailed code.');
      const user = await one('SELECT id, password_hash FROM users WHERE email = $1', [email]); if (!(await verifyPassword(password, user?.password_hash))) throw refused();
      await db.query('DELETE FROM password_tries WHERE email = $1', [email]); return user;
    },

    // ---- Google and Apple. What arrives here was already verified in oidc.js.
    async identities(user) { return (await db.query('SELECT provider, email, linked_at FROM identities WHERE user_id = $1 ORDER BY provider', [user])).rows.map((r) => ({ provider: r.provider, email: r.email, linked: new Date(r.linked_at).toISOString() })); },
    async unlink(user, provider) { await db.query('DELETE FROM identities WHERE user_id = $1 AND provider = $2', [user, provider]); }, // an emailed code always remains
    /** The account behind a Google or Apple sign-in: { user }, { taken } when it has another one connected, or {}. */
    async byIdentity({ provider, subject, email, sure, label }) {
      const known = await one('SELECT user_id FROM identities WHERE provider = $1 AND subject = $2', [provider, subject]); if (known) return { user: known.user_id };
      const owner = sure && await one('SELECT id FROM users WHERE email = $1', [email]); if (!owner) return {}; // an address that is not sure is proved with a code first
      if (await one('SELECT 1 FROM identities WHERE user_id = $1 AND provider = $2', [owner.id, provider])) return { taken: true };
      await this.link(owner.id, { provider, subject, email, label }); return { user: owner.id };
    },
    async link(user, { provider, subject, email, label }) {
      const u = await one('SELECT email, lang FROM users WHERE id = $1', [user]);
      const row = await one('INSERT INTO identities (provider, subject, user_id, email, linked_at) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING user_id', [provider, subject, user, email ?? '', at(now())]);
      if (!row && (await one('SELECT user_id FROM identities WHERE provider = $1 AND subject = $2', [provider, subject]))?.user_id !== user) throw new PublicError(409, 'linked', 'That sign-in is already connected to another account.');
      if (row) notify(u.email, 'linked', u.lang, { provider: label });
    },
    async createWithIdentity({ provider, subject, email }, { name, lang }) {
      const user = randomUUID();
      return tx(db, async (c) => {
        const made = (await c.query('INSERT INTO users (id, email, created_at, name, lang, terms_at) VALUES ($1,$2,$3,$4,$5,$3) ON CONFLICT DO NOTHING RETURNING id', [user, email, at(now()), cleanName(name), lang === 'ar' ? 'ar' : 'en'])).rows[0];
        if (!made) throw new PublicError(409, 'taken', 'There is already an account with this address. Sign in to it first, and then connect Google or Apple in your settings.');
        await c.query('INSERT INTO identities (provider, subject, user_id, email, linked_at) VALUES ($1,$2,$3,$4,$5)', [provider, subject, user, email, at(now())]); return user;
      });
    },
    begin,

    // ---- Progress
    async progress(user) { return (await this.synced(user)).data; },
    /** `rev` changes with every save, so a device can tell whether another one wrote in the meantime. */
    async rev(user) { return (await one('SELECT rev FROM progress WHERE user_id = $1', [user]))?.rev ?? ''; },
    async synced(user) { const r = await one('SELECT data, rev FROM progress WHERE user_id = $1', [user]); return { data: r?.data?.sealed ? sealed.open(r.data.sealed, `progress:${user}`) : r?.data ?? {}, rev: r?.rev ?? '' }; },
    async saveProgress(user, data, base) {
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw invalid('That progress could not be read.');
      const json = JSON.stringify(data); if (Buffer.byteLength(json) > MAX_PROGRESS) throw invalid('That is more progress than an account can hold.');
      const rev = randomBytes(9).toString('base64url'); const kept = JSON.stringify({ sealed: sealed.seal(data, `progress:${user}`) });
      const saved = await one(`INSERT INTO progress (user_id, data, updated_at, rev) VALUES ($1,$2,$3,$4) ON CONFLICT (user_id) DO UPDATE SET data = $2, updated_at = $3, rev = $4 ${base === undefined ? '' : 'WHERE progress.rev = $5'} RETURNING rev`, [user, kept, at(now()), rev, ...(base === undefined ? [] : [String(base)])]);
      if (!saved) throw new PublicError(409, 'changed', 'Another device saved something in the meantime.');
      return rev;
    },
    /** The account's part of a copy of everything. The other services add theirs in routes/account.js. The password hash is not included, only that there is one. */
    async everything(user) {
      const u = await one('SELECT email, name, lang, created_at, terms_at, seen_on::text AS seen_on, role, password_hash IS NOT NULL AS has_password FROM users WHERE id = $1', [user]);
      return { account: { email: u.email, name: u.name, language: u.lang, created: u.created_at, termsAccepted: u.terms_at, lastVisitDay: u.seen_on, role: roleOf(u), hasPassword: u.has_password }, signInMethods: await this.identities(user), membership: await membership.of(user), devices: await this.devices(user), progress: await this.progress(user) };
    },
    async remove(user) { await db.query('DELETE FROM users WHERE id = $1', [user]); },

    // ---- For administrators. None of these can reach anyone's progress.
    async counts() {
      const r = await one('SELECT count(*) AS total, count(*) FILTER (WHERE created_at > $1) AS week, count(*) FILTER (WHERE created_at > $2) AS month, count(*) FILTER (WHERE seen_on >= $3) AS active FROM users', [at(now() - 7 * DAY), at(now() - 30 * DAY), at(now() - 30 * DAY).slice(0, 10)]);
      return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Number(v)]));
    },
    async members({ q = '', page = 1 } = {}) {
      const like = `%${String(q).slice(0, 100).toLowerCase().replace(/[\\%_]/g, '\\$&')}%`; const size = 25; const n = Math.min(4000, Math.max(1, Math.floor(Number(page)) || 1));
      const { rows } = await db.query('SELECT u.id, u.email, u.name, u.role, u.created_at, u.seen_on::text AS seen_on FROM users u WHERE u.email LIKE $1 OR lower(u.name) LIKE $1 ORDER BY u.created_at DESC, u.id LIMIT $2 OFFSET $3', [like, size + 1, (n - 1) * size]);
      const list = []; for (const r of rows.slice(0, size)) { const m = await membership.of(r.id); list.push({ id: r.id, email: r.email, name: r.name, role: roleOf(r), fixed: admins.includes(r.email), created: new Date(r.created_at).toISOString().slice(0, 10), seen: r.seen_on, plan: m.plan, via: m.via }); }
      return { more: rows.length > size, rows: list };
    },
    async member(user) { const r = await one('SELECT id, email, name, lang, role, created_at, seen_on::text AS seen_on, password_hash IS NOT NULL AS has_password FROM users WHERE id = $1', [user]); return r && { id: r.id, email: r.email, name: r.name, lang: r.lang, role: roleOf(r), fixed: admins.includes(r.email), created: new Date(r.created_at).toISOString().slice(0, 10), seen: r.seen_on, hasPassword: r.has_password }; },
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
    /** What went wrong, for the administration: a kind, a time and at most a member's number. Never an address or a text. */
    async note(kind, detail = '') { await db.query('DELETE FROM events WHERE at < $1', [at(now() - 60 * DAY)]); await db.query('INSERT INTO events (at, kind, detail) VALUES ($1,$2,$3)', [at(now()), kind, String(detail).slice(0, 200)]); },
    async events(kinds, limit = 100) { return (await db.query('SELECT at, kind, detail FROM events WHERE kind = ANY($1) ORDER BY at DESC, id DESC LIMIT $2', [kinds, limit])).rows; },
    async numberOf(raw) { return emailOk(raw) ? (await one('SELECT id FROM users WHERE email = $1', [raw.trim().toLowerCase()]))?.id ?? '' : ''; },
    async audit() { return (await db.query('SELECT at, actor, action, detail FROM audit ORDER BY at DESC LIMIT 100', [])).rows; },
  };
}
