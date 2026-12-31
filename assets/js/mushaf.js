import * as store from './store.js';
import { $, esc, icon, load, toast } from './ui.js';
import { cited, count, lang, num, t, to } from './i18n.js';
import { fileFor, pageOf, pageVerses, table, PER_FILE } from './mushaf-data.js';
import { PAGES, readTo, statusOf } from './plan-core.js';

const body = $('[data-m-body]'); const input = $('[data-m-page]'); const sel = $('[data-m-juz]'); const tr = $('[data-m-tr]');
let page = 0; let names = []; let idx = null;
const arNum = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const showTr = () => store.get('mushaf', {}).tr ?? false;
if (lang === 'ar') tr.hidden = true;

function wanted() { const q = Number(new URLSearchParams(location.search).get('p')); return q >= 1 && q <= PAGES ? Math.floor(q) : store.get('mushaf', {}).page ?? (store.get('plan')?.done ? Math.min(PAGES, store.get('plan').done + 1) : 1); }
async function show(p, push) {
  page = p; let vs;
  try { [idx, names, vs] = await Promise.all([table(), load('surahs'), pageVerses(p)]); } catch { body.innerHTML = `<p class="empty">${icon('alert')} ${esc(t('This page could not be loaded. Check your connection, or save the Quran for offline reading while you are online.'))}</p>`; return; }
  if (page !== p) return;
  const withTr = showTr() && lang !== 'ar'; const parts = []; let run = []; let list = [];
  const flush = () => { if (run.length) parts.push(`<p class="quran mushaf-text" lang="ar" dir="rtl">${run.join(' ')}</p>`); if (withTr && list.length) parts.push(`<div class="mushaf-tr">${list.join('')}</div>`); run = []; list = []; };
  for (const [s, a, ar, en] of vs) {
    if (a === 1) { flush(); parts.push(`<h2 class="mushaf-surah"><a href="/surahs/${s}"${lang === 'ar' ? ' hreflang="en"' : ''}>${lang === 'ar' ? `<span lang="ar">سورة ${esc(names[s - 1][2])}</span>` : `${esc(names[s - 1][0])}<span lang="ar" dir="rtl">${esc(names[s - 1][2])}</span>`}</a></h2>`); if (s !== 1 && s !== 9) parts.push(`<p class="basmala quran" lang="ar" dir="rtl">${idx.basmala}</p>`); }
    run.push(`<span class="mv" id="m${s}-${a}">${esc(ar)}</span>\u00a0<a class="ayah-end" href="/surahs/${s}#v${a}" aria-label="${esc(lang === 'ar' ? cited(`Quran ${s}:${a}`) : t('Verse {a}', { a: `${s}:${a}` }))}">${arNum(a)}</a>`);
    if (withTr) list.push(`<p><b>${s}:${a}</b> ${esc(en)}</p>`);
  }
  flush(); body.innerHTML = parts.join('');
  const [s1] = vs[0]; const first = names[s1 - 1]; let j = 30; while (j > 1 && idx.juz[j - 1] > p) j--;
  $('[data-m-surah]').textContent = lang === 'ar' ? `سورة ${first[2]}` : `Surah ${first[0]}`;
  document.title = `${t('Page {a}', { a: num(p) })} | A.D.S Islam`;
  input.value = p; sel.value = idx.juz[j - 1]; tr.setAttribute('aria-pressed', String(showTr()));
  $('[data-m-prev]').disabled = p === 1; $('[data-m-next]').disabled = p === PAGES;
  if (push) { history.pushState(null, '', `?p=${p}`); scrollTo({ top: 0 }); } else history.replaceState(null, '', `?p=${p}`);
  store.set('mushaf', { ...store.get('mushaf', {}), page: p });
  planLine();
}
function planLine() {
  const plan = store.get('plan'); const box = $('[data-m-plan]'); const btn = $('[data-m-read]'); box.hidden = !plan; btn.hidden = !plan;
  if (!plan) return;
  const s = statusOf(plan, store.dayKey()); const read = page <= plan.done && page >= plan.from;
  box.innerHTML = `<a href="${to('/plan')}">${icon('target')}${esc(s.finished ? t('You have finished. Alhamdulillah.') : s.todayLeft ? t('Today: {left} to go, up to page {b}', { left: count(s.todayLeft, 'page'), b: num(s.last) }) : t('Done for today'))}</a>`;
  btn.setAttribute('aria-pressed', String(read)); $('span', btn).textContent = read ? t('Read') : page > plan.done + 1 ? t('I have read up to here') : t('I have read this page');
}
$('[data-m-read]').addEventListener('click', () => {
  const p = store.get('plan'); const read = page <= p.done; const next = readTo(p, read ? page - 1 : page, store.dayKey()); const end = !read && statusOf(next, store.dayKey()).finished;
  store.set('plan', { ...next, updated: Date.now() });
  if (end) { store.update('khatm', [], (l) => [...l, { start: p.start, end: store.dayKey(), pages: p.to - p.from + 1 }]); toast(t('You have finished. Alhamdulillah.')); planLine(); } else if (!read && page < PAGES) show(page + 1, true); else planLine();
});
const go = (p) => { if (p >= 1 && p <= PAGES && p !== page) show(p, true); };
$('[data-m-prev]').addEventListener('click', () => go(page - 1)); $('[data-m-next]').addEventListener('click', () => go(page + 1));
input.addEventListener('change', () => go(Math.min(PAGES, Math.max(1, Math.round(Number(input.value)) || 1)))); sel.addEventListener('change', () => go(Number(sel.value)));
tr.addEventListener('click', () => { store.set('mushaf', { ...store.get('mushaf', {}), tr: !showTr() }); show(page); });
// In a mushaf the next page is to the left.
addEventListener('keydown', (e) => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.altKey || e.metaKey || e.ctrlKey) return; if (e.key === 'ArrowLeft') go(page + 1); if (e.key === 'ArrowRight') go(page - 1); });
addEventListener('popstate', () => show(wanted()));

$('[data-m-save]').addEventListener('click', async (e) => {
  const msg = $('[data-m-msg]'); const files = Array.from({ length: Math.ceil(PAGES / PER_FILE) }, (_, i) => fileFor(i * PER_FILE + 1)); let n = 0; e.currentTarget.disabled = true;
  if (!('serviceWorker' in navigator) || !('caches' in window)) { msg.textContent = t('This browser cannot keep pages offline.'); return; }
  try {
    const cache = await caches.open('ads-data-1');
    for (const u of ['mushaf/index', 'surahs', ...files]) { await cache.add(`/assets/data/${u}.json`); n++; msg.textContent = t('Saving: {p}%', { p: num(Math.round((n / (files.length + 2)) * 100)) }); }
    msg.textContent = t('Saved. You can now read all 604 pages without a connection.'); msg.className = 'form-msg is-ok';
  } catch { msg.textContent = t('Some pages could not be saved. Check your connection and free space, then try again.'); msg.className = 'form-msg is-bad'; }
  $('[data-m-save]').disabled = false;
});
// ?v=2:255 opens the page that verse is on
const at = /^(\d{1,3}):(\d{1,3})$/.exec(new URLSearchParams(location.search).get('v') ?? '');
if (at) table().then(async ({ pages }) => { await show(pageOf(pages, Number(at[1]), Number(at[2]))); const v = document.getElementById(`m${Number(at[1])}-${Number(at[2])}`); if (v && at[2] !== '1') { v.classList.add('is-here'); v.scrollIntoView({ block: 'center' }); } }, () => show(wanted()));
else show(wanted());
