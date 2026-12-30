// The Guide's knowledge: verses, hadiths and site articles, how they are searched, and how a
// record becomes a source card. The model only ever sees and cites records from here.
import { readFileSync } from 'node:fs';
import { loadQuran, loadHadith, hadithCitation, COLLECTIONS } from '../lib/corpus.js';
import { SearchIndex } from '../lib/search.js';
import { foldLatin, normalizeArabic } from '../lib/text.js';

const COLLECTION_WORDS = [['bukhari', 'bukh?ar[iy]'], ['muslim', 'muslim'], ['abudawud', "ab[iu] ?da(?:wu|wo|oo|u)d"], ['tirmidhi', 'tirmi(?:dh|z|d)[iy]'], ['nasai', "nasa['’]?[iy]"], ['ibnmajah', 'ibn ?maja(?:h)?'], ['malik', 'muwatta(?: malik)?']];
const SHORT = { bukhari: 'al-Bukhari', muslim: 'Muslim', abudawud: 'Abu Dawud', tirmidhi: 'at-Tirmidhi', nasai: 'an-Nasa’i', ibnmajah: 'Ibn Majah', malik: 'Muwatta Malik' };
const COLLECTION_AR = { bukhari: 'صحيح البخاري', muslim: 'صحيح مسلم', abudawud: 'سنن أبي داود', tirmidhi: 'جامع الترمذي', nasai: 'سنن النسائي', ibnmajah: 'سنن ابن ماجه', malik: 'موطأ مالك' };
export const HADITH_REF = new RegExp(`(?:sahih\\s+|sunan\\s+|jami[‘'’]?\\s+)?(?:(?:al|at|an)-)?(${COLLECTION_WORDS.map(([, r]) => r).join('|')})[\\s,:(#]*(?:hadith|number|no|book)?[\\s.#:]*(\\d{1,5}[a-z]?)\\b`, 'gi');
export const QURAN_REF = /(?:\b(?:the\s+)?(?:qur['’]?an|surah?|verses?|ayahs?|q)\.?\s*)?\(?\b(\d{1,3})\s?:\s?(\d{1,3})(?:\s?[-–]\s?(\d{1,3}))?\b\)?/gi;
export const collectionOf = (word) => COLLECTION_WORDS.find(([, r]) => new RegExp(`^${r}$`, 'i').test(word))?.[0];

export function createLibrary() {
  const quran = loadQuran(); const { hadith, version } = loadHadith();
  const articles = new Map(JSON.parse(readFileSync(new URL('../../data/articles.json', import.meta.url), 'utf8')).map((a) => [a.id, a]));
  const index = new SearchIndex();
  for (const v of quran.verses.values()) index.add(v.key, 'Q', [[v.en, 1], [v.en2, 0.4], [v.ar, 1]]);
  for (const h of hadith.values()) index.add(h.id, 'H', [[h.title, 2], [h.titleAr, 2], [h.en, 1], [h.ar, 1], [h.explanation, 0.35]]);
  for (const a of articles.values()) index.add(a.id, 'A', [[a.title, 4], [a.summary, 2], [a.text, 1]]);
  index.finish();
  const byNumber = new Map();
  for (const h of hadith.values()) for (const r of h.refs) { byNumber.set(`${r.collection}:${r.number}`, h.id); const plain = `${r.collection}:${String(r.number).replace(/[a-z]$/, '')}`; if (!byNumber.has(plain)) byNumber.set(plain, h.id); }

  /** "2:255" or "2:255-257" as verses, or null when any of them does not exist. */
  const passage = (ref, max = 10) => {
    const m = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/.exec(ref); if (!m) return null;
    const [from, to] = [Number(m[2]), Number(m[3] ?? m[2])]; if (to < from || to - from >= max) return null;
    const out = []; for (let a = from; a <= to; a++) { const v = quran.verses.get(`${Number(m[1])}:${a}`); if (!v) return null; out.push(v); }
    return out;
  };

  /** Record for an id such as Q2:255, H4563 or A:wudu. Null when it is not in the library. */
  function get(id) {
    const kind = id[0]; const key = id.slice(1).replace(/^:/, '');
    if (kind === 'Q') {
      const vs = passage(key); if (!vs) return null;
      const s = vs[0].surah; const ref = vs.length > 1 ? `${s}:${vs[0].ayah}-${vs.at(-1).ayah}` : vs[0].key;
      const surah = quran.surahs[s - 1];
      return { id: `Q${ref}`, kind: 'quran', ref, surah, ar: vs.map((v) => v.ar).join(' ۝ '), en: vs.map((v) => (vs.length > 1 ? `${v.en} (${v.ayah})` : v.en)).join(' '), texts: [...vs.flatMap((v) => [v.en, v.en2, v.ar, v.simple]), ...['en', 'ar', 'simple'].map((k) => vs.map((v) => v[k]).join(' '))] };
    }
    if (kind === 'H') { const h = hadith.get(key); return h ? { id: `H${h.id}`, kind: 'hadith', h, ar: h.ar, en: h.en, texts: [h.en, h.ar, h.title, h.titleAr, h.explanation ?? '', h.benefits ?? ''] } : null; }
    if (kind === 'A') { const a = articles.get(key); return a ? { id: `A:${a.id}`, kind: 'article', a, ar: '', en: a.summary, texts: [a.title, a.summary, a.text] } : null; }
    return null;
  }

  /** What the visitor sees. Built from the library alone. */
  function card(r, lang = 'en') {
    const ar = lang === 'ar';
    if (r.kind === 'quran') {
      const s = r.surah.n ?? r.ref.split(':')[0];
      return { kind: 'quran', label: ar ? `سورة ${r.surah.ar ?? r.surah.nameAr} ${r.ref}` : `Quran ${r.surah.name} ${r.ref}`, short: ar ? `القرآن ${r.ref}` : `Quran ${r.ref}`, ar: r.ar, en: r.en, credit: 'Tanzil Uthmani text. Translation: Saheeh International.', url: `/surahs/${s}#v${r.ref.split(':')[1].split('-')[0]}`, verify: `https://quran.com/${r.ref.replace(':', '/')}`, verifyName: 'Quran.com' };
    }
    if (r.kind === 'hadith') {
      const { h } = r; const [first] = h.refs;
      return { kind: 'hadith', label: ar ? (h.refs.map((x) => `${COLLECTION_AR[x.collection]} ${x.number}`).join('؛ ') || h.attributionAr) : hadithCitation(h), short: first ? (ar ? `${COLLECTION_AR[first.collection]} ${first.number}` : `${SHORT[first.collection]} ${first.number}`) : (ar ? 'حديث' : 'Hadith'), ar: h.ar, en: h.en, grade: h.grade, gradeText: ar ? h.gradeAr : h.gradeOriginal, credit: `Text and grading: HadeethEnc.com, English ${version}.`, url: `/hadith?id=${h.id}`, verify: first?.url ?? h.url, verifyName: first ? 'Sunnah.com' : 'HadeethEnc.com' };
    }
    return { kind: 'article', label: r.a.title, short: r.a.title.length > 26 ? 'Our article' : r.a.title, ar: '', en: r.a.summary, credit: r.a.reviewedBy ? `Reviewed by ${r.a.reviewedBy.name}, ${r.a.reviewedBy.date}.` : 'A.D.S Islam article. Not yet reviewed by a scholar.', url: r.a.url };
  }

  // Surahs by name: "Al-Ikhlas", "Ikhlas", "Surat an-Nas", "سورة الإخلاص".
  const surahByName = new Map();
  quran.surahs.forEach((s, i) => {
    const f = foldLatin(s.name).replace(/[^a-z]/g, ''); surahByName.set(f, i + 1); surahByName.set(f.replace(/^a[a-z]/, 'al'), i + 1);
    surahByName.set(normalizeArabic(s.ar).replace(/^سوره /, ''), i + 1);
  });
  const surahOf = (name) => { const f = foldLatin(name).replace(/[^a-z]/g, ''); return surahByName.get(f) ?? surahByName.get(`al${f}`) ?? surahByName.get(f.replace(/^a[a-z]/, 'al')); };
  /** Surahs a question names without a verse number, as a passage: the whole surah if short, else its opening. */
  function namedSurahs(text) {
    const out = new Set(); const add = (n) => { if (n) out.add(`Q${n}:1-${Math.min(quran.surahs[n - 1].verses, 10)}`); };
    for (const m of text.normalize('NFKC').matchAll(/\b(?:surah?|surat|soorah?|chapter)\s+((?:[A-Za-z]+[-'’ ]){0,2}[A-Za-z'’]+)/gi)) { const w = m[1].split(/\s+/); add(surahOf(w.slice(0, 2).join(' ')) ?? surahOf(w[0]) ?? surahOf(w.join(' '))); }
    for (const m of normalizeArabic(text).matchAll(/(?:^| )(?:ال|ل|ب)?سوره ([\u0621-\u064A]+)(?: ([\u0621-\u064A]+))?/g)) add(surahByName.get(`${m[1]} ${m[2]}`) ?? surahByName.get(m[1]) ?? surahByName.get(`ال${m[1]}`));
    return [...out];
  }

  /** References the visitor typed themselves, split into ones we hold and ones we cannot verify. */
  function askedFor(text) {
    const found = new Set(); const missing = []; const latin = text.normalize('NFKC');
    const nonQuran = latin.replace(HADITH_REF, (all, word, num) => {
      const c = collectionOf(foldLatin(word)) ?? collectionOf(word); const id = byNumber.get(`${c}:${num.toLowerCase()}`);
      if (id) found.add(`H${id}`); else missing.push({ type: 'hadith', label: `${COLLECTIONS[c]} ${num}` });
      return ' ';
    });
    for (const m of nonQuran.matchAll(QURAN_REF)) {
      if (/\b(?:at|by|around|until|from|till|before|after)\s*$/i.test(nonQuran.slice(0, m.index)) && /^\s*\d/.test(m[0])) continue; // a clock time
      const ref = `${Number(m[1])}:${Number(m[2])}${m[3] ? `-${Number(m[3])}` : ''}`; const r = get(`Q${ref}`); if (r) found.add(r.id); else missing.push({ type: 'quran', label: ref }); }
    for (const m of nonQuran.matchAll(/\bsurah?\s+(\d{1,4})\b(?!\s?:)/gi)) if (Number(m[1]) < 1 || Number(m[1]) > 114) missing.push({ type: 'surah', label: m[1] });
    if (![...found].some((id) => id[0] === 'Q')) namedSurahs(latin).slice(0, 2).forEach((id) => found.add(id));
    return { found: [...found], missing };
  }

  /** Runs several phrasings of a question and merges their rankings, so one good match is not lost. */
  function search(type, queries, limit) {
    const merged = new Map();
    queries.filter(Boolean).forEach((q, qi) => index.search(q, { type, limit: 12 }).forEach((r, rank) => {
      const cur = merged.get(r.id) ?? { id: r.id, score: 0, coverage: 0 };
      cur.score += ((qi === 0 ? 1.2 : 1) * (0.4 + r.coverage)) / (8 + rank); cur.coverage = Math.max(cur.coverage, r.coverage); merged.set(r.id, cur);
    }));
    return [...merged.values()].sort((a, b) => b.score - a.score).slice(0, limit).map((r) => ({ ...r, id: type === 'A' ? `A:${r.id}` : `${type}${r.id}` }));
  }

  // HadeethEnc has about 20 hadiths twice, worded slightly differently. Only one copy of each is offered.
  const numbered = (id) => { const n = card(get(id), 'en').label; return /\d/.test(n) ? n : null; };
  const first = new Map(); for (const h of byNumber.values()) { const n = numbered(`H${h}`); if (n && !first.has(n)) first.set(n, `H${h}`); }
  const single = (id) => (id[0] === 'H' && get(id) ? first.get(numbered(id)) ?? id : id);

  function retrieve({ questions, quranQueries = [], hadithQueries = [], quranRefs = [], pinned = [] }) {
    const ids = new Map(); const add = (id, coverage = 1) => { const r = get(single(id)); if (r && !ids.has(r.id)) ids.set(r.id, coverage); };
    pinned.forEach((id) => add(id));
    const arts = search('A', questions, 3).filter((a) => a.coverage > 0.3);
    arts.forEach((a) => add(a.id, a.coverage));
    // Our articles already cite the main evidence for their topic, so a strong match brings it along.
    if (arts[0]?.coverage > 0.42) (articles.get(arts[0].id.slice(2)).refs ?? []).slice(0, 7).forEach((ref) => add(ref.replace(/^q:/, 'Q').replace(/^h:/, 'H'), arts[0].coverage));
    quranRefs.slice(0, 6).forEach((ref) => add(`Q${ref}`, 0.6));
    search('H', [...questions, ...hadithQueries], 8).filter((r) => r.coverage > 0.22).forEach((r) => add(r.id, r.coverage));
    search('Q', [...questions, ...quranQueries], 6).filter((r) => r.coverage > 0.25).forEach((r) => add(r.id, r.coverage));
    return [...ids].map(([id, coverage]) => ({ ...get(id), coverage }));
  }
  return { get, card, askedFor, surahByName, surahOf, retrieve, search, quran, hadith, articles, byNumber };
}
