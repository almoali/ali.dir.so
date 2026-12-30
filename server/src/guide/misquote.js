// Finds a Quran verse written with a wrong, missing or extra word, for example "لم يولد ولم يولد"
// for "لم يلد ولم يولد". Compares with every verse, in the Uthmani and in the standard spelling.
import { normalizeArabic } from '../lib/text.js';

const RUN = 4; // words in a row that show a verse is being recited
const distance = (a, b) => { let row = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length]; };
const bareWord = (w) => w.replace(/^[وف](?=.{3})/, '');
const alike = (a, b) => distance(a, b) <= (Math.min(a.length, b.length) > 4 ? 2 : 1);

export function createMisquoteFinder(quran) {
  const editions = ['ar', 'simple'].map((field) => {
    const words = []; for (const v of quran.verses.values()) { if (v.ayah === 1) words.push('|'); words.push(...normalizeArabic(v[field]).split(' ')); } words.push('|');
    const at = new Map(); for (let i = 0; i + 2 < words.length; i++) { const k = `${words[i]} ${words[i + 1]} ${words[i + 2]}`; const l = at.get(k); if (l) l.push(i); else at.set(k, [i]); }
    return { words, at };
  });
  /** True when these exact words follow one another somewhere in the Quran. */
  const exact = (w) => editions.some(({ words, at }) => (at.get(w.slice(0, 3).join(' ')) ?? []).some((p) => w.every((x, k) => words[p + k] === x)));

  /** allowed: Arabic texts (such as a cited hadith) whose wording is fine as it stands. */
  return function misquote(text, allowed = []) {
    const t = normalizeArabic(text).split(' '); if (t.length < RUN + 2) return false;
    const fine = (from, to) => { const w = t.slice(Math.max(0, from), to); return exact(w) || allowed.some((a) => a.includes(` ${w.join(' ')} `)); };
    for (const { words, at } of editions) {
      for (let i = 0; i + 2 < t.length; i++) {
        for (const p of at.get(`${t[i]} ${t[i + 1]} ${t[i + 2]}`) ?? []) {
          if (i > 0 && t[i - 1] === words[p - 1]) continue; // not the start of this run
          let n = 3; while (i + n < t.length && t[i + n] === words[p + n]) n++;
          if (n < RUN) continue;
          for (const [d, a, b] of [[-1, i - 1, p - 1], [1, i + n, p + n]]) {
            const T = (k) => t[a + d * k]; const Q = (k) => words[b + d * k]; if (T(0) === undefined || Q(0) === undefined || Q(0) === '|') continue;
            const changed = T(1) !== undefined && T(1) === Q(1) && T(0) !== Q(0) && bareWord(T(0)) !== bareWord(Q(0)) && (alike(T(0), Q(0)) || (T(2) !== undefined && T(2) === Q(2)));
            const missed = T(1) !== undefined && T(0) === Q(1) && T(1) === Q(2) && T(0) !== Q(0);
            const added = T(2) !== undefined && T(1) === Q(0) && T(2) === Q(1) && T(0) !== Q(0);
            if (!changed && !missed && !added) continue;
            const reach = added ? 3 : 2; const [from, to] = d < 0 ? [a - reach + 1, i + n] : [i, a + reach];
            if (!fine(from, to)) return true;
          }
        }
      }
    }
    return false;
  };
}
