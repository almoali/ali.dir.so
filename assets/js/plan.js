import * as store from './store.js';
import { $, $$, icon, load, toast } from './ui.js';
import { comma, count, locale, num, t, to } from './i18n.js';
import { hijri, monthDays, nextOccurrence } from './hijri.js';
import { createPlan, endAfter, juzState, moveEnd, readTo, statusOf, toDay } from './plan-core.js';
import { saveCalendar } from './ics.js';

const today = () => store.dayKey();
const date = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const say = (k) => date(k).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
const plan = () => store.get('plan', null);
const form = $('[data-plan-form]'); const now = $('[data-plan-now]'); const err = $('[data-form-msg]');
const f = { start: $('#p-start'), end: $('#p-end'), from: $('#p-from') };
let starts = [];

/** This Ramadan if it is running or ahead. It may last 29 days, so a plan never counts on the 30th. */
function ramadan() {
  const h = hijri(new Date()); if (!h) return null;
  if (h.m === 9 && h.d < 25) { const d = monthDays(new Date(new Date().setDate(new Date().getDate() - h.d + 1))); return { start: today(), end: store.dayKey(d[28] ?? d.at(-1)) }; }
  const first = nextOccurrence(9, 1)?.date; return first && { start: store.dayKey(first), end: store.dayKey(monthDays(first)[28]) };
}
const length = () => $('[name="length"]:checked', form).value;
const days = () => $$('[name="rd"]:checked', form).map((x) => Number(x.value));
function fill() {
  const v = length(); const custom = v === 'custom';
  if (v === 'ramadan') { const r = ramadan(); if (r) { f.start.value = r.start; f.end.value = r.end; } } else if (!custom && f.start.value && days().length) f.end.value = endAfter(f.start.value, Number(v), days());
  preview();
}
function read() { return createPlan({ start: f.start.value, end: f.end.value, from: Number(f.from.value), days: days() }); }
function preview() {
  const p = $('[data-preview]'); err.textContent = '';
  try { const s = statusOf(read(), f.start.value); p.textContent = s.planned >= 10 ? t('About {pages} on each reading day. That is {each} after each of the five prayers.', { pages: count(s.planned, 'page'), each: count(Math.ceil(s.planned / 5), 'page') }) : t('About {pages} on each reading day.', { pages: count(s.planned, 'page') }); } catch { p.textContent = ''; }
}
function openForm(p) {
  form.hidden = false; now.hidden = true; $('[data-form-cancel]').hidden = !p;
  $('[data-form-title]').textContent = p ? t('Change the plan') : t('Make a plan'); $('[data-form-go]').textContent = p ? t('Save the plan') : t('Start this plan');
  f.start.value = p ? today() : f.start.value || today();
  if (p) { $('[value="custom"]', form).checked = true; f.end.value = toDay(p.end) >= toDay(today()) ? p.end : endAfter(today(), 30); f.from.value = Math.min(604, p.done + 1); $$('[name="rd"]', form).forEach((x) => { x.checked = p.days.includes(Number(x.value)); }); }
  fill();
}
form.addEventListener('input', (e) => { if (e.target === f.end) $('[value="custom"]', form).checked = true; if (e.target === f.start && length() === 'ramadan') $('[value="custom"]', form).checked = true; fill(); });
form.addEventListener('submit', (e) => {
  e.preventDefault();
  try { const next = read(); const old = plan(); store.set('plan', { ...next, ...(old && next.from === old.done + 1 ? { from: old.from, start: old.start, done: old.done, log: old.log } : {}), updated: Date.now() }); } catch (x) { err.textContent = x.message === 'dates' ? t('The finish date must be on or after the start date.') : x.message === 'days' ? t('Choose at least one reading day before the finish date.') : t('Choose a page from 1 to 604.'); return; }
  paint(); $('#pn-h').setAttribute('tabindex', '-1'); $('#pn-h').focus();
});
$('[data-form-cancel]').addEventListener('click', () => paint());

