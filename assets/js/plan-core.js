// Works out a Quran reading plan. Pages follow the 604-page Madani Mushaf.
// Nothing is ever "behind": each day's portion is what is left, shared over the reading days that are left.
export const PAGES = 604;
const MS = 86_400_000;
export const toDay = (k) => { const [y, m, d] = k.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / MS); };
export const fromDay = (n) => new Date(n * MS).toISOString().slice(0, 10);
/** 0 is Sunday, as in JavaScript dates. 1 January 1970 was a Thursday. */
export const weekday = (n) => (((n + 4) % 7) + 7) % 7;
const EVERY = [0, 1, 2, 3, 4, 5, 6];
const LIMIT = 4000; // days, about eleven years

function readingDays(days, a, b) { let n = 0; for (let d = a; d <= b && d - a < LIMIT; d++) if (days.includes(weekday(d))) n++; return n; }
/** The day on which the `n`th reading day falls, counting from `a`. */
function nthReadingDay(days, a, n) { let d = a; for (let left = n; d - a < LIMIT; d++) if (days.includes(weekday(d)) && --left <= 0) break; return d; }

export function createPlan({ start, end, from = 1, to = PAGES, days = EVERY }) {
  const pick = EVERY.filter((d) => days.includes(d));
  if (!pick.length) throw new RangeError('days');
  if (!(from >= 1 && to <= PAGES && from <= to)) throw new RangeError('pages');
  if (toDay(end) < toDay(start) || toDay(end) - toDay(start) > LIMIT) throw new RangeError('dates');
  if (!readingDays(pick, toDay(start), toDay(end))) throw new RangeError('days');
  return { start, end, from, to, days: pick, done: from - 1, log: {} };
}
/** The finish date that gives `n` reading days in total. */
export const endAfter = (start, n, days = EVERY) => fromDay(nthReadingDay(days, toDay(start), n));

export function statusOf(plan, todayKey) {
  const today = toDay(todayKey); const start = toDay(plan.start); const end = toDay(plan.end);
  const total = plan.to - plan.from + 1; const read = plan.done - plan.from + 1; const left = total - read;
  const doneToday = plan.log[todayKey] ?? 0;
  const planned = Math.ceil(total / readingDays(plan.days, start, end));
  const from = Math.max(today, start); const daysLeft = readingDays(plan.days, from, end);
  const readingDay = today >= start && plan.days.includes(weekday(today));
  const target = left + doneToday > 0 && readingDay ? (daysLeft ? Math.ceil((left + doneToday) / daysLeft) : planned) : 0;
  const todayLeft = Math.min(left, Math.max(0, target - doneToday));
  // The projection uses the reader's own pace so far, or the plan's pace before there is one.
  const used = today < start ? 0 : readingDays(plan.days, start, today - 1) + (doneToday > 0 ? 1 : 0);
  const pace = read > 0 && used > 0 ? read / used : (left + doneToday) / Math.max(1, daysLeft);
  const next = doneToday > 0 || today < start ? Math.max(today + 1, start) : today;
  const projected = left <= 0 ? null : daysLeft === 0 || (read > 0 && used > 0) ? fromDay(nthReadingDay(plan.days, next, Math.ceil(left / pace))) : plan.end;
  return { total, read, left, doneToday, planned, daysLeft, readingDay, target, todayLeft, first: plan.done + 1, last: plan.done + todayLeft, finished: left <= 0, notStarted: today < start, over: today > end && left > 0, projected, percent: (read / total) * 100 };
}
/** Records everything up to `page` as read. A lower page takes pages back. */
export function readTo(plan, page, todayKey) {
  const p = Math.min(plan.to, Math.max(plan.from - 1, Math.round(page))); const change = p - plan.done;
  const log = { ...plan.log }; const n = Math.max(0, (log[todayKey] ?? 0) + change);
  if (n) log[todayKey] = n; else delete log[todayKey];
  return { ...plan, done: p, log };
}
/** Keeps the original daily amount and moves the finish date instead. */
export function moveEnd(plan, todayKey) {
  const s = statusOf(plan, todayKey); const next = Math.max(toDay(todayKey) + (s.doneToday ? 1 : 0), toDay(plan.start));
  return { ...plan, end: fromDay(nthReadingDay(plan.days, next, Math.max(1, Math.ceil(s.left / s.planned)))) };
}
/** `starts` is the first page of each juz. A juz counts once all its pages are read. */
export function juzState(plan, starts) {
  return starts.map((p, i) => { const last = i === 29 ? PAGES : starts[i + 1] - 1; const a = Math.max(p, plan.from); return last < plan.from || p > plan.to ? 'out' : plan.done >= Math.min(last, plan.to) ? 'done' : plan.done >= a ? 'part' : ''; });
}
