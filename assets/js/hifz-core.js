// Memorisation records. The revision gaps are our own simple schedule: a passage that was easy
// comes back later, and one that needs work comes back tomorrow.
import { fromDay, toDay } from './plan-core.js';
export const GAPS = [1, 3, 7, 14, 30, 60, 120];
const after = (today, n) => fromDay(toDay(today) + n);

export const passage = ({ s, a, b, today, id }) => ({ id, s, a, b, step: 0, due: after(today, GAPS[0]), log: [[today, 'new']], note: '' });
export function review(item, knew, today) {
  const step = knew ? Math.min(GAPS.length - 1, item.step + 1) : 0;
  return { ...item, step, due: after(today, GAPS[step]), log: [...item.log, [today, knew ? 'good' : 'again']].slice(-40) };
}
export const due = (list, today) => list.filter((i) => i.due <= today).sort((x, y) => (x.due < y.due ? -1 : x.due > y.due ? 1 : x.s - y.s || x.a - y.a));
/** Verses memorised in each surah, counting a verse once even when passages overlap. */
export function bySurah(list) {
  const m = new Map();
  for (const i of list) { const set = m.get(i.s) ?? new Set(); for (let v = i.a; v <= i.b; v++) set.add(v); m.set(i.s, set); }
  return new Map([...m].sort(([a], [b]) => a - b).map(([s, set]) => [s, set.size]));
}
export const newOn = (list, day) => list.filter((i) => i.log[0]?.[1] === 'new' && i.log[0][0] === day).reduce((n, i) => n + i.b - i.a + 1, 0);
