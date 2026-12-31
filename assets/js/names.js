// Search, and a private mark on each name someone knows.
import * as store from './store.js';
import { $, $$ } from './ui.js';
import { num, t } from './i18n.js';
import { foldLatin, hasArabic, normalizeArabic } from './lib/text.js';

const cards = $$('[data-name]').map((el) => ({ el, n: el.dataset.name, ar: normalizeArabic($('.name-ar', el).textContent + (hasArabic($('.name-en', el).textContent) ? ` ${$('.name-en', el).textContent}` : '')), en: foldLatin(`${$('.name-tr', el)?.textContent ?? ''} ${$('.name-en', el).textContent}`) }));
let show = 'all'; const known = () => store.get('names', {});
function paint() {
  const k = known(); const typed = $('#name-find').value.trim(); const q = hasArabic(typed) ? normalizeArabic(typed) : foldLatin(typed).trim(); let seen = 0;
  for (const c of cards) { const mine = !!k[c.n]; const hit = (!q || (hasArabic(typed) ? c.ar : c.en).includes(q)) && (show === 'all' || (show === 'known') === mine); c.el.hidden = !hit; if (hit) seen++; $('[data-know]', c.el).setAttribute('aria-pressed', String(mine)); }
  $('[data-names-none]').hidden = seen > 0; const n = Object.values(k).filter(Boolean).length; $('[data-names-count]').textContent = n ? t('You know {n} of 99', { n: num(n) }) : '';
}
$('#name-find').addEventListener('input', paint);
$$('[data-show]').forEach((b) => b.addEventListener('click', () => { show = b.dataset.show; $$('[data-show]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); paint(); }));
$('[data-hide]').addEventListener('change', (e) => $('[data-names]').classList.toggle('is-test', e.target.checked));
$('[data-name-list]').addEventListener('click', (e) => {
  const b = e.target.closest('[data-know]'); if (!b) { e.target.closest('[data-name]')?.classList.toggle('is-shown'); return; }
  store.update('names', {}, (o) => { if (o[b.dataset.know]) delete o[b.dataset.know]; else o[b.dataset.know] = 1; return o; }); paint(); if (b.closest('[data-name]').hidden) ($('[data-name]:not([hidden]) [data-know]') ?? $('[data-show="all"]')).focus();
});
store.onChange(paint); paint();
