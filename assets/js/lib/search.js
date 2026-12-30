// Copied from server/src/lib/search.js by scripts/build.mjs. Edit the original.
// Lexical search (BM25) over verses, hadiths and site articles, in English, Arabic and
// transliterated Arabic. Small enough to live in memory, so search needs no database or API key.
import { normalizeArabic, foldLatin } from './text.js';
import { expandConcepts } from './concepts.js';

const STOP_EN = new Set(`a an the of to in on at for from by with and or but if is are was were be been being am do does did
 have has had i you he she it we they me him her us them my your his its our their this that these those what which who whom
 how when where why can could should would will shall may might must not no so as than then there here about into over under
 perform performed performing used please tell explain give want know say says said mean means meaning islam islamic muslim muslims allah prophet blessings peace upon`.split(/\s+/));
const STOP_AR = new Set('من في علي الي عن ما ماذا هل كيف متي اين لماذا هو هي هذا هذه ذلك تلك التي الذي الذين ان انا انت او ثم لا لم لن قد كان كانت قال قالت يا ايها كل بين عند مع هناك معني اريد حكم الله رسول النبي صلي عليه وسلم رضي عنه عنها'.split(' '));

export function stem(w) {
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith('ies')) return `${w.slice(0, -3)}y`;
  if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
  if (w.length > 4 && /(s|x|z|ch|sh)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}
const stemAr = (w) => {
  let x = w;
  if (x.length > 5) x = x.replace(/^(وال|بال|كال|فال|لل)/, '');
  if (x.length > 4) x = x.replace(/^ال/, '');
  if (x.length > 5) x = x.replace(/(ات|ون|ين|ها|هم|كم|نا)$/, '');
  if (x.length > 3) x = x.replace(/ه$/, '');
  return x;
};

export function tokenize(text) {
  const out = [];
  for (const w of foldLatin(text).match(/[a-z]{2,}|\d+/g) ?? []) if (!STOP_EN.has(w)) out.push(stem(w));
  for (const w of normalizeArabic(text).split(' ')) if (w.length > 1 && !STOP_AR.has(w)) out.push(stemAr(w));
  return out;
}

export class SearchIndex {
  #docs = []; #heads = []; #postings = new Map(); #len = []; #avg = 0;

  /** fields: [[text, weight], ...] */
  add(id, type, fields) {
    const n = this.#docs.length;
    const tf = new Map();
    let len = 0;
    for (const [text, weight] of fields) {
      if (!text) continue;
      const toks = tokenize(text);
      len += toks.length * Math.min(weight, 1);
      for (const t of toks) tf.set(t, (tf.get(t) ?? 0) + weight);
    }
    this.#docs.push({ id, type });
    this.#heads.push(new Set(tokenize(fields[0]?.[0] ?? '')));
    this.#len.push(len);
    for (const [t, f] of tf) (this.#postings.get(t) ?? this.#postings.set(t, []).get(t)).push(n, f);
  }

  finish() { this.#avg = this.#len.reduce((a, b) => a + b, 0) / (this.#len.length || 1); return this; }
  get size() { return this.#docs.length; }

  /** queries: strings, best first. Returns [{id, type, score, coverage}] for one type. */
  search(queries, { type, limit = 8 } = {}) {
    const weights = new Map();
    [queries].flat().forEach((q, i) => {
      const base = i === 0 ? 1 : 0.7;
      for (const t of new Set(tokenize(q))) weights.set(t, Math.max(weights.get(t) ?? 0, base));
      for (const t of expandConcepts(q).flatMap(tokenize)) if (!weights.has(t)) weights.set(t, base * 0.4);
    });
    const N = this.#docs.length;
    const scores = new Map();
    let max = 0;
    for (const [t, w] of weights) {
      const p = this.#postings.get(t);
      if (!p) continue;
      const idf = Math.log(1 + (N - p.length / 2 + 0.5) / (p.length / 2 + 0.5));
      max += idf * w;
      for (let i = 0; i < p.length; i += 2) {
        const d = p[i];
        if (type && this.#docs[d].type !== type) continue;
        const f = p[i + 1];
        const s = (idf * w * f * 2.2) / (f + 1.2 * (0.35 + (0.65 * this.#len[d]) / this.#avg));
        const cur = scores.get(d) ?? { score: 0, hit: 0, head: 0 };
        if (this.#heads[d].has(t)) cur.head += w;
        cur.score += s; cur.hit += idf * w; scores.set(d, cur);
      }
    }
    // A title that is mostly about the query beats one that only mentions it.
    const focus = (d, head) => 1 + (0.7 * head) / Math.max(1.5, this.#heads[d].size);
    return [...scores].map(([d, s]) => ({ ...this.#docs[d], score: s.score * focus(d, s.head), coverage: max ? s.hit / max : 0 }))
      .sort((a, b) => b.score - a.score).slice(0, limit);
  }
}
