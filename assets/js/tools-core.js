// The thinking behind the small daily tools, without a page around it, so that it can be tested by itself.
export const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const isDay = (k) => /^\d{4}-\d\d-\d\d$/.test(k); const whole = (n, most = 99999) => Math.min(most, Math.max(0, Math.floor(Number(n)) || 0));
export const dayNumber = (k) => Math.round(Date.parse(`${k}T00:00:00Z`) / 864e5); export const dayName = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/** The item for turn `n`. Every item has its turn once before any comes back, in an order that does not look like the list. */
export const turn = (list, n) => { const len = list.length; const step = [47, 43, 41, 37, 31, 29, 1].find((s) => gcd(s, len) === 1); return list[(((n * step) % len) + len) % len]; };

// ── Prayers to make up. Everything rests on what the person wrote down; nothing is guessed from the prayer record.
export const PACE = { n: 1, mode: 'each', days: [0, 1, 2, 3, 4, 5, 6], paused: false };
/** q = { owed: { fajr: { min, max } }, plan: { n, mode, days, paused }, '2026-12-31': { fajr: 2 } }. */
export function outlook(q, today) {
  const plan = { ...PACE, ...q?.plan }; const made = Object.fromEntries(FIVE.map((p) => [p, 0])); const log = [];
  for (const [k, v] of Object.entries(q ?? {})) if (isDay(k)) { const n = FIVE.reduce((a, p) => a + whole(v?.[p]), 0); if (n) log.push([k, n]); for (const p of FIVE) made[p] += whole(v?.[p]); }
  const left = {}; for (const p of FIVE) { const o = q?.owed?.[p]; const min = whole(o?.min); const max = Math.max(min, whole(o?.max)); left[p] = { min: Math.max(0, min - made[p]), max: Math.max(0, max - made[p]) }; }
  const sum = (k) => FIVE.reduce((a, p) => a + left[p][k], 0); const n = Math.max(1, whole(plan.n, 50)); const days = plan.days.filter((d) => d >= 0 && d <= 6);
  const need = (k) => (plan.mode === 'any' ? Math.ceil(sum(k) / n) : Math.max(...FIVE.map((p) => Math.ceil(left[p][k] / n))));
  const total = { min: sum('min'), max: sum('max') }; const end = (k) => (plan.paused || !days.length || !total.max ? null : finish(dayNumber(today), need(k), days));
  return { plan, made, madeAll: FIVE.reduce((a, p) => a + made[p], 0), today: { ...Object.fromEntries(FIVE.map((p) => [p, 0])), ...q?.[today] }, left, total, any: FIVE.some((p) => q?.owed?.[p]), from: end('min'), to: end('max'), log: log.sort((a, b) => b[0].localeCompare(a[0])) };
}
/** The date of the last of `count` days when only some weekdays count, today being the first that can. */
function finish(today, count, days) {
  if (count < 1) return dayName(today); const set = new Set(days); let d = today + Math.floor((count - 1) / set.size) * 7; let rest = ((count - 1) % set.size) + 1; if (d - today > 73000) return null; // further than two hundred years says nothing
  for (;; d++) if (set.has((((d + 4) % 7) + 7) % 7) && --rest === 0) return dayName(d);
}
/** Prayers in a time someone remembers, such as "between one and two years". A month is counted as 30 days. */
export const inTime = ({ years = 0, months = 0, days = 0 }) => whole(years, 90) * 354 + whole(months, 1200) * 30 + whole(days, 9999);

// ── Verses that are easy to confuse. record = { [pair]: { t: asked, r: right, m: 1 when the last answer was wrong, k: 1 when kept, d: last day } }
/** `again` counts the extra rounds of one day, so that each brings other pairs. */
export function session(pairs, record, today, size = 5, again = 0) {
  const n = dayNumber(today) + again * 1009; const by = new Map(pairs.map((p) => [p.id, p])); const back = Object.entries(record).filter(([id, r]) => by.has(id) && r && (r.m || r.k) && r.d !== today).sort((a, b) => String(a[1].d).localeCompare(String(b[1].d))).slice(0, Math.floor(size / 2)).map(([id]) => by.get(id));
  const out = [...back]; for (let i = 0; out.length < Math.min(size, pairs.length) && i < pairs.length * 2; i++) { const p = turn(pairs, n * size + i); if (!out.includes(p)) out.push(p); }
  return out.map((p, i) => ask(p, n + i));
}
/** One question: which of the two endings belongs to the verse named. */
export function ask(pair, seed) { const h = [...pair.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, seed * 7919); const side = h % 2 ? 'a' : 'b'; return { pair, side, options: h % 4 < 2 ? ['a', 'b'] : ['b', 'a'] }; }
export const answered = (was, right, today) => ({ ...was, t: (was?.t ?? 0) + 1, r: (was?.r ?? 0) + (right ? 1 : 0), d: today, ...(right ? { m: undefined } : { m: 1 }) });

// ── Between prayers: one card of each kind for each part of the day, and then it is finished.
export const KINDS = ['hadith', 'verse', 'dhikr', 'name'];
/** `part` is 0 to 5, the part of the day. How often a kind comes: always, every third time ('less'), or never ('off'). */
export function cards(data, prefs, today, part) {
  const n = dayNumber(today) * 6 + part; return KINDS.filter((k, i) => data[k]?.length && (prefs?.[k] !== 'off') && (prefs?.[k] !== 'less' || (n + i) % 3 === 0)).map((k) => ({ kind: k, ...turn(data[k], n) }));
}
/** The night belongs to the day before it, until four in the morning. */
export const night = (now = new Date()) => { const d = new Date(now); if (d.getHours() < 4) d.setDate(d.getDate() - 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
