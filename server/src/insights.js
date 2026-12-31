// The progress report of A.D.S Plus. It is worked out when the person asks for it, from the record they sync,
// and is not kept. It counts what is there. It never says that someone is behind, and it compares with nobody.
const DAY = 864e5; const day = (k) => Date.parse(`${k}T00:00:00Z`) / DAY; const key = (n) => new Date(n * DAY).toISOString().slice(0, 10); const isKey = (k) => /^\d{4}-\d\d-\d\d$/.test(k);
const GAPS = [1, 3, 7, 14, 30, 60, 120]; // as in assets/js/hifz-core.js
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});

/** `today` is the date where the person is, as YYYY-MM-DD. */
export function insights(p, today) {
  const t = day(today); const start = t - ((((t + 4) % 7) + 7) % 7); const weeks = Array.from({ length: 12 }, (_, i) => start - (11 - i) * 7); // weeks begin on Sunday
  const per = (entries) => { const out = weeks.map((w) => ({ week: key(w), n: 0 })); for (const [k, n] of entries) { if (!isKey(k) || !(n > 0)) continue; const i = Math.floor((day(k) - weeks[0]) / 7); if (i >= 0 && i < 12) out[i].n += n; } return out; };
  const reading = new Map(); for (const x of [p.plan, ...(Array.isArray(p.khatm) ? p.khatm : [])]) for (const [k, n] of Object.entries(obj(obj(x).log))) if (isKey(k)) reading.set(k, (reading.get(k) ?? 0) + (Number(n) || 0));
  const pages = per(reading); const lately = pages.slice(-5, -1).reduce((a, w) => a + w.n, 0); const plan = obj(p.plan); const left = plan.to ? Math.max(0, plan.to - plan.done) : null; const pace = lately / 28;
  const items = (Array.isArray(obj(p.hifz).items) ? p.hifz.items : []).filter((i) => i && isKey(i.due)); const verses = (i) => Math.max(0, i.b - i.a + 1) || 0;
  // What will be waiting on each of the next 14 days, if every passage goes well when its turn comes.
  const load = Array.from({ length: 14 }, (_, i) => ({ day: key(t + i), passages: 0, verses: 0 }));
  for (const i of items) for (let d = Math.max(t, day(i.due)), step = i.step ?? 0; d < t + 14;) { const x = load[d - t]; x.passages++; x.verses += verses(i); step = Math.min(GAPS.length - 1, step + 1); d += GAPS[step]; }
  const reviews = items.flatMap((i) => (Array.isArray(i.log) ? i.log : []).filter((l) => l[1] !== 'new')); const recent = reviews.filter(([k]) => isKey(k) && day(k) > t - 28); const hard = items.map((i) => ({ s: i.s, a: i.a, b: i.b, again: (i.log ?? []).filter((l) => l[1] === 'again').length })).filter((i) => i.again > 1).sort((x, y) => y.again - x.again).slice(0, 5);
  const learned = (o) => Object.values(obj(o)).filter(Boolean).length; const prayed = Object.entries(obj(p.prayers)).map(([k, v]) => [k, Object.entries(obj(v)).filter(([, x]) => x === true).length]);
  return {
    today, reading: { weeks: pages, total: [...reading.values()].reduce((a, b) => a + b, 0), khatms: Array.isArray(p.khatm) ? p.khatm.length : 0, left, perDay: Math.round(pace * 10) / 10, finish: left && pace > 0 ? key(t + Math.ceil(left / pace)) : null, bestDay: best(reading) },
    memorising: { passages: items.length, verses: items.reduce((n, i) => n + verses(i), 0), load, reviews: recent.length, easy: recent.length ? Math.round((recent.filter((l) => l[1] === 'good').length / recent.length) * 100) : null, hard },
    learning: { introduction: learned(p.learn), ramadan: learned(p.lessons), foundations: learned(p.found), newMuslim: learned(p.newm) }, prayers: Object.keys(obj(p.prayers)).length ? per(prayed) : null,
  };
}
/** The weekday on which someone reads most, once there is enough to say so. */
function best(log) { const n = Array(7).fill(0); let days = 0; for (const [k, v] of log) if (isKey(k) && v > 0) { n[(((day(k) + 4) % 7) + 7) % 7] += v; days++; } const m = Math.max(...n); return days >= 14 && n.filter((x) => x === m).length === 1 ? n.indexOf(m) : null; }
