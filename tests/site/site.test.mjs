// Checks on the built website that need no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as R from '../../src/content/resolve.mjs';
import { quotes } from '../../server/src/guide/check.js';
import { normalizeArabic } from '../../server/src/lib/text.js';
import { createLibrary } from '../../server/src/guide/library.js';
import { AR, arUrl } from '../../src/ar/list.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const files = [...readdirSync(ROOT).filter((f) => f.endsWith('.html')), ...readdirSync(join(ROOT, 'surahs')).filter((f) => f.endsWith('.html')).map((f) => `surahs/${f}`), ...readdirSync(join(ROOT, 'ar')).filter((f) => f.endsWith('.html')).map((f) => `ar/${f}`)];
const pages = new Map(files.map((f) => [f, read(f)]));
const real = [...pages].filter(([f]) => f !== 'surah.html');
const urlOf = (f) => (f === 'index.html' ? '/' : f === 'ar/index.html' ? '/ar/' : `/${f.replace(/\.html$/, '')}`);
const ids = new Map([...pages].map(([f, h]) => [urlOf(f), new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
const unesc = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

test('all expected pages exist, including every address the old site had', () => {
  for (const p of ['index', 'aboutislam', 'thepillars', 'aboutquran', 'theka3ba', 'seerah', 'fiqh', 'quiz', 'contact', 'guide', 'surah', '404', 'hadith', 'duas', 'prayer', 'calendar', 'learn', 'journey', 'search', 'about', 'privacy', 'terms', 'evidence', 'new-muslim', 'life-map']) assert.ok(pages.has(`${p}.html`), p);
  for (let n = 1; n <= 114; n++) assert.ok(pages.has(`surahs/${n}.html`), n); assert.equal(read('CNAME').trim(), 'ali.dir.so');
});
test('the texts keep the credits their owners require, and the footer has none', () => {
  const link = (h, u) => h.includes(`href="${u}`); const terms = pages.get('terms.html');
  for (const f of ['aboutquran.html', 'surahs/1.html', 'surahs/114.html']) assert.ok(link(pages.get(f), 'https://tanzil.net'), f);
  assert.ok(link(pages.get('hadith.html'), 'https://hadeethenc.com') && /English version \d/.test(pages.get('hadith.html'))); assert.ok(link(pages.get('prayer.html'), 'https://www.geonames.org'));
  for (const u of ['https://tanzil.net', 'https://quranenc.com', 'https://hadeethenc.com', 'https://www.geonames.org']) assert.ok(link(terms, u), u);
  for (const [f, h] of pages) assert.doesNotMatch(h.match(/<footer[\s\S]*?<\/footer>/)?.[0] ?? '', /tanzil|hadeethenc|\/sources|\/support/i, f);
});
test('every internal link, anchor, image, style and script resolves', () => {
  const bad = []; let n = 0;
  for (const [f, h] of pages) for (const [, attr, raw] of h.matchAll(/\s(href|src|action)="([^"]*)"/g)) {
    const u = unesc(raw); if (/^(https?:|mailto:|data:)/.test(u)) continue; n++;
    const [path, hash] = u.split('#'); const p = path.split('?')[0] || urlOf(f);
    if (u === '#' || u === '') { bad.push(`${f}: empty ${attr}`); continue; }
    if (/\.[a-z0-9]+$/i.test(p)) { if (!existsSync(join(ROOT, p))) bad.push(`${f}: ${u}`); if (hash && p.endsWith('.svg') && !read(p).includes(`id="${hash}"`)) bad.push(`${f}: ${u}`); continue; }
    if (!ids.has(p)) bad.push(`${f}: ${u}`); else if (hash && !ids.get(p).has(hash)) bad.push(`${f}: ${u}`);
  }
  assert.ok(n > 3000); assert.deepEqual([...new Set(bad)].slice(0, 20), []);
});
test('links inside scripts and data also resolve', () => {
  const bad = []; for (const f of ['pages', 'learn']) for (const x of JSON.parse(read(`assets/data/${f}.json`))) { const u = x.u; if (!u) continue; const [p, h] = u.split('#'); if (!ids.has(p) || (h && !ids.get(p).has(h))) bad.push(u); }
  for (const f of readdirSync(join(ROOT, 'assets/js')).filter((x) => x.endsWith('.js'))) for (const [, u] of read(`assets/js/${f}`).matchAll(/href="(\/[a-z0-9/-]*)(?:[?#][^"]*)?"/g)) if (!ids.has(u) && u !== '/surahs/') bad.push(`${f}: ${u}`);
  for (const a of JSON.parse(read('server/data/articles.json'))) { const [p, h] = a.url.split('#'); if (!ids.has(p) || (h && !ids.get(p).has(h))) bad.push(a.url); }
  assert.deepEqual(bad, []);
});
test('outside links go only to known places, over https, in a checkable form', () => {
  const hosts = new Map(); for (const h of pages.values()) for (const [, u] of h.matchAll(/href="(https?:[^"]+)"/g)) { const x = new URL(unesc(u)); assert.equal(x.protocol, 'https:', u); hosts.set(x.host, (hosts.get(x.host) ?? 0) + 1); if (x.host === 'sunnah.com') assert.match(x.pathname, /^\/(?:(?:bukhari|muslim|abudawud|tirmidhi|nasai|ibnmajah|malik|bulugh):[\w:]+)?$/, u); if (x.host === 'quran.com' && x.pathname.length > 1) assert.match(x.pathname, /^\/\d+(?:\/\d+(?:-\d+)?)?$/, u); }
  const ok = /(^|\.)(ali\.dir\.so|quran\.com|sunnah\.com|hadeethenc\.com|quranenc\.com|tanzil\.net|geonames\.org|islamic\.network|alquran\.cloud|google\.com|google\.dev|resend\.com|web3forms\.com|render\.com|github\.com|github\.io|creativecommons\.org|lucide\.dev|openfontlicense\.org|gutenberg\.org|ico\.org\.uk|findahelpline\.com|wikimedia\.org|cloudflare\.com|pewresearch\.org)$/;
  assert.deepEqual([...hosts.keys()].filter((h) => !ok.test(h)), []);
});
test('each page has its own title and description, a canonical address and one heading', () => {
  const titles = new Set(); const descs = new Set();
  for (const [f, h] of real) { const t = /<title>([^<]+)</.exec(h)?.[1]; const d = /name="description" content="([^"]+)"/.exec(h)?.[1]; assert.ok(t && t.length <= 75, `${f}: title ${t?.length}`); assert.ok(d && d.length >= 40 && d.length <= 175, `${f}: description ${d?.length}`); assert.ok(!titles.has(t), `${f}: title repeated`); titles.add(t); assert.ok(!descs.has(d), `${f}: description repeated`); descs.add(d); assert.equal((h.match(/<h1[\s>]/g) ?? []).length, 1, f); assert.match(h, f.startsWith('ar/') ? /<html lang="ar" dir="rtl"/ : /<html lang="en"/, f); if (!h.includes('content="noindex')) assert.ok(h.includes(`<link rel="canonical" href="https://ali.dir.so${urlOf(f)}"`), f); }
  const map = read('sitemap.xml'); for (const [f] of real) if (!['404.html', 'search.html', 'journey.html', 'life-map.html', 'account.html', 'admin.html', 'library.html', 'sign-in.html', 'evening.html', 'missed-prayers.html', 'focus.html', 'progress.html'].includes(f.replace(/^ar\//, ''))) assert.ok(map.includes(`<loc>https://ali.dir.so${urlOf(f)}</loc>`), f);
});
test('each Arabic page and its English page point to each other, and scripture is the same on both', () => {
  assert.deepEqual([...pages.keys()].filter((f) => f.startsWith('ar/')).map(urlOf).sort(), AR.map(arUrl).sort());
  const file = (u) => `${u.replace(/^\//, '').replace(/^$|\/$/, '$&index')}.html`; let n = 0;
  for (const p of AR) {
    const en = pages.get(file(p)); const ar = pages.get(file(arUrl(p)));
    for (const h of [en, ar]) for (const [l, u] of [['en', p], ['ar', arUrl(p)]]) assert.ok(h.includes(`<link rel="alternate" hreflang="${l}" href="https://ali.dir.so${u}">`), `${p}: ${l}`);
    assert.ok(en.includes(`data-lang="ar" href="${arUrl(p)}"`) && ar.includes(`data-lang="en" href="${p}"`), p);
    for (const [, x] of ar.replace(/<header[\s\S]*?<\/header>|<dialog class="menu"[\s\S]*?<\/dialog>/g, '').matchAll(/<(?:p|span|div)[^>]*class="[^"]*\b(?:quran|arabic|dua-ar|s-ar)\b[^"]*"[^>]*>([^<]+)</g)) { n++; assert.ok(en.includes(x), `${p}: ${x.slice(0, 60)}`); }
  }
  assert.ok(n > 40, `${n} texts compared`);
});
test('the Evidence Explorer shows every source exactly as the library has it', () => {
  const d = JSON.parse(read('assets/data/evidence.json')); const h = pages.get('evidence.html'); assert.ok(d.topics.length > 60);
  for (const [id, , , , refs] of d.topics) { assert.ok(h.includes(`id="${id}" data-ev="${refs.join(' ')}"`), id); for (const r of refs) { assert.ok(d.cards[r], r); if (r[0] === 'q') for (const v of R.versesIn(r.slice(2))) assert.ok(d.cards[r].includes(v.ar), r); else { const x = R.hadith(r.slice(2)); assert.ok(d.cards[r].includes(x.gradeLabel), r); assert.ok(unesc(d.cards[r]).includes(x.ar), r); } } }
  for (const [n, r] of Object.entries(d.numbers)) assert.ok(R.hadith(r.slice(2)).refs.some((x) => `${x.collection}:${x.number}` === n), n);
});
test('the founder line is on every page and the About page, word for word', () => { for (const [f, h] of real) assert.ok(/<footer[\s\S]*Founded by Ali Mohamed[\s\S]*<\/footer>/.test(h), f); assert.ok((pages.get('about.html').match(/Founded by Ali Mohamed/g) ?? []).length >= 2); });
test('the founder biography stands between the founder card and "What we try to do", word for word', () => {
  const bio = ['About the Founder', "Hi, I'm Ali Mohamed, the founder of A.D.S Islam and an aspiring medical student with a passion for learning, technology, and helping others.", "I've always wanted my work to be useful to people, whether that means supporting someone directly, sharing what I learn, or building something others can rely on. You don't have to start big to make a real impact. Small efforts, when they come from the right intention, tend to last.", 'A.D.S Islam started from wanting to put that interest in tech toward serving others. I wanted to build a simple, accessible place for authentic Islamic knowledge, somewhere people can learn at their own pace and strengthen their connection with Islam.', "I'm still growing and working toward my own goals, and this project is very much part of that journey. More than anything, I want to make good use of the opportunities I have, and I hope A.D.S Islam becomes something genuinely helpful to people around the world.", 'Seek Knowledge. Find Peace.'];
  for (const [f, next] of [['about.html', 'What we try to do'], ['ar/about.html', 'ما نسعى إليه']]) {
    const m = /<div class="founder-card">[\s\S]*?<\/div><\/div>\s*<div class="founder-bio">([\s\S]*?)<\/div>\s*<h2>([^<]+)<\/h2>/.exec(pages.get(f)); assert.ok(m, f); assert.equal(m[2], next);
    const text = [...m[1].matchAll(/<(h2|p)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((x) => unesc(x[2]).replace(/’/g, "'")); assert.equal(text.length, bio.length, f); if (f === 'about.html') assert.deepEqual(text, bio);
  }
});
test('pages carry a strict policy, no inline script or style, and nothing from other hosts', () => { for (const [f, h] of pages) { assert.match(h, /Content-Security-Policy" content="[^"]*script-src 'self'/, f); assert.doesNotMatch(h, /<script(?![^>]*(?:src=|type="application\/(?:ld\+)?json"))/, f); assert.doesNotMatch(h, /\s(?:style|onclick|onload|onerror)="/, f); assert.doesNotMatch(h, /<(?:script|img|link rel="(?:stylesheet|preload|icon)")[^>]*(?:src|href)="https?:/, f); } });
test('no unfinished text', () => { for (const [f, h] of pages) assert.doesNotMatch(h.replace(/placeholder="/g, ''), /lorem ipsum|coming soon|\bTODO\b|\bundefined\b|\[object |\bNaN\b/i, f); });
test('no secret is tracked in the repository', () => {
  const tracked = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
  assert.deepEqual(tracked.filter((f) => /(^|\/)\.env(\.(?!example)|$)|\.sqlite|\.pem$|node_modules\//.test(f)), []);
  for (const f of tracked) if (/\.(m?js|json|html|ya?ml|md|example|css|txt)$/.test(f) && existsSync(join(ROOT, f))) { const t = read(f); assert.doesNotMatch(t, /AIza[\w-]{30,}|AQ\.[\w-]{30,}|\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{12,}|sk-[A-Za-z0-9]{24,}|-----BEGIN [A-Z ]*PRIVATE KEY/, f); }
  for (const f of readdirSync(join(ROOT, 'assets/js'))) if (f.endsWith('.js')) assert.doesNotMatch(read(`assets/js/${f}`), /GEMINI|RESEND_API|generativelanguage/, f);
});

// ---------- The texts themselves
test('source files are the ones that were checked', () => { for (const line of read('data/SHA256SUMS').trim().split('\n')) { const [sum, f] = line.split(/\s+\*?/); const path = existsSync(join(ROOT, f)) ? join(ROOT, f) : join(ROOT, 'data', f); assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'), sum, f); } });
test('the Quran is complete, and the opening line is separate where it should be', () => {
  assert.equal(R.quran.verses.size, 6236); R.quran.surahs.forEach((s, i) => { for (let a = 1; a <= s.verses; a++) { const v = R.quran.verses.get(`${i + 1}:${a}`); assert.ok(v?.ar && v.en && v.en2, `${i + 1}:${a}`); } assert.equal(R.quran.verses.has(`${i + 1}:${s.verses + 1}`), false); });
  for (let s = 1; s <= 114; s++) { const v = R.quran.verses.get(`${s}:1`); assert.equal(v.basmala, s !== 1 && s !== 9, s); if (s > 1) assert.doesNotMatch(v.ar, /^بِّ?سْمِ ٱللَّهِ/, s); }
  assert.equal(normalizeArabic(R.quran.verses.get('112:1').ar), 'قل هو الله احد');
});
test('surah pages show the source text exactly', () => { for (const s of [1, 2, 9, 36, 55, 112, 114]) { const h = pages.get(`surahs/${s}.html`); assert.equal((h.match(/<li class="ayah"/g) ?? []).length, R.quran.surahs[s - 1].verses); for (const a of [1, 2, 3]) { const v = R.quran.verses.get(`${s}:${a}`); assert.ok(h.includes(v.ar), `${s}:${a} Arabic`); assert.ok(unesc(h).includes(v.en), `${s}:${a} English`); } } });
test('every hadith has text, a grade and somewhere to check it', () => { assert.equal(R.hadithData.hadith.size, 2328); for (const h of R.hadithData.hadith.values()) { assert.ok(h.ar && h.en && h.title && h.attribution, h.id); assert.ok(['sahih', 'hasan', 'mixed'].includes(h.grade)); assert.match(h.url, /^https:\/\/hadeethenc\.com\//); } });
test('known hadiths carry the right number', () => { const n = (c, x) => [...R.hadithData.hadith.values()].find((h) => h.refs.some((r) => r.collection === c && String(r.number) === x))?.en ?? ''; assert.match(n('bukhari', '1'), /intention/i); assert.match(n('bukhari', '8'), /five/i); assert.match(n('bukhari', '13'), /loves for himself/i); assert.match(n('bukhari', '6116'), /angry/i); });
test('duas are cut from their source, never retyped', async () => {
  const lib = createLibrary(); const { duas } = await import('../../src/content/duas.mjs'); const h = unesc(pages.get('duas.html')); assert.ok(duas.length >= 35);
  const blocks = h.split('<article').slice(1); let n = 0;
  for (const b of blocks) { const src = /\/hadith\?id=(\d+)|\/surahs\/(\d+)#v(\d+)/.exec(b); if (!src) continue; for (const [, ar] of b.matchAll(/class="[^"]*dua-ar[^"]*"[^>]*>([^<]+)</g)) { const recs = [...b.matchAll(/\/hadith\?id=(\d+)/g)].map((m) => lib.get(`H${m[1]}`)).concat([...b.matchAll(/\/surahs\/(\d+)#v(\d+)/g)].flatMap((m) => [lib.get(`Q${m[1]}:${m[2]}`), lib.get(`Q${m[1]}:${m[2]}-${Number(m[2]) + 1}`)])).filter(Boolean); assert.ok(recs.some((r) => quotes(r, ar.replace(/۝/g, '…'))), `not found in its source: ${ar.slice(0, 80)}`); n++; } }
  assert.ok(n >= 30, `${n} checked`);
});
test('quiz answers and learning days point at real sources', () => { const q = JSON.parse(read('assets/data/quiz.json')); assert.equal(q.length, 60); assert.equal(new Set(q.map((x) => x.id)).size, 60); for (const x of q) { assert.equal(new Set(x.options).size, 4, x.q); assert.ok(x.why.length > 15); for (const r of x.refs) assert.ok(r.url && r.label); } assert.equal(JSON.parse(read('assets/data/learn.json')).length, 30); });
test('no article claims a review that has not happened', () => { for (const a of JSON.parse(read('server/data/articles.json'))) assert.equal(a.reviewedBy, null, a.id); assert.match(pages.get('fiqh.html'), /Not yet reviewed by a qualified scholar/); });
