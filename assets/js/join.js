// How the copies on two devices become one. Every change is noted with its time, so the newest one counts, for each
// prayer, fast, intention and so on by itself. A deletion is noted too, or the other device would bring it back.
// What was saved before these notes existed has no time: then nothing is lost, and both copies are joined.
export const REMEMBER = 90 * 864e5; // how long the time of a change is kept
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x); /** The same text for the same content, whatever the order of the keys. In these parts the order of a list means nothing either. */
const LOOSE = ['bookmarks', 'intentions', 'khatm', 'hifz', 'map', 'recent'];
const canon = (x, loose) => (Array.isArray(x) ? (loose ? x.map((y) => canon(y, loose)).sort() : x.map((y) => canon(y, loose))).join('\u0001') + ']' : isObj(x) ? `{${Object.keys(x).filter((k) => x[k] !== undefined).sort().map((k) => `${k}:${canon(x[k], loose)}`).join('\u0002')}}` : JSON.stringify(x) ?? '');
const same = (a, b) => canon(a) === canon(b);
/** Whether two copies hold the same, so that nothing has to be sent. */
export const equal = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => canon(a[k], LOOSE.includes(k)) === canon(b[k], LOOSE.includes(k)));
/** Mine is the one that counts: the newest, and at the same time the same one on every device. */
const wins = (x, y, a, b) => x > y || (x === y && canon(a) >= canon(b));

const flat = { open: (v) => (isObj(v) ? { ...v } : {}), close: (m) => m };
/** { day: { part: value } }, such as each prayer of each day. */
const deep = { open: (v) => Object.fromEntries(Object.entries(isObj(v) ? v : {}).flatMap(([d, x]) => (isObj(x) ? Object.entries(x).map(([k, y]) => [`${d}/${k}`, y]) : []))), close: (m) => { const out = {}; for (const [id, y] of Object.entries(m)) { const i = id.indexOf('/'); (out[id.slice(0, i)] ??= {})[id.slice(i + 1)] = y; } return out; } };
/** A list of things that each have a name of their own. */
const list = (key) => ({ open: (v) => Object.fromEntries((Array.isArray(v) ? v : []).filter((x) => isObj(x) && x[key]).map((x) => [x[key], x])), close: (m) => Object.values(m) });
const newer = (a, b, first) => (first ? a : b);
const withDays = (a, b, first) => { const [x, y] = first ? [a, b] : [b, a]; return x.done || y.done ? { ...x, done: { ...y.done, ...x.done } } : x; };
/** key: how it is taken apart, and what happens when both devices have the same entry. `first`: mine is the newest. */
const PARTS = {
  prayers: [deep, newer], qada: [deep, newer], fasts: [flat, newer], learn: [flat, newer], lessons: [flat, newer], found: [flat, newer], newm: [flat, newer], names: [flat, newer], alike: [flat, newer], evening: [flat, newer], parts: [flat, newer],
  intentions: [list('id'), withDays], khatm: [list('end'), newer],
  hifz: [{ open: (v) => list('id').open(v?.items), close: Object.values }, (a, b, first) => (a.log?.length === b.log?.length ? (first ? a : b) : (a.log?.length ?? 0) > (b.log?.length ?? 0) ? a : b)], // more revision behind it
};
/** One thing as a whole: the newest is taken. */
const WHOLE = ['reading', 'quiz', 'reader', 'mushaf', 'change', 'plan', 'profile', 'dash', 'hijriShift', 'place', 'alerts', 'tasbih', 'feed', 'focus', 'listen'];
export const KEYS = [...Object.keys(PARTS), ...WHOLE];

/** Notes the time of what differs between two versions of one part. */
export function note(when, key, before, after, now) {
  if (WHOLE.includes(key)) return same(before, after) ? when : { ...when, [key]: now };
  if (!PARTS[key]) return when; const [{ open }] = PARTS[key]; const a = open(before); const b = open(after); const t = Object.fromEntries(Object.entries(when?.[key] ?? {}).filter(([, x]) => now - x < REMEMBER));
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) if (!same(a[id], b[id])) t[id] = now;
  if (key === 'hifz' && isObj(after) && after.target !== before?.target) t['*'] = now;
  return { ...when, [key]: t };
}
/** Mine joined with theirs, for the parts named in KEYS. Returns only those, and the times. */
export function join(mine, theirs, now = Date.now()) {
  const out = {}; const when = {}; const time = (o, key, id) => { const x = id === undefined ? o.when?.[key] : o.when?.[key]?.[id]; return Number.isFinite(x) ? Math.min(x, now + 60_000) : 0; }; // a clock that is wrong must not win for ever
  for (const key of Object.keys(PARTS)) {
    const a = mine[key]; const b = theirs[key]; const [{ open, close }, both] = PARTS[key]; const A = open(a); const B = open(b); const m = {}; const t = {};
    for (const id of new Set([...Object.keys(A), ...Object.keys(B), ...Object.keys(mine.when?.[key] ?? {}), ...Object.keys(theirs.when?.[key] ?? {})])) {
      const x = time(mine, key, id); const y = time(theirs, key, id); if (x || y) t[id] = Math.max(x, y); const inA = id in A; const inB = id in B;
      if (inA && inB) m[id] = same(A[id], B[id]) ? A[id] : x === y && isObj(A[id]) && isObj(B[id]) && both === newer ? (wins(x, y, A[id], B[id]) ? { ...B[id], ...A[id] } : { ...A[id], ...B[id] }) : both(A[id], B[id], wins(x, y, A[id], B[id])); else if (inA && x >= y) m[id] = A[id]; else if (inB && y >= x) m[id] = B[id];
    }
    if (Object.keys(t).length) when[key] = t; if (a === undefined && b === undefined) continue; out[key] = close(m); if (key === 'hifz') { const bare = (o) => { const { items: _, ...x } = isObj(o) ? o : {}; return x; }; out.hifz = { ...(wins(time(mine, key, '*'), time(theirs, key, '*'), bare(a), bare(b)) ? { ...bare(b), ...bare(a) } : { ...bare(a), ...bare(b) }), items: out.hifz }; }
  }
  for (const key of WHOLE) {
    const older = key === 'plan' ? (o) => o.plan?.updated ?? 0 : () => 0; const x = time(mine, key) || older(mine); const y = time(theirs, key) || older(theirs); const first = mine[key] === undefined && x === y ? false : theirs[key] === undefined && x === y ? true : wins(x, y, mine[key], theirs[key]); const [p, q] = first ? [mine[key], theirs[key]] : [theirs[key], mine[key]];
    const v = p === undefined && x === y ? q : p; if (time(mine, key) || time(theirs, key)) when[key] = Math.max(time(mine, key), time(theirs, key)); if (v === undefined) { if (mine[key] !== undefined) out[key] = undefined; continue; }
    out[key] = v;
    if (key === 'quiz' && isObj(q)) out.quiz = { ...q, ...p, best: Object.fromEntries([...new Set([...Object.keys(q.best ?? {}), ...Object.keys(p?.best ?? {})])].map((k) => [k, Math.max(q.best?.[k] ?? 0, p?.best?.[k] ?? 0)])), played: Math.max(q.played ?? 0, p?.played ?? 0) };
    if (key === 'change' && isObj(p) && isObj(q) && p.start === q.start) out.change = { ...p, done: { ...q.done, ...p.done }, review: { ...q.review, ...p.review } };
    if (key === 'reading' && isObj(p?.read) && isObj(q?.read)) out.reading = { ...p, read: { ...q.read, ...p.read } };
  }
  return { ...out, when };
}
