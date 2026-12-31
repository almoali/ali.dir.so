import * as store from './store.js';
import { $, esc } from './ui.js';
import { comma, count, lang, num, t } from './i18n.js';
import { fasted, noFast, openDay } from './fasts.js';
import { shift, setShift, hijri, MONTHS, addDays, monthStart, monthDays, nextOccurrence, short, long } from './hijri.js';

const events = JSON.parse($('[data-events]').textContent).map((e) => ({ ...e, title: t(e.title) }));
const today = addDays(new Date(), 0); const todayKey = store.dayKey(today); const msg = $('[data-fast-msg]');
const eventFor = (h) => events.find((e) => e.m === h.m && e.d === h.d);

if (!hijri(today)) {
  $('.cal-grid').innerHTML = `<p class="empty">${esc(t('This browser does not include the Islamic calendar. Please try a newer one.'))}</p>`;
} else {
  let start = monthStart(today);
  const paint = () => {
    const days = monthDays(start); const h = hijri(start); const fasts = store.get('fasts', {});
    $('[data-cal-title]').textContent = `${MONTHS[h.m - 1]} ${num(h.y)}`;
    $('[data-cal-sub]').textContent = t('{a} to {b} {year}', { a: short(days[0]), b: short(days.at(-1)), year: num(days.at(-1).getFullYear()) });
    const lead = (days[0].getDay() + 6) % 7; const cells = [...Array(lead).fill(null), ...days];
    while (cells.length % 7) cells.push(null);
    let body = '';
    for (let i = 0; i < cells.length; i += 7) {
      body += `<tr>${cells.slice(i, i + 7).map((d) => {
        if (!d) return '<td></td>';
        const x = hijri(d); const k = store.dayKey(d); const ev = eventFor(x);
        return `<td><button type="button" data-k="${k}" aria-pressed="${fasted(fasts[k])}" class="${k === todayKey ? 'is-today ' : ''}${ev ? 'is-event' : ''}"><b>${num(x.d)}</b><span>${num(d.getDate())}${lang === 'ar' ? '\u200f' : ''}/${num(d.getMonth() + 1)}</span><span class="sr"> ${MONTHS[x.m - 1]}${comma}${long(d)}${ev ? `${comma}${esc(ev.title)}` : ''}${fasted(fasts[k]) ? `${comma}${esc(t('fast logged'))}` : ''}</span></button></td>`;
      }).join('')}</tr>`;
    }
    $('[data-cal]').innerHTML = `<caption class="sr">${MONTHS[h.m - 1]} ${num(h.y)}</caption><thead><tr>${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((n) => `<th scope="col">${t(n)}</th>`).join('')}</tr></thead><tbody>${body}</tbody>`;
    const list = Object.keys(fasts).filter((k) => fasted(fasts[k])); const year = hijri(today).y; const at = (k) => { const [y, m, d] = k.split('-').map(Number); return hijri(new Date(y, m - 1, d, 12)); };
    const thisYear = list.map(at).filter((x) => x.y === year);
    $('[data-fast-stats]').innerHTML = `<p><b>${num(thisYear.length)}</b>${esc(t('this Hijri year'))}</p><p><b>${num(thisYear.filter((x) => x.m === 9).length)}</b>${esc(t('in Ramadan'))}</p>`;
  };
  $('[data-cal]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const k = b.dataset.k; const [y, m, d] = k.split('-').map(Number); const h = hijri(new Date(y, m - 1, d, 12)); const v = store.get('fasts', {})[k]; const had = !!v;
    // A day with a note or a choice opens the full form, so nothing written is lost by a tap.
    if (typeof v === 'object') { openDay(k, paint); return; }
    msg.className = 'form-msg';
    if (!had && k > todayKey) { msg.textContent = t('You can log a fast once the day has come.'); return; }
    if (!had && noFast(h)) { msg.textContent = t('Fasting is not allowed on the two Eids, and the days of Tashriq (11 to 13 Dhul-Hijjah) are days of eating and drinking.'); return; }
    store.update('fasts', {}, (f) => { if (had) delete f[k]; else f[k] = 1; return f; });
    msg.textContent = had ? t('Fast removed.') : t('Fast logged. May Allah accept it.'); msg.classList.add('is-ok'); paint(); $(`[data-k="${k}"]`)?.focus();
  });
  $('[data-cal-prev]').addEventListener('click', () => { start = monthStart(addDays(start, -1)); paint(); });
  $('[data-cal-next]').addEventListener('click', () => { start = addDays(monthDays(start).at(-1), 1); paint(); });
  const when = (n) => (n === 0 ? t('Today') : n === 1 ? t('Tomorrow') : t('In {n}', { n: count(n, 'day') }));
  $('[data-upcoming]').innerHTML = events.map((e) => ({ e, n: nextOccurrence(e.m, e.d) })).filter((x) => x.n).sort((a, b) => a.n.days - b.n.days).slice(0, 4).map(({ e, n }) => `<li><strong>${esc(e.title)}</strong><span>${when(n.days)}<br>${short(n.date)}</span></li>`).join('');
  const sel = $('[data-hijri-shift]'); sel.value = String(shift()); sel.addEventListener('change', () => { setShift(Number(sel.value)); setTimeout(() => location.reload(), 60); });
  const h = hijri(today); const r = $('[data-ramadan-count]');
  if (h.m === 9) r.textContent = `${t('Today is day {d} of Ramadan {y}.', { d: num(h.d), y: num(h.y) })} ${h.d >= 20 ? t('These are the last ten nights.') : t('May Allah accept your fast.')}`;
  else { const n = nextOccurrence(9, 1); r.textContent = t('Ramadan {y} is expected to begin around {date}, in {n}.', { y: num(hijri(n.date).y), date: long(n.date), n: count(n.days, 'day') }); }
  paint();
}
