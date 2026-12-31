// Account, sync, administration and Guide history, against the real server with a real Postgres engine.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '../../server/node_modules/@electric-sql/pglite/dist/index.js';
import { createAccounts } from '../../server/src/accounts.js';
import { chromium, draft, open, plan, site } from './setup.mjs';

let b; let db; let s; let clock = Date.now(); const sent = [];
before(async () => {
  b = await chromium.launch(); db = new PGlite(); const mailer = { async send(m) { sent.push(m); return true; } };
  s = await site({ mailer, p: plan({ search_en: ['patience'] }), a: draft({ answer: 'Patience is praised in many places, and it has several kinds.' }), accounts: await createAccounts({ db, mailer, secret: 'z'.repeat(40), admins: ['chief@example.com'], now: () => clock }) });
});
after(async () => { await b.close(); await s.close(); await db.close(); });
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('ads.v1')));
const code = () => /\d{6}/.exec(sent.at(-1).subject)[0];
const row = async (email) => (await db.query('SELECT data FROM progress p JOIN users u ON u.id = p.user_id WHERE u.email = $1', [email])).rows[0]?.data;
const typeCode = async (p) => { await p.waitForSelector('#ac-code'); await p.fill('#ac-code', code()); await p.press('#ac-code', 'Enter'); };
async function join(p, email, password) {
  clock += 61_000; await p.click('[data-create]'); await p.fill('#ac-email', email); if (password) await p.fill('#ac-pw', password); await p.check('[data-adult]'); await p.click('[data-c] [type=submit]'); await typeCode(p); await p.waitForSelector('[data-sync]');
}
async function withCode(p, email) { clock += 61_000; await p.waitForSelector('[data-in]'); await p.fill('#ac-email', email); await p.click('[data-by-code]'); await typeCode(p); await p.waitForSelector('[data-sync]'); }
const synced = (p) => p.waitForFunction(() => { const x = JSON.parse(localStorage.getItem('ads.session')); return x?.at && x.stamp === JSON.parse(localStorage.getItem('ads.v1')).updated; });

