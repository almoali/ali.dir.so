// The reading plan, memorisation schedule, page data and calendar files.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPlan, endAfter, fromDay, juzState, moveEnd, readTo, statusOf, toDay, weekday, PAGES } from '../../assets/js/plan-core.js';
import { bySurah, due, newOn, passage, review } from '../../assets/js/hifz-core.js';
import { calendarFile } from '../../assets/js/ics.js';
import { pageOf } from '../../assets/js/mushaf-data.js';
import { quran } from '../../src/content/resolve.mjs';

const data = (f) => JSON.parse(readFileSync(new URL(`../../assets/data/${f}.json`, import.meta.url), 'utf8'));
const add = (k, n) => fromDay(toDay(k) + n);

test('dates are counted in whole days, whatever the clock does', () => {
  assert.equal(weekday(toDay('2026-12-31')), 4); assert.equal(weekday(toDay('2027-02-08')), 1); assert.equal(add('2027-03-27', 2), '2027-03-29'); assert.equal(add('2028-02-28', 1), '2028-02-29');
});
test('a plan followed exactly ends on its last day', () => {
  for (const [n, days] of [[30], [60], [90], [29], [40, [1, 3, 5]], [7], [604], [1]]) {
    const start = '2027-01-04'; const end = endAfter(start, n, days); let p = createPlan({ start, end, days }); let read = 0; let last;
    for (let d = start; d <= end; d = add(d, 1)) { const s = statusOf(p, d); if (s.todayLeft) { assert.equal(s.first, read + 1); read = s.last; last = d; p = readTo(p, s.last, d); assert.equal(statusOf(p, d).todayLeft, 0, 'nothing more is asked on the same day'); } }
    assert.equal(read, PAGES, `${n} days`); assert.ok(last <= end); assert.ok(statusOf(p, end).finished);
  }
});
test('missed days are shared out and never reset the plan', () => {
  let p = createPlan({ start: '2027-02-08', end: '2027-03-08' }); assert.equal(statusOf(p, '2027-02-08').target, 21);
  p = readTo(p, 21, '2027-02-08'); const s = statusOf(p, '2027-02-13'); assert.equal(s.read, 21); assert.equal(s.first, 22); assert.equal(s.target, Math.ceil(583 / 24)); assert.equal(s.projected, statusOf(p, '2027-02-13').projected);
  const rest = createPlan({ start: '2027-01-04', end: '2027-03-01', days: [1] }); assert.equal(statusOf(rest, '2027-01-05').target, 0); assert.equal(statusOf(rest, '2027-01-05').readingDay, false);
});
test('progress can be corrected, and the projection follows the reader’s pace', () => {
  let p = createPlan({ start: '2027-01-01', end: '2027-03-01' }); p = readTo(p, 40, '2027-01-01'); p = readTo(p, 25, '2027-01-01'); assert.equal(p.log['2027-01-01'], 25); assert.equal(readTo(p, 0, '2027-01-01').log['2027-01-01'], undefined); assert.equal(readTo(p, 9999, '2027-01-02').done, 604);
  const half = readTo(createPlan({ start: '2027-01-01', end: '2027-01-30' }), 10, '2027-01-01'); assert.equal(statusOf(half, '2027-01-01').projected, add('2027-01-02', Math.ceil(594 / 10) - 1));
});
test('a finish date that has passed can be moved at the same daily amount', () => {
  let p = readTo(createPlan({ start: '2027-01-01', end: '2027-01-30' }), 300, '2027-01-20'); const s = statusOf(p, '2027-02-05'); assert.ok(s.over && s.target > 0); p = moveEnd(p, '2027-02-05'); const m = statusOf(p, '2027-02-05'); assert.equal(m.over, false); assert.ok(m.target <= s.planned + 1, `${m.target}`);
});
test('impossible plans are refused', () => { for (const o of [{ start: '2027-02-01', end: '2027-01-01' }, { start: '2027-01-01', end: '2027-02-01', days: [] }, { start: '2027-01-01', end: '2027-02-01', from: 700 }, { start: '2027-01-05', end: '2027-01-05', days: [1] }]) assert.throws(() => createPlan(o), RangeError); });
test('the page files hold the whole Quran exactly, in order', () => {
  const idx = data('mushaf/index'); assert.equal(idx.pages.length, 604); const all = []; for (let i = 0; i < 31; i++) all.push(...data(`mushaf/${i}`)); assert.equal(all.length, 604);
  const flat = all.flat(); const want = [...quran.verses.values()]; assert.equal(flat.length, 6236); flat.forEach(([s, a, ar, en], i) => { assert.equal(`${s}:${a}`, want[i].key); assert.equal(ar, want[i].ar); assert.equal(en, want[i].en); });
  all.forEach((p, i) => { assert.deepEqual(p[0].slice(0, 2), idx.pages[i]); for (const v of [p[0], p.at(-1)]) assert.equal(pageOf(idx.pages, v[0], v[1]), i + 1); });
  // Well-known pages of the Madani Mushaf.
  assert.equal(pageOf(idx.pages, 2, 255), 42); assert.equal(pageOf(idx.pages, 18, 1), 293); assert.equal(pageOf(idx.pages, 36, 1), 440); assert.equal(pageOf(idx.pages, 67, 1), 562); assert.deepEqual([idx.juz[0], idx.juz[1], idx.juz[6], idx.juz[29]], [1, 22, 121, 582]);
});
test('the thirty parts fill as pages are read', () => { const { juz } = data('mushaf/index'); const p = readTo(createPlan({ start: '2027-01-01', end: '2027-01-30' }), 45, '2027-01-01'); const j = juzState(p, juz); assert.deepEqual(j.slice(0, 4), ['done', 'done', 'part', '']); assert.equal(juzState(readTo(p, 604, '2027-01-02'), juz).every((x) => x === 'done'), true); assert.equal(juzState(createPlan({ start: '2027-01-01', end: '2027-01-30', from: 50 }), juz)[0], 'out'); });
test('revision comes back later when it was easy and tomorrow when it was not', () => {
  let i = passage({ s: 112, a: 1, b: 4, today: '2027-01-01', id: 'x' }); assert.equal(i.due, '2027-01-02'); const seen = [];
  for (let k = 0; k < 8; k++) { const d = i.due; i = review(i, true, d); seen.push(toDay(i.due) - toDay(d)); } assert.deepEqual(seen, [3, 7, 14, 30, 60, 120, 120, 120]);
  i = review(i, false, '2027-12-01'); assert.equal(i.due, '2027-12-02'); assert.equal(i.step, 0);
  const l = [passage({ s: 2, a: 1, b: 5, today: '2027-01-01', id: 'a' }), passage({ s: 2, a: 4, b: 8, today: '2027-01-01', id: 'b' })]; assert.equal(bySurah(l).get(2), 8, 'a verse counts once'); assert.equal(due(l, '2027-01-01').length, 0); assert.equal(due(l, '2027-01-02').length, 2); assert.equal(newOn(l, '2027-01-01'), 10);
});
test('calendar files follow the standard', () => {
  const f = calendarFile('Test, one', [{ id: 'a', at: new Date('2027-02-08T17:03:00Z'), title: 'Iftar; London', before: 10, note: 'https://ali.dir.so/ramadan '.repeat(5) }, { id: 'b', daily: '06:30', title: 'اقرأ وردك من القرآن اليوم بهدوء وتدبر ثم راجع ما حفظت', days: ['MO', 'FR'] }], new Date('2027-01-01T00:00:00Z'));
  assert.ok(f.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)); assert.match(f, /DTSTART:20270208T170300Z/); assert.match(f, /TRIGGER:-PT10M/); assert.match(f, /SUMMARY:Iftar\\; London/); assert.match(f, /DTSTART:\d{8}T063000\r\n/); assert.match(f, /RRULE:FREQ=WEEKLY;BYDAY=MO,FR/); assert.equal((f.match(/BEGIN:VEVENT/g)).length, (f.match(/END:VEVENT/g)).length);
});
