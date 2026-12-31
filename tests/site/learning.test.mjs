// The Foundations questions, the 30-day programme and the path suggestions.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window ??= { addEventListener() {} }; globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { subjects, lessonCount } = await import('../../src/content/foundations.mjs');
const { goals } = await import('../../src/content/change.mjs');
const C = await import('../../assets/js/change-core.js');
const { suggest } = await import('../../assets/js/paths.js');

test('every Foundations lesson has sources, one right answer and a reason', () => {
  const all = subjects.flatMap((s) => s.lessons); assert.equal(all.length, 20); assert.equal(lessonCount, 20); assert.equal(new Set(all.map((l) => l.id)).size, 20);
  for (const l of all) { assert.ok(l.options.length >= 3 && l.options[l.a] && l.why.length > 20, l.id); assert.match(l.body, /\[\[(q|h):/, `${l.id} has a source`); }
});
test('each goal has four steps and a source', () => { for (const g of goals) { assert.equal(g.steps.length, 4); assert.match(g.ref, /^[qh]:/); } });
test('the 30 days follow the calendar and forgive gaps', () => {
  const c = { start: '2027-01-01', goals: [{ id: 'quran' }], done: { '2027-01-01': ['quran'], '2027-01-03': ['quran'], '2027-01-04': [] }, review: {} };
  assert.deepEqual(C.state(c, '2027-01-03'), { day: 3, week: 1, active: 2, over: false, away: -1, last: '2027-01-03', reviewDue: null });
  const s = C.state(c, '2027-01-12'); assert.equal(s.day, 12); assert.equal(s.week, 2); assert.equal(s.away, 8); assert.equal(s.reviewDue, 1);
  const r = C.resume(c, '2027-01-12'); const x = C.state(r, '2027-01-12'); assert.equal(x.day, 4); assert.equal(x.active, 2); assert.equal(x.reviewDue, null);
  assert.equal(C.state(c, '2027-01-31').over, true); assert.equal(C.state(c, '2027-01-30').over, false); assert.equal(C.state({ ...c, review: { 1: [''] } }, '2027-01-14').reviewDue, 2);
  assert.deepEqual([[1, 0], [4, 0], [4, 1], [1, -2], [2, 1]].map(([w, l]) => C.stepOf(goals[0], w, l)), [0, 3, 3, 0, 2]);
});
test('answers lead to a sensible path', () => {
  assert.equal(suggest({ level: 'new', subjects: ['rulings'], minutes: 5 }).path, 'learn'); assert.equal(suggest({ level: 'return', subjects: [], minutes: 5 }).path, 'change');
  assert.deepEqual(suggest({ level: 'more', subjects: ['history', 'quran'], minutes: 30 }), { path: 'foundations', subject: 'history', extra: ['plan', 'change'] }); assert.equal(suggest({ level: 'basics', subjects: ['prayer'], minutes: 10 }).path, 'learn');
});
