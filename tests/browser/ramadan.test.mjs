// The Ramadan companion, before, during and after the month.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium, LONDON, open, site } from './setup.mjs';

let s; let b;
before(async () => { [s, b] = await Promise.all([site(), chromium.launch()]); });
after(async () => { await b.close(); await s.close(); });
const text = (p, q) => p.locator(q).innerText();
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('ads.v1')));
const at = async (iso, path, store = {}) => { const p = await open(b, s.url, { path: '/404', store, timezoneId: 'Europe/London' }); await p.clock.setFixedTime(new Date(iso)); await p.goto(s.url + path); await p.waitForTimeout(250); return p; };

test('before Ramadan it counts down and needs no location', async () => {
  const p = await at('2026-12-31T10:00:00Z', '/ramadan'); assert.equal(await text(p, '[data-rn-title]'), 'In 39 days'); assert.match(await text(p, '[data-rn-sub]'), /8 February 2027/);
  assert.equal(await p.locator('[data-ram-times]').isVisible(), false); assert.equal(await p.locator('[data-ram-set] a').isVisible(), true); assert.equal(await p.locator('[data-ram-days] button:enabled').count(), 0);
  await p.click('[data-ram-ics]'); assert.match(await text(p, '[data-ram-msg]'), /Set your location first/); assert.match(await text(p, '[data-vol="monthu"] [data-vol-next]'), /Today/); assert.deepEqual(p.errors, []);
});
test('during Ramadan it shows suhur, iftar, the method and the lesson of the day', async () => {
  const p = await at('2027-02-14T15:10:00Z', '/ramadan', LONDON); assert.equal(await text(p, '[data-rn-title]'), 'Day 7'); assert.equal(await text(p, '[data-suhur]'), '05:40'); assert.equal(await text(p, '[data-iftar]'), '17:16'); assert.equal(await text(p, '[data-ram-count]'), '2 h 6 min until iftar'); assert.match(await text(p, '[data-ram-place]'), /London.*Moonsighting Committee/);
  assert.equal(await p.locator('#lesson-7 details').getAttribute('open'), ''); await p.click('#lesson-7 [data-read-lesson]'); assert.equal((await saved(p)).lessons['7'], '2027-02-14');
  await p.click('[data-ram-table-fold] summary'); await p.waitForTimeout(200); assert.equal(await p.locator('[data-ram-table] tbody tr').count(), 29); assert.match(await text(p, '[data-ram-table] .is-today'), /Sun 14 Feb.*05:40.*17:16/s);
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-ram-ics]')]); const f = readFileSync(await d.path(), 'utf8'); assert.equal((f.match(/BEGIN:VEVENT/g) ?? []).length, 58); assert.match(f, /TRIGGER:-PT10M/); assert.deepEqual(p.errors, []);
});
test('after sunset it points to the next fast', async () => { const p = await at('2027-02-14T18:30:00Z', '/ramadan', LONDON); assert.match(await text(p, '[data-ram-count]'), /next fast begins at Fajr, 05:38/); });
test('fasts, missed days, made-up days and notes are kept without judgement', async () => {
  const p = await at('2027-02-14T15:10:00Z', '/ramadan', LONDON); const day = (k) => p.locator(`[data-k="${k}"]`); const pick = (t) => p.locator('.fast-sheet .choice', { hasText: t }).click(); const save = () => p.click('.fast-sheet [value="save"]');
  await day('2027-02-08').click(); await pick('I fasted'); assert.equal(await p.locator('[data-fs-make]').isVisible(), false); await save();
  await day('2027-02-09').click(); await pick('I did not fast'); assert.doesNotMatch(await p.locator('.fast-sheet').innerText(), /why|sorry|failed|streak/i); await p.locator('[name="mk"]').check(); await p.fill('#fs-note', 'Quiet day <b>'); await save();
  await day('2027-02-10').click(); await pick('I did not fast'); await save();
  assert.deepEqual((await saved(p)).fasts, { '2027-02-08': 1, '2027-02-09': { s: 'missed', up: true, n: 'Quiet day <b>' }, '2027-02-10': { s: 'missed' } }); assert.equal(await text(p, '[data-rf-n]'), '1'); assert.equal(await text(p, '[data-rf-up]'), '1'); assert.match(await day('2027-02-09').getAttribute('aria-label'), /not fasted, has a note/);
  await day('2027-02-08').click(); await pick('Nothing recorded'); await save(); assert.equal((await saved(p)).fasts['2027-02-08'], undefined);
  await day('2027-02-10').click(); await pick('I fasted'); await p.click('.fast-sheet [data-x]'); assert.deepEqual((await saved(p)).fasts['2027-02-10'], { s: 'missed' }, 'closing keeps the record');
  await p.clock.setFixedTime(new Date('2027-03-16T12:00:00Z')); await p.goto(`${s.url}/calendar`); await p.locator('[data-cal] .is-today').click(); assert.match(await text(p, '[data-fast-msg]'), /Fast logged/);
  await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('ads.v1')); v.fasts['2027-03-16'] = { s: 'fast', k: 'makeup' }; localStorage.setItem('ads.v1', JSON.stringify(v)); }); await p.goto(`${s.url}/ramadan`); await p.waitForTimeout(250);
  assert.equal(await text(p, '[data-rf-up]'), '0'); assert.match(await text(p, '[data-vol="shawwal"] [data-vol-next]'), /1 of 6/); assert.deepEqual(p.errors, []);
});
test('a community that starts a day later sees its own dates everywhere', async () => {
  const p = await at('2027-02-14T15:10:00Z', '/ramadan', LONDON); await p.selectOption('#hshift', '1'); await p.waitForTimeout(150); assert.equal(await text(p, '[data-rn-title]'), 'Day 6'); assert.match(await p.locator('[data-ram-days] button').first().getAttribute('aria-label'), /9 February/);
  await p.goto(`${s.url}/calendar`); assert.equal(await p.inputValue('#hshift'), '1'); assert.match(await text(p, '[data-cal-title]'), /Ramadan/); assert.deepEqual(p.errors, []);
});
test('prayer times can be matched to a mosque and the method is always shown', async () => {
  const p = await at('2027-02-14T15:10:00Z', '/prayer', LONDON); assert.match(await text(p, '[data-day-method]'), /^Method: Moonsighting Committee\.$/); await p.click('[data-open-settings]'); await p.fill('#adj-fajr', '4'); await p.locator('#adj-fajr').blur();
  assert.match(await text(p, '[data-day-method]'), /Fajr \+4/); assert.match(await text(p, '[data-times-list]'), /Fajr\s+05:44/); await p.selectOption('#madhab', 'hanafi'); assert.match(await text(p, '[data-day-method]'), /Asr: Hanafi/); assert.deepEqual((await saved(p)).place.adj, { fajr: 4 });
  await p.goto(`${s.url}/ramadan`); assert.equal(await text(p, '[data-suhur]'), '05:44'); await p.goto(`${s.url}/prayer`); await p.click('[data-settings-fold] summary'); await p.click('[data-adj-reset]'); assert.equal((await saved(p)).place.adj, undefined); assert.deepEqual(p.errors, []);
});
test('reminders go into the calendar as chosen, and page alerts say what they can do', async () => {
  const p = await at('2027-02-14T15:10:00Z', '/prayer#reminders', LONDON); for (const x of ['Dhuhr', 'Asr', 'Maghrib', 'Isha']) await p.locator('.remind .choice', { hasText: x }).click(); await p.selectOption('#r-before', '10'); await p.locator('[data-rd="quran"]').check(); await p.fill('#r-own', 'Call my parents; Friday'); await p.fill('#rt-own', '18:15'); await p.locator('#rt-own').blur();
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-ics]')]); const f = readFileSync(await d.path(), 'utf8'); assert.equal((f.match(/BEGIN:VEVENT/g) ?? []).length, 32); assert.match(f, /SUMMARY:Call my parents\\; Friday/); assert.match(f, /T181500\r\n/); assert.match(f, /TRIGGER:-PT10M/);
  await p.reload(); await p.waitForTimeout(250); assert.equal(await p.inputValue('#r-before'), '10'); assert.equal(await p.inputValue('#r-own'), 'Call my parents; Friday'); assert.equal(await p.locator('[name="rp"]:checked').count(), 1);
  await p.locator('.remind .choice', { hasText: 'Maghrib' }).click(); await p.selectOption('#r-before', '0'); await p.locator('[data-tab-alert]').check(); await p.waitForTimeout(200); assert.match(await text(p, '[data-tab-msg]'), /message on this page/);
  assert.match(await text(p, '.remind.web-only'), /cannot wake your device/); await p.clock.setFixedTime(new Date('2027-02-14T17:16:30Z')); await p.waitForFunction(() => /It is time for Maghrib/.test(document.body.innerText), null, { timeout: 7000 }); assert.deepEqual(p.errors, []);
});
