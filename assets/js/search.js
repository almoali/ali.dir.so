import { $, badge, esc, load } from './ui.js';
import { SearchIndex, tokenize } from './lib/search.js';
import { hasArabic, normalizeArabic, foldLatin } from './lib/text.js';
import { find } from './hadith-core.js';
import { published, where } from './remote.js';

const out = $('[data-out]'); const form = $('[data-search] form');
let pages; let verses;
const pageIndex = async () => (pages ??= load('pages').then((rows) => { const ix = new SearchIndex(); rows.forEach((r, i) => ix.add(String(i), 'p', [[r.t, 4], [r.d, 1.5], [r.k, 1]])); ix.finish(); return { rows, ix }; }));
const verseIndex = async () => (verses ??= load('verses-en').then((all) => { const ix = new SearchIndex(); all.forEach((s, i) => s.forEach((t, k) => ix.add(`${i + 1}:${k + 1}`, 'v', [[t, 1]]))); ix.finish(); return { all, ix }; }));

/** Adds <mark> around matched words, after escaping. */
function snippet(text, q, max = 210) {
  const want = new Set(tokenize(q));
  const words = text.split(/(\s+)/); const hit = words.findIndex((w) => tokenize(w).some((t) => want.has(t)));
  let s = Math.max(0, hit - 16); if (s % 2) s--;
  let res = s > 0 ? '… ' : ''; let len = 0;
  for (let i = s; i < words.length; i++) { const w = words[i]; res += w.trim() && tokenize(w).some((t) => want.has(t)) ? `<mark>${esc(w)}</mark>` : esc(w); len += w.length; if (len > max) { res += ' …'; break; } }
  return res;
}
const row = (url, title, sub, snip = '', b = '') => `<a class="result" href="${esc(url)}"><span><strong>${esc(title)}</strong>${snip ? `<span class="snippet">${snip}</span>` : ''}${sub ? `<em>${esc(sub)}</em>` : ''}</span>${b}</a>`;
const group = (title, html, more = '') => (html ? `<section class="result-group"><h2>${title}</h2>${html}${more}</section>` : '');

async function run(q) {
  document.title = `${q} | Search | A.D.S Islam`;
  out.innerHTML = '<p class="empty">Searching…</p>';
  const names = await load('surahs');
  const ref = /^(?:quran|surah|q)?\s*(\d{1,3})\s*[:.\s]\s*(\d{1,3})$/i.exec(q.trim());
  const parts = [];
  if (ref && names[ref[1] - 1] && ref[2] >= 1 && ref[2] <= names[ref[1] - 1][3]) {
    const all = await load('verses-en');
    parts.push(group('Verse', row(`/surahs/${Number(ref[1])}#v${Number(ref[2])}`, `Quran ${names[ref[1] - 1][0]} ${Number(ref[1])}:${Number(ref[2])}`, 'Saheeh International', esc(all[ref[1] - 1][ref[2] - 1]))));
  }
  const f = foldLatin(q).replace(/^surah? /, '').replace(/[^a-z0-9]/g, ''); const ar = normalizeArabic(q);
  const surahs = names.map((n, i) => ({ n, i: i + 1 })).filter(({ n, i }) => (f.length > 2 && (foldLatin(n[0]).replace(/[^a-z]/g, '').includes(f) || foldLatin(n[1]).replace(/[^a-z]/g, '') === f)) || String(i) === f || (ar.length > 2 && normalizeArabic(n[2]) === ar.replace(/^سوره /, ''))).slice(0, 4);
  parts.push(group('Surahs', surahs.map(({ n, i }) => row(`/surahs/${i}`, `${i}. ${n[0]}`, `${n[1]}, ${n[3]} verses`)).join('')));
  const [p, h] = await Promise.all([pageIndex(), find(q, 8).catch(() => ({ hits: [] }))]);
  parts.push(group('Articles, duas and tools', p.ix.search(q, { limit: 6 }).filter((x) => x.coverage > 0.34).map((x) => { const r = p.rows[x.id]; return row(r.u, r.t, r.c, esc(r.d)); }).join('')));
  // Texts published since this version of the website, also in the other language.
  { const want = tokenize(q); const news = want.length ? (await published().catch(() => [])).filter((x) => /^(article|lesson|course|path|faq|resource|quran|ramadan)$/.test(x.kind) && want.every((w) => tokenize(`${x.title} ${x.summary} ${x.category}`).some((y) => y.startsWith(w)))).slice(0, 5) : []; parts.push(group('Lessons and articles', news.map((x) => row(where(x), x.title, '', esc(x.summary))).join(''))); }
  if (!ref) {
    if (hasArabic(q)) {
      const all = await load('verses-ar'); const hits = [];
      all.forEach((s, i) => s.forEach((t, k) => { if (hits.length < 12 && ` ${normalizeArabic(t)} `.includes(ar)) hits.push([i + 1, k + 1, t]); }));
      parts.push(group('Quran', hits.map(([s, a, t]) => row(`/surahs/${s}#v${a}`, `Quran ${names[s - 1][0]} ${s}:${a}`, '', `<span lang="ar" dir="rtl" class="arabic">${esc(t)}</span>`)).join('')));
    } else {
      const v = await verseIndex();
      parts.push(group('Quran', v.ix.search(q, { limit: 8 }).filter((x) => x.coverage > 0.45).map((x) => { const [s, a] = x.id.split(':'); return row(`/surahs/${s}#v${a}`, `Quran ${names[s - 1][0]} ${x.id}`, '', snippet(v.all[s - 1][a - 1], q)); }).join('')));
    }
  }
  parts.push(group('Hadith', h.hits.map((x) => row(`/hadith?id=${x.id}`, x.title, x.cite, '', badge(x.grade))).join(''), h.hits.length === 8 ? `<p><a class="text-link" href="/hadith?q=${encodeURIComponent(q)}">More hadiths</a></p>` : ''));
  const html = parts.join('');
  out.innerHTML = `${html || `<p class="empty">Nothing matched “${esc(q)}”. Try a simpler word or another spelling.</p>`}<p><a class="btn btn-quiet" href="/guide?q=${encodeURIComponent(q)}">Ask A.D.S Guide about “${esc(q.length > 40 ? `${q.slice(0, 40)}…` : q)}”</a></p>`;
}
const go = () => { const q = (new URLSearchParams(location.search).get('q') ?? '').trim().slice(0, 200); form.q.value = q; if (q) run(q).catch(() => { out.innerHTML = '<p class="empty">Search could not load. Check your connection and try again.</p>'; }); else { out.innerHTML = ''; form.q.focus(); } };
form.addEventListener('submit', (e) => { e.preventDefault(); history.pushState(null, '', `/search?q=${encodeURIComponent(form.q.value.trim())}`); go(); });
addEventListener('popstate', go);
go();
