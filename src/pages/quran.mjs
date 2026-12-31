import { icon, esc, arNum } from '../html.mjs';
import { pageHead, SITE } from '../layout.mjs';
import { slot } from './content.mjs';
import { quran } from '../content/resolve.mjs';
import { star } from '../pattern.mjs';
import { readFileSync } from 'node:fs';

// Tanzil's metadata file is plain browser JavaScript; evaluate it in isolation to read the tables.
const metaSrc = readFileSync(new URL('../../data/quran/quran-data.js', import.meta.url), 'utf8');
const QuranData = new Function(`${metaSrc}; return QuranData;`)();
export const juz = QuranData.Juz.filter((j) => j?.length).map(([s, a], i) => ({ n: i + 1, s, a })).slice(0, 30);
/** The verse each of the 604 pages of the Madani Mushaf begins with. The table ends with a marker after the last page. */
export const pages = QuranData.Page.filter((p) => p?.length).slice(0, 604).map(([s, a]) => [s, a]);
const pageStart = new Map(pages.map(([s, a], i) => [`${s}:${a}`, i + 1]));
const juzStart = new Map(juz.map((j) => [`${j.s}:${j.a}`, j.n]));
const sajda = new Set(QuranData.Sajda.filter((x) => x?.length).map(([s, a]) => `${s}:${a}`));

export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

export function quranIndex() {
  const row = (s) => `<li data-n="${s.n}" data-name="${esc(`${s.name} ${s.meaning} ${s.ar}`)}"><a href="/surahs/${s.n}"><span class="num"><svg viewBox="-13 -13 26 26" aria-hidden="true"><path d="${star(12)}"/></svg><b>${s.n}</b></span><span class="s-name"><strong>${esc(s.name)}</strong><!--en--><span>${esc(s.meaning)}</span><!--/en--></span><span class="s-meta">${s.verses} verses<br>${s.type}</span><!--en--><span class="s-ar" lang="ar" dir="rtl">${s.ar}</span><!--/en--></a></li>`;
  return { path: '/aboutquran', title: 'The Quran', description: 'Read all 114 surahs of the Quran in Arabic with English translation, audio, bookmarks and reading progress.',
    body: `${pageHead({ title: 'The Quran', lead: 'All 114 surahs in the Uthmani script, with two English translations and audio. Your place is remembered on this device.' })}
<div class="wrap">
  <div class="continue-card" data-continue-card hidden><div><p>Continue reading</p><strong data-cc-title></strong><span data-cc-sub></span></div><a class="btn btn-primary" data-cc-link href="/surahs/1">Continue</a></div>
  <ul class="quick-row"><li><a href="/plan">${icon('target')}<span><strong>Quran plan</strong>Finish in your own time</span></a></li><li><a href="/mushaf">${icon('book')}<span><strong>Read by page</strong>604 pages, also offline</span></a></li><li><a href="/memorise">${icon('heart')}<span><strong>Memorise</strong>Practise and revise</span></a></li></ul>
  ${slot('quran')}
  <div class="filter-bar"><label class="field-search">${icon('search')}<span class="sr">Find a surah by name or number</span><input type="search" data-filter placeholder="Find a surah by name or number" autocomplete="off"></label>
    <div class="segmented" role="group" aria-label="Order"><button type="button" aria-pressed="true" data-view="surah">Surah</button><button type="button" aria-pressed="false" data-view="juz">Juz</button><button type="button" aria-pressed="false" data-view="saved">Bookmarks</button></div></div>
  <p class="empty" data-empty hidden>No surah matches that. Try a number from 1 to 114, or <a href="/search">search the verses</a>.</p>
  <ul class="surah-list" data-panel="surah">${quran.surahs.map(row).join('')}</ul>
  <ul class="juz-list" data-panel="juz" hidden>${juz.map((j) => `<li><a href="/surahs/${j.s}#v${j.a}"><b>Juz ${j.n}</b><span>${esc(quran.surahs[j.s - 1].name)} ${j.s}:${j.a}</span></a></li>`).join('')}</ul>
  <div data-panel="saved" hidden><ul class="juz-list" data-saved></ul><p class="empty" data-saved-empty>No bookmarks yet. Open a surah and tap ${icon('bookmark')} beside a verse to save it.</p></div>
  <p class="data-credit">Arabic: <a href="https://tanzil.net" rel="noopener external">Tanzil Project</a>, Uthmani text 1.1. English: Saheeh International, from <a href="https://quranenc.com/en/browse/english_saheeh" rel="noopener external">QuranEnc.com</a>, and Pickthall (1930). A translation explains the meaning and is not the Quran itself.</p>
</div>`, scripts: ['quran-index'] };
}

