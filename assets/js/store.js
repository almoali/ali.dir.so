// Everything personal lives here, in this browser. An account syncs the parts named in SYNCED.
const KEY = 'ads.v1';
let data = {};
const read = () => { try { data = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { data = {}; } };
read();
const listeners = new Set();
let canSave = true;
function save() {
  data.updated = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(data)); canSave = true; } catch { canSave = false; }
  listeners.forEach((f) => f());
}
window.addEventListener('storage', (e) => { if (e.key === KEY) { read(); listeners.forEach((f) => f()); } });

export const get = (key, fallback) => data[key] ?? fallback;
export function set(key, value) { read(); if (value === undefined) delete data[key]; else data[key] = value; save(); return canSave; }
export const update = (key, fallback, fn) => set(key, fn(structuredClone(data[key] ?? fallback)));
export const onChange = (f) => listeners.add(f);
export const dump = () => structuredClone(data);

const SYNCED = ['reading', 'bookmarks', 'reader', 'prayers', 'fasts', 'intentions', 'learn', 'quiz', 'plan', 'khatm', 'hifz', 'mushaf', 'lessons', 'found', 'newm', 'map', 'change', 'profile', 'dash', 'hijriShift', 'library', 'recent', 'private'];
const ASKED = ['place']; // synced only when the person ticks it in the settings
const pick = (keys) => Object.fromEntries(keys.filter((k) => data[k] !== undefined).map((k) => [k, data[k]]));
/** Everything that belongs in a copy the person keeps. */
export const copyable = () => pick([...SYNCED, ...ASKED]);
/** The parts that an account may sync: nothing the person chose to keep here, and answers from the Guide only when its conversations are saved too. */
export const syncable = () => {
  const { keys: here = [], also = [], guide } = data.private ?? {}; const out = pick([...SYNCED.filter((k) => !here.includes(k)), ...ASKED.filter((k) => also.includes(k))]);
  if (out.library && guide !== 'account') out.library = Object.fromEntries(Object.entries(out.library).filter(([, x]) => x.k !== 'answer'));
  return out;
};
/** Changes whenever something is saved. */
export const stamp = () => data.updated ?? 0;

const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
/** Checks a restored copy key by key so a damaged file cannot break the site. */
export function restore(copy) {
  if (!isObj(copy)) throw new Error('not a copy');
  const ok = [...SYNCED, ...ASKED].filter((k) => isObj(copy[k]) || Array.isArray(copy[k]) || (k === 'hijriShift' && [-1, 1, 2].includes(copy[k])));
  if (!ok.length) throw new Error('nothing to restore');
  read();
  for (const k of ok) data[k] = copy[k];
  save();
}
/** Joins two sets of progress without losing anything from either. */
export function merge(remote) {
  if (!isObj(remote)) return;
  read();
  if (isObj(remote.private) && (remote.private.at ?? 0) > (data.private?.at ?? 0)) data.private = remote.private; // the newest choice counts on every device
  for (const k of ['prayers', 'fasts', 'learn', 'lessons', 'found', 'newm']) if (isObj(remote[k])) { data[k] ??= {}; for (const [d, v] of Object.entries(remote[k])) data[k][d] = isObj(v) && isObj(data[k][d]) ? { ...v, ...data[k][d] } : data[k][d] ?? v; }
  // The library keeps the newest word on each item, and remembers for a while what was taken out.
  if (isObj(remote.library)) { const mine = { ...data.library }; for (const [k, v] of Object.entries(remote.library)) if (isObj(v) && (v.at ?? 0) > (mine[k]?.at ?? 0)) mine[k] = v; data.library = mine; }
  if (Array.isArray(remote.bookmarks)) data.bookmarks = [...new Set([...(data.bookmarks ?? []), ...remote.bookmarks])].filter((v) => !data.library?.[`verse:${v}`]?.x);
  if (Array.isArray(remote.recent)) { const m = new Map(); for (const x of [...(data.recent ?? []), ...remote.recent]) { const p = typeof x?.u === 'string' && x.u.split('#')[0]; if (p && (x.at ?? 0) > (m.get(p)?.at ?? 0)) m.set(p, x); } data.recent = [...m.values()].sort((a, b) => b.at - a.at).slice(0, 12); }
  if (Array.isArray(remote.intentions)) { const mine = data.intentions ?? []; data.intentions = [...mine, ...remote.intentions.filter((r) => !mine.some((m) => m.id === r.id))]; }
  if (isObj(remote.plan) && (remote.plan.updated ?? 0) > (data.plan?.updated ?? 0)) data.plan = remote.plan;
  if (Array.isArray(remote.khatm)) { const seen = new Set((data.khatm ?? []).map((x) => x.end)); data.khatm = [...(data.khatm ?? []), ...remote.khatm.filter((x) => !seen.has(x.end))]; }
  // Each part of the Life Map keeps the newest wording. Finished steps are joined, except those removed on either device.
  if (isObj(remote.map)) { const m = data.map ?? {}; const areas = { ...m.areas }; for (const [k, v] of Object.entries(remote.map.areas ?? {})) if (isObj(v) && (v.t ?? 0) > (areas[k]?.t ?? 0)) areas[k] = v; const gone = [...new Set([...(m.gone ?? []), ...(remote.map.gone ?? [])])]; const done = [...(m.done ?? []), ...(remote.map.done ?? []).filter((r) => !(m.done ?? []).some((x) => x.id === r.id))].filter((x) => !gone.includes(x.id)); data.map = { ...m, areas, done, gone }; }
  // The same passage revised on two devices keeps the record with more history.
  if (Array.isArray(remote.hifz?.items)) { const m = new Map((data.hifz?.items ?? []).map((i) => [i.id, i])); for (const r of remote.hifz.items) if (!m.has(r.id) || r.log.length > m.get(r.id).log.length) m.set(r.id, r); data.hifz = { ...remote.hifz, ...data.hifz, items: [...m.values()] }; }
  for (const k of ['reading', 'quiz', 'reader', 'mushaf', 'change', 'profile', 'dash', 'hijriShift', 'place']) data[k] ??= remote[k];
  save();
}
export function wipe() { try { localStorage.removeItem(KEY); localStorage.removeItem('ads.guide'); sessionStorage.clear(); } catch { /* nothing stored */ } data = {}; listeners.forEach((f) => f()); }
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
