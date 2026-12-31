// Learning paths, Foundations, the 30-day programme and the dashboard.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, LONDON, open, site } from './setup.mjs';

let s; let b;
before(async () => { [s, b] = await Promise.all([site(), chromium.launch()]); });
after(async () => { await b.close(); await s.close(); });
const text = (p, q) => p.locator(q).innerText();
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('ads.v1')));
const at = async (iso, path, store = {}, o = {}) => { const p = await open(b, s.url, { path: '/404', store, timezoneId: 'Europe/London', ...o }); await p.clock.setFixedTime(new Date(iso)); await p.goto(s.url + path); await p.waitForTimeout(300); return p; };

test('four answers suggest a path and are remembered', async () => {
  const p = await at('2027-01-05T10:00:00Z', '/paths'); await p.click('[data-assess] [type="submit"]'); assert.match(await text(p, '[data-assess-msg]'), /Please answer/);
  for (const x of ['I have studied before', 'How rulings work', '10 minutes', '5 days a week']) await p.locator('.assess .choice', { hasText: x }).click(); await p.click('[data-assess] [type="submit"]');
  assert.equal(await text(p, '[data-pr-title]'), 'Foundations'); assert.equal(await p.locator('[data-pr-go] a').getAttribute('href'), '/foundations#fiqh'); assert.match(await text(p, '[data-pr-text]'), /10 minutes, 5 days a week/); assert.deepEqual((await saved(p)).profile, { level: 'more', subjects: ['rulings'], minutes: 10, days: 5 });
  await p.reload(); await p.waitForTimeout(200); assert.equal(await text(p, '[data-pr-title]'), 'Foundations'); assert.deepEqual(p.errors, []);
});
test('a lesson is finished by answering its question, and the record appears only at the end', async () => {
  const p = await at('2027-01-05T10:00:00Z', '/foundations#isnad'); const q = p.locator('[data-q="isnad"]'); assert.equal(await q.isVisible(), true); await q.locator('[type="submit"]').click(); assert.match(await q.locator('[data-why]').innerText(), /Choose an answer/);
  await q.locator('label').first().click(); await q.locator('[type="submit"]').click(); assert.match(await q.locator('[data-why]').innerText(), /Not quite/); assert.equal((await saved(p)).found, undefined); await q.locator('label').nth(1).click(); await q.locator('[type="submit"]').click(); assert.match(await q.locator('[data-why]').innerText(), /^Yes\./); assert.deepEqual((await saved(p)).found, { isnad: '2027-01-05' }); assert.equal(await p.locator('[data-rec-ready]').isVisible(), false);
  const ids = await p.locator('[data-lesson]').evaluateAll((l) => l.map((x) => x.dataset.lesson)); await p.evaluate((l) => { const d = JSON.parse(localStorage.getItem('ads.v1')); d.found = Object.fromEntries(l.map((i) => [i, '2027-01-05'])); localStorage.setItem('ads.v1', JSON.stringify(d)); window.print = () => { window.printed = document.querySelector('[data-rec-name]').textContent; }; }, ids);
  await p.addInitScript(() => { window.print = () => { window.printed = document.querySelector('[data-rec-name]').textContent; }; }); await p.reload(); await p.waitForTimeout(200); assert.match(await text(p, '[data-rec-sheet]'), /not a qualification/); await p.fill('#rec-name', 'Maryam <i>'); await p.click('[data-rec-form] button'); assert.equal(await p.evaluate(() => window.printed), 'Maryam <i>'); assert.ok(!JSON.stringify(await saved(p)).includes('Maryam')); assert.deepEqual(p.errors, []);
});
test('the 30 days: choose, do, miss, review, resume and keep', async () => {
  const p = await at('2027-01-01T10:00:00Z', '/thirty-days'); await p.click('[data-ch-save]'); assert.match(await text(p, '[data-ch-msg]'), /at least one/); await p.locator('.goal', { hasText: 'Quran' }).click(); await p.fill('#own', 'Call my parents'); await p.click('[data-ch-save]');
  assert.equal(await text(p, '[data-ch-day]'), 'Day 1 of 30'); await p.click('[data-do="quran"]'); assert.match(await text(p, '[data-ch-sub]'), /1 day/); await p.click('[data-level="quran"][data-by="1"]'); assert.match(await text(p, '[data-ch-tasks]'), /Read one page/);
  await p.clock.setFixedTime(new Date('2027-01-09T10:00:00Z')); await p.reload(); await p.waitForTimeout(250); assert.equal(await text(p, '[data-ch-day]'), 'Day 9 of 30'); assert.match(await text(p, '[data-ch-back]'), /Nothing is lost/); assert.doesNotMatch(await p.locator('main').innerText(), /streak|failed|missed \d/i); assert.equal(await text(p, '[data-ch-review-h]'), 'Review of week 1');
  await p.fill('#rv0', 'Reading after Fajr'); await p.click('[data-ch-review] [type="submit"]'); assert.equal((await saved(p)).change.review['1'][0], 'Reading after Fajr'); await p.click('[data-ch-resume]'); assert.equal(await text(p, '[data-ch-day]'), 'Day 2 of 30');
  await p.clock.setFixedTime(new Date('2027-02-20T10:00:00Z')); await p.reload(); await p.waitForTimeout(250); await p.locator('[data-ch-keep] label').first().click(); await p.click('[data-ch-finish]'); await p.waitForURL(/journey/); await p.waitForTimeout(300); const d = await saved(p); assert.deepEqual(d.intentions.map((i) => i.text), ['Call my parents']); assert.equal(d.change, undefined); assert.deepEqual(p.errors, []);
});
test('the dashboard shows today, and its cards can be hidden and moved', async () => {
  const p = await at('2027-02-14T15:10:00Z', '/journey', { ...LONDON, plan: { start: '2027-02-08', end: '2027-03-08', from: 1, to: 604, days: [0, 1, 2, 3, 4, 5, 6], done: 60, log: {}, updated: 1 }, change: { start: '2027-02-13', goals: [{ id: 'quran' }], done: {}, review: {} } }); await p.waitForFunction(() => document.querySelector('[data-j-dua] .dua-ar'));
  assert.match(await text(p, '[data-jt-next]'), /Maghrib 17:16/); assert.equal(await p.locator('[data-t="isha"]').isDisabled(), true); await p.click('[data-t="dhuhr"]'); assert.equal((await saved(p)).prayers['2027-02-14'].dhuhr, true); assert.match(await text(p, '[data-j-quran]'), /of 604 pages/); await p.click('[data-goal="quran"]'); assert.deepEqual((await saved(p)).change.done, { '2027-02-14': ['quran'] });
  await p.click('[data-fast-today]'); await p.locator('.fast-sheet .choice', { hasText: 'I fasted' }).click(); await p.click('.fast-sheet [value="save"]'); await p.waitForFunction(() => /Fasting today/.test(document.querySelector('[data-j-fast]').innerText));
  await p.click('[data-custom]'); await p.fill('#cs-name', 'Maryam'); await p.locator('[data-cs="quiz"] input').uncheck(); await p.click('[data-cs="learn"] [data-up]'); await p.click('[data-cs-done]'); assert.match(await text(p, '[data-jt-hello]'), /Maryam/); assert.equal(await p.locator('[data-card="quiz"]').isVisible(), false); assert.equal(await p.locator('[data-card]').first().getAttribute('data-card'), 'learn');
  await p.reload(); await p.waitForTimeout(300); assert.equal(await p.locator('[data-card]').first().getAttribute('data-card'), 'learn'); assert.equal(await p.locator('[data-card="quiz"]').isVisible(), false); assert.deepEqual(p.errors, []);
});
test('a prayer ticked before its time stays readable and can be taken back', async () => {
  const p = await at('2027-02-14T15:10:00Z', '/journey', { ...LONDON, prayers: { '2027-02-14': { isha: true } } }); const isha = p.locator('[data-t="isha"]');
  assert.equal(await isha.isDisabled(), false); assert.equal(await isha.evaluate((b) => getComputedStyle(b).color), 'rgb(31, 20, 2)'); await isha.click(); assert.equal((await saved(p)).prayers['2027-02-14'].isha, false); assert.equal(await isha.isDisabled(), true);
  const [a, b] = await p.locator('.j-bar .btn').evaluateAll((l) => l.map((x) => x.getBoundingClientRect())).then((l) => l.map((r) => [r.left, r.right])); assert.ok(b[0] - a[1] >= 8, 'the two buttons do not touch'); assert.deepEqual(p.errors, []);
});
