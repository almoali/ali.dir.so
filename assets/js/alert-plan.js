// Which alerts the app gives to the phone: worked out here, set by alerts.js, and tested without a phone.
// The times come from the same timetable as every page (prayer-core.js). There is no second calculation.
import { NAMES, PRAYERS, clock, placeDate, timesFor } from './prayer-core.js';
import { addDays } from './hijri.js';
import { t } from './i18n.js';

export const SOUNDS = ['tone', 'phone', 'vibrate', 'silent']; export const BEFORE = [0, 5, 10, 15, 20, 30, 45];
/** Alerts that come every day at a time the person sets. The numbers are part of the alert's id and never change. */
export const DAILY = { quran: { id: 1, title: 'Quran reading', at: '20:00', url: '/mushaf' }, morning: { id: 2, title: 'Morning adhkar', at: '07:00', url: '/duas' }, evening: { id: 3, title: 'Evening adhkar', at: '17:30', url: '/duas' }, own: { id: 4, title: 'My own reminder', at: '21:00', url: '/' } };
/** An iPhone keeps 64 waiting alerts for each app and drops the rest. Android allows 500; a month is enough. */
export const ROOM = { ios: 60, android: 300 }; const DAYS = 30;
export const TEST = 8; const LAST = 9; const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** The settings, complete and within bounds, whatever was stored. */
export function tidy(a) {
  const p = Object.fromEntries(PRAYERS.map((k) => { const x = a?.p?.[k] ?? {}; return [k, { on: x.on !== false, sound: SOUNDS.includes(x.sound) ? x.sound : 'tone', before: BEFORE.includes(x.before) ? x.before : 0 }]; }));
  const days = Object.fromEntries(Object.keys(DAILY).filter((k) => TIME.test(a?.days?.[k] ?? '')).map((k) => [k, a.days[k]]));
  return { p, days, own: String(a?.own ?? '').slice(0, 80), focus: a?.focus === true };
}
/** The same prayer on the same day always has the same number, so setting it again replaces it and never doubles it. */
const number = (day, k, early) => Math.round(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 864e5) * 10 + PRAYERS.indexOf(k) * 2 + (early ? 1 : 0);
export const ours = (id) => id < 10 || id > 100_000;
/** Every number that an alert of these weeks can have, given or not. */
export const numbers = (now = new Date()) => { const from = number(addDays(now, -2), PRAYERS[0]); return [...Object.values(DAILY).map((x) => x.id), LAST, ...Array.from({ length: (DAYS + 4) * 10 }, (_, i) => from + i)]; };

/** The alerts from now on, in order: { id, at or daily, title, body, url, prayer?, sound }. */
export function plan({ place, alerts, now = new Date(), room = ROOM.android }) {
  const a = tidy(alerts); const daily = Object.entries(a.days).filter(([k]) => k !== 'own' || a.own.trim()).map(([k, time]) => ({ id: DAILY[k].id, daily: time, title: k === 'own' ? a.own.trim() : t(DAILY[k].title), body: '', url: DAILY[k].url, sound: 'phone' }));
  const list = []; const first = place && placeDate(place, now);
  // Yesterday as well: far from the equator, or in another time zone, Isha can fall after midnight.
  if (place) for (let i = -1; i < DAYS; i++) {
    const day = addDays(first, i); const x = timesFor(place, day);
    for (const k of PRAYERS) {
      const { on, sound, before } = a.p[k]; if (!on || Number.isNaN(+x[k])) continue; const url = a.focus ? `/focus?p=${k}` : '/prayer'; const what = { prayer: t(NAMES[k]), time: clock(x[k], place) };
      list.push({ id: number(day, k), at: x[k], title: t('It is time for {prayer}', what), body: `${what.time} · ${place.name}`, url, prayer: k, sound });
      if (before) list.push({ id: number(day, k, true), at: new Date(+x[k] - before * 6e4), title: t('{prayer} is at {time}', what), body: place.name, url: '/prayer', prayer: k, sound });
    }
  }
  const coming = list.filter((x) => +x.at > +now + 5000).sort((p, q) => p.at - q.at).slice(0, room - daily.length - 1); const end = coming.at(-1);
  return [...daily, ...coming, ...(end ? [{ id: LAST, at: new Date(+end.at + 10 * 6e4), title: t('Open the app to keep your prayer alerts'), body: t('Your phone holds alerts for a limited number of days. Opening the app sets the next ones.'), url: '/prayer#reminders', sound: 'phone' }] : [])];
}
