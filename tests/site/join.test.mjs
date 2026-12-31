// Joining the copies of two devices, including changes made on both without a connection.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KEYS, REMEMBER, equal, join, note } from '../../assets/js/join.js';

/** A device: what it holds, with the time of every change. */
const device = (data = {}) => ({ data, set(key, value, at) { this.data = { ...this.data, when: note(this.data.when, key, this.data[key], value, at), [key]: value }; if (value === undefined) delete this.data[key]; }, get(remote, now = 1e12) { const { when, ...rest } = join(this.data, remote, now); this.data = { ...this.data, ...rest, when }; for (const k of Object.keys(this.data)) if (this.data[k] === undefined) delete this.data[k]; } });
const both = (a, b) => { a.get(b.data); b.get(a.data); const clean = (d) => { const { when: _, ...x } = d.data; return x; }; const sort = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort().map(([k, v]) => [k, sort(v)])) : x); assert.deepEqual(sort(clean(a)), sort(clean(b)), 'both devices end with the same'); return a.data; };

test('the newest word on each prayer counts, whoever syncs first', () => {
  for (const order of [0, 1]) { const a = device(); const b = device(); a.set('prayers', { d1: { fajr: true, dhuhr: true } }, 10); both(a, b); a.set('prayers', { d1: { fajr: true, dhuhr: false } }, 20); b.set('prayers', { d1: { fajr: true, dhuhr: true, asr: true } }, 30); const r = order ? both(a, b) : both(b, a); assert.deepEqual(r.prayers, { d1: { fajr: true, dhuhr: false, asr: true } }, 'the correction stays, the other device’s addition too'); }
});
test('something deleted does not come back from the other device', () => {
  const a = device(); const b = device(); a.set('intentions', [{ id: 'x', text: 'one', done: {} }, { id: 'y', text: 'two', done: {} }], 1); a.set('fasts', { d1: { s: 'done' } }, 1); a.set('plan', { from: 1, updated: 1 }, 1); a.set('hifz', { target: 5, items: [{ id: '1:1-7', log: [[1]] }, { id: '112:1-4', log: [[1]] }] }, 1); both(a, b);
  a.set('intentions', [{ id: 'y', text: 'two', done: {} }], 5); a.set('fasts', {}, 5); a.set('plan', undefined, 5); a.set('hifz', { target: 5, items: [{ id: '1:1-7', log: [[1]] }] }, 5); b.set('intentions', [{ id: 'x', text: 'one', done: {} }, { id: 'y', text: 'two', done: { d2: true } }], 4); const r = both(b, a);
  assert.deepEqual(r.intentions, [{ id: 'y', text: 'two', done: { d2: true } }]); assert.deepEqual(r.fasts, {}); assert.equal(r.plan, undefined); assert.deepEqual(r.hifz.items.map((i) => i.id), ['1:1-7']);
  const c = device(); const d = device(); c.set('intentions', [{ id: 'x', text: 'one' }], 1); both(c, d); c.set('intentions', [], 5); d.set('intentions', [{ id: 'x', text: 'changed later' }], 9); assert.equal(both(c, d).intentions[0].text, 'changed later', 'a later change counts more than an earlier deletion');
});
test('a newer reading position reaches the other device, and an older one does not', () => {
  const a = device(); const b = device(); a.set('reading', { last: { s: 2, a: 5 }, read: { 1: 1 } }, 10); both(a, b); b.set('reading', { last: { s: 3, a: 9 }, read: { 1: 1, 2: 1 } }, 20); assert.equal(both(a, b).reading.last.s, 3); a.set('reader', { size: 3 }, 30); assert.equal(both(b, a).reader.size, 3);
});
test('what was saved before the times existed is joined, and nothing is lost', () => {
  const a = device({ prayers: { d1: { fajr: true } }, learn: { 1: true }, reading: { last: { s: 1 } }, intentions: [{ id: 'x', done: {} }], fasts: { d1: { s: 'done', n: 1 } } }); const b = device({ prayers: { d1: { asr: true }, d2: { fajr: true } }, learn: { 2: true }, intentions: [{ id: 'y', done: {} }], fasts: { d1: { why: 'x' } }, khatm: [{ end: 'e' }] }); a.get(b.data);
  assert.deepEqual(a.data.prayers, { d1: { fajr: true, asr: true }, d2: { fajr: true } }); assert.deepEqual(Object.keys(a.data.learn), ['1', '2']); assert.equal(a.data.intentions.length, 2); assert.deepEqual(a.data.fasts.d1, { why: 'x', s: 'done', n: 1 }); assert.equal(a.data.reading.last.s, 1); assert.equal(a.data.khatm.length, 1);
});
test('quiz results, the 30 days and revision keep the work of both devices', () => {
  const a = device(); const b = device(); a.set('quiz', { best: { easy: 5, hard: 1 }, played: 4 }, 1); b.set('quiz', { best: { easy: 3, hard: 7 }, played: 6 }, 2); a.set('change', { start: 's', goals: [1], done: { d1: ['quran'] } }, 1); b.set('change', { start: 's', goals: [1, 2], done: { d2: ['dhikr'] } }, 2); a.set('hifz', { target: 1, items: [{ id: 'q', log: [1, 2, 3] }] }, 1); b.set('hifz', { target: 4, items: [{ id: 'q', log: [1] }] }, 2);
  const r = both(a, b); assert.deepEqual(r.quiz, { best: { easy: 5, hard: 7 }, played: 6 }); assert.deepEqual(r.change, { start: 's', goals: [1, 2], done: { d1: ['quran'], d2: ['dhikr'] }, review: {} }); assert.equal(r.hifz.items[0].log.length, 3); assert.equal(r.hifz.target, 4);
});
test('a wrong clock and damaged copies do no lasting harm', () => {
  const a = device(); const b = device(); const now = 1e12; a.set('reading', { last: { s: 9 } }, now + 1e11); b.set('reading', { last: { s: 1 } }, now); b.get(a.data, now); assert.ok(b.data.when.reading <= now + 60_000); b.set('reading', { last: { s: 2 } }, now + 120_000); a.get(b.data, now + 120_000); assert.ok([2, 9].includes(a.data.reading.last.s));
  for (const bad of [{ prayers: 5, when: 'x' }, { intentions: { a: 1 }, hifz: null }, { when: { prayers: 3, reading: 'soon' } }, { fasts: [1, 2] }, {}]) assert.ok(join({ prayers: { d: { fajr: true } } }, bad).prayers.d.fajr, JSON.stringify(bad));
  const t = note({ prayers: { 'old/fajr': 1 } }, 'prayers', {}, { d: { fajr: true } }, REMEMBER + 10); assert.deepEqual(Object.keys(t.prayers), ['d/fajr'], 'old times are cleared away'); assert.equal(new Set(KEYS).size, KEYS.length);
});
test('two devices agree after one round, so they do not answer each other for ever', () => {
  const A = { prayers: { d: { fajr: true } }, fasts: { d1: { s: 'done' } }, intentions: [{ id: 'a', text: 'mine', done: { d: true } }, { id: 'b', done: {} }], reading: { last: { s: 1 } }, plan: { updated: 5, done: 1 }, hifz: { target: 3, items: [{ id: 'q', log: [1], ease: 2 }] }, change: { start: 's', done: { d: ['x'] } }, quiz: { best: { a: 1 }, daily: 1 } };
  const B = { prayers: { d: { fajr: false } }, fasts: { d1: { s: 'missed' } }, intentions: [{ id: 'b', done: { e: true } }, { id: 'a', text: 'other', done: { d: false } }], reading: { last: { s: 2 } }, plan: { updated: 5, done: 2 }, hifz: { target: 4, items: [{ id: 'q', log: [2], ease: 1 }] }, change: { start: 's', done: { d: ['y'] } }, quiz: { best: { b: 2 }, daily: 2 } };
  const one = join(A, B); const two = join(B, one); assert.ok(equal(one, two), JSON.stringify([one, two])); assert.ok(equal(join(one, two), one)); assert.ok(equal(join(B, A), one), 'whoever is first'); assert.ok(!equal({ dash: { order: [1, 2] } }, { dash: { order: [2, 1] } }), 'an order that someone chose is a change');
});
