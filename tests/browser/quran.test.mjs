// The Quran plan, reading by page, and memorisation, used the way a visitor would.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { engine, open, site } from './setup.mjs';

let s; let b;
before(async () => { [s, b] = await Promise.all([site(), engine.launch()]); });
after(async () => { await b.close(); await s.close(); });
const text = (p, q) => p.locator(q).innerText();
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('ads.v1')));
const at = (iso, o = {}) => async (path, store) => { const p = await open(b, s.url, { path: '/404', store, timezoneId: 'Africa/Cairo', ...o }); await p.clock.setFixedTime(new Date(iso)); await p.goto(s.url + path); await p.waitForTimeout(250); return p; };

test('a plan can be made, read, adjusted after missed days and finished', async () => {
  const p = await at('2027-02-01T09:00:00Z')('/plan', {}); assert.equal(await p.locator('[data-plan-now]').isVisible(), false);
  await p.locator('.choice', { hasText: '60 days' }).click(); assert.equal(await p.inputValue('#p-end'), '2027-04-01'); assert.match(await text(p, '[data-preview]'), /About 11 pages/); await p.click('[data-form-go]');
  assert.equal(await text(p, '[data-pn-title]'), 'Pages 1 to 11'); await p.click('[data-pn-done]'); assert.equal(await text(p, '[data-pn-title]'), 'Done for today'); assert.equal(await text(p, '[data-f-read]'), '11 of 604');
  await p.clock.setFixedTime(new Date('2027-03-15T09:00:00Z')); await p.reload(); await p.waitForTimeout(250); assert.equal(await text(p, '[data-pn-title]'), 'Pages 12 to 44', '593 pages over 18 days');
  await p.clock.setFixedTime(new Date('2027-04-20T09:00:00Z')); await p.reload(); await p.waitForTimeout(250); assert.match(await text(p, '[data-over-text]'), /That is fine/); await p.click('[data-move-end]'); assert.equal(await p.locator('[data-plan-over]').isVisible(), false); assert.match(await text(p, '[data-pn-title]'), /Pages 12 to 22/);
  await p.fill('#upto', '604'); await p.locator('[data-pn-form] button').click(); assert.match(await text(p, '[data-pn-title]'), /Alhamdulillah/); assert.equal(await p.locator('.juz-stars .is-done').count(), 30); assert.equal((await saved(p)).khatm.length, 1); assert.deepEqual(p.errors, []); await p.context().close();
});
test('a Ramadan plan starts on 1 Ramadan and does not count on a thirtieth day', async () => {
  const p = await at('2026-12-31T09:00:00Z')('/plan', {}); await p.locator('.choice', { hasText: 'During Ramadan' }).click(); assert.equal(await p.inputValue('#p-start'), '2027-02-08'); assert.equal(await p.inputValue('#p-end'), '2027-03-08'); await p.context().close();
});
test('the page reader follows the plan and remembers the page', async () => {
  const plan = { start: '2027-02-01', end: '2027-03-02', from: 1, to: 604, days: [0, 1, 2, 3, 4, 5, 6], done: 20, log: {} };
  const p = await at('2027-02-02T09:00:00Z')('/mushaf', { plan }); await p.waitForSelector('.mushaf-text'); assert.equal(await p.inputValue('[data-m-page]'), '21'); assert.match(await text(p, '[data-m-plan]'), /21 pages to go, up to page 41/);
  await p.click('[data-m-read]'); await p.waitForFunction(() => document.querySelector('[data-m-page]').value === '22'); assert.equal((await saved(p)).plan.done, 21); assert.match(p.url(), /p=22/); await p.goBack(); await p.waitForFunction(() => document.querySelector('[data-m-page]').value === '21');
  assert.equal(await p.locator('[data-m-read]').getAttribute('aria-pressed'), 'true'); await p.click('[data-m-read]'); assert.equal((await saved(p)).plan.done, 20, 'can be taken back');
  await p.click('[data-m-tr]'); await p.waitForSelector('.mushaf-tr'); await p.selectOption('[data-m-juz]', '582'); await p.waitForFunction(() => /An-Naba/.test(document.querySelector('[data-m-surah]').textContent)); assert.equal(await p.locator('.basmala').count(), 1); assert.deepEqual(p.errors, []); await p.context().close();
});
test('passages are added, practised and scheduled', async () => {
  const p = await at('2027-02-01T09:00:00Z', { permissions: ['microphone'] })('/memorise', {}); await p.selectOption('#hz-s', '112'); assert.equal(await p.inputValue('#hz-b'), '4'); await p.fill('#hz-b', '9'); await p.locator('[data-hz-add] button').click(); assert.match(await text(p, '[data-hz-msg]'), /4 verses/);
  await p.fill('#hz-b', '4'); await p.locator('[data-hz-add] button').click(); assert.match(await text(p, '[data-hz-surahs]'), /4 of 4 verses/); assert.match(await text(p, '[data-hz-aim]'), /4 of 3/);
  await p.clock.setFixedTime(new Date('2027-02-02T09:00:00Z')); await p.reload(); await p.waitForTimeout(300); await p.locator('[data-hz-due] [data-open]').click(); await p.waitForSelector('.practise-text .veil'); const first = p.locator('[data-reveal]').first(); await first.click(); assert.match(await first.getAttribute('class'), /is-shown/); await p.fill('#pr-note', 'Slowly'); await p.click('[data-pr-good]');
  const h = (await saved(p)).hifz.items[0]; assert.equal(h.due, '2027-02-05'); assert.equal(h.note, 'Slowly'); assert.equal(h.log.length, 2); assert.deepEqual(p.errors, []); await p.context().close();
});
test('the whole Quran can be kept and read without a connection', async () => {
  const w = await site(); const p = await open(b, w.url, { path: '/mushaf', serviceWorkers: 'allow', block: false }); await p.evaluate(async () => { await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready; }); await p.locator('.fold summary').click(); await p.click('[data-m-save]'); await p.waitForFunction(() => /You can now read/.test(document.querySelector('[data-m-msg]').textContent), null, { timeout: 25000 });
  await p.reload(); await p.waitForTimeout(400); await w.close(); await p.goto(`${w.url}/mushaf?p=455`); await p.waitForFunction(() => /Sad/.test(document.querySelector('[data-m-surah]').textContent)); await p.context().close();
});
test('a long surah opens quickly and still jumps to the right verse', async () => {
  const p = await open(b, s.url, { path: '/surahs/2#v255' }); await p.waitForTimeout(500); const top = await p.evaluate(() => document.getElementById('v255').getBoundingClientRect().top); assert.ok(top > 60 && top < 400, `verse 255 is ${Math.round(top)}px from the top`);
  await p.fill('[data-jump]', '40'); await p.locator('[data-jump]').blur(); await p.waitForTimeout(900); const t2 = await p.evaluate(() => document.getElementById('v40').getBoundingClientRect().top); assert.ok(t2 > 60 && t2 < 400, `verse 40 is ${Math.round(t2)}px from the top`); await p.context().close();
});
test('progress made on two devices is joined', async () => {
  const p = await open(b, s.url, { path: '/journey', store: { plan: { done: 10, updated: 1 }, hifz: { target: 2, items: [{ id: 'a', s: 1, log: [1] }] } } });
  const d = await p.evaluate(async () => { const st = await import('/assets/js/store.js'); st.merge({ plan: { done: 30, updated: 5 }, hifz: { target: 9, items: [{ id: 'a', s: 1, log: [1, 2] }, { id: 'b', s: 2, log: [1] }] }, khatm: [{ end: 'x' }] }); return st.dump(); });
  assert.equal(d.plan.done, 30); assert.equal(d.hifz.target, 9, 'two goals without a time: the same one is taken on every device, whichever it is'); assert.deepEqual(d.hifz.items.map((i) => i.log.length), [2, 1]); assert.equal(d.khatm.length, 1); await p.context().close();
});