function paint() {
  const p = plan(); history();
  if (!p) { now.hidden = true; openForm(null); return; }
  form.hidden = true; now.hidden = false;
  const s = statusOf(p, today()); const title = $('[data-pn-title]'); const sub = $('[data-pn-sub]'); const done = $('[data-pn-done]'); const go = $('[data-pn-read]');
  const range = s.todayLeft === 1 ? t('Page {a}', { a: num(s.first) }) : t('Pages {a} to {b}', { a: num(s.first), b: num(s.last) });
  $('[data-pn-label]').textContent = s.notStarted ? t('Your plan begins on {date}', { date: say(p.start) }) : t('Today');
  go.href = to(`/mushaf?p=${Math.min(604, s.first)}`); done.hidden = !s.todayLeft; go.hidden = s.finished;
  if (s.finished) { title.textContent = t('You have finished. Alhamdulillah.'); sub.textContent = t('May Allah accept it from you and make the Quran a light for you.'); } else if (s.notStarted) { title.textContent = count(s.planned, 'page') ; sub.textContent = t('on each reading day'); } else if (s.todayLeft) {
    title.textContent = range;
    sub.textContent = s.doneToday ? t('{done} read today, {left} to go.', { done: count(s.doneToday, 'page'), left: count(s.todayLeft, 'page') }) : s.target >= 10 ? t('{pages}, or about {each} after each prayer.', { pages: count(s.target, 'page'), each: count(Math.ceil(s.target / 5), 'page') }) : count(s.target, 'page');
  } else { title.textContent = s.readingDay ? t('Done for today') : t('A day off'); sub.textContent = t('Your next portion begins on page {a}.', { a: num(s.first) }); }
  $('#upto').value = p.done || ''; $('#upto').max = p.to;
  $('[data-f-read]').textContent = t('{a} of {b}', { a: num(s.read), b: num(s.total) }); $('[data-f-left]').textContent = num(s.left);
  const juz = juzState(p, starts); $('[data-f-juz]').textContent = num(juz.filter((x) => x === 'done').length);
  $('[data-f-end]').textContent = s.projected ? say(s.projected) : t('Finished');
  const label = { done: t('finished'), part: t('in progress'), out: t('not in this plan'), '': t('to read') };
  $$('[data-juz-stars] li').forEach((li, i) => { li.className = juz[i] ? `is-${juz[i]}` : ''; $('[data-juz-state]', li).textContent = `${comma}${label[juz[i]]}`; });
  $('[data-plan-over]').hidden = !s.over; if (s.over) $('[data-over-text]').textContent = t('The date you chose has passed, and {left} are left. That is fine. You can keep your daily amount and finish a little later.', { left: count(s.left, 'page') });
}
function save(next) {
  const p = plan(); const was = statusOf(p, today()).finished; const v = { ...next, updated: Date.now() }; store.set('plan', v);
  if (!was && statusOf(v, today()).finished) store.update('khatm', [], (l) => [...l, { start: p.start, end: today(), pages: p.to - p.from + 1 }]);
  paint();
}
$('[data-pn-done]').addEventListener('click', () => { const p = plan(); save(readTo(p, statusOf(p, today()).last, today())); toast(t('Saved')); });
$('[data-pn-form]').addEventListener('submit', (e) => { e.preventDefault(); save(readTo(plan(), Number($('#upto').value), today())); toast(t('Saved')); });
$('[data-move-end]').addEventListener('click', () => save(moveEnd(plan(), today())));
$('[data-plan-edit]').addEventListener('click', () => openForm(plan()));
$('[data-plan-stop]').addEventListener('click', () => { if (confirm(t('Remove this plan? The pages you marked as read in it will be forgotten.'))) { store.set('plan', undefined); f.start.value = ''; f.from.value = 1; paint(); } });
$('[data-plan-ics]').addEventListener('click', () => { const p = plan(); const D = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']; saveCalendar(t('Quran plan'), 'quran-plan.ics', [{ id: 'quran-plan', daily: '20:00', days: p.days.map((d) => D[d]), title: t('Read today’s Quran portion'), note: 'https://ali.dir.so/plan' }]); });
function history() { const l = store.get('khatm', []); $('[data-plan-history]').hidden = !l.length; $('[data-history]').innerHTML = l.map((k) => `<li>${icon('check')}<span>${say(k.start)} – ${say(k.end)}</span></li>`).join(''); }

load('mushaf/index').then((x) => { starts = x.juz; paint(); }).catch(() => paint());
paint();
