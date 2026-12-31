// Words, numbers and dates in the page's language. The page itself says which one, through <html lang>.
export const lang = globalThis.document?.documentElement.lang === 'ar' ? 'ar' : 'en';
export const locale = lang === 'ar' ? 'ar-EG' : 'en-GB';
const dict = lang === 'ar' ? (await import('./ar.js')).default : null;

/** t('Pages {a} to {b}', { a: 1, b: 20 }). English is the key, so a missing translation shows English, never a code. */
export const t = (s, v = {}) => (dict?.words[s] ?? s).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
export const num = (n) => Number(n).toLocaleString(locale, { useGrouping: false });

const EN = {
  page: ['page', 'pages'], day: ['day', 'days'], verse: ['verse', 'verses'], surah: ['surah', 'surahs'], juz: ['juz', 'juz'], bookmark: ['bookmark', 'bookmarks'], fast: ['fast', 'fasts'], prayer: ['prayer', 'prayers'], minute: ['minute', 'minutes'], lesson: ['lesson', 'lessons'], passage: ['passage', 'passages'], device: ['device', 'devices'], task: ['task', 'tasks'],
};
const rules = new Intl.PluralRules(lang);
/** "1 page", "20 pages", and the six Arabic number forms. */
export function count(n, unit) {
  if (!dict) return `${num(n)} ${EN[unit][n === 1 ? 0 : 1]}`;
  const forms = dict.units[unit]; const form = rules.select(n);
  return (forms[form] ?? forms.other).replace('{n}', num(n));
}
/** Pages that exist in Arabic keep the reader in Arabic. */
const AR_PAGES = new Set((globalThis.document?.querySelector('meta[name="ads-ar"]')?.content ?? '').split(' '));
export const to = (url) => { if (lang !== 'ar') return url; const path = url.split(/[?#]/)[0]; return AR_PAGES.has(path) ? `/ar${path === '/' ? '' : path}${url.slice(path.length)}` || '/ar' : url; };
