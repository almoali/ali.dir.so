// Builds the public website into the repository root, which GitHub Pages serves.
//   node scripts/build.mjs          write the files
//   node scripts/build.mjs --check  fail if any generated file is out of date
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { page, SITE } from '../src/layout.mjs';
import { appDictionary, localize } from '../src/ar/localize.mjs';
import { AR, arUrl } from '../src/ar/list.mjs';
import { plain, inline, strip } from '../src/html.mjs';
import { home, dailyVerses } from '../src/pages/home.mjs';
import * as A from '../src/pages/articles.mjs';
import { quranIndex, surahPage, pages as mushafPages } from '../src/pages/quran.mjs';
import { planPage, mushafPage, memorisePage, juzPages } from '../src/pages/journey-quran.mjs';
import { hadithPage, duasPage, quizPage } from '../src/pages/library.mjs';
import { ramadanPage } from '../src/pages/ramadan.mjs';
import { lessons } from '../src/content/ramadan.mjs';
import { goals } from '../src/content/change.mjs';
import { events } from '../src/content/calendar.mjs';
import { pathsPage, foundationsPage, changePage } from '../src/pages/learning.mjs';
import { prayerPage, calendarPage, learnPage, journeyPage } from '../src/pages/daily.mjs';
import { evidencePage, evidenceData, newMuslimPage, lifeMapPage, topics } from '../src/pages/explore.mjs';
import * as I from '../src/pages/info.mjs';
import { accountPage, adminPage, libraryPage, plansPage, registerPage, signInPage } from '../src/pages/account.mjs';
import { lessonsPage } from '../src/pages/content.mjs';
import { betweenPage, dailyPage, eveningPage, focusPage, listenPage, missedPage, namesPage, progressPage, similarPage, tasbihPage } from '../src/pages/tools.mjs';
import { checkNames, names } from '../src/content/names.mjs';
import { dhikr, moments } from '../src/content/moments.mjs';
import { lessonCount } from '../src/content/foundations.mjs';
import { stepCount } from '../src/content/new-muslim.mjs';
import { tile } from '../src/pattern.mjs';
import * as R from '../src/content/resolve.mjs';
import { articles, seerah } from '../src/content/articles.mjs';
import { duas } from '../src/content/duas.mjs';
import { quiz } from '../src/content/quiz.mjs';
import { days } from '../src/content/learn.mjs';
import { tokenize } from '../server/src/lib/search.js';
import { REVIEW, VERSION, similar, starter } from './similar.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const files = new Map();
const emit = (path, content) => files.set(path, content);
const json = (path, value) => emit(path, `${JSON.stringify(value)}\n`);

// ── Pages
const pages = [home(), A.aboutIslam(), A.pillars(), A.fiqh(), A.seerahPage(), A.kaaba(), quranIndex(), hadithPage(), duasPage(), quizPage(), prayerPage(), calendarPage(), learnPage(), journeyPage(), ramadanPage(), pathsPage(), foundationsPage(), changePage(), evidencePage(), newMuslimPage(), lifeMapPage(), planPage(), mushafPage(), memorisePage(),
  accountPage(), signInPage(), registerPage(), plansPage(), libraryPage(), adminPage(), lessonsPage(), dailyPage(), tasbihPage(), namesPage(), similarPage(), betweenPage(), eveningPage(), missedPage(), focusPage(), listenPage(), progressPage(), I.guidePage(), I.searchPage(), I.contactPage(), I.aboutPage(), I.privacyPage(), I.termsPage(), I.notFound(), ...R.quran.surahs.map(surahPage)];
