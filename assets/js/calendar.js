import * as store from './store.js';
import { $, esc } from './ui.js';
import { fasted, noFast, openDay } from './fasts.js';
import { shift, setShift, hijri, MONTHS, addDays, monthStart, monthDays, nextOccurrence, short, long } from './hijri.js';

const events = JSON.parse($('[data-events]').textContent);
const today = addDays(new Date(), 0); const todayKey = store.dayKey(today); const msg = $('[data-fast-msg]');
const eventFor = (h) => events.find((e) => e.m === h.m && e.d === h.d);

if (!hijri(today)) {
  $('.cal-grid').innerHTML = '<p class="empty">This browser does not include the Islamic calendar. Please try a newer one.</p>';
} else {
  let start = monthStart(today);
  const paint = () => {
    const days = monthDays(start); const h = hijri(start); const fasts = store.get('fasts', {});
    $('[data-cal-title]').textContent = `${MONTHS[h.m - 1]} ${h.y}`;
    $('[data-cal-sub]').textContent = `${short(days[0])} to ${short(days.at(-1))} ${days.at(-1).getFullYear()}`;
    const lead = (days[0].getDay() + 6) % 7; const cells = [...Array(lead).fill(null), ...days];
    while (cells.length % 7) cells.push(null);
    let body = '';
    for (let i = 0; i < cells.length; i += 7) {
      body += `<tr>${cells.slice(i, i + 7).map((d) => {
        if (!d) return '<td></td>';
        const x = hijri(d); const k = store.dayKey(d); const ev = eventFor(x);
        return `<td><button type="button" data-k="${k}" aria-pressed="${fasted(fasts[k])}" class="${k === todayKey ? 'is-today ' : ''}${ev ? 'is-event' : ''}"><b>${x.d}</b><span>${d.getDate()}/${d.getMonth() + 1}</span><span class="sr"> ${MONTHS[x.m - 1]}, ${long(d)}${ev ? `, ${esc(ev.title)}` : ''}${fasted(fasts[k]) ? ', fast logged' : ''}</span></button></td>`;
      }).join('')}</tr>`;
    }
    $('[data-cal]').innerHTML = `<caption class="sr">${MONTHS[h.m - 1]} ${h.y}</caption><thead><tr>${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((n) => `<th scope="col">${n}</th>`).join('')}</tr></thead><tbody>${body}</tbody>`;
    const list = Object.keys(fasts).filter((k) => fasted(fasts[k])); const year = hijri(today).y; const at = (k) => { const [y, m, d] = k.split('-').map(Number); return hijri(new Date(y, m - 1, d, 12)); };
    const thisYear = list.map(at).filter((x) => x.y === year);
    $('[data-fast-stats]').innerHTML = `<p><b>${thisYear.length}</b>this Hijri year</p><p><b>${thisYear.filter((x) => x.m === 9).length}</b>in Ramadan</p>`;
  };
  $('[data-cal]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const k = b.dataset.k; const [y, m, d] = k.split('-').map(Number); const h = hijri(new Date(y, m - 1, d, 12)); const v = store.get('fasts', {})[k]; const had = !!v;
    // A day with a note or a choice opens the full form, so nothing written is lost by a tap.
    if (typeof v === 'object') { openDay(k, paint); return; }
    msg.className = 'form-msg';
    if (!had && k > todayKey) { msg.textContent = 'You can log a fast once the day has come.'; return; }
    if (!had && noFast(h)) { msg.textContent = 'Fasting is not allowed on the two Eids, and the days of Tashriq (11 to 13 Dhul-Hijjah) are days of eating and drinking.'; return; }
    store.update('fasts', {}, (f) => { if (had) delete f[k]; else f[k] = 1; return f; });
    msg.textContent = had ? 'Fast removed.' : 'Fast logged. May Allah accept it.'; msg.classList.add('is-ok'); paint(); $(`[data-k="${k}"]`)?.focus();
  });
  $('[data-cal-prev]').addEventListener('click', () => { start = monthStart(addDays(start, -1)); paint(); });
  $('[data-cal-next]').addEventListener('click', () => { start = addDays(monthDays(start).at(-1), 1); paint(); });
  const when = (n) => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`);
  $('[data-upcoming]').innerHTML = events.map((e) => ({ e, n: nextOccurrence(e.m, e.d) })).filter((x) => x.n).sort((a, b) => a.n.days - b.n.days).slice(0, 4).map(({ e, n }) => `<li><strong>${esc(e.title)}</strong><span>${when(n.days)}<br>${short(n.date)}</span></li>`).join('');
  const sel = $('[data-hijri-shift]'); sel.value = String(shift()); sel.addEventListener('change', () => { setShift(Number(sel.value)); setTimeout(() => location.reload(), 60); });
  const h = hijri(today); const r = $('[data-ramadan-count]');
  if (h.m === 9) r.textContent = `Today is day ${h.d} of Ramadan ${h.y}. ${h.d >= 20 ? 'These are the last ten nights.' : 'May Allah accept your fast.'}`;
  else { const n = nextOccurrence(9, 1); r.textContent = `Ramadan ${hijri(n.date).y} is expected to begin around ${long(n.date)}, in ${n.days} ${n.days === 1 ? 'day' : 'days'}.`; }
  paint();
}
