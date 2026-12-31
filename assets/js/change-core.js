// The 30-day programme. Days follow the calendar; missed days are never counted against anyone.
export const LENGTH = 30;
const diff = (a, b) => Math.round((Date.parse(`${b}T00:00Z`) - Date.parse(`${a}T00:00Z`)) / 864e5);
export const addKey = (k, n) => new Date(Date.parse(`${k}T00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export function state(c, today) {
  const raw = diff(c.start, today) + 1; const day = Math.min(LENGTH, Math.max(1, raw)); const week = Math.min(4, Math.ceil(day / 7));
  const active = Object.keys(c.done ?? {}).filter((k) => k >= c.start && k <= today && c.done[k].length).sort(); const last = active.at(-1) ?? null;
  const away = last ? diff(last, today) - 1 : raw - 1;
  return { day, week, active: active.length, over: raw > LENGTH, away, last, reviewDue: [1, 2, 3, 4].filter((w) => raw >= w * 7 && !c.review?.[w])[0] ?? null };
}
/** The step for this week, one lower or higher if the person asked for that. */
export const stepOf = (goal, week, level = 0) => Math.min(3, Math.max(0, week - 1 + level));
/** Moves the start so that today is the day after the last active one. */
export function resume(c, today) { const s = state(c, today); if (!s.last || s.away < 1) return c; const at = diff(c.start, s.last) + 2; const move = diff(c.start, today) + 1 - at; const done = Object.fromEntries(Object.entries(c.done).map(([k, v]) => [addKey(k, move), v])); return { ...c, start: addKey(c.start, move), done }; }