const lost = new Map();
for (const p of pages) {
  const html = page(p); emit(p.file ?? `${p.path.slice(1)}.html`, html.replace(/<!--\/?en-->/g, ''));
  if (AR.includes(p.path)) { const a = localize(html, p.path); emit(p.path === '/' ? 'ar/index.html' : `ar${p.path}.html`, a.html); for (const m of a.missing) lost.set(m, p.path); }
}
// What the scripts say in Arabic. The scripts named here belong to pages that are only in English so far.
const ENGLISH_ONLY = ['ar', 'admin', 'admin-content', 'admin-rules', 'evidence', 'foundations', 'hadith', 'kaaba', 'learn', 'new-muslim', 'paths', 'quiz', 'reader', 'search', 'surah-redirect'];
{
  const text = readdirSync(join(ROOT, 'assets/js')).filter((f) => f.endsWith('.js') && !ENGLISH_ONLY.includes(f.slice(0, -3))).sort().map((f) => readFileSync(join(ROOT, 'assets/js', f), 'utf8')).join('\n');
  const d = appDictionary(text, [...goals.flatMap((g) => [g.title, ...g.steps, ...(g.link ? [g.link[1]] : [])]), ...events.map((e) => e.title)]);
  emit('assets/js/ar.js', d.text); for (const m of d.missing) lost.set(m, 'scripts (src/ar/app.mjs)');
}
if (lost.size) { console.error(`${lost.size} texts have no Arabic yet. Add them to src/ar/pages.mjs:\n${[...lost].map(([t, p]) => `${p}\t${t}`).join('\n')}`); process.exit(1); }

// The old reader address (surah.html?id=2) keeps working.
emit('surah.html', page({ path: '/surah', title: 'Quran reader', noindex: true, description: 'This page has moved.', scripts: ['surah-redirect'], body: '<div class="wrap narrow lost"><h1>The reader has moved</h1><p class="lead">Each surah now has its own page.</p><p><a class="btn btn-primary" href="/aboutquran">Open the Quran</a></p></div>' }));

// ── Data used by the browser
const verseCard = (ref) => { const vs = R.versesIn(ref); const s = R.quran.surahs[vs[0].surah - 1]; return { ref, name: s.name, ar: vs.map((v) => v.ar).join(' ۝ '), en: vs.map((v) => (vs.length > 1 ? `${v.en} (${v.ayah})` : v.en)).join(' '), url: R.quranUrl(ref) }; };
json('assets/data/daily.json', dailyVerses.map(verseCard));
R.quran.surahs.forEach((s) => json(`assets/data/pickthall/${s.n}.json`, Array.from({ length: s.verses }, (_, i) => R.verse(`${s.n}:${i + 1}`).en2)));
json('assets/data/surahs.json', R.quran.surahs.map((s) => [s.name, s.meaning, s.ar, s.verses]));
const bySurah = (k) => R.quran.surahs.map((s) => Array.from({ length: s.verses }, (_, i) => R.verse(`${s.n}:${i + 1}`)[k]));
json('assets/data/verses-en.json', bySurah('en'));
json('assets/data/verses-ar.json', bySurah('ar'));

// The 99 Names: a word that is not in its verse stops the build.
{ const plainText = new Map(readFileSync(join(ROOT, 'data/quran/quran-simple.txt'), 'utf8').split('\n').filter((l) => /^\d+\|/.test(l)).map((l) => { const [s, a, ...x] = l.split('|'); return [`${s}:${a}`, x.join('|')]; })); const wrong = checkNames((ref) => plainText.get(ref)); if (wrong.length) { console.error(`src/content/names.mjs:\n${wrong.join('\n')}`); process.exit(1); } }
// The cards of "Between prayers", all from texts that are already checked elsewhere.
{
  const h = (id) => { const x = R.hadith(id); if (!['sahih', 'hasan'].includes(x.grade)) throw new Error(`Hadith ${id} is not graded sound`); return x; }; const whole = (s) => (s.split('(').length > s.split(')').length ? `${s})` : s);
  json('assets/data/moments.json', {
    hadith: moments.map((id) => { const x = h(id); return { id: x.id, title: x.title, titleAr: x.titleAr, ar: x.ar, en: x.en, grade: x.grade, label: R.hadithLabel(id) }; }), verse: dailyVerses.map(verseCard),
    dhikr: [...dhikr.map((d) => ({ h: R.hadith(d.h).id, ar: R.excerptAr(h(d.h).ar, d.ar), en: whole(R.excerptEn(h(d.h).en, d.en)), set: d.set, grade: h(d.h).grade, label: R.hadithLabel(d.h) })), ...['firm-heart', 'guidance-piety', 'good-character', 'laziness-debt'].map((id) => duas.find((d) => d.id === id)).map((d) => ({ h: R.hadith(d.h).id, ar: R.excerptAr(h(d.h).ar, d.ar), en: whole(R.excerptEn(h(d.h).en, d.en)), set: 'A dua to say once, slowly.', grade: h(d.h).grade, label: R.hadithLabel(d.h) }))],
    name: names.filter((n) => n.kind === 'name').map((n) => { const v = verseCard(n.ref); return { ar: n.ar, name: n.name, en: n.en, meaning: n.meaning, ref: n.ref, surah: v.name, verse: v.ar, verseEn: v.en, url: v.url }; }),
  });
}

