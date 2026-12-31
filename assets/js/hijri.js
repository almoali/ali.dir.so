// Hijri dates from the Umm al-Qura calendar that browsers include.
import { lang, locale, num } from './i18n.js';
const EN = ['Muharram', 'Safar', 'Rabi’ al-Awwal', 'Rabi’ al-Thani', 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', 'Sha’ban', 'Ramadan', 'Shawwal', 'Dhul-Qa’dah', 'Dhul-Hijjah'];
const AR = ['المحرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
export const MONTHS = lang === 'ar' ? AR : EN;
let fmt = null;
try {
  fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' });
  if (!/islamic/.test(fmt.resolvedOptions().calendar)) fmt = null;
} catch { /* very old browser */ }
// Communities that go by a local sighting can be a day or two away from the calendar. 1 means "a day later than shown".
let days = 0;
try { days = JSON.parse(localStorage.getItem('ads.v1'))?.hijriShift ?? 0; } catch { /* no saved choice */ }
export const shift = () => days;
export function setShift(n) { days = [-1, 0, 1, 2].includes(n) ? n : 0; import('./store.js').then((s) => s.set('hijriShift', days || undefined)); }
export function hijri(when) {
  if (!fmt) return null;
  const date = days ? new Date(+when - days * 864e5) : when;
  const p = Object.fromEntries(fmt.formatToParts(date).map((x) => [x.type, x.value]));
  return { d: Number(p.day), m: Number(p.month), y: Number(p.year ?? p.relatedYear) };
}
export const hijriText = (date) => { const h = hijri(date); return h ? `${num(h.d)} ${MONTHS[h.m - 1]} ${num(h.y)}` : null; };
export const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n, 12);
/** First Gregorian day (at noon) of the Hijri month that contains `date`. */
export const monthStart = (date) => addDays(date, 1 - hijri(addDays(date, 0)).d);
export function monthDays(start) { const out = []; const { m } = hijri(start); for (let i = 0; i < 31; i++) { const d = addDays(start, i); if (hijri(d).m !== m) break; out.push(d); } return out; }
/** Days from today until the next occurrence of a Hijri day. */
export function nextOccurrence(m, d, from = new Date()) { for (let i = 0; i < 390; i++) { const x = addDays(from, i); const h = hijri(x); if (h.m === m && h.d === d) return { date: x, days: i }; } return null; }
export const long = (d) => d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const short = (d) => d.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' });
