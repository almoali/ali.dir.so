// Hijri dates from the Umm al-Qura calendar that browsers include.
export const MONTHS = ['Muharram', 'Safar', 'Rabi’ al-Awwal', 'Rabi’ al-Thani', 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', 'Sha’ban', 'Ramadan', 'Shawwal', 'Dhul-Qa’dah', 'Dhul-Hijjah'];
let fmt = null;
try {
  fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' });
  if (!/islamic/.test(fmt.resolvedOptions().calendar)) fmt = null;
} catch { /* very old browser */ }
export function hijri(date) {
  if (!fmt) return null;
  const p = Object.fromEntries(fmt.formatToParts(date).map((x) => [x.type, x.value]));
  return { d: Number(p.day), m: Number(p.month), y: Number(p.year ?? p.relatedYear) };
}
export const hijriText = (date) => { const h = hijri(date); return h ? `${h.d} ${MONTHS[h.m - 1]} ${h.y}` : null; };
export const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n, 12);
/** First Gregorian day (at noon) of the Hijri month that contains `date`. */
export const monthStart = (date) => addDays(date, 1 - hijri(addDays(date, 0)).d);
export function monthDays(start) { const out = []; const { m } = hijri(start); for (let i = 0; i < 31; i++) { const d = addDays(start, i); if (hijri(d).m !== m) break; out.push(d); } return out; }
/** Days from today until the next occurrence of a Hijri day. */
export function nextOccurrence(m, d, from = new Date()) { for (let i = 0; i < 390; i++) { const x = addDays(from, i); const h = hijri(x); if (h.m === m && h.d === d) return { date: x, days: i }; } return null; }
export const long = (d) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const short = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
