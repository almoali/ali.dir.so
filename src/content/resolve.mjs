// Turns citation ids in the content files into verified records. Anything unresolved throws, which stops the build.
import { loadQuran, loadHadith, hadithCitation } from '../../server/src/lib/corpus.js';
import { normalizeArabic } from '../../server/src/lib/text.js';

export { hadithCitation };
export const quran = loadQuran();
export const hadithData = loadHadith();

export function verse(key) {
  const v = quran.verses.get(key);
  if (!v) throw new Error(`Unknown Quran reference ${key}`);
  return v;
}
export function versesIn(ref) {
  const m = /^(\d+):(\d+)(?:-(\d+))?$/.exec(ref);
  if (!m) throw new Error(`Bad Quran reference ${ref}`);
  const out = [];
  for (let a = Number(m[2]); a <= Number(m[3] ?? m[2]); a++) out.push(verse(`${m[1]}:${a}`));
  return out;
}
export function hadith(id) {
  const h = hadithData.hadith.get(String(id)) ?? hadithData.hadith.get(Number(id));
  if (!h) throw new Error(`Unknown hadith id ${id}`);
  return h;
}
export const surahName = (n) => quran.surahs[n - 1].name;
export const quranLabel = (ref) => { const [s, a] = ref.split(':'); return `Quran ${surahName(Number(s))} ${s}:${a}`; };
export const quranUrl = (ref) => `/surahs/${ref.split(':')[0]}#v${ref.split(':')[1].split('-')[0]}`;
export const quranComUrl = (ref) => `https://quran.com/${ref.replace(':', '/')}`;
export const hadithLabel = (id) => hadithCitation(hadith(id));

/** Cuts the words from `from` to `to` out of an Arabic text, comparing bare letters but returning the source's own spelling. */
export function excerptAr(text, [from, to]) {
  const parts = [...text.matchAll(/\S+/g)].map((m) => ({ at: m.index, end: m.index + m[0].length, w: normalizeArabic(m[0]).replace(/ /g, '') })).filter((p) => p.w);
  const find = (words, start) => {
    const w = normalizeArabic(words).split(' ');
    for (let i = start; i <= parts.length - w.length; i++) if (w.every((x, k) => parts[i + k].w === x)) return [i, i + w.length - 1];
    return null;
  };
  const a = find(from, 0);
  const b = a && find(to, a[0]);
  if (!a || !b) throw new Error(`Arabic excerpt not found: "${from}" … "${to}"`);
  return text.slice(parts[a[0]].at, parts[b[1]].end).replace(/^[«"“{(:]+|[»"”})،.:]+$/g, '').replace(/\s+/g, ' ').trim();
}
export function excerptEn(text, [from, to]) {
  const a = text.indexOf(from);
  // The closing words may be part of the opening ones when the excerpt is a single phrase.
  const b = a < 0 ? -1 : text.indexOf(to, from.endsWith(to) ? a + from.length - to.length : a + from.length);
  if (a < 0 || b < 0) throw new Error(`English excerpt not found: "${from}" … "${to}"`);
  return text.slice(a, b + to.length).replace(/^['‘“"]+|['’”")]+\.?$/g, '').replace(/\s+/g, ' ').trim();
}
