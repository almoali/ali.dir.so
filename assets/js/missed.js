// A plan for making up prayers, from the person's own estimate. It counts. It does not judge, and it does not guess.
import * as store from './store.js';
import { $, $$, esc, icon } from './ui.js';
import { count, num, t } from './i18n.js';
import { gate } from './remote.js';
import { NAMES } from './prayer-core.js';
import { FIVE, inTime, outlook } from './tools-core.js';

const form = $('[data-owed]'); const today = store.dayKey(); const all = () => store.get('qada', {}); const date = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const when = (k) => date(k).toLocaleDateString(document.documentElement.lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const range = ({ min, max }) => (min === max ? num(max) : t('{a} to {b}', { a: num(min), b: num(max) }));
const msg = (x, bad) => { const p = $('[data-owed-msg]'); p.textContent = x; p.className = `form-msg${x ? (bad ? ' is-bad' : ' is-ok') : ''}`; };
function paint() {
  const o = outlook(all(), today); const now = $('[data-now]'); now.hidden = !o.any; $('[data-log-box]').hidden = !o.any && !o.log.length;
  $('[data-made]').innerHTML = FIVE.filter((p) => o.left[p].max || o.today[p]).map((p) => `<div class="made"><strong>${NAMES[p]}</strong><span>${esc(t('{n} left', { n: range(o.left[p]) }))}</span><div class="stepper"><button type="button" class="icon-btn" data-less="${p}" aria-label="${esc(t('Take one back: {prayer}', { prayer: NAMES[p] }))}"${o.today[p] ? '' : ' disabled'}>${icon('minus')}</button><b>${num(o.today[p])}</b><button type="button" class="icon-btn" data-add="${p}" aria-label="${esc(t('I made up one: {prayer}', { prayer: NAMES[p] }))}"${o.left[p].max ? '' : ' disabled'}>${icon('plus')}</button></div></div>`).join('') || `<p>${esc(t('By your own estimate, nothing is left. May Allah accept it.'))}</p>`;
  const end = $('[data-end]'); const pause = $('[data-pause]'); pause.hidden = !o.total.max; pause.innerHTML = o.plan.paused ? `${icon('play')}${esc(t('Go on with the plan'))}` : `${icon('pause')}${esc(t('Pause the plan'))}`;
  end.textContent = !o.total.max ? '' : o.plan.paused ? t('The plan is paused. Nothing is lost, and you can go on whenever you like.') : !o.to ? t('At this pace it would take longer than can be worked out. A shorter estimate or a quicker pace may help.') : o.from === o.to ? t('At this pace, and by your own estimate, you would finish on {date}.', { date: when(o.to) }) : t('At this pace, and by your own estimate, you would finish between {a} and {b}.', { a: when(o.from), b: when(o.to) });
  $('[data-made-log]').innerHTML = o.log.length ? `<li class="made-sum"><span>${esc(t('Altogether'))}</span><b>${esc(count(o.madeAll, 'prayer'))}</b></li>${o.log.slice(0, 30).map(([k, n]) => `<li><span>${esc(when(k))}</span><b>${esc(count(n, 'prayer'))}</b><button type="button" class="icon-btn" data-day-del="${k}" aria-label="${esc(t('Delete: {what}', { what: when(k) }))}">${icon('trash')}</button></li>`).join('')}` : `<li class="help">${esc(t('Nothing yet.'))}</li>`;
}
function fill() { const q = all(); for (const p of FIVE) { $(`[data-min="${p}"]`).value = q.owed?.[p]?.min ?? ''; $(`[data-max="${p}"]`).value = q.owed?.[p]?.max ?? ''; } const { plan } = outlook(q, today); $('[data-mode]').value = plan.mode; $('[data-n]').value = plan.n; $$('[name="md"]').forEach((x) => { x.checked = plan.days.includes(Number(x.value)); }); label(); }
const label = () => { $('[data-n-label]').textContent = $('[data-mode]').value === 'any' ? t('How many a day') : t('How many with each prayer'); }; $('[data-mode]').addEventListener('change', label);
form.addEventListener('submit', (e) => {
  e.preventDefault(); const owed = {}; const val = (x) => (x.value.trim() === '' ? null : Math.min(99999, Math.max(0, Math.round(Number(x.value)) || 0)));
  for (const p of FIVE) { const a = val($(`[data-min="${p}"]`)); const b = val($(`[data-max="${p}"]`)); if (a === null && b === null) continue; const [min, max] = [a ?? b, b ?? a]; if (min > max) { msg(t('For {prayer}, the lowest number is higher than the highest.', { prayer: NAMES[p] }), true); $(`[data-min="${p}"]`).focus(); return; } if (max) owed[p] = { min, max }; }
  if (!Object.keys(owed).length) { msg(t('Write a number for at least one prayer.'), true); $('[data-min="fajr"]').focus(); return; }
  const days = $$('[name="md"]:checked').map((x) => Number(x.value)); if (!days.length) { msg(t('Choose at least one day of the week.'), true); $('[name="md"]').focus(); return; }
  store.update('qada', {}, (q) => ({ ...q, owed, plan: { n: Math.min(50, Math.max(1, Math.round(Number($('[data-n]').value)) || 1)), mode: $('[data-mode]').value, days, paused: !!q.plan?.paused } })); fill(); paint(); msg(t('Saved. You can change it at any time.')); $('[data-now]').scrollIntoView({ block: 'nearest' });
});
$('[data-fill]').addEventListener('click', () => { const get = (x) => inTime(Object.fromEntries(['years', 'months', 'days'].map((k) => [k, $(`[data-span="${x}-${k}"]`).value]))); let [a, b] = [get('a'), get('b')]; if (!a && !b) { msg(t('Enter a length of time first.'), true); return; } a ||= b; b ||= a; if (a > b) [a, b] = [b, a]; for (const p of FIVE) { $(`[data-min="${p}"]`).value = a; $(`[data-max="${p}"]`).value = b; } msg(t('Filled in. Change any number you like, then save.')); });
const step = (p, by) => { store.update('qada', {}, (q) => { const d = { ...q[today] }; d[p] = Math.max(0, (d[p] ?? 0) + by); if (!d[p]) delete d[p]; if (Object.keys(d).length) q[today] = d; else delete q[today]; return q; }); paint(); $('[data-made-say]').textContent = t('{prayer}: {n} today', { prayer: NAMES[p], n: num(all()[today]?.[p] ?? 0) }); $(`[data-${by > 0 ? 'add' : 'less'}="${p}"]:not([disabled])`)?.focus(); };
$('[data-made]').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) step(b.dataset.add ?? b.dataset.less, b.dataset.add ? 1 : -1); });
$('[data-pause]').addEventListener('click', () => { store.update('qada', {}, (q) => ({ ...q, plan: { ...outlook(q, today).plan, paused: !q.plan?.paused } })); paint(); });
$('[data-made-log]').addEventListener('click', (e) => { const b = e.target.closest('[data-day-del]'); if (b) { store.update('qada', {}, (q) => { delete q[b.dataset.dayDel]; return q; }); paint(); $('#ml-h').tabIndex = -1; $('#ml-h').focus(); } });
$('[data-restart]').addEventListener('click', () => { if (confirm(t('Start counting again from your estimate? The days below are deleted.'))) { store.update('qada', {}, ({ owed, plan }) => ({ owed, plan })); paint(); } });
$('[data-erase]').addEventListener('click', () => { if (confirm(t('Delete your estimate, plan and everything you counted here? This cannot be undone.'))) { store.set('qada', undefined); fill(); paint(); msg(t('Deleted.')); $('[data-min="fajr"]').focus(); } });
if (await gate('missed_prayers', $('[data-gate]'))) { fill(); paint(); store.onChange(paint); }
