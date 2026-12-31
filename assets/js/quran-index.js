import * as store from './store.js';
import { $, $$, catchUp, esc, load } from './ui.js';
import { digits, lang, num, surahName, t, to } from './i18n.js';

const reading = store.get('reading'); const page = store.get('mushaf', {}).page;
if (lang === 'ar' && page > 1) {
  $('[data-continue-card]').hidden = false;
  $('[data-cc-title]').textContent = t('Page {a}', { a: num(page) }); $('[data-cc-link]').href = to(`/mushaf?p=${Number(page)}`);
} else if (reading?.last) {
  const { s, a, name, count } = reading.last;
  $('[data-continue-card]').hidden = false;
  $('[data-cc-title]').textContent = surahName(s, name); $('[data-cc-sub]').textContent = t('Verse {a} of {b}', { a: num(a), b: num(count) }); $('[data-cc-link]').href = to(`/surahs/${s}#v${a}`);
}
// "ya sin", "Yāsīn" and "yaseen" should all find the same surah.
const fold = (t) => t.normalize('NFD').replace(/[\u0300-\u036f\u064B-\u0652]/g, '').toLowerCase().replace(/[^a-z0-9\u0621-\u064A]/g, '').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/[أإآ]/g, 'ا').replace(/^(al|ar|as|ash|at|ad|az|an)(?=[a-z]{3})/, '');
const items = $$('.surah-list li').map((li) => ({ li, n: li.dataset.n, keys: li.dataset.name.split(' ').map(fold).concat(fold(li.dataset.name), fold(li.querySelector('strong').textContent)) }));
const input = $('[data-filter]');
input.addEventListener('input', () => {
  show('surah');
  const q = fold(input.value.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/^\s*سورة\s+/, ''));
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
    .map((m) => { const [s, a] = m.split(':'); return `<li><a href="${to(`/surahs/${Number(s)}#v${Number(a)}`)}"><b>${esc(surahName(Number(s), names[s - 1]?.[0]))}</b><span>${lang === 'ar' ? t('Verse {a}', { a: digits(a) }) : m}</span></a></li>`; }).join('');
}
function show(view) {
  $$('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  $$('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== view; });
  if (view !== 'surah') $('[data-empty]').hidden = true;
  if (view === 'saved') saved();
}
$$('[data-view]').forEach((b) => b.addEventListener('click', () => show(b.dataset.view))); catchUp(input);
