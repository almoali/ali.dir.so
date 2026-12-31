// A server with accounts, payments, Google and Apple for the browser tests. The three companies are the
// stand-ins from server/test/standins.mjs; the server, its database and the website are the real ones.
import { createServer } from 'node:net';
import { chromium, open, plan, draft, bukhari } from './setup.mjs';
import { guideWith } from '../../server/test/helpers.mjs';
import { openid, polarService, POLAR_SECRET } from '../../server/test/standins.mjs';
import { world } from '../../server/test/world.mjs';
import { createPolar } from '../../server/src/billing/polar.js';

const freePort = () => new Promise((ok) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
export async function people({ selling = true, providers = true, env = {} } = {}) {
  const port = await freePort(); const url = `http://127.0.0.1:${port}`; const b = await chromium.launch(); let time = () => Date.now();
  const idp = providers ? await openid({ back: () => url }) : null; const shop = polarService(() => time()); const { guide, gemini } = guideWith(plan({ standalone_question: 'intentions', search_en: ['deeds depend on intentions'] }), draft({ answer: `**Yes.** Actions are judged by the intention behind them [${bukhari(1)}].`, follow_ups: [] }));
  const w = await world({ port, guide, payments: (now) => createPolar({ token: 't', webhookSecret: POLAR_SECRET, sandbox: false }, { fetcher: shop.fetcher, now }), env: { PUBLIC_URL: url, GUIDE_PER_MINUTE: '100', ...(selling ? { PAYMENTS_OPEN: 'yes' } : {}), ...env }, extra: idp?.extra }); time = w.now;
  const hook = (type, data, o) => w.call('POST', '/api/webhooks/payments', ...shop.message(type, data, o)); const pages = [];
  const link = (to, what) => new RegExp(`#${what}=([\\w-]+)`).exec(w.sent.filter((m) => m.to === to).at(-1).text)[1];
  /** A new device: its own browser storage. */
  async function device(path = '/', o = {}) { const p = await open(b, url, { path, ...o }); p.on('dialog', (d) => d.accept()); pages.push(p); return p; }
  const typeCode = async (p, to) => { await p.waitForSelector('#au-code:visible'); await p.fill('#au-code', w.code(to)); await p.press('#au-code', 'Enter'); };
  /** Opens an account through the pages, as a person would. */
  async function register(p, email, { name = 'Sara Ahmed', password = 'seven quiet lanterns', where = 'account' } = {}) {
    w.time.now += 61_000; if (!/\/register/.test(p.url())) await p.goto(`${url}/register`); await p.fill('#au-name', name); await p.fill('#au-email', email); await p.fill('#au-pw', password); await p.fill('#au-pw2', password); await p.check('[data-adult]'); await p.check('[data-terms]'); await p.click('[data-part=new] [type=submit]'); await typeCode(p, email);
    await p.waitForSelector('[data-part=welcome]:visible'); if (where) { await p.check(`[data-welcome] [value=${where}]`); await p.click('[data-welcome] [type=submit]'); await p.waitForURL((u) => !/register|sign-in/.test(u.pathname)); }
  }
  async function signIn(p, email, password = 'seven quiet lanterns') { await p.goto(`${url}/sign-in`); await p.fill('#au-email', email); await p.fill('#au-pw', password); await p.press('#au-pw', 'Enter'); await p.waitForURL((u) => !/sign-in/.test(u.pathname)); }
  /** Someone who already has an account, on a new device, without going through the pages. */
  async function member(email, path = '/account', { name = 'Sara Ahmed', store = {}, guide: where = 'account', ...o } = {}) { const u = await w.enter(email, { name }); const p = await device(path, { store: { private: { keys: [], guide: where, at: 1 }, ...store }, storageState: { cookies: [], origins: [{ origin: url, localStorage: [{ name: 'ads.session', value: JSON.stringify({ token: u.token, email, name }) }, { name: 'ads.owner', value: u.id }] }] }, ...o }); return Object.assign(p, { user: u }); }
  /** What the account holds. In the database it is encrypted, so the server's own function opens it. */
  const row = async (email) => { const id = (await w.db.query('SELECT id FROM users WHERE email = $1', [email])).rows[0].id; return w.accounts.progress(id); }; const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('ads.v1')));
  /** Waits until everything on the device is in the account too. */
  const synced = (p) => p.waitForFunction(() => { const x = JSON.parse(localStorage.getItem('ads.session')); return x?.at && x.stamp === JSON.parse(localStorage.getItem('ads.v1')).updated; });
  return { ...w, url, b, idp, shop, hook, gemini, device, typeCode, register, signIn, member, row, saved, synced, link, errors: () => pages.flatMap((p) => p.errors), async stop() { await b.close(); await w.stop(); idp?.stop(); } };
}