export function surahPage(s) {
  const prev = quran.surahs[s.n - 2]; const next = quran.surahs[s.n];
  const verses = [];
  for (let a = 1; a <= s.verses; a++) {
    const v = quran.verses.get(`${s.n}:${a}`);
    const marks = [juzStart.has(v.key) && `Juz ${juzStart.get(v.key)}`, pageStart.has(v.key) && `<a href="/mushaf?p=${pageStart.get(v.key)}">Page ${pageStart.get(v.key)}</a>`].filter(Boolean);
    verses.push(`<li class="ayah" id="v${a}" data-a="${a}">${marks.length ? `<p class="ayah-pos">${marks.join(', ')}</p>` : ''}<p class="quran" lang="ar" dir="rtl">${esc(v.ar)} <span class="ayah-end">${arNum(a)}</span></p><p class="translation">${esc(v.en)}</p>${sajda.has(v.key) ? '<p class="sajda">Verse of prostration</p>' : ''}<div class="ayah-tools"><a class="ayah-no" href="#v${a}">${s.n}:${a}</a><button type="button" data-act="play" aria-label="Listen to verse ${a}">${icon('play')}</button><button type="button" data-act="mark" aria-pressed="false" aria-label="Bookmark verse ${a}">${icon('bookmark')}</button><button type="button" data-act="copy" aria-label="Copy verse ${a}">${icon('copy')}</button><button type="button" data-act="more" aria-label="Tafsir and links for verse ${a}">${icon('book')}</button></div></li>`);
  }
  const first = quran.verses.get(`${s.n}:1`);
  return { path: `/surahs/${s.n}`, file: `surahs/${s.n}.html`, title: `Surah ${s.name} (${s.n})`, description: `Read Surah ${s.name} (${s.meaning}) in Arabic with English translation. ${plural(s.verses, 'verse')}, ${s.type}.`,
    body: `<div class="surah-head"><div class="wrap narrow">
  <nav class="crumb" aria-label="Breadcrumb"><a href="/aboutquran">${icon('left')}All surahs</a></nav>
  <p class="surah-ar" lang="ar" dir="rtl">${s.ar}</p>
  <h1>${esc(s.name)}</h1><p class="surah-meta">${esc(s.meaning)} · ${plural(s.verses, 'verse')} · ${s.type}</p>
</div></div>
<div class="reader-bar" data-reader-bar><div class="wrap narrow">
  <button class="btn btn-primary btn-small" type="button" data-play-all>${icon('play')}<span>Listen</span></button>
  <label class="jump">Verse <input type="number" min="1" max="${s.verses}" inputmode="numeric" data-jump aria-label="Go to verse, 1 to ${s.verses}" placeholder="1"></label>
  <span class="reader-progress" data-progress aria-live="off"></span>
  <button class="icon-btn" type="button" data-reader-settings aria-expanded="false" aria-controls="reader-settings" aria-label="Reading settings">${icon('text')}</button>
</div>
<div class="reader-settings wrap narrow" id="reader-settings" hidden>
  <div class="setting"><span id="ts">Arabic size</span><input type="range" min="1.4" max="3.2" step="0.1" value="2" data-size aria-labelledby="ts"></div>
  <div class="setting"><label for="tr">Translation</label><select id="tr" data-translation><option value="saheeh">Saheeh International</option><option value="pickthall">Pickthall (1930)</option><option value="none">Arabic only</option></select></div>
</div></div>
<div class="wrap narrow reader" data-surah="${s.n}" data-name="${esc(s.name)}" data-count="${s.verses}" data-offset="${quran.surahs.slice(0, s.n - 1).reduce((t, x) => t + x.verses, 0)}">
  ${first.basmala ? `<p class="basmala quran" lang="ar" dir="rtl">${quran.basmala}</p>` : ''}
  <ol class="ayahs">${verses.join('\n')}</ol>
  <nav class="surah-nav" aria-label="Surahs">${prev ? `<a href="/surahs/${prev.n}" rel="prev">${icon('left')}<span>Previous<strong>${esc(prev.name)}</strong></span></a>` : '<span></span>'}${next ? `<a href="/surahs/${next.n}" rel="next"><span>Next<strong>${esc(next.name)}</strong></span>${icon('right')}</a>` : ''}</nav>
  <p class="data-credit">Arabic: <a href="https://tanzil.net" rel="noopener external">Tanzil Project</a>. English: <span data-credit>Saheeh International</span>.</p>
</div>
<div class="player" data-player hidden role="region" aria-label="Audio player"><button class="icon-btn" type="button" data-player-toggle aria-label="Pause">${icon('pause')}</button><p><strong data-player-title></strong><span>Mishary Rashid Alafasy</span></p><button class="icon-btn" type="button" data-player-stop aria-label="Stop and close the player">${icon('close')}</button></div>
<dialog class="sheet" id="verse-more" aria-labelledby="vm-title"><div class="sheet-top"><h2 id="vm-title">Verse</h2><button class="icon-btn" type="button" data-close aria-label="Close">${icon('close')}</button></div><div data-vm-body></div></dialog>`,
    scripts: ['reader'], bodyClass: 'reading', preload: ['/assets/fonts/amiri-quran.woff2'],
    schema: { '@context': 'https://schema.org', '@type': 'Chapter', name: `Surah ${s.name}`, position: s.n, inLanguage: ['ar', 'en'], url: `${SITE}/surahs/${s.n}`, isPartOf: { '@type': 'Book', name: 'The Quran' } } };
}
