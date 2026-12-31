// The alerts that the Android and iPhone app hand to the phone, worked out without a phone.
import test from 'node:test';
import assert from 'node:assert/strict';

const box = new Map(); globalThis.window = globalThis; globalThis.localStorage ??= { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
globalThis.document ??= { documentElement: { lang: 'en', dataset: {} }, addEventListener() {}, querySelector: () => null }; globalThis.location ??= { hostname: 'app.ali.dir.so', pathname: '/' }; globalThis.addEventListener ??= () => {};
const { plan, tidy, ours, ROOM, TEST, DAILY } = await import('../../assets/js/alert-plan.js');
const { PRAYERS, timesFor, placeDate } = await import('../../assets/js/prayer-core.js');

const LONDON = { name: 'London', lat: 51.507, lng: -0.128, tz: 'Europe/London', cc: 'GB', method: 'MoonsightingCommittee', madhab: 'shafi' }; const NOW = new Date('2027-03-10T09:00:00Z');
const all = (over = {}) => ({ p: Object.fromEntries(PRAYERS.map((k) => [k, { on: true, sound: 'tone', before: 0, ...over }])), days: {}, own: '', focus: false }); const prayers = (l) => l.filter((x) => x.prayer);

test('the alerts are the times of the timetable, in order, and none lies in the past', () => {
  const list = prayers(plan({ place: LONDON, alerts: all(), now: NOW })); assert.equal(list[0].prayer, 'dhuhr'); assert.ok(list.every((x) => x.at > NOW)); assert.ok(list.every((x, i) => !i || x.at >= list[i - 1].at));
  const day = placeDate(LONDON, NOW); const t = timesFor(LONDON, day); assert.deepEqual(list.slice(0, 4).map((x) => +x.at), ['dhuhr', 'asr', 'maghrib', 'isha'].map((k) => +t[k])); assert.equal(list.length, 29 * 5 + 4);
});
test('each prayer of each day keeps its number, so setting it twice never doubles it', () => {
  const a = plan({ place: LONDON, alerts: all({ before: 15 }), now: NOW }); assert.equal(new Set(a.map((x) => x.id)).size, a.length); assert.ok(a.every((x) => Number.isInteger(x.id) && x.id > 0 && x.id < 2 ** 31 && ours(x.id) && x.id !== TEST));
  const later = plan({ place: LONDON, alerts: all({ before: 15 }), now: new Date(+NOW + 26 * 36e5) }); const at = new Map(a.filter((x) => x.prayer).map((x) => [x.id, +x.at])); const both = prayers(later).filter((x) => at.has(x.id)); assert.ok(both.length > 100); assert.ok(both.every((x) => at.get(x.id) === +x.at));
  const moved = plan({ place: { ...LONDON, name: 'Cairo', lat: 30.044, lng: 31.236, tz: 'Africa/Cairo', method: 'Egyptian' }, alerts: all({ before: 15 }), now: NOW }); const same = prayers(moved).filter((x) => at.has(x.id)); assert.ok(same.length > 100, 'another place uses the same numbers with other times'); assert.ok(same.every((x) => at.get(x.id) !== +x.at));
});
test('an iPhone gets no more than it can hold, the nearest first, and a word at the end to open the app', () => {
  const l = plan({ place: LONDON, alerts: { ...all({ before: 10 }), days: { quran: '20:00', own: '21:00' }, own: 'Call my mother' }, now: NOW, room: ROOM.ios }); assert.equal(l.length, ROOM.ios); assert.ok(l.length < 64); assert.deepEqual(l.filter((x) => x.daily).map((x) => [x.id, x.daily, x.title]), [[DAILY.quran.id, '20:00', 'Quran reading'], [DAILY.own.id, '21:00', 'Call my mother']]);
  const last = l.at(-1); assert.match(last.title, /Open the app/); assert.ok(last.at > l.at(-2).at); const full = plan({ place: LONDON, alerts: all({ before: 10 }), now: NOW }); assert.deepEqual(prayers(l).map((x) => x.id), prayers(full).slice(0, prayers(l).length).map((x) => x.id));
});
test('each prayer is set by itself: off, its sound, and an early reminder', () => {
  const a = all(); a.p.fajr.on = false; a.p.asr = { on: true, sound: 'silent', before: 30 }; a.focus = true; const l = prayers(plan({ place: LONDON, alerts: a, now: NOW })); assert.ok(!l.some((x) => x.prayer === 'fajr'));
  const asr = l.filter((x) => x.prayer === 'asr').slice(0, 2); assert.equal(+asr[1].at - +asr[0].at, 30 * 6e4); assert.match(asr[0].title, /^Asr is at/); assert.match(asr[1].title, /^It is time for Asr/); assert.equal(asr[1].url, '/focus?p=asr'); assert.ok(asr.every((x) => x.sound === 'silent')); assert.equal(l.find((x) => x.prayer === 'isha').sound, 'tone');
});
test('the clock change in spring moves nothing: every alert is the moment of the prayer', () => {
  const l = prayers(plan({ place: LONDON, alerts: all(), now: new Date('2027-03-26T12:30:00Z') })); const hour = (x) => Number(x.at.toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Europe/London' })); const dhuhr = l.filter((x) => x.prayer === 'dhuhr'); assert.equal(hour(dhuhr[0]), 12); assert.equal(hour(dhuhr[3]), 13);
});
test('damaged settings become sensible ones, and without a place only the daily reminders are set', () => {
  assert.deepEqual(tidy({ p: { fajr: { sound: 'siren', before: 7 }, asr: { on: false } }, days: { quran: '25:00', morning: '06:30', other: '10:00' }, own: 'x'.repeat(200) }), { ...all(), p: { ...all().p, asr: { on: false, sound: 'tone', before: 0 } }, days: { morning: '06:30' }, own: 'x'.repeat(80) });
  assert.deepEqual(tidy(null), all()); assert.deepEqual(plan({ place: null, alerts: { days: { quran: '20:00', own: '09:00' } }, now: NOW }).map((x) => x.id), [DAILY.quran.id]);
});
test('far north, where a time may not exist, nothing invalid is set', () => {
  for (const now of ['2027-06-21T10:00:00Z', '2027-12-21T10:00:00Z']) for (const x of prayers(plan({ place: { name: 'Tromsø', lat: 69.65, lng: 18.96, tz: 'Europe/Oslo', cc: 'NO', method: 'MuslimWorldLeague', madhab: 'shafi' }, alerts: all({ before: 5 }), now: new Date(now) }))) assert.ok(Number.isFinite(+x.at));
});
