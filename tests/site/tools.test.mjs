// The calculations behind the daily tools: when a prayer ends, plans for missed prayers, daily questions and cards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FIVE, KINDS, answered, ask, cards, dayName, dayNumber, inTime, night, outlook, session, turn } from '../../assets/js/tools-core.js';
import { checkNames, names } from '../../src/content/names.mjs';

// The shared modules expect a browser; these calculations need nothing from it.
const nothing = () => {}; globalThis.localStorage = { getItem: () => null, setItem: nothing, removeItem: nothing }; globalThis.addEventListener ??= nothing; globalThis.window ??= globalThis; globalThis.document ??= { documentElement: { lang: 'en', dataset: {} }, addEventListener: nothing, querySelector: () => null, querySelectorAll: () => [] }; globalThis.location ??= { pathname: '/', search: '', hash: '', href: 'https://ali.dir.so/', origin: 'https://ali.dir.so' };
const P = await import('../../assets/js/prayer-core.js');
const place = (o) => ({ name: 'x', lat: 51.507, lng: -0.128, tz: 'Europe/London', method: 'MoonsightingCommittee', madhab: 'shafi', ...o });
const PLACES = { London: place(), Makkah: place({ lat: 21.4225, lng: 39.8262, tz: 'Asia/Riyadh', method: 'UmmAlQura' }), Karachi: place({ lat: 24.86, lng: 67.01, tz: 'Asia/Karachi', method: 'Karachi', madhab: 'hanafi' }), Sydney: place({ lat: -33.87, lng: 151.21, tz: 'Australia/Sydney', method: 'MuslimWorldLeague' }), 'New York': place({ lat: 40.71, lng: -74.01, tz: 'America/New_York', method: 'NorthAmerica' }), Jakarta: place({ lat: -6.2, lng: 106.85, tz: 'Asia/Jakarta', method: 'Singapore' }) };
const json = (f) => JSON.parse(readFileSync(new URL(`../../assets/data/${f}.json`, import.meta.url), 'utf8'));

test('at every moment of the day exactly one rule applies, without gaps, in six places through the year', () => {
  for (const [name, p] of Object.entries(PLACES)) for (const m of [0, 2, 5, 8, 11]) {
    let was = null; const seen = new Set(); const start = Date.UTC(2026, m, 20, 0, 0);
    for (let i = 0; i < 26 * 60; i += 4) {
      const now = new Date(start + i * 6e4); const c = P.current(p, now); const at = `${name} ${now.toISOString()}`;
      if (c) { seen.add(c.key); assert.ok(c.from <= now && now < c.to, `${at}: inside its own time`); }
      if (was && c && c.key !== was.key) assert.equal(+c.from, +was.to, `${at}: ${c.key} begins when ${was.key} ends`);
      if (!c) { const t = P.timesFor(p, P.placeDate(p, now)); assert.ok(now >= t.sunrise && now < t.dhuhr, `${at}: empty only between sunrise and Dhuhr`); }
      was = c;
    }
    assert.deepEqual([...seen].sort(), [...FIVE].sort(), name);
  }
});
test('the ends follow Sahih Muslim 612: Isha to the middle of the night, then late until Fajr, across midnight', () => {
  const p = PLACES.London; const day = new Date(2026, 11, 30, 12); const t = P.timesFor(p, day); const fajr = P.timesFor(p, new Date(2026, 11, 31, 12)).fajr; const middle = (+t.maghrib + +fajr) / 2;
  const evening = P.current(p, new Date(+t.isha + 6e4)); assert.equal(evening.key, 'isha'); assert.ok(Math.abs(+evening.to - middle) < 1000); assert.equal(+evening.last, +fajr); assert.ok(!evening.late);
  const late = P.current(p, new Date(middle + 6e4)); assert.equal(late.late, true); assert.equal(+late.to, +fajr); // after midnight, on the next date
  assert.equal(P.current(p, new Date(+t.asr + 6e4)).to.getTime(), +t.maghrib); assert.equal(P.current(p, new Date(+t.sunrise - 6e4)).key, 'fajr'); assert.equal(P.current(p, new Date(+t.sunrise + 6e4)), null);
});
test('the hanafi Asr and changes by hand move the end of Dhuhr', () => {
  const day = new Date(2026, 5, 10, 12); const a = P.timesFor(PLACES.London, day); const b = P.timesFor(place({ madhab: 'hanafi' }), day); assert.ok(b.asr - a.asr > 30 * 6e4); const c = P.timesFor(place({ adj: { asr: 10 } }), day); assert.equal(c.asr - a.asr, 10 * 6e4);
  const mid = new Date((+a.asr + +b.asr) / 2); assert.equal(P.current(PLACES.London, mid).key, 'asr'); assert.equal(P.current(place({ madhab: 'hanafi' }), mid).key, 'dhuhr');
});
test('the day the clocks change keeps every prayer in order, and far north nothing breaks', () => {
  for (const d of [new Date(2026, 2, 29, 12), new Date(2026, 9, 25, 12)]) { const t = P.timesFor(PLACES.London, d); const v = Object.values(t).map(Number); assert.deepEqual([...v].sort((a, b) => a - b), v); assert.ok(t.isha - t.fajr < 24 * 36e5); }
  for (const m of [0, 5, 11]) for (let h = 0; h < 24; h += 3) assert.doesNotThrow(() => P.current(place({ lat: 69.65, lng: 18.96, tz: 'Europe/Oslo' }), new Date(Date.UTC(2026, m, 21, h))));
});
test('a device on another time than the chosen place is noticed, also in summer', () => {
  const now = new Date(Date.UTC(2026, 6, 1, 9)); assert.equal(P.offset('Europe/London', now), 60); assert.equal(P.offset('Asia/Karachi', now), 300); assert.equal(P.offset('America/New_York', now), -240);
  assert.equal(P.travelled(PLACES.London, now, 'Europe/London'), false); assert.equal(P.travelled(PLACES.London, now, 'Asia/Karachi'), true); assert.equal(P.travelled(PLACES.London, now, 'Africa/Lagos'), false); assert.equal(P.travelled(place({ tz: 'Not/AZone' }), now, 'Europe/London'), false);
});

