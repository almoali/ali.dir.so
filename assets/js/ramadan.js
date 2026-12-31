import * as store from './store.js';
import { $, $$, esc } from './ui.js';
import './article.js';
import { comma, count, locale, num, t, to } from './i18n.js';
import { addDays, hijri, long, monthDays, nextOccurrence, setShift, shift, short } from './hijri.js';
import { METHODS, clock, placeDate, remaining, settings, timesFor } from './prayer-core.js';
import { all, fasted, fastedIn, missed, nextVoluntary, openDay, toMakeUp } from './fasts.js';
import { statusOf } from './plan-core.js';
import { saveCalendar } from './ics.js';

const place = settings(); const today = () => placeDate(place ?? { tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
/** The days of the current Ramadan, or of the next one. */
function month() { const d = today(); const h = hijri(d); const first = h.m === 9 ? addDays(d, 1 - h.d) : nextOccurrence(9, 1, d).date; return monthDays(first); }

function now() {
  const d = today(); const h = hijri(d); const days = month(); const title = $('[data-rn-title]'); const sub = $('[data-rn-sub]'); const y = num(hijri(days[0]).y);
  if (h.m === 9) { $('[data-rn-label]').textContent = `${t('Ramadan')} ${y}`; title.textContent = t('Day {n}', { n: num(h.d) }); sub.textContent = h.d >= 20 ? t('The last ten nights. May Allah let us reach Laylat al-Qadr.') : t('May Allah accept your fast.'); } else {
    const n = Math.round((days[0] - d) / 864e5); $('[data-rn-label]').textContent = `${t('Ramadan')} ${y}`; title.textContent = n === 1 ? t('Tomorrow, if the moon is seen') : t('In {n}', { n: count(n, 'day') }); sub.textContent = t('Expected to begin around {date}.', { date: long(days[0]) });
  }
  $('[data-ram-set]').hidden = !!place; $('[data-ram-times]').hidden = !place; $('[data-ram-place]').hidden = !place;
  if (!place) return;
  const x = timesFor(place, d); $('[data-suhur]').textContent = clock(x.fajr, place); $('[data-iftar]').textContent = clock(x.maghrib, place);
  $('[data-ram-place]').innerHTML = `${esc(t('Today in {place}, calculated with the method of {method}.', { place: place.name, method: t(METHODS[place.method]) }))} <a href="${to('/prayer')}">${esc(t('Change'))}</a>`;
  const c = $('[data-ram-count]'); const at = new Date();
  c.textContent = at < x.fajr ? t('{time} until Fajr', { time: remaining(x.fajr - at) }) : at < x.maghrib ? t('{time} until iftar', { time: remaining(x.maghrib - at) }) : t('The sun has set. The next fast begins at Fajr, {time}.', { time: clock(timesFor(place, addDays(d, 1)).fajr, place) });
}
function days() {
  const list = month(); const f = all(); const k0 = store.dayKey(today());
  $('[data-ram-days]').innerHTML = list.map((d, i) => { const k = store.dayKey(d); const v = f[k]; const state = fasted(v) ? t('fasted') : missed(v) ? t('not fasted') : t('nothing recorded'); return `<li><button type="button" data-k="${k}" class="${fasted(v) ? 'is-fast' : missed(v) ? 'is-missed' : ''}${v?.n ? ' has-note' : ''}${k === k0 ? ' is-today' : ''}"${k > k0 ? ' disabled' : ''} aria-label="${esc(`${num(i + 1)} ${d.toLocaleDateString(locale, { day: 'numeric', month: 'short' })}${comma}${long(d)}${comma}${state}${v?.n ? `${comma}${t('has a note')}` : ''}`)}"><b>${num(i + 1)}</b> <span>${d.toLocaleDateString(locale, { day: 'numeric', month: 'short' })}</span></button></li>`; }).join('');
  const y = hijri(list[0]).y; $('[data-rf-n]').textContent = num(fastedIn((h) => h.m === 9 && h.y === y).length); $('[data-rf-up]').textContent = num(toMakeUp());
}
$('[data-ram-days]').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) openDay(b.dataset.k, () => { paint(); $(`[data-k="${b.dataset.k}"]`)?.focus(); }); });

