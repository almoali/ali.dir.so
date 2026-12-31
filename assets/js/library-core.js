// What someone saved to come back to. Kept in this browser, and in their account when they have one.
// Each item is { k: kind, t: title, u: address, s: a few words of it, c: collection, n: note, at }.
// A removed item stays for a while as { k, x: 1, at }, so that another device removes it too.
import * as store from './store.js';

export const MOST = 500; const ANSWERS = 100; const KEEP_REMOVED = 90 * 864e5;
const all = () => store.get('library', {});
const cut = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const put = (id, item) => store.update('library', {}, (l) => Object.fromEntries([...Object.entries(l).filter(([k, v]) => k !== id && !(v.x && Date.now() - v.at > KEEP_REMOVED)), [id, item]]));

export const has = (id) => (id.startsWith('verse:') ? store.get('bookmarks', []).includes(id.slice(6)) : !!all()[id] && !all()[id].x);
/** Everything saved, newest first. Verses come from the bookmarks, which older versions of the site also wrote. */
export function items() {
  const l = all(); const verses = store.get('bookmarks', []).map((v, i) => ({ id: `verse:${v}`, k: 'verse', at: i, ...(l[`verse:${v}`]?.x ? {} : l[`verse:${v}`]), v }));
  return [...verses, ...Object.entries(l).filter(([, x]) => !x.x && x.k !== 'verse').map(([id, x]) => ({ id, ...x }))].sort((a, b) => b.at - a.at);
}
export const size = () => items().length;
/** Saves it, or takes it out again. Returns whether it is saved now, or null when the library is full. */
export function toggle(id, item) {
  if (has(id)) { takeOut(id); return false; }
  if (size() >= MOST || (item?.a && items().filter((i) => i.k === 'answer').length >= ANSWERS)) return null;
  if (id.startsWith('verse:')) { store.update('bookmarks', [], (m) => [...m, id.slice(6)]); put(id, { k: 'verse', at: Date.now() }); return true; }
  put(id, { k: item.k, t: cut(item.t, 200), u: cut(item.u, 300), ...(item.s ? { s: cut(item.s, 300) } : {}), ...(item.a ? { a: item.a } : {}), at: Date.now() }); return true;
}
export function takeOut(id) { if (id.startsWith('verse:')) store.update('bookmarks', [], (m) => m.filter((x) => x !== id.slice(6))); put(id, { k: id.split(':')[0], x: 1, at: Date.now() }); }
export function edit(id, { n, c }) {
  const was = all()[id]; const { n: _, c: __, ...rest } = was && !was.x ? was : { k: id.split(':')[0] };
  put(id, { ...rest, ...(cut(n, 1) ? { n: String(n).trim().slice(0, 1000) } : {}), ...(cut(c, 1) ? { c: cut(c, 40) } : {}), at: Date.now() });
}
export function emptyOut() { for (const i of items()) takeOut(i.id); }
export const collections = () => [...new Set(items().map((i) => i.c).filter(Boolean))].sort((a, b) => a.localeCompare(b));

/** The last pages read, for "Continue where you left off". */
export function visited(u, t, k) { store.update('recent', [], (r) => [{ u, t: cut(t, 160), k, at: Date.now() }, ...r.filter((x) => x.u.split('#')[0] !== u.split('#')[0])].slice(0, 12)); }
