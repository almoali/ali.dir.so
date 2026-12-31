import * as store from './store.js';
import { $, $$, closeOnBackdrop, esc, icon, load, toast } from './ui.js';
import { comma, count, lang, locale, num, t } from './i18n.js';
import { bySurah, due, newOn, passage, review } from './hifz-core.js';
import { verses } from './mushaf-data.js';
import { saveCalendar } from './ics.js';

const names = await load('surahs').catch(() => []);
const state = () => ({ items: [], target: 3, ...store.get('hifz', {}) });
const items = () => state().items;
const put = (list) => store.set('hifz', { ...state(), items: list });
const today = () => store.dayKey();
const surah = (s) => (lang === 'ar' ? `سورة ${names[s - 1]?.[2] ?? s}` : names[s - 1]?.[0] ?? `${s}`);
const label = (i) => `${surah(i.s)}${comma}${i.a === i.b ? t('verse {a}', { a: num(i.a) }) : t('verses {a} to {b}', { a: num(i.a), b: num(i.b) })}`;
const day = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12).toLocaleDateString(locale, { day: 'numeric', month: 'long' }); };

function paint() {
  const list = items(); const ready = due(list, today()); const s = state();
  $('[data-hz-due-sub]').textContent = ready.length ? t('{n} ready.', { n: count(ready.length, 'passage') }) : list.length ? t('Nothing is waiting. The next revision is on {date}.', { date: day([...list].sort((a, b) => (a.due < b.due ? -1 : 1))[0].due) }) : t('Add a passage you know, and it will appear here when it is time to revise it.');
  $('[data-hz-due]').innerHTML = ready.map((i) => `<li><span><strong>${esc(label(i))}</strong>${i.note ? `<span>${esc(i.note)}</span>` : ''}</span><button type="button" class="btn btn-primary btn-small" data-open="${esc(i.id)}">${esc(t('Practise'))}</button></li>`).join('');
  const done = newOn(list, today()); $('[data-hz-aim]').textContent = s.target ? t('{a} of {b} new verses today.', { a: num(done), b: num(s.target) }) : t('No daily aim. Revising what you know is enough.');
  if (document.activeElement !== $('#hz-target')) $('#hz-target').value = s.target;
  const m = bySurah(list);
  $('[data-hz-surahs]').innerHTML = m.size ? [...m].map(([n, v]) => `<section class="hz-surah"><div class="hz-top"><h3>${esc(surah(n))}</h3><span>${esc(t('{a} of {b} verses', { a: num(v), b: num(names[n - 1]?.[3] ?? v) }))}</span></div><div class="meter"><i></i></div><ul class="hifz-list">${list.filter((i) => i.s === n).sort((a, b) => a.a - b.a).map((i) => `<li><span><strong>${i.a === i.b ? esc(t('Verse {a}', { a: num(i.a) })) : esc(t('Verses {a} to {b}', { a: num(i.a), b: num(i.b) }))}</strong><span>${i.due <= today() ? esc(t('Ready to revise')) : esc(t('Next revision {date}', { date: day(i.due) }))}</span></span><button type="button" class="btn btn-quiet btn-small" data-open="${esc(i.id)}">${esc(t('Practise'))}</button><button type="button" class="icon-btn" data-remove="${esc(i.id)}" aria-label="${esc(t('Remove {x}', { x: label(i) }))}">${icon('close')}</button></li>`).join('')}</ul></section>`).join('') : `<p class="empty">${esc(t('Nothing here yet. Many people begin with the short surahs at the end of the Quran.'))}</p>`;
  [...m].forEach(([n, v], k) => $$('.hz-surah .meter i')[k].style.setProperty('--w', `${(v / (names[n - 1]?.[3] ?? v)) * 100}%`));
}
const sel = $('#hz-s'); const a = $('#hz-a'); const b = $('#hz-b'); const max = () => Number(sel.selectedOptions[0].dataset.v);
sel.addEventListener('change', () => { a.value = 1; b.value = Math.min(max(), 10); a.max = b.max = max(); }); a.max = b.max = max();
$('[data-hz-add]').addEventListener('submit', (e) => {
  e.preventDefault(); const msg = $('[data-hz-msg]'); const x = Math.round(Number(a.value)); const y = Math.round(Number(b.value));
  msg.className = 'form-msg is-bad'; if (!(x >= 1 && y >= x && y <= max())) { msg.textContent = t('This surah has {n}. Check the numbers.', { n: count(max(), 'verse') }); return; }
  if (items().length >= 400) { msg.textContent = t('That is the most this list can hold. Remove a passage first.'); return; }
  const i = passage({ s: Number(sel.value), a: x, b: y, today: today(), id: crypto.randomUUID().slice(0, 8) });
  if (items().some((o) => o.s === i.s && o.a === i.a && o.b === i.b)) { msg.textContent = t('That passage is already in your list.'); return; }
  put([...items(), i]); msg.className = 'form-msg is-ok'; msg.textContent = t('Added. It will be ready to revise tomorrow.'); paint();
});
$('#hz-target').addEventListener('change', (e) => { store.set('hifz', { ...state(), target: Math.min(100, Math.max(0, Math.round(Number(e.target.value)) || 0)) }); paint(); });
$('[data-hz-ics]').addEventListener('click', () => saveCalendar(t('Quran revision'), 'quran-revision.ics', [{ id: 'quran-revision', daily: $('#hz-time').value || '06:30', title: t('Revise the Quran you know'), note: 'https://ali.dir.so/memorise' }]));