test('create an account, sign in with a password elsewhere, and both devices agree', async () => {
  const one = await open(b, s.url, { path: '/account', store: { learn: { 1: '2026-12-01' }, bookmarks: ['2:255'] } });
  await one.click('[data-create]'); await one.fill('#ac-email', 'me@example.com'); await one.fill('#ac-pw', 'short'); await one.click('[data-c] [type=submit]'); await one.waitForSelector('.form-msg.is-bad'); assert.equal(sent.length, 0, 'nothing is sent before the form is right');
  await one.click('[data-back]'); await join(one, 'me@example.com', 'seven quiet lanterns'); await synced(one); assert.deepEqual(await row('me@example.com'), { learn: { 1: '2026-12-01' }, bookmarks: ['2:255'] });
  const two = await open(b, s.url, { path: '/account', store: { learn: { 2: '2026-12-02' } } }); await two.fill('#ac-email', 'me@example.com'); await two.fill('#ac-pw', 'not the password'); await two.press('#ac-pw', 'Enter'); await two.waitForSelector('.form-msg.is-bad');
  await two.fill('#ac-pw', 'seven quiet lanterns'); await two.press('#ac-pw', 'Enter'); await two.waitForSelector('[data-sync]'); await synced(two); assert.deepEqual((await saved(two)).learn, { 1: '2026-12-01', 2: '2026-12-02' });
  // Something removed on one device stays removed.
  await two.evaluate(() => { const d = JSON.parse(localStorage.getItem('ads.v1')); d.bookmarks = []; d.updated = Date.now(); localStorage.setItem('ads.v1', JSON.stringify(d)); }); await two.reload(); await synced(two); assert.deepEqual((await row('me@example.com')).bookmarks, []);
  await two.goto(`${s.url}/journey`); await two.click('[data-j-account] [data-sync]'); await two.waitForSelector('text=Synced just now'); assert.deepEqual([one.errors, two.errors], [[], []]);
});
test('a private record leaves the account and stays on the device', async () => {
  const p = await open(b, s.url, { path: '/account', store: { fasts: { '2027-02-08': 1 }, learn: { 1: 'x' } } }); await join(p, 'quiet@example.com'); await synced(p); assert.ok((await row('quiet@example.com')).fasts);
  await p.uncheck('[data-pv="fasts"]'); await p.waitForFunction(() => /Stays on this device/.test(document.querySelector('.toast')?.textContent)); await synced(p); assert.equal((await row('quiet@example.com')).fasts, undefined); assert.ok((await saved(p)).fasts['2027-02-08']);
  await p.goto(`${s.url}/journey`); await p.waitForSelector('[data-j-account] [data-sync]'); await p.evaluate(() => { globalThis.blobs = []; const o = URL.createObjectURL; URL.createObjectURL = (x) => { globalThis.blobs.push(x); return o(x); }; }); await p.click('[data-export]'); assert.match(await p.evaluate(() => globalThis.blobs[0].text()), /2027-02-08/, 'a copy the person saves is complete');
});
test('forgotten password, sign out and deletion', async () => {
  const p = await open(b, s.url, { path: '/account' }); await join(p, 'gone@example.com', 'seven quiet lanterns'); await p.click('[data-out]'); await p.waitForSelector('[data-in]'); assert.equal(await p.evaluate(() => localStorage.getItem('ads.session')), null);
  clock += 61_000; await p.click('[data-forgot]'); await p.fill('#ac-email', 'gone@example.com'); await p.press('#ac-email', 'Enter'); await p.waitForSelector('#ac-code'); await p.fill('#ac-code', code()); await p.fill('#ac-pw', 'nine green orchards'); await p.press('#ac-pw', 'Enter'); await p.waitForSelector('[data-sync]');
  await p.click('[data-del]'); await p.check('[data-del-here]'); await p.click('[data-del-yes]'); await p.waitForSelector('[data-in]'); assert.equal((await db.query("SELECT count(*)::int n FROM users WHERE email = 'gone@example.com'")).rows[0].n, 0); assert.equal(await p.evaluate(() => localStorage.getItem('ads.v1')), null); assert.deepEqual(p.errors, []);
});
test('where accounts are switched off, the page says so and settings still work', async () => {
  const x = await site(); const p = await open(b, x.url, { path: '/account' }); await p.waitForSelector('text=Accounts are not open yet'); await p.fill('#st-name', 'Maryam'); await p.check('input[value=dark]', { force: true }); assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), 'dark'); assert.equal((await saved(p)).profile.name, 'Maryam');
  await p.goto(`${x.url}/journey`); await p.waitForSelector('[data-jt-hello]'); assert.equal((await p.textContent('[data-j-account]')).trim(), ''); await p.goto(`${x.url}/admin`); await p.waitForSelector('text=Please sign in first'); await x.close();
});
test('the administration pages: closed to members, and working for an administrator', async () => {
  const m = await open(b, s.url, { path: '/account' }); await join(m, 'someone@example.com'); assert.equal(await m.locator('a[href="/admin"]').count(), 0); await m.goto(`${s.url}/admin`); await m.waitForSelector('text=This part is for the administration'); assert.equal(await m.locator('[data-admin-nav]').isVisible(), false);
  const p = await open(b, s.url, { path: '/account' }); await join(p, 'chief@example.com'); await p.click('a[href="/admin"]'); await p.waitForSelector('.admin-stats'); p.on('dialog', (d) => d.accept());
  await p.click('[data-view=members]'); await p.fill('#m-q', 'someone'); await p.press('#m-q', 'Enter'); await p.waitForFunction(() => document.querySelectorAll('.admin-mail').length === 1); await p.selectOption('[data-role]', 'support'); await p.waitForSelector('text=Saved.'); assert.equal((await db.query("SELECT role FROM users WHERE email = 'someone@example.com'")).rows[0].role, 'support');
  await p.click('[data-view=content]'); await p.waitForSelector('text=Waiting for review'); await p.click('[data-view=usage]'); await p.waitForSelector('text=estimated cost'); const costs = await p.locator('main').innerText(); assert.match(costs, /£0\.234 per million tokens in and £1\.95 out/); assert.ok(!costs.includes('$'), 'costs are in pounds'); await p.click('[data-view=settings]'); await p.check('[name=paused]'); await p.click('[data-guide-set] [type=submit]'); await p.waitForSelector('text=It applies at once'); assert.equal((await s.call('GET', '/api/status')).json.features.guide, false);
  await p.uncheck('[name=paused]'); await p.click('[data-guide-set] [type=submit]'); await p.waitForFunction(async () => (await (await fetch('/api/status')).json()).features.guide); await p.click('[data-view=audit]'); await p.waitForSelector('text=guide settings'); assert.deepEqual(p.errors, []);
});
test('Guide: save an answer, search the history, reopen and delete', async () => {
  const p = await open(b, s.url, { path: '/guide', store: { guideOk: '2026-01-01' } }); const ask = async (q) => { await p.fill('#q', q); await p.press('#q', 'Enter'); await p.waitForSelector('.answer[data-id]'); };
  await ask('What is patience?'); await p.click('[data-keep]'); assert.equal(await p.getAttribute('[data-keep]', 'aria-pressed'), 'true'); await p.click('[data-new]'); assert.equal(await p.locator('.msg').count(), 0);
  await ask('How do I make wudu?'); await p.reload(); assert.equal(await p.textContent('.msg-q'), 'How do I make wudu?', 'the conversation is still there after a reload');
  await p.click('[data-past]'); assert.equal(await p.locator('[data-chat]').count(), 2); await p.fill('#past-q', 'WUDŪ'); assert.equal(await p.locator('[data-chat]').count(), 1); await p.fill('#past-q', 'patience'); await p.click('[data-chat]:has-text("What is patience")'); assert.equal(await p.textContent('.msg-q'), 'What is patience?');
  p.on('dialog', (d) => d.accept()); await p.click('[data-past]'); await p.click('[data-past-clear]'); assert.equal(await p.locator('[data-chat]').count(), 0); await p.click('[data-saved]'); assert.equal(await p.textContent('.msg-q'), 'What is patience?', 'a saved answer outlives its conversation'); assert.ok(!JSON.stringify(await saved(p)).includes('patience')); assert.deepEqual(p.errors, []);
});
test('an old conversation is moved into the history', async () => {
  const p = await open(b, s.url, { path: '/guide', store: { guideOk: 'x', guide: [{ role: 'user', text: 'An old question' }] } }); assert.equal(await p.textContent('.msg-q'), 'An old question'); assert.equal((await saved(p)).guide, undefined);
});
