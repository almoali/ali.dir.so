import { $, $$, badge, copy, esc, icon } from './ui.js';
import { find, full } from './hadith-core.js';
import { saveButton } from './saves.js';
import { visited } from './library-core.js';

const results = $('[data-results]'); const one = $('[data-hadith-full]'); const forty = $('[data-forty]'); const form = $('[data-hadith-form]'); const chips = $$('[data-topic]');
const view = (el) => { for (const x of [results, one, forty]) x.hidden = x !== el; };
const row = (h) => `<a class="result" href="/hadith?id=${esc(h.id)}" data-open="${esc(h.id)}"><span><strong>${esc(h.title)}</strong><em>${esc(h.cite)}</em></span>${badge(h.grade)}</a>`;

async function search(q) {
  form.q.value = q;
  chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.topic === q.toLowerCase())));
  view(results); results.innerHTML = '<p class="empty">Searching the library…</p>';
  try {
    const r = await find(q, 40);
    if (r.exact && r.hits.length === 1) { results.innerHTML = `<p class="result-count">Found by number</p>${row(r.hits[0])}`; return; }
    results.innerHTML = r.hits.length ? `<p class="result-count">${r.hits.length === 40 ? 'The 40 closest matches' : `${r.hits.length} ${r.hits.length === 1 ? 'match' : 'matches'}`} for “${esc(q)}”</p>${r.hits.map(row).join('')}`
      : `<p class="empty">${r.exact ? 'That number is not in our library. This does not mean the hadith does not exist: we hold 2,328 selected hadiths, not whole collections.' : `Nothing matched “${esc(q)}”. Try a simpler word, or the Arabic term.`}</p>`;
  } catch { results.innerHTML = '<p class="empty">The library could not be loaded. Check your connection and try again.</p>'; }
}
let reading;
async function open(id) {
  view(one); one.innerHTML = '<p class="empty">Opening the hadith…</p>';
  try {
    const h = await full(id);
    if (!h) { one.innerHTML = '<p class="empty">We could not find that hadith. <a href="/hadith">Go to the library</a></p>'; return; }
    document.title = `${h.title.slice(0, 60)} | A.D.S Islam`;
    const refs = h.refs.length ? h.refs.map(([n, k, u]) => `<a href="${esc(u)}" rel="noopener external">${esc(n)} ${esc(k)}</a>`).join(', ') : '';
    one.innerHTML = `<nav class="crumb"><a href="/hadith" data-back>${icon('left')}Hadith library</a></nav><h2 tabindex="-1">${esc(h.title)}</h2>
      <figure class="source source-hadith"><blockquote><p class="arabic" lang="ar" dir="rtl">${esc(h.ar)}</p><p class="translation">${esc(h.en)}</p></blockquote></figure>
      <dl class="meta-list"><div><dt>Grade</dt><dd>${badge(h.grade)}${h.grade === 'mixed' ? ` ${esc(h.gradeText)}` : ''}</dd></div><div><dt>Collection</dt><dd>${esc(h.attribution)}</dd></div>${refs ? `<div><dt>Number</dt><dd>${refs}</dd></div>` : ''}${h.forty ? `<div><dt>An-Nawawi’s Forty</dt><dd>Hadith ${h.forty}</dd></div>` : ''}</dl>
      <p class="btn-row"><button class="btn btn-quiet btn-small" type="button" data-copy>${icon('copy')}Copy with source</button><a class="btn btn-quiet btn-small" href="/guide?q=${encodeURIComponent(`Explain this hadith: ${h.title.slice(0, 140)}`)}">${icon('star')}Ask A.D.S Guide</a>${saveButton(`hadith:${h.id}`, 'hadith', h.title, `/hadith?id=${h.id}`, h.cite)}</p>
      ${h.explanation ? `<h3>Explanation</h3><p class="long">${esc(h.explanation)}</p>` : ''}${h.benefits ? `<details class="fold"><summary>Lessons from this hadith</summary><div><p class="long">${esc(h.benefits)}</p></div></details>` : ''}
      <p class="data-credit">Text, grading and explanation: <a href="${esc(h.url)}" rel="noopener external">HadeethEnc.com</a>, shown unchanged.</p>`;
    $('[data-copy]', one).addEventListener('click', () => copy(`${h.ar}\n\n${h.en}\n\n${h.cite} (${h.gradeText})\nhttps://ali.dir.so/hadith?id=${h.id}`));
    clearTimeout(reading); reading = setTimeout(() => { if (!one.hidden) visited(`/hadith?id=${h.id}`, h.title, 'hadith'); }, 15000);
    $('h2', one).focus({ preventScroll: true }); scrollTo({ top: 0 });
  } catch { one.innerHTML = '<p class="empty">The hadith could not be loaded. Check your connection and try again.</p>'; }
}
function route() {
  const p = new URLSearchParams(location.search);
  if (p.get('id')) open(p.get('id')); else if (p.get('q')) search(p.get('q')); else { view(forty); form.q.value = ''; chips.forEach((c) => c.setAttribute('aria-pressed', 'false')); }
}
const nav = (url) => { history.pushState(null, '', url); route(); };
form.addEventListener('submit', (e) => { e.preventDefault(); const q = form.q.value.trim(); nav(q ? `/hadith?q=${encodeURIComponent(q)}` : '/hadith'); });
chips.forEach((c) => c.addEventListener('click', () => nav(`/hadith?q=${encodeURIComponent(c.dataset.topic)}`)));
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-open],[data-back]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  nav(a.getAttribute('href'));
});
addEventListener('popstate', route);
route();
