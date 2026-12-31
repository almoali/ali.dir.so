// Evidence Explorer, New Muslim Journey and Life Map.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, open, site } from './setup.mjs';

let s; let b;
before(async () => { [s, b] = await Promise.all([site(), chromium.launch()]); });
after(async () => { await b.close(); await s.close(); });
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ads.v1') ?? '{}'));
const shown = (page) => page.locator('[data-ev]:visible').evaluateAll((l) => l.map((x) => x.id));

test('a topic opens with its full sources, grades and differences', async () => {
  const page = await open(b, s.url, { path: '/evidence' }); const all = (await shown(page)).length; assert.ok(all > 60, `${all} topics`);
  await page.click('#wudu > summary'); await page.waitForSelector('#wudu .source-hadith'); assert.match(await page.textContent('#wudu .source-quran .ref'), /5:6/);
  assert.ok(await page.locator('#wudu .grade').count() >= 1); assert.equal(await page.locator('#wudu .differ').count(), 1); assert.equal(await page.locator('#wudu .ev-refs:visible').count(), 0, 'the short links give way to the full sources');
  await page.click('[data-ev-kind="d"]'); const differ = await shown(page); assert.ok(differ.length > 5 && differ.length < all && differ.includes('wudu')); await page.click('[data-ev-kind="d"]'); assert.equal((await shown(page)).length, all);
  assert.deepEqual(page.errors, []); await page.context().close();
});
test('a reference shows where it is used, and says so when it is not', async () => {
  const page = await open(b, s.url, { path: '/evidence?q=2:286' }); const msg = page.locator('[data-ev-msg]');
  const go = async (q) => { await page.fill('[name="q"]', q); await page.keyboard.press('Enter'); await page.waitForFunction((x) => document.querySelector('[data-ev-msg]').textContent.includes(x), q); return msg.textContent(); };
  assert.match(await go('5:6'), /Quran 5:6 is used in \d+ topics?/); assert.ok((await shown(page)).includes('wudu')); assert.equal(await msg.locator('a').getAttribute('href'), '/surahs/5#v6');
  assert.match(await go('Muslim 121b'), /None of our topics uses Muslim 121b/); assert.deepEqual(await shown(page), []); assert.match(await go('115:3'), /There is no verse Quran 115:3/); assert.equal(await msg.locator('a').count(), 0); assert.match(await go('2:999'), /There is no verse/);
  assert.match(await go('fasting'), /topics? for “fasting”/); assert.ok((await shown(page)).some((x) => /fast|sawm/.test(x))); await page.click('[data-ev-clear]'); assert.ok((await shown(page)).length > 60);
  await go('<img src=x onerror=alert(1)>'); assert.equal(await msg.locator('img').count(), 0); assert.deepEqual(page.errors, []); await page.context().close();
});
test('the evidence can be read without JavaScript', async () => {
  const page = await open(b, s.url, { path: '/evidence', javaScriptEnabled: false }); await page.click('#salah > summary'); assert.ok(await page.locator('#salah .ev-refs .cite:visible').count() > 2); await page.context().close();
});
test('New Muslim steps are kept, and the next one is offered', async () => {
  const page = await open(b, s.url, { path: '/paths' }); await page.click('.choice:has([value="new"])'); await page.click('.choice:has([name="minutes"][value="10"])'); await page.click('.choice:has([name="goal"][value="3"])'); await page.click('[data-assess] [type="submit"]');
  await page.click('[data-pr-extra] a[href="/new-muslim"]'); await page.waitForURL('**/new-muslim'); assert.ok(await page.locator('[data-nm-now]').isHidden());
  await page.click('[data-nm-done="begun"]'); assert.match(await page.textContent('[data-nm-now]'), /Learn to wash and to pray/); await page.reload(); assert.equal(await page.getAttribute('[data-nm-done="begun"]', 'aria-pressed'), 'true');
  await page.click('[data-nm-done="begun"]'); assert.ok(await page.locator('[data-nm-now]').isHidden()); assert.deepEqual((await saved(page)).newm, {}); assert.deepEqual(page.errors, []); await page.context().close();
});
test('Life Map: an aim is written, a step is finished, kept and removed', async () => {
  const page = await open(b, s.url, { path: '/life-map', store: { learn: { 1: '2026-12-01' } } }); const q = page.locator('[data-lm="quran"]');
  assert.match(await page.textContent('[data-lm="knowledge"] [data-lm-facts]'), /1 of 30/); assert.equal(await page.locator('[data-lm="worship"] [data-lm-facts]').isVisible(), false, 'nothing is shown as missing');
  await q.locator('[data-lm-empty] button').click(); await page.fill('#aim-quran', 'Know <b>Juz Amma</b>'); await page.fill('#step-quran', 'Learn al-Mulk'); await q.locator('[type="submit"]').click();
  assert.equal(await q.locator('[data-lm-aim]').textContent(), 'Know <b>Juz Amma</b>'); await q.locator('[data-lm-do]').click(); assert.match(await page.textContent('[data-lm-line]'), /Learn al-Mulk/); assert.equal(await page.inputValue('#step-quran'), '', 'ready for the next step');
  await page.reload(); assert.match(await page.textContent('[data-lm-line]'), /Learn al-Mulk/); await page.click('[data-lm-del]'); assert.ok(await page.locator('[data-lm-none]').isVisible()); const m = (await saved(page)).map; assert.equal(m.done.length, 0); assert.equal(m.gone.length, 1);
  assert.deepEqual(page.errors, []); await page.context().close();
});
test('two devices agree on the Life Map, and a removed step stays removed', async () => {
  const mine = { map: { areas: { quran: { aim: 'old', step: '', t: 1 }, family: { aim: 'mine', step: '', t: 9 } }, done: [{ id: 'a', text: 'A', at: '2026-01-01' }], gone: ['z'] }, newm: { begun: '2026-12-01' } };
  const page = await open(b, s.url, { path: '/life-map', store: mine });
  const r = await page.evaluate(async () => { const store = await import('/assets/js/store.js'); store.merge({ map: { areas: { quran: { aim: 'new', step: 'x', t: 5 }, family: { aim: 'theirs', step: '', t: 2 } }, done: [{ id: 'z', text: 'Z', at: '2026-01-02' }, { id: 'b', text: 'B', at: '2026-01-03' }], gone: ['a'] }, newm: { times: '2026-12-02' } }); return { map: store.get('map'), newm: store.get('newm'), copy: Object.keys(store.copyable()), sent: (store.set('private', { keys: ['map'], at: 1 }), Object.keys(store.syncable())) }; });
  assert.equal(r.map.areas.quran.aim, 'new'); assert.equal(r.map.areas.family.aim, 'mine'); assert.deepEqual(r.map.done.map((x) => x.id), ['b']); assert.deepEqual(Object.keys(r.newm).sort(), ['begun', 'times']); assert.ok(r.copy.includes('map')); assert.ok(!r.sent.includes('map'), 'kept off the account when chosen'); await page.context().close();
});
