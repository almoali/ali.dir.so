// The daily tools with an account: what is copied to it, what is not, what A.D.S Plus adds, and what happens when a tool is switched off.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { axe } from './setup.mjs';
import { people } from './people.mjs';

let P; let chief; before(async () => { P = await people(); chief = await P.enter('chief@example.com'); }); after(async () => { await P.stop(); });
const day = (n = 0) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

test('the evening check and the missed prayers go to the account only after someone chose that', async () => {
  const p = await P.member('quiet@example.com', '/evening'); await p.fill('#thanks', 'Rain'); await p.click('[data-night] .btn-primary'); await p.goto(`${P.url}/missed-prayers`); await p.fill('[data-min=asr]', '4'); await p.click('[data-owed] .btn-primary'); await p.goto(`${P.url}/tasbih`); await p.click('[data-bead]'); await p.goto(`${P.url}/names`); await p.click('[data-know]'); await P.synced(p);
  let row = await P.row('quiet@example.com'); assert.equal(row.tasbih.n, 1); assert.ok(row.names); assert.equal(row.evening, undefined); assert.equal(row.qada, undefined);
  await p.goto(`${P.url}/account#privacy`); await p.locator('[data-pv=evening]').evaluate((e) => { e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); }); await P.synced(p); await p.waitForTimeout(400); await P.synced(p); row = await P.row('quiet@example.com'); assert.equal(Object.values(row.evening)[0].thanks, 'Rain'); assert.equal(row.qada, undefined); assert.deepEqual(p.errors, []);
});
test('the progress report opens with A.D.S Plus, shows the person’s own numbers, and the full list of verses comes with it', async () => {
  const p = await P.member('reader@example.com', '/progress', { store: { plan: { start: day(-20), days: 60, log: { [day(-9)]: 12, [day(-2)]: 8, [day()]: 5 } }, prayers: { [day(-1)]: { fajr: true, asr: true } } } }); await P.synced(p); await p.reload(); await p.waitForSelector('text=Part of A.D.S Plus'); assert.equal(await p.locator('.chart').count(), 0);
  assert.equal((await p.user.call('POST', '/api/account/trial', { agree: true, remind: false })).status, 200); await p.goto(`${P.url}/progress`); await p.waitForSelector('.chart'); assert.match(await p.innerText('[data-progress]'), /Pages logged altogether\s*25/); const tall = await p.$$eval('.chart-col i', (x) => x.slice(0, 12).map((i) => i.getBoundingClientRect().height)); assert.ok(Math.max(...tall) > 60 && Math.min(...tall) < 1, `the bars have the height of their number: ${tall}`);
  const q = await P.member('reader@example.com', '/progress', { bypassCSP: true }); await q.waitForSelector('.chart'); assert.deepEqual(await axe(q), []);
  await p.locator('.chart-col').last().focus(); assert.ok(await p.locator('.chart-col').last().locator('.chart-tip').isVisible()); await p.click('.chart-table summary >> nth=0'); await p.waitForSelector('.chart-table[open] tbody tr'); assert.equal(await p.locator('.chart-table[open] tbody tr').count(), 12);
  await p.goto(`${P.url}/similar-verses`); await p.waitForSelector('.alike-option'); assert.match(await p.textContent('[data-about]'), /You have 154 of the 154/); assert.equal(await p.innerText('[data-more]'), ''); assert.deepEqual(p.errors, []);
});
test('a tool that the administration switches off says so, keeps what was saved, and is not linked any more', async () => {
  const p = await P.member('switch@example.com', '/missed-prayers'); await p.fill('[data-min=isha]', '3'); await p.click('[data-owed] .btn-primary'); const r = await chief.call('PUT', '/api/admin/rules', { switches: { missed_prayers: { on: false } } }); assert.equal(r.status, 200, JSON.stringify(r.json)); await p.evaluate(() => localStorage.removeItem('ads.config')); await p.reload(); await p.waitForSelector('[data-off=missed_prayers]:visible'); assert.equal(await p.isVisible('[data-gate]'), false);
  await p.goto(`${P.url}/daily`); await p.waitForTimeout(300); assert.equal(await p.locator('main a[href="/missed-prayers"]:visible').count(), 0); assert.ok(await p.locator('main a[href="/tasbih"]:visible').count()); assert.equal((await P.saved(p)).qada.owed.isha.max, 3); assert.equal((await chief.call('PUT', '/api/admin/rules', { switches: { missed_prayers: { on: true } } })).status, 200); await p.evaluate(() => localStorage.removeItem('ads.config')); await p.goto(`${P.url}/missed-prayers`); await p.waitForSelector('[data-made]:visible'); assert.deepEqual(p.errors, []);
});
