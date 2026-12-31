// Words, numbers and dates in the page's language. The page itself says which one, through <html lang>.
export const lang = globalThis.document?.documentElement.lang === 'ar' ? 'ar' : 'en';
export const locale = lang === 'ar' ? 'ar-EG' : 'en-GB';
const dict = lang === 'ar' ? globalThis.ADS_AR ?? null : null; // from ar.js, which Arabic pages load before every other script

/** t('Pages {a} to {b}', { a: 1, b: 20 }). English is the key, so a missing translation shows English, never a code. */
export const t = (s, v = {}) => (dict?.words[s] ?? s ?? '').replace(/\{(\w+)(:g)?\}/g, (_, k, g) => (g ? String(v[k] ?? '').replace(/ان$/, 'ين') : v[k] ?? ''));
/** Between the parts of a line, such as a day and how far away it is. */
export const comma = lang === 'ar' ? '، ' : ', ';
export const num = (n) => Number(n).toLocaleString(locale, { useGrouping: false });
/** Digits inside a text, such as 13 in "Bukhari 13". */
export const digits = (s) => (dict ? String(s).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : String(s));

const EN = {
  page: ['page', 'pages'], day: ['day', 'days'], verse: ['verse', 'verses'], surah: ['surah', 'surahs'], juz: ['juz', 'juz'], bookmark: ['bookmark', 'bookmarks'], fast: ['fast', 'fasts'], prayer: ['prayer', 'prayers'], minute: ['minute', 'minutes'], lesson: ['lesson', 'lessons'], part: ['part', 'parts'], passage: ['passage', 'passages'], device: ['device', 'devices'], task: ['task', 'tasks'], question: ['question', 'questions'], conversation: ['conversation', 'conversations'], item: ['item', 'items'],
};
const rules = new Intl.PluralRules(lang);
/** "1 page", "20 pages", and the six Arabic number forms. */
export function count(n, unit) {
  if (!dict) return `${num(n)} ${EN[unit][n === 1 ? 0 : 1]}`;
  const forms = dict.units[unit]; const form = rules.select(n);
  return (forms[form] ?? forms.other).replace('{n}', num(n));
}
/** A surah's name, from its number and its English name. */
export const surahName = (s, en) => (dict ? dict.surahs[s - 1] ?? en : en);
/** "Quran 2:255" and "Sahih al-Bukhari 13" as they are written in Arabic. */
export function cited(label) {
  if (!dict) return label;
  let s = label.replace(/(?:Quran )?(?:[A-Z][\w’'-]*(?: [A-Z][\w’'-]*)* )?\b(\d{1,3}):(\d+)(?:[-–](\d+))?/g, (_, x, a, b) => `${dict.surahs[x - 1]}: ${a}${b ? `–${b}` : ''}`);
  for (const [en, ar] of Object.entries(dict.books)) s = s.replaceAll(en, ar);
  return digits(s.replace(/(\d)[a-z]\b/g, '$1').replace(/; also /g, '؛ و').replace(/; /g, '؛ ').replace(/, /g, '، ').replace(/^Narrated by /, 'رواه ').replace(/^Agreed upon: /, 'متفق عليه: ').replace(/ and /g, ' و'));
}
/** Pages that exist in Arabic keep the reader in Arabic. A verse opens in the page view, which has no English around it. */
const AR_PAGES = new Set((globalThis.document?.querySelector('meta[name="ads-ar"]')?.content ?? '').split(' '));
export function to(url) {
  if (!dict) return url;
  const v = /^\/surahs\/(\d+)(?:#v(\d+))?$/.exec(url); if (v) return `/ar/mushaf?v=${v[1]}:${v[2] ?? 1}`;
  const path = url.split(/[?#]/)[0]; return AR_PAGES.has(path) ? `/ar${url}` : url;
}