// The Quran by page, twenty pages to a file, so one page never needs the whole text.
{
  const text = mushafPages.map(([s, a], i) => { const [es, ea] = mushafPages[i + 1] ?? [115, 1]; const out = []; for (let x = s, y = a; x < es || (x === es && y < ea);) { if (x > 114) break; if (y > R.quran.surahs[x - 1].verses) { x++; y = 1; continue; } const v = R.verse(`${x}:${y}`); out.push([x, y, v.ar, v.en]); y++; } return out; });
  json('assets/data/mushaf/index.json', { basmala: R.quran.basmala, pages: mushafPages, juz: juzPages });
  for (let i = 0; i < text.length; i += 20) json(`assets/data/mushaf/${i / 20}.json`, text.slice(i, i + 20));
}

// Verses that are easy to confuse. Everyone gets the first set; the server gives the rest to A.D.S Plus.
{ const all = similar(R.quran); const set = (pairs) => ({ version: VERSION, source: 'Tanzil, Uthmani', review: REVIEW, all: all.length, pairs }); json('assets/data/similar.json', set(starter(all))); json('server/data/similar.json', set(all)); }

const SHARD = 80;
const all = [...R.hadithData.hadith.values()];
json('assets/data/hadith/index.json', all.map((h, i) => {
  const inTitle = new Set(tokenize(h.title));
  const extra = [...new Set(tokenize(h.en))].filter((t) => /^[a-z]{3,}$/.test(t) && !inTitle.has(t)).slice(0, 60).join(' ');
  return [h.id, h.title, h.titleAr, h.grade, R.hadithCitation(h), h.refs.map((r) => `${r.collection}:${r.number}`).join(' '), Math.floor(i / SHARD), extra, h.forty ?? 0];
}));
for (let i = 0; i < all.length; i += SHARD) {
  json(`assets/data/hadith/${i / SHARD}.json`, Object.fromEntries(all.slice(i, i + SHARD).map((h) => [h.id, { ar: h.ar, en: h.en, explanation: h.explanation, benefits: h.benefits, gradeText: h.gradeOriginal, attribution: h.attribution, attributionAr: h.attributionAr, refs: h.refs.map((r) => [r.name, r.number, r.url]), url: h.url }])));
}
json('assets/data/pages.json', [
  ...articles.map((a) => ({ t: strip(inline(a.title)), u: `/${a.page}#${A.anchorOf(a)}`, d: strip(inline(a.summary)), k: tokenize(`${a.title} ${plain(a.body)}`).filter((t, i, x) => x.indexOf(t) === i).join(' '), c: 'Article' })),
  ...seerah.map((e) => ({ t: strip(inline(e.title)), u: `/seerah#${e.id}`, d: `${e.year}. ${strip(inline(e.body)).slice(0, 120)}…`, k: tokenize(`${e.title} ${e.body}`).join(' '), c: 'Seerah' })),
  ...duas.map((d) => ({ t: d.title, u: `/duas#${d.id}`, d: d.note ?? 'Dua with Arabic, meaning and source', k: tokenize(`dua ${d.title} ${d.translit ?? ''} ${d.note ?? ''}`).join(' '), c: 'Dua' })),
  ...pages.filter((p) => !p.noindex && !p.path.startsWith('/surahs/') && p.path !== '/').map((p) => ({ t: p.title, u: p.path, d: p.description, k: tokenize(`${p.title} ${p.description}`).join(' '), c: 'Page' })),
]);
const quizRef = (r) => ({ label: r[0] === 'q' ? R.quranLabel(r.slice(2)) : R.hadithLabel(r.slice(2)), url: r[0] === 'q' ? R.quranUrl(r.slice(2)) : `/hadith?id=${R.hadith(r.slice(2)).id}` });
json('assets/data/quiz.json', quiz.map((q, i) => ({ id: i, level: q.level, topic: q.topic, q: q.q, options: q.options, why: q.why, refs: q.refs.map(quizRef) })));
json('assets/data/evidence.json', evidenceData());
json('assets/data/learn.json', days.map((d) => d.title));
json('assets/data/change.json', goals.map(({ id, title, steps, link }) => ({ id, title, steps, link })));
json('assets/data/events.json', events.map(({ m, d, title }) => ({ m, d, title })));
json('assets/data/duas.json', duas.filter((d) => d.h && d.ar && ['morning-evening', 'sleep'].includes(d.group)).map((d) => ({ id: d.id, group: d.group, ar: R.excerptAr(R.hadith(d.h).ar, d.ar), en: R.excerptEn(R.hadith(d.h).en, d.en), src: R.hadithLabel(d.h) })));

