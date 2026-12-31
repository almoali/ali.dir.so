// The library page: everything saved, with search, collections and notes.
import * as store from './store.js';
import { $, $$, closeOnBackdrop, esc, icon, load, toast } from './ui.js';
import { collections, edit, items, takeOut } from './library-core.js';
import { fromLibrary } from './answer.js';
import { session } from './sync.js';
import { saving } from './identity.js';
import { count, digits, lang, locale, surahName, t, to } from './i18n.js';
import { foldLatin, hasArabic, normalizeArabic } from './lib/text.js';

const list = $('[data-items]'); const find = $('[data-find]'); const col = $('[data-col]'); let kind = 'all';
const KIND = { verse: t('Verse'), tafsir: t('Tafsir'), dua: t('Dua'), hadith: t('Hadith'), article: t('Article'), lesson: t('Lesson'), answer: t('Guide answer') };
const GROUP = { verse: ['verse', 'tafsir'], article: ['article', 'lesson'] }; const names = await load('surahs').catch(() => []); let texts = null;
const safe = (u) => (typeof u === 'string' && /^(?:\/(?!\/)|https:\/\/)/.test(u) ? u : '/library');
/** A verse has only its number saved. Its name and words come from the Quran text itself. */
function full(i) { if (i.k !== 'verse') return i; const [s, a] = i.v.split(':').map(Number); return { ...i, t: `${surahName(s, names[s - 1]?.[0] ?? `Surah ${s}`)} ${lang === 'ar' ? digits(a) : `${s}:${a}`}`, u: `/surahs/${s}#v${a}`, ar: texts?.ar[s - 1]?.[a - 1], s: texts?.en[s - 1]?.[a - 1] ?? '' }; }
const plain = (s) => `${foldLatin(s)} ${normalizeArabic(s)}`;
function paint() {
  const all = items().map(full); const cols = collections(); const was = col.value;
  col.innerHTML = `<option value="">${esc(t('All collections'))}</option>${cols.map((c) => `<option>${esc(c)}</option>`).join('')}`; col.value = cols.includes(was) ? was : ''; col.closest('.lib-col').hidden = !cols.length;
  const words = find.value.split(/\s+/).map((w) => (hasArabic(w) ? normalizeArabic(w) : foldLatin(w))).filter(Boolean); const kinds = GROUP[kind] ?? [kind];
  const shown = all.filter((i) => (kind === 'all' || kinds.includes(i.k)) && (!col.value || i.c === col.value) && (!words.length || ((h) => words.every((w) => h.includes(w)))(plain([i.t, i.s, i.ar, i.n, i.c, i.a?.text].filter(Boolean).join(' ')))));
  $('[data-none]').hidden = all.length > 0; $('.lib-bar').hidden = !all.length; $('[data-kinds]').hidden = !all.length; $('[data-count]').textContent = all.length ? count(shown.length, 'item') : '';
  list.innerHTML = shown.map((i) => `<li class="lib-item" data-id="${esc(i.id)}"><div class="lib-main"><p class="lib-kind">${esc(KIND[i.k] ?? i.k)}${i.c ? `<span class="tag">${esc(i.c)}</span>` : ''}</p>
    ${i.k === 'answer' ? `<details><summary><h3 dir="auto">${esc(i.t)}</h3></summary>${fromLibrary(i.id, i.a)}</details>` : `<h3><a href="${esc(to(safe(i.u)))}"${/^https:/.test(i.u) ? ' target="_blank" rel="noopener external"' : ''} dir="auto">${esc(i.t)}</a></h3>${i.ar ? `<p class="quran lib-ar" lang="ar" dir="rtl">${esc(i.ar)}</p>` : ''}${i.s && !(lang === 'ar' && i.k === 'verse') ? `<p class="lib-words" dir="auto">${esc(i.s.length > 260 ? `${i.s.slice(0, 260).replace(/\s+\S*$/, '')}…` : i.s)}</p>` : ''}`}
    ${i.n ? `<p class="lib-note" dir="auto">${icon('edit')}<span>${esc(i.n)}</span></p>` : ''}${i.at > 1e12 ? `<p class="help">${esc(t('Saved {date}', { date: new Date(i.at).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) }))}</p>` : ''}</div>
    <div class="lib-tools"><button type="button" class="icon-btn" data-note aria-label="${esc(t('Note and collection: {x}', { x: i.t }))}">${icon('edit')}</button><button type="button" class="icon-btn" data-out-of aria-label="${esc(t('Take out: {x}', { x: i.t }))}">${icon('trash')}</button></div></li>`).join('') || (all.length ? `<li class="empty">${esc(t('Nothing here matches.'))}</li>` : '');
}
const where = $('[data-where]'); where.innerHTML = session() ? esc(saving() === 'account' ? t('Saved in your account, on every device where you sign in.') : t('Saved in your account, except answers from the Guide, which stay on this device as you chose.')) : `${esc(t('Kept in this browser only. Clearing its data deletes your library.'))} <a href="${to('/register')}?next=/library">${esc(t('Create an account to keep it'))}</a>`;

const sheet = $('[data-edit-sheet]'); const f = $('[data-edit]'); let editing = null; closeOnBackdrop(sheet); $('[data-x]', sheet).addEventListener('click', () => sheet.close());
list.addEventListener('click', (e) => {
  const id = e.target.closest('.lib-item')?.dataset.id; if (!id) return;
  if (e.target.closest('[data-out-of]')) { const next = e.target.closest('.lib-item').nextElementSibling?.dataset.id; takeOut(id); paint(); toast(t('Taken out of your library')); (($(`[data-id="${CSS.escape(next ?? '')}"] [data-out-of]`)) ?? find).focus(); return; }
  if (e.target.closest('[data-note]')) { editing = id; const i = full(items().find((x) => x.id === id)); $('[data-ed-title]').textContent = i.t; $('#ed-note').value = i.n ?? ''; $('#ed-col').value = i.c ?? ''; $('#ed-cols').innerHTML = collections().map((c) => `<option value="${esc(c)}"></option>`).join(''); sheet.showModal(); }
});
f.addEventListener('submit', (e) => { e.preventDefault(); edit(editing, { n: $('#ed-note').value, c: $('#ed-col').value }); sheet.close(); paint(); toast(t('Saved')); $(`[data-id="${CSS.escape(editing)}"] [data-note]`)?.focus(); });
find.addEventListener('input', paint); col.addEventListener('change', paint);
$('[data-kinds]').addEventListener('click', (e) => { const b = e.target.closest('[data-kind]'); if (!b) return; kind = b.dataset.kind; for (const x of $$('[data-kind]')) x.setAttribute('aria-pressed', String(x === b)); paint(); });
let last = ''; store.onChange(() => { const now = JSON.stringify([store.get('library'), store.get('bookmarks')]); if (now !== last && !sheet.open) { last = now; paint(); } });
paint(); Promise.all([load('verses-ar'), load('verses-en')]).then(([ar, en]) => { texts = { ar, en }; paint(); }, () => { /* the names are enough */ });