function table() {
  if (!place || !$('[data-ram-table-fold]').open) return;
  $('[data-ram-method]').textContent = t('{place}. Method: {method}.', { place: place.name, method: t(METHODS[place.method]) });
  $('[data-ram-table]').innerHTML = `<thead><tr><th scope="col">${esc(t('Day'))}</th><th scope="col">${esc(t('Date'))}</th><th scope="col">${esc(t('Suhur ends'))}</th><th scope="col">${esc(t('Iftar'))}</th></tr></thead><tbody>${month().map((d, i) => { const x = timesFor(place, d); return `<tr${store.dayKey(d) === store.dayKey(today()) ? ' class="is-today"' : ''}><td>${num(i + 1)}</td><td>${short(d)}</td><td>${clock(x.fajr, place)}</td><td>${clock(x.maghrib, place)}</td></tr>`; }).join('')}</tbody>`;
}
$('[data-ram-table-fold]').addEventListener('toggle', () => { if (!place) $('[data-ram-method]').innerHTML = `<a href="${to('/prayer')}">${esc(t('Set your location to see the timetable.'))}</a>`; table(); });
$('[data-ram-ics]').addEventListener('click', () => {
  const msg = $('[data-ram-msg]'); if (!place) { msg.innerHTML = `<a href="${to('/prayer')}">${esc(t('Set your location first'))}</a>`; return; }
  const s = Number($('[data-r-suhur]').value); const i = Number($('[data-r-iftar]').value);
  saveCalendar(t('Ramadan'), 'ramadan.ics', month().flatMap((d) => { const x = timesFor(place, d); const k = store.dayKey(d); return [{ id: `suhur-${k}`, at: new Date(+x.fajr - s * 6e4), minutes: s, title: t('Suhur, until {time}', { time: clock(x.fajr, place) }) }, { id: `iftar-${k}`, at: x.maghrib, before: i, title: t('Iftar') }]; }));
});

function quran() {
  const p = store.get('plan'); if (!p) return; const s = statusOf(p, store.dayKey());
  $('[data-rq-text]').textContent = s.finished ? t('You have finished. Alhamdulillah.') : s.todayLeft ? t('Today: pages {a} to {b}. You have read {p} of {q}.', { a: num(s.first), b: num(s.last), p: num(s.read), q: num(s.total) }) : t('You have read {p} of {q} pages.', { p: num(s.read), q: num(s.total) }); $('[data-rq-go] span').textContent = t('Open my plan');
}
function lessons(first) {
  const h = hijri(today()); const read = store.get('lessons', {});
  $$('[data-lesson]').forEach((li) => { const on = !!read[li.dataset.lesson]; li.classList.toggle('is-done', on); const b = $('[data-read-lesson]', li); b.setAttribute('aria-pressed', String(on)); $('span', b).textContent = on ? t('Read') : t('Mark as read'); });
  if (first && h.m === 9 && !location.hash && $(`#lesson-${h.d} details`)) { $(`#lesson-${h.d} details`).open = true; if ($('[data-lesson-lead]')) $('[data-lesson-lead]').textContent = t('Today’s lesson is open. The others are here whenever you want them.'); }
}
$$('[data-read-lesson]').forEach((b) => b.addEventListener('click', () => { store.update('lessons', {}, (l) => { const k = b.dataset.readLesson; if (l[k]) delete l[k]; else l[k] = store.dayKey(); return l; }); lessons(); }));
if (/^#lesson-\d+$/.test(location.hash)) { const d = $(`${location.hash} details`); if (d) d.open = true; }

function beyond() {
  const n = nextVoluntary(today()); const h = hijri(today()); const six = fastedIn((x) => x.m === 10 && x.y === h.y).length;
  $$('[data-vol]').forEach((li) => { const x = n[li.dataset.vol]; const el = $('[data-vol-next]', li); if (li.dataset.vol === 'shawwal' && h.m === 10) { el.innerHTML = `<b>${esc(t('{a} of 6', { a: num(Math.min(6, six)) }))}</b>${esc(t('this Shawwal'))}`; return; } el.innerHTML = x ? `<b>${esc(x.days === 0 ? t('Today') : x.days === 1 ? t('Tomorrow') : t('In {n}', { n: count(x.days, 'day') }))}</b>${short(x.date)}` : ''; });
}
const sel = $('[data-hijri-shift]'); sel.value = String(shift()); sel.addEventListener('change', () => { setShift(Number(sel.value)); paint(); });
function paint() { now(); days(); table(); quran(); beyond(); }
if (!hijri(new Date())) $('[data-ramadan]').innerHTML = `<p class="empty">${esc(t('This browser does not include the Islamic calendar. Please try a newer one.'))}</p>`;
else { paint(); lessons(true); setInterval(now, 20000); }
