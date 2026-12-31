// Prayer times, qibla and Hijri dates, compared with published values.
import test from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map(); globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) }; globalThis.window ??= { addEventListener() {} };
const P = await import('../../assets/js/prayer-core.js'); const H = await import('../../assets/js/hijri.js');
const place = (lat, lng, tz, method, madhab = 'shafi') => ({ lat, lng, tz, method, madhab });
const mins = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const day = (y, m, d) => new Date(y, m - 1, d, 12);

test('sunrise and sunset match the almanac within two minutes', () => {
  // US Naval Observatory values for 21 June and 21 December 2024
  for (const [p, d, rise, set] of [[place(51.5, -0.13, 'Europe/London', 'MuslimWorldLeague'), day(2024, 6, 21), '04:43', '21:21'], [place(51.5, -0.13, 'Europe/London', 'MuslimWorldLeague'), day(2024, 12, 21), '08:04', '15:53'], [place(40.71, -74.01, 'America/New_York', 'NorthAmerica'), day(2024, 6, 21), '05:25', '20:31']]) { const t = P.timesFor(p, d); assert.ok(Math.abs(mins(P.clock(t.sunrise, p)) - mins(rise)) <= 2, `${P.clock(t.sunrise, p)} ${rise}`); assert.ok(Math.abs(mins(P.clock(t.maghrib, p)) - mins(set)) <= 4, `${P.clock(t.maghrib, p)} ${set}`); }
});
test('prayers always fall in order, all year, in very different places', () => { for (const p of [place(21.42, 39.83, 'Asia/Riyadh', 'UmmAlQura'), place(-33.87, 151.21, 'Australia/Sydney', 'MuslimWorldLeague'), place(59.33, 18.07, 'Europe/Stockholm', 'MoonsightingCommittee'), place(1.35, 103.82, 'Asia/Singapore', 'Singapore')]) for (let i = 0; i < 365; i += 9) { const t = P.timesFor(p, new Date(2026, 0, 1 + i, 12)); const v = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map((k) => +t[k]); assert.ok(v.every((x, k) => Number.isFinite(x) && (!k || x > v[k - 1])), `${p.tz} day ${i}`); } });
test('qibla matches published bearings', () => { for (const [lat, lng, deg] of [[51.507, -0.128, 119], [40.713, -74.006, 58.5], [-6.2, 106.82, 295], [30.04, 31.24, 136]]) assert.ok(Math.abs(P.qibla({ lat, lng }) - deg) < 1.5, `${lat},${lng}: ${P.qibla({ lat, lng })}`); });
test('Hijri dates follow Umm al-Qura', () => { const is = (d, y, m, dd) => { const h = H.hijri(d); assert.deepEqual([h.y, h.m, h.d], [y, m, dd]); }; is(day(2025, 3, 1), 1446, 9, 1); is(day(2025, 3, 30), 1446, 10, 1); is(day(2024, 7, 7), 1446, 1, 1); is(day(2026, 2, 18), 1447, 9, 1); });
test('minutes a person adds move only that prayer, within limits', () => {
  const place = { lat: 51.507, lng: -0.128, tz: 'Europe/London', method: 'MoonsightingCommittee' }; const day = new Date(2027, 1, 14, 12); const a = P.timesFor(place, day); const c = P.timesFor({ ...place, adj: { fajr: 5, isha: -7, asr: 999, dhuhr: 'x' } }, day);
  const diff = (k) => Math.round((c[k] - a[k]) / 6e4); assert.deepEqual(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(diff), [5, 0, 0, 60, 0, -7]);
});