const T = '2026-12-31'; // a Thursday
test('missed prayers: the projection follows the estimate, the pace and the chosen days', () => {
  const owed = { fajr: { min: 10, max: 20 }, asr: { min: 5, max: 5 } }; let o = outlook({ owed, plan: { n: 1, mode: 'each' } }, T);
  assert.deepEqual([o.total.min, o.total.max], [15, 25]); assert.equal(o.from, dayName(dayNumber(T) + 9)); assert.equal(o.to, dayName(dayNumber(T) + 19)); // the first of ten days is today
  o = outlook({ owed, plan: { n: 5, mode: 'any' } }, T); assert.equal(o.from, dayName(dayNumber(T) + 2)); assert.equal(o.to, dayName(dayNumber(T) + 4));
  o = outlook({ owed: { fajr: { min: 3, max: 3 } }, plan: { n: 1, mode: 'each', days: [5] } }, T); assert.equal(o.to, '2027-01-15'); // the third Friday
  o = outlook({ owed: { fajr: { min: 14, max: 14 } }, plan: { n: 1, mode: 'each', days: [1, 4] } }, T); assert.equal(new Date(`${o.to}T00:00Z`).getUTCDay(), 1); assert.equal(o.to, '2027-02-15');
});
test('missed prayers: what was made up is taken off, never below nothing, and a pause stops the projection', () => {
  const q = { owed: { fajr: { min: 2, max: 6 } }, '2026-12-30': { fajr: 3 }, [T]: { fajr: 1, asr: 2 } }; const o = outlook(q, T);
  assert.deepEqual(o.left.fajr, { min: 0, max: 2 }); assert.equal(o.today.fajr, 1); assert.equal(o.madeAll, 6); assert.deepEqual(o.left.asr, { min: 0, max: 0 }); assert.deepEqual(o.log, [[T, 3], ['2026-12-30', 3]]); assert.equal(o.from, T);
  assert.equal(outlook({ ...q, plan: { paused: true } }, T).to, null); assert.equal(outlook({}, T).any, false); assert.equal(outlook(undefined, T).to, null);
  assert.equal(outlook({ owed: { fajr: { min: 'x', max: -4 } }, junk: 3, '2026-12-01': 'y' }, T).total.max, 0); assert.equal(outlook({ owed: { fajr: { min: 99999, max: 99999 } } }, T).to, null, 'more than two centuries is not given as a date');
  assert.equal(inTime({ years: 1, months: 2, days: 3 }), 354 + 60 + 3); assert.equal(inTime({ years: '', months: 'x' }), 0);
});