// Practice
const box = $('[data-practise]'); closeOnBackdrop(box); let open = null; let mode = 'first';
const hide = (ar) => { const w = ar.split(' '); return mode === 'first' ? `<span>${esc(w[0])}</span> <span class="veil">${esc(w.slice(1).join(' '))}</span>` : mode === 'hide' ? `<span class="veil">${esc(ar)}</span>` : esc(ar); };
async function text() {
  const list = $('[data-pr-text]'); $$('[data-pr-mode]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.prMode === mode)));
  try { const vs = await verses(open.s, open.a, open.b); list.innerHTML = vs.map(([, n, ar]) => `<li><button type="button" class="quran" lang="ar" dir="rtl" data-reveal aria-label="${esc(mode === 'show' ? ar : t('Verse {a}, hidden. Tap to show it.', { a: num(n) }))}" data-full="${esc(ar)}">${hide(ar)} <span class="ayah-end" aria-hidden="true">${String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d])}</span></button></li>`).join(''); } catch { list.innerHTML = `<li class="empty">${esc(t('The verses could not be loaded. Check your connection.'))}</li>`; }
}
$('[data-pr-text]').addEventListener('click', (e) => { const x = e.target.closest('[data-reveal]'); if (x) { x.classList.toggle('is-shown'); x.setAttribute('aria-label', x.classList.contains('is-shown') ? x.dataset.full : t('Hidden. Tap to show it.')); } });
$$('[data-pr-mode]').forEach((x) => x.addEventListener('click', () => { mode = x.dataset.prMode; text(); }));
document.addEventListener('click', (e) => {
  const o = e.target.closest('[data-open]'); const r = e.target.closest('[data-remove]');
  if (o) { open = items().find((i) => i.id === o.dataset.open); if (!open) return; $('[data-pr-title]').textContent = label(open); $('#pr-note').value = open.note ?? ''; $('[data-pr-log]').innerHTML = [...open.log].reverse().map(([k, w]) => `<li><span>${esc(day(k))}</span><span>${esc({ new: t('Memorised'), good: t('Knew it well'), again: t('Needed practice') }[w] ?? '')}</span></li>`).join(''); box.showModal(); text(); }
  if (r && confirm(t('Remove this passage and its history?'))) { put(items().filter((i) => i.id !== r.dataset.remove)); paint(); }
});
const finish = (knew) => { const id = open.id; const note = $('#pr-note').value.trim().slice(0, 300); let next; put(items().map((i) => (i.id === id ? (next = { ...review(i, knew, today()), note }) : i))); box.close(); paint(); toast(t('Next revision {date}', { date: day(next.due) })); };
$('[data-pr-good]').addEventListener('click', () => finish(true)); $('[data-pr-again]').addEventListener('click', () => finish(false));
$('[data-pr-close]').addEventListener('click', () => box.close());
box.addEventListener('close', () => { if (open) { const id = open.id; const note = $('#pr-note').value.trim().slice(0, 300); put(items().map((i) => (i.id === id ? { ...i, note } : i))); } stop(true); });

// Recording: held in this tab's memory only
let rec = null; let stream = null; const play = $('[data-rec-play]'); const recBtn = $('[data-rec-go]'); const recMsg = $('[data-rec-msg]'); const calm = recMsg.textContent;
if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) $('[data-rec]').hidden = true;
function stop(clear) { if (rec?.state === 'recording') rec.stop(); stream?.getTracks().forEach((x) => x.stop()); stream = null; if (clear) { rec = null; if (play.src) URL.revokeObjectURL(play.src); play.removeAttribute('src'); play.hidden = true; $('span', recBtn).textContent = t('Record myself'); recMsg.textContent = calm; } }
recBtn.addEventListener('click', async () => {
  if (rec?.state === 'recording') { stop(); $('span', recBtn).textContent = t('Record again'); return; }
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { recMsg.textContent = t('The microphone was not allowed, so nothing was recorded.'); return; }
  const parts = []; const mine = new MediaRecorder(stream); rec = mine; mine.ondataavailable = (e) => parts.push(e.data); mine.onstop = () => { if (rec !== mine) return; if (play.src) URL.revokeObjectURL(play.src); play.src = URL.createObjectURL(new Blob(parts, { type: mine.mimeType })); play.hidden = false; };
  mine.start(); $('span', recBtn).textContent = t('Stop recording');
});
paint();