// The browser searches with the same code as the server.
for (const f of ['text', 'concepts', 'search']) emit(`assets/js/lib/${f}.js`, `// Copied from server/src/lib/${f}.js by scripts/build.mjs. Edit the original.\n${readFileSync(join(ROOT, `server/src/lib/${f}.js`), 'utf8')}`);

// The Guide searches the same articles that the pages show.
json('server/data/articles.json', articles.map((a) => ({ id: a.id, title: strip(inline(a.title)), url: `/${a.page}#${A.anchorOf(a)}`, summary: strip(inline(a.summary)), text: plain(a.body), refs: [...new Set([...a.body.matchAll(/(?:\{\{|\[\[)([qh]:[\d:-]+)/g)].map((m) => m[1]))], reviewedBy: a.reviewedBy ?? null }))
  .concat(seerah.map((e) => ({ id: `seerah-${e.id}`, title: `${strip(inline(e.title))} (${e.year})`, url: `/seerah#${e.id}`, summary: '', text: plain(e.body), refs: e.refs, reviewedBy: null }))));

// What the administration page shows about the published content.
json('server/data/content.json', {
  kinds: [
    { name: 'Articles', total: articles.length, reviewed: articles.filter((a) => a.reviewedBy?.name && a.reviewedBy?.date).length, file: 'src/content/articles.mjs' },
    { name: 'Seerah events', total: seerah.length, reviewed: 0, file: 'src/content/articles.mjs' }, { name: 'Foundations lessons', total: lessonCount, reviewed: 0, file: 'src/content/foundations.mjs' },
    { name: 'Evidence Explorer topics', total: topics.length, reviewed: 0, note: 'Built from the texts above', file: 'src/pages/explore.mjs' }, { name: 'New Muslim Journey steps', total: stepCount, reviewed: 0, file: 'src/content/new-muslim.mjs' }, { name: 'Introduction days', total: days.length, reviewed: 0, file: 'src/content/learn.mjs' }, { name: 'Ramadan lessons', total: lessons.length, reviewed: 0, file: 'src/content/ramadan.mjs' }, { name: 'Quiz questions', total: quiz.length, reviewed: 0, file: 'src/content/quiz.mjs' }, { name: '30-day goals', total: goals.length, reviewed: 0, file: 'src/content/change.mjs' },
    { name: 'Duas', total: duas.length, reviewed: null, note: 'Wording from cited hadiths', file: 'src/content/duas.mjs' }, { name: 'Hadiths', total: all.length, reviewed: null, note: 'Graded by HadeethEnc', file: 'data/' }, { name: 'Quran verses', total: 6236, reviewed: null, note: 'Checked against the published text', file: 'data/' },
  ], waiting: articles.filter((a) => !a.reviewedBy?.name).map((a) => ({ title: strip(inline(a.title)), url: `/${a.page}#${A.anchorOf(a)}` })),
});

// ── Pattern, manifest, crawling
emit('assets/img/lattice-light.svg', tile(72, { stroke: '#C9A35B', opacity: 0.28, width: 0.8 }));
emit('assets/img/lattice-dark.svg', tile(72, { stroke: '#F0FDF4', opacity: 0.07, width: 1 }));
json('manifest.webmanifest', {
  name: 'A.D.S Islam', short_name: 'A.D.S Islam', description: 'Learn Islam from the Quran and graded hadith.', id: '/', start_url: '/', scope: '/', display: 'standalone', background_color: '#FAFAF9', theme_color: '#022c22', lang: 'en', categories: ['education', 'books', 'lifestyle'],
  icons: [{ src: '/assets/img/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/assets/img/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/assets/img/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
  shortcuts: [{ name: 'Prayer times', url: '/prayer' }, { name: 'Quran', url: '/aboutquran' }, { name: 'A.D.S Guide', url: '/guide' }],
});
emit('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((p) => !p.noindex).flatMap((p) => [p.path, ...(AR.includes(p.path) ? [arUrl(p.path)] : [])]).map((u) => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
emit('robots.txt', `User-agent: *\nAllow: /\nDisallow: /journey\nDisallow: /life-map\nDisallow: /search\n\nSitemap: ${SITE}/sitemap.xml\n`);

// ── Service worker: its version changes whenever a cached asset changes
const shell = ['/', '/ar/', ...['/aboutquran', '/prayer', '/duas', '/journey', '/mushaf', '/plan', '/ramadan'].map(arUrl), '/assets/js/ar.js', '/assets/fonts/plex-arabic-400.woff2', '/assets/fonts/plex-arabic-600.woff2', '/assets/fonts/amiri-arabic.woff2', '/aboutquran', '/prayer', '/duas', '/journey', '/learn', '/mushaf', '/plan', '/ramadan', '/404.html', '/assets/css/site.css', '/assets/js/theme.js', '/assets/js/site.js', '/assets/js/store.js', '/tasbih', '/ar/tasbih', ...['tasbih', 'duas', 'article', 'remote', 'sync', 'join', 'prayer-core', 'prayer', 'ui', 'i18n', 'hijri', 'ics', 'mushaf', 'mushaf-data', 'plan', 'plan-core'].map((f) => `/assets/js/${f}.js`), '/assets/img/icons.svg', '/assets/img/emblem-96.webp', '/assets/fonts/inter-latin.woff2', '/assets/fonts/playfair-latin.woff2', '/assets/fonts/amiri-quran.woff2'];
const hash = createHash('sha256');
for (const dir of ['assets/css', 'assets/js', 'assets/vendor']) for (const f of readdirSync(join(ROOT, dir)).filter((x) => /\.(css|js)$/.test(x) && x !== 'ar.js').sort()) hash.update(readFileSync(join(ROOT, dir, f)));
for (const [p, c] of [...files].sort()) if (p.endsWith('.html') || p === 'assets/js/ar.js') hash.update(c);
emit('sw.js', readFileSync(join(ROOT, 'src/sw.js'), 'utf8').replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace('__SHELL__', JSON.stringify(shell)));

// ── Write or compare
let stale = 0;
for (const [path, content] of files) {
  const full = join(ROOT, path);
  if (existsSync(full) && readFileSync(full, 'utf8') === content) continue;
  stale++;
  if (CHECK) { console.error(`Out of date: ${path}`); continue; }
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
}
console.log(CHECK ? `${files.size - stale} of ${files.size} files are up to date` : `${files.size} files built, ${stale} changed`);
if (CHECK && stale) process.exit(1);
