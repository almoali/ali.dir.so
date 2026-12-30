import * as store from './store.js';
import { $, $$, esc, load } from './ui.js';

const reading = store.get('reading');
if (reading?.last) {
  const { s, a, name, count } = reading.last;
  $('[data-continue-card]').hidden = false;
  $('[data-cc-title]').textContent = name; $('[data-cc-sub]').textContent = `Verse ${a} of ${count}`; $('[data-cc-link]').href = `/surahs/${s}#v${a}`;
}
// "ya sin", "Yāsīn" and "yaseen" should all find the same surah.
const fold = (t) => t.normalize('NFD').replace(/[\u0300-\u036f\u064B-\u0652]/g, '').toLowerCase().replace(/[^a-z0-9\u0621-\u064A]/g, '').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/[أإآ]/g, 'ا').replace(/^(al|ar|as|ash|at|ad|az|an)(?=[a-z]{3})/, '');
const items = $$('.surah-list li').map((li) => ({ li, n: li.dataset.n, keys: li.dataset.name.split(' ').map(fold).concat(fold(li.dataset.name), fold(li.querySelector('strong').textContent)) }));
const input = $('[data-filter]');
input.addEventListener('input', () => {
  show('surah');
  const q = fold(input.value);
  let hits = 0;
  for (const it of items) { const ok = !q || (/^\d+$/.test(q) ? it.n.startsWith(q) : it.keys.some((k) => k.includes(q))); it.li.hidden = !ok; hits += ok; }
  $('[data-empty]').hidden = hits > 0;
});
async function saved() {
  const marks = store.get('bookmarks', []);
  $('[data-saved-empty]').hidden = marks.length > 0;
  if (!marks.length) { $('[data-saved]').innerHTML = ''; return; }
  const names = await load('surahs');
  $('[data-saved]').innerHTML = marks.filter((m) => /^\d+:\d+$/.test(m)).sort((x, y) => { const [a, b] = x.split(':').map(Number); const [c, d] = y.split(':').map(Number); return a - c || b - d; })
    .map((m) => { const [s, a] = m.split(':'); return `<li><a href="/surahs/${s}#v${a}"><b>${esc(names[s - 1]?.[0])}</b><span>${m}</span></a></li>`; }).join('');
}
function show(view) {
  $$('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  $$('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== view; });
  if (view !== 'surah') $('[data-empty]').hidden = true;
  if (view === 'saved') saved();
}
$$('[data-view]').forEach((b) => b.addEventListener('click', () => show(b.dataset.view)));
