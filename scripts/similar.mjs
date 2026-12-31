// Finds verses that are easy to confuse: they share most of their words, and then one of them continues
// differently. Everything is cut out of the verified Quran text by position. Nothing is typed or generated,
// and the choice is made by counting words, so it says nothing about the meaning.
import { normalizeArabic } from '../server/src/lib/text.js';

export const VERSION = 1;
/** { name, what, date } once a Quran teacher has read the set. Until then the page says that nobody has. */
export const REVIEW = null;
/** Words as they are written, each with its bare letters for comparing. Pause marks between words are left with the word before. */
export function wordsOf(ar) { const out = []; for (const m of ar.matchAll(/\S+/g)) { const bare = normalizeArabic(m[0]).replace(/ /g, ''); if (bare) out.push({ at: m.index, end: m.index + m[0].length, bare }); else if (out.length) out.at(-1).end = m.index + m[0].length; } return out; }
/** The longest list of words that both have in the same order, as pairs of positions. */
function common(a, b) {
  const L = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1)); for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i].bare === b[j].bare ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; for (let i = 0, j = 0; i < a.length && j < b.length;) if (a[i].bare === b[j].bare) { out.push([i, j]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; return out;
}
/** Two spellings of one word, such as رحمت and رحمة, are not a difference to learn. */
const same = (x, y) => x.replace(/[ةت]$/, 'ه') === y.replace(/[ةت]$/, 'ه') || x.replaceAll('ا', '') === y.replaceAll('ا', '');

export function similar(quran) {
  const verses = [...quran.verses.values()].map((v) => ({ ref: `${v.surah}:${v.ayah}`, s: v.surah, ar: v.ar, w: wordsOf(v.ar) })).filter((v) => v.w.length >= 5 && v.w.length <= 45);
  const index = new Map(); verses.forEach((v, n) => { const seen = new Set(); for (let i = 0; i + 4 <= v.w.length; i++) { const k = v.w.slice(i, i + 4).map((x) => x.bare).join(' '); if (!seen.has(k)) { seen.add(k); if (index.has(k)) index.get(k).push(n); else index.set(k, [n]); } } });
  const pairs = new Set(); for (const l of index.values()) if (l.length > 1 && l.length <= 12) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) pairs.add(l[i] * 10_000 + l[j]);
  const found = [];
  for (const p of pairs) {
    const a = verses[Math.floor(p / 10_000)]; const b = verses[p % 10_000]; const c = common(a.w, b.w); const ratio = c.length / Math.max(a.w.length, b.w.length); if (ratio < 0.6 || c.length === Math.max(a.w.length, b.w.length)) continue;
    // Where the two part after at least three words in common, each side going on with words of its own.
    let at = null; for (let k = 2; k < c.length && !at; k++) { const [i, j] = c[k]; if (c[k - 2][0] !== i - 2 || c[k - 2][1] !== j - 2) continue; const x = a.w[i + 1]; const y = b.w[j + 1]; if (x && y && x.bare !== y.bare && !same(x.bare, y.bare)) at = [i + 1, j + 1]; }
    if (!at) continue;
    const side = (v, n) => { const from = Math.max(0, n - 12); const to = Math.min(v.w.length, n + 4); return { ref: v.ref, cut: from > 0, start: v.ar.slice(v.w[from].at, v.w[n - 1].end), next: v.ar.slice(v.w[n].at, v.w[to - 1].end), more: to < v.w.length, text: v.ar }; };
    const mine = new Set(c.map(([i]) => i)); const theirs = new Set(c.map(([, j]) => j)); const marks = (v, set) => v.w.map((_, i) => i).filter((i) => !set.has(i));
    const x = { ...side(a, at[0]), marks: marks(a, mine) }; const y = { ...side(b, at[1]), marks: marks(b, theirs) }; if (normalizeArabic(x.next) === normalizeArabic(y.next)) continue;
    found.push({ id: `${a.ref}/${b.ref}`, a: x, b: y, score: ratio - Math.max(a.w.length, b.w.length) / 400, size: a.w.length + b.w.length });
  }
  // The most alike first, and no verse more than twice, so that a session has variety.
  found.sort((p, q) => q.score - p.score || (p.id < q.id ? -1 : 1)); const uses = new Map(); const out = [];
  for (const f of found) { if ([f.a.ref, f.b.ref].some((r) => (uses.get(r) ?? 0) >= 2)) continue; for (const r of [f.a.ref, f.b.ref]) uses.set(r, (uses.get(r) ?? 0) + 1); const { score, size, ...x } = f; out.push(x); }
  return out;
}
/** The free set: short pairs from as many different surahs as possible. The full set begins with it. */
export function starter(all, n = 40) { const used = new Map(); const pick = []; for (const cap of [1, 2, 3]) for (const x of all) { if (pick.length >= n) return pick; const s = [...new Set([x.a, x.b].map((v) => v.ref.split(':')[0]))]; if (pick.includes(x) || x.a.text.length + x.b.text.length > 420 || s.some((k) => (used.get(k) ?? 0) >= cap)) continue; s.forEach((k) => used.set(k, (used.get(k) ?? 0) + 1)); pick.push(x); } return pick; }
