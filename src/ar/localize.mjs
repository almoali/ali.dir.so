// Turns a finished English page into its Arabic version: the same page, with every piece of text
// looked up in the dictionary. A text without a translation stops the build, so an Arabic page can
// never be half English. Scripture is not translated here: only the Arabic original is shown.
//   <!--en--> ... <!--/en-->   left out of Arabic pages (English translations, long English articles)
import { esc, arNum } from '../html.mjs';
import { words } from './pages.mjs';
import { units, words as app } from './app.mjs';
import { quran } from '../content/resolve.mjs';
import { AR, BOOKS, arUrl } from './list.mjs';

const has = new Set(AR);
const VOID = new Set(['area', 'br', 'hr', 'img', 'input', 'link', 'meta', 'source', 'path', 'circle', 'use']);

const COLLECTIONS = BOOKS;
const names = new Map(quran.surahs.map((s) => [s.name, s.ar.replace(/^سورة\s+/, '')]));
/** "البقرة: ١٨٧", as references are usually written in Arabic. */
const verse = (ref) => { const [s, a] = ref.split(':'); return `${quran.surahs[s - 1].ar}: ${arNum(a.replace('-', '–'))}`; };
const book = new RegExp(`^(${Object.keys(COLLECTIONS).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')}) (\\d+[a-z]?)$`);
/** 1134b is Sunnah.com's way of telling reports apart. Arabic editions print the number alone. */
const number = (n) => arNum(n.replace(/[a-z]$/, ''));
const verses = (n) => (n >= 3 && n <= 10 ? `${arNum(n)} آيات` : `${arNum(n)} آية`);
/** References and names, which follow a pattern instead of having an entry each. */
const PATTERNS = [
  [/^Quran (\d+:\d+(?:-\d+)?)$/, (_, r) => verse(r)],
  [/^(?:Quran )?([A-Z][\w’'-]+(?:[ -][A-Z]?[\w’'-]+)*) (\d+:\d+(?:-\d+)?)$/, (all, n, r) => (names.has(n) ? verse(r) : null)],
  [/^(\d+)\. (.+)$/, (all, n, s) => (names.has(s) ? `${arNum(n)}. ${names.get(s)}` : null)],
  [book, (_, b, n) => `${COLLECTIONS[b]} ${number(n)}`],
  [/^Quran (\d+:\d+(?:-\d+)?) on quran\.com$/, (_, r) => `${verse(r)} على quran.com`],
  [/^(?:Narrated by )?((?:[Aa][lnt]-)?[A-Z'’a-z -]+(?:, [\w'’ -]+)*?(?: and [\w'’ -]+)?)$/, (all, list) => { const l = list.split(/, | and /).map((x) => COLLECTIONS[x]); return l.every(Boolean) ? `${all.startsWith('Narrated') ? 'رواه ' : ''}${l.join(' و')}` : null; }],
  [/^(.+ \d+[a-z]?); (.+ \d+[a-z]?)$/, (_, a, b) => { const x = [a, b].map((r) => { const m = book.exec(r); return m && `${COLLECTIONS[m[1]]} ${number(m[2])}`; }); return x.every(Boolean) ? x.join('؛ ') : null; }],
  [/^First week: (.+)\.$/, (_, s) => { const w = words[s[0].toUpperCase() + s.slice(1)]; return w && `الأسبوع الأول: ${w}.`; }],
  [/^Move (up|down): (.+)$/, (_, d, s) => words[s] && `${d === 'up' ? 'نقل لأعلى' : 'نقل لأسفل'}: ${words[s]}`],
  [/^Time for (.+)$/, (_, s) => words[s] && `وقت ${words[s]}`],
  [/^(\d+) minutes before$/, (_, n) => `قبله بـ${arNum(n)} ${n <= 10 ? 'دقائق' : 'دقيقة'}`],
  [/^(\d+) times$/, (_, n) => (n >= 3 && n <= 10 ? `${arNum(n)} مرات` : `${arNum(n)} مرة`)],
  [/^I know this one: (\d+)$/, (_, n) => `أعرف هذا الاسم: ${arNum(n)}`],
  [/^of (\d+)$/, (_, n) => `من ${arNum(n)}`],
  [/^(\d+) verses$/, (_, n) => verses(Number(n))],
  [/^Juz (\d+)$/, (_, n) => `الجزء ${arNum(n)}`],
];
const unesc = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

export function translate(text, missing) {
  const key = unesc(text.trim().replace(/\s+/g, ' ')); if (!key) return text;
  const around = (s) => text.replace(text.trim(), () => s).replace(/^\s+(?=[.،؛:؟!](?:\s|$))/, ''); // no space before a comma or a full stop
  if (words[key] !== undefined) return around(esc(words[key]).replace(/&#39;/g, '’'));
  if (names.has(key)) return around(names.get(key));
  if (!/[A-Za-z]/.test(key)) return arNum(text);
  for (const [re, f] of PATTERNS) { const m = re.exec(key); const r = m && f(...m); if (r) return around(r); }
  missing.add(key); return text;
}

/** A verse opens in the page view, which has no English around it. */
const link = (url) => { const v = /^\/surahs\/(\d+)(?:#v(\d+))?$/.exec(url); if (v) return `/ar/mushaf?v=${v[1]}:${v[2] ?? 1}`; const [, path, rest] = /^([^?#]*)(.*)$/.exec(url); return path.startsWith('/') && has.has(path) ? arUrl(path) + rest : url; };
const ATTRS = ['aria-label', 'placeholder', 'title', 'alt'];

/** `html` is a whole document made by page(). Returns the Arabic one and what could not be translated. */
export function localize(html, path) {
  const missing = new Set(); const stack = []; let out = '';
  for (let was; was !== html;) { was = html; html = html.replace(/<!--en-->(?:(?!<!--en-->)[\s\S])*?<!--\/en-->/g, ''); } // inner ones first
  html = html.replace(/<a class="lang-link"[^>]*>.*?<\/a>/g, `<a class="lang-link" data-lang="en" href="${path}" lang="en" hreflang="en"><span class="long">English</span><span class="short" aria-hidden="true">EN</span></a>`).replace('<meta name="ads-api"', () => `<meta name="ads-ar" content="${AR.join(' ')}">\n<meta name="ads-api"`)
    .replace(/(<link rel="canonical" href="|<meta property="og:url" content=")(https:\/\/[^/"]+)[^"]*"/g, (_, a, site) => `${a}${site}${arUrl(path)}"`).replace('"inLanguage":"en"', '"inLanguage":"ar"');
  html = html.replace(/<link rel="preload" href="\/assets\/fonts\/playfair-latin\.woff2"[^>]*>/, (x) => ['plex-arabic-400', 'amiri-arabic'].map((f) => x.replace('playfair-latin', f)).join('\n'));
  html = html.replace('<script type="module" src="/assets/js/site.js"></script>', (x) => `<script defer src="/assets/js/ar.js"></script>\n${x}`); // the Arabic words, before the scripts that use them
  const body = html.indexOf('<body');
  for (const m of html.matchAll(/<!--[\s\S]*?-->|<(script|style|svg)\b[\s\S]*?<\/\1>|<!DOCTYPE[^>]*>|<\/?[a-z][^>]*>|[^<]+/gi)) {
    let t = m[0]; const kept = stack.some((x) => x.keep);
    if (t.startsWith('<!--') || /^<(script|style)\b/i.test(t) || /^<!DOCTYPE/i.test(t)) { out += t; continue; }
    if (t.startsWith('</')) { stack.pop(); out += t; continue; }
    if (t[0] !== '<') { out += kept || m.index < body ? (/<title>$/.test(out) ? translate(t.replace(/ \| A\.D\.S Islam$/, ''), missing) + (/ \| A\.D\.S Islam$/.test(t) ? ' | A.D.S Islam' : '') : t) : translate(t, missing); continue; }
    if (/^<svg/.test(t)) { out += t.replace(/icons\.svg#(right|left)"/, (_, x) => `icons.svg#${x === 'right' ? 'left' : 'right'}"`).replace(/aria-label="([^"]+)"/, (_, v) => `aria-label="${translate(v, missing)}"`).replace(/>([^<>]*[A-Za-z][^<>]*)<\/text>/g, (_, v) => `>${translate(v, missing)}</text>`); continue; }
    const tag = /^<([a-z0-9]+)/i.exec(t)[1].toLowerCase(); const lang = /\slang="(\w+)"/.exec(t)?.[1];
    if (tag === 'html') t = t.replace('lang="en"', 'lang="ar" dir="rtl"');
    else if (!kept && !(lang && lang !== 'ar')) for (const a of ATTRS) t = t.replace(new RegExp(`(\\s${a}=")([^"]+)"`), (_, p, v) => `${p}${translate(v, missing)}"`);
    if (tag === 'meta' && /(?:name="description"|property="og:(?:title|description)")/.test(t)) t = t.replace(/content="([^"]+)"/, (_, v) => { const brand = / \| A\.D\.S Islam$/.test(v); return `content="${translate(v.replace(/ \| A\.D\.S Islam$/, ''), missing)}${brand ? ' | A.D.S Islam' : ''}"`; });
    if (tag === 'a' && !/data-lang/.test(t)) { t = t.replace(/href="([^"]+)"/, (_, u) => `href="${link(u)}"`); const u = /href="([^"]+)"/.exec(t)?.[1] ?? ''; if (u.startsWith('/') && !u.startsWith('/ar')) t = t.replace('<a ', '<a hreflang="en" '); }
    out += t;
    if (!VOID.has(tag) && !t.endsWith('/>')) stack.push({ tag, keep: !!lang && tag !== 'html' });
  }
  return { html: out, missing, path };
}

/** The scripts' dictionary: only what the scripts and their data mention. `sources` is their text. */
export function appDictionary(sources, data) {
  const all = { ...words, ...app }; const missing = new Set();
  const said = new Set([...sources.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'")).concat(data, Object.keys(app)));
  for (const m of sources.matchAll(/\b(?:t|say_)\('((?:[^'\\\n]|\\.)*)'/g)) if (/[A-Za-z]/.test(m[1]) && all[m[1]] === undefined) missing.add(m[1]);
  for (const d of data) if (all[d] === undefined) missing.add(d);
  const out = { words: Object.fromEntries([...said].filter((k) => all[k] !== undefined).sort().map((k) => [k, all[k]])), units, books: BOOKS, surahs: quran.surahs.map((s) => s.ar) };
  return { text: `// Written by scripts/build.mjs from src/ar. Do not edit here.\nglobalThis.ADS_AR = ${JSON.stringify(out, null, 1)};\n`, missing };
}