test('similar verses: every pair has two different endings, both really in the Quran, and the free set is part of the whole', () => {
  const free = json('similar'); const full = JSON.parse(readFileSync(new URL('../../server/data/similar.json', import.meta.url), 'utf8')); const ar = json('verses-ar'); const text = (ref) => { const [s, a] = ref.split(':'); return ar[s - 1][a - 1]; };
  assert.equal(free.pairs.length, 40); assert.equal(full.pairs.length, full.all); assert.equal(free.review, null, 'nobody has reviewed the list, so the page must say so'); const ids = new Set(full.pairs.map((p) => p.id)); assert.ok(free.pairs.every((p) => ids.has(p.id)));
  for (const p of full.pairs) { assert.notEqual(p.a.next, p.b.next, p.id); for (const x of [p.a, p.b]) { assert.ok(text(x.ref).includes(x.text), `${x.ref}: the text is the one in the Quran file`); assert.ok(x.text.includes(`${x.start} ${x.next}`), `${x.ref}: the ending follows the beginning`); assert.ok(x.marks.every((i) => i < x.text.split(' ').length)); } }
});
test('similar verses: five different questions a day, and what was missed or kept comes back first', () => {
  const { pairs } = json('similar'); const a = session(pairs, {}, T); assert.equal(new Set(a.map((q) => q.pair.id)).size, 5); assert.deepEqual(a.map((q) => q.pair.id), session(pairs, {}, T).map((q) => q.pair.id)); assert.notDeepEqual(a.map((q) => q.pair.id), session(pairs, {}, '2027-01-01').map((q) => q.pair.id)); assert.notDeepEqual(a.map((q) => q.pair.id), session(pairs, {}, T, 5, 1).map((q) => q.pair.id));
  const id = pairs[33].id; assert.equal(session(pairs, { [id]: { m: 1, d: '2026-12-01' } }, T)[0].pair.id, id); assert.ok(!session(pairs, { [id]: { m: 1, d: T } }, T).slice(0, 1).some((q) => q.pair.id === id)); assert.doesNotThrow(() => session(pairs, { gone: { m: 1 }, x: null }, T));
  const seen = new Set(); for (let d = 0; d < 8; d++) for (const q of session(pairs, {}, dayName(dayNumber(T) + d))) seen.add(q.pair.id); assert.equal(seen.size, 40, 'eight days show the whole free set once'); const sides = new Set(pairs.map((p, i) => ask(p, i).side + ask(p, i).options[0])); assert.equal(sides.size, 4, 'neither the side nor the place of the answer is always the same');
  assert.deepEqual(answered({ t: 1, r: 0, m: 1, k: 1 }, true, T), { t: 2, r: 1, k: 1, m: undefined, d: T }); assert.equal(answered(undefined, false, T).m, 1);
});

test('between prayers: one card of each kind, the same all through one part of the day, each with its source', () => {
  const data = json('moments'); const list = cards(data, {}, T, 3); assert.deepEqual(list.map((c) => c.kind), KINDS); assert.deepEqual(list, cards(data, {}, T, 3)); assert.notDeepEqual(list, cards(data, {}, T, 4)); assert.deepEqual(cards(data, { hadith: 'off', name: 'off' }, T, 3).map((c) => c.kind), ['verse', 'dhikr']); assert.deepEqual(cards(data, Object.fromEntries(KINDS.map((k) => [k, 'off'])), T, 3), []);
  let n = 0; for (let i = 0; i < 90; i++) n += cards(data, { hadith: 'less' }, dayName(dayNumber(T) + Math.floor(i / 6)), i % 6).filter((c) => c.kind === 'hadith').length; assert.equal(n, 30, 'less often means one time in three');
  for (const h of data.hadith) { assert.ok(['sahih', 'hasan'].includes(h.grade) && h.ar && h.en && h.titleAr, h.id); assert.match(h.label, /\d/); } for (const d of data.dhikr) { assert.ok(d.ar && d.en && d.label && d.set); assert.equal(d.en.split('(').length, d.en.split(')').length); }
  const seen = new Set(); for (let i = 0; i < data.hadith.length; i++) seen.add(turn(data.hadith, 1000 + i).id); assert.equal(seen.size, data.hadith.length, 'no card returns before all have been shown');
  for (const v of [...data.verse, ...data.name.map((x) => ({ ref: x.ref, ar: x.verse }))]) { const [s, a] = v.ref.split('-')[0].split(':'); assert.ok(v.ar.startsWith(json('verses-ar')[s - 1][a - 1]), v.ref); }
});
test('the 99 Names: each word is in the verse it names, and a wrong one is caught', () => {
  const simple = new Map(readFileSync(new URL('../../data/quran/quran-simple.txt', import.meta.url), 'utf8').split('\n').filter((l) => /^\d+\|/.test(l)).map((l) => { const [s, a, t] = l.split('|'); return [`${s}:${a}`, t]; }));
  assert.deepEqual(checkNames((r) => simple.get(r)), []); assert.equal(names.length, 99); assert.ok(names.every((n) => n.en && n.meaning && n.ar && (n.ref ? ['name', 'meaning'].includes(n.kind) : n.kind === null)));
  assert.ok(checkNames((r) => (r === '112:2' ? simple.get('112:1') : simple.get(r))).some((x) => x.includes('as-Samad')));
});
test('the night belongs to the day before it until four in the morning', () => { assert.equal(night(new Date(2026, 11, 31, 23, 30)), '2026-12-31'); assert.equal(night(new Date(2027, 0, 1, 1, 0)), '2026-12-31'); assert.equal(night(new Date(2027, 0, 1, 4, 0)), '2027-01-01'); });
