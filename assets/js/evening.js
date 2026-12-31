// Three questions before sleep. What is written here is never sent unless the person chose that in the account settings.
import * as store from './store.js';
import { $, $$, esc, icon } from './ui.js';
import { count, t } from './i18n.js';
import { gate } from './remote.js';
import { saveCalendar } from './ics.js';
import { long } from './hijri.js';
import { night } from './tools-core.js';
import { clock, placeDate, settings, timesFor } from './prayer-core.js';

const isDay = (k) => /^\d{4}/.test(k); const form = $('[data-night]'); let day = night(); const all = () => store.get('evening', {});
const date = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const say = (x) => { $('[data-night-msg]').textContent = x; $('[data-night-msg]').className = `form-msg${x ? ' is-ok' : ''}`; };
const WORD = { prayed: { yes: t('Prayed'), some: t('Prayed some of them'), unsure: t('Not sure about the prayers') }, quran: { yes: t('Read Quran'), no: t('No Quran that day') } };
function fill() {
  const v = all()[day] ?? {}; for (const k of ['prayed', 'quran']) $(`[name="${k}"][value="${v[k] ?? ''}"]`, form).checked = true; $('#thanks').value = v.thanks ?? ''; $('[data-night-title]').textContent = day === night() ? t('Tonight') : long(date(day));
  const pages = store.get('plan', {})?.log?.[day]; $('[data-quran-hint]').textContent = pages ? t('Your Quran plan has {pages} for this day.', { pages: count(pages, 'page') }) : '';
}
function list() {
  const days = Object.keys(all()).filter(isDay).sort().reverse(); $('[data-nights-none]').hidden = days.length > 0; $('[data-nights-clear]').hidden = !days.length;
  $('[data-nights]').innerHTML = days.map((k) => { const v = all()[k]; const said = [WORD.prayed[v.prayed], WORD.quran[v.quran]].filter(Boolean).join(' · '); return `<li><div><strong>${esc(long(date(k)))}</strong>${said ? `<p>${esc(said)}</p>` : ''}${v.thanks ? `<p class="night-thanks" dir="auto">${esc(v.thanks)}</p>` : ''}</div><div class="row-tools"><button type="button" class="icon-btn" data-edit="${k}" aria-label="${esc(t('Change: {what}', { what: long(date(k)) }))}">${icon('edit')}</button><button type="button" class="icon-btn" data-del="${k}" aria-label="${esc(t('Delete: {what}', { what: long(date(k)) }))}">${icon('trash')}</button></div></li>`; }).join('');
}
function after() { const box = $('[data-night-next]'); box.hidden = false; const place = settings(); $('[data-fajr]').textContent = ''; if (place) { const p = placeDate(place); let at = timesFor(place, p).fajr; if (at < new Date()) at = timesFor(place, new Date(p.getFullYear(), p.getMonth(), p.getDate() + 1, 12)).fajr; if (!Number.isNaN(+at)) $('[data-fajr]').textContent = t('Fajr is at {time}.', { time: clock(at, place) }); } }
form.addEventListener('submit', (e) => {
  e.preventDefault(); const v = Object.fromEntries([['prayed', $('[name="prayed"]:checked', form)?.value], ['quran', $('[name="quran"]:checked', form)?.value], ['thanks', $('#thanks').value.trim().slice(0, 500)]].filter(([, x]) => x));
  store.update('evening', {}, (o) => { if (Object.keys(v).length) o[day] = v; else delete o[day]; return o; }); say(Object.keys(v).length ? t('Kept on this device.') : t('Nothing to keep. That is fine.')); day = night(); list(); after();
});
$('[data-skip]').addEventListener('click', () => { day = night(); fill(); say(t('That is fine. Sleep well.')); after(); });
$('[data-nights]').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.edit) { day = b.dataset.edit; fill(); say(''); form.scrollIntoView({ block: 'start' }); $('input:checked', form).focus({ preventScroll: true }); } else { store.update('evening', {}, (o) => { delete o[b.dataset.del]; return o; }); if (day === b.dataset.del) fill(); list(); $('#nl-h').tabIndex = -1; $('#nl-h').focus(); } });
$('[data-nights-clear]').addEventListener('click', () => { if (!confirm(t('Delete all your evening answers? This cannot be undone.'))) return; store.update('evening', {}, (o) => (o.set ? { set: o.set } : {})); day = night(); fill(); list(); say(t('Deleted.')); });

const prefs = () => all().set ?? {}; const setPref = (o) => store.update('evening', {}, (x) => ({ ...x, set: { ...x.set, ...o } }));
/** A dark, dimmer page between eight in the evening and four in the morning, for this visit only. */
function dim() { const h = new Date().getHours(); const on = !!prefs().dim && (h >= 20 || h < 4); document.documentElement.classList.toggle('is-dim', on); if (on) document.documentElement.dataset.theme = 'dark'; }
$('[data-dim]').addEventListener('change', (e) => { setPref({ dim: e.target.checked }); dim(); });
$('#night-at').addEventListener('change', (e) => { if (e.target.value) setPref({ at: e.target.value }); });
$('[data-night-ics]').addEventListener('click', () => { const at = $('#night-at').value || '22:00'; setPref({ at }); saveCalendar(t('Evening check'), 'evening-check.ics', [{ id: 'evening-check', daily: at, title: t('Evening check'), note: `${location.origin}${location.pathname}` }]); });
if (await gate('evening_check', $('[data-gate]'))) { $('[data-dim]').checked = !!prefs().dim; $('#night-at').value = prefs().at ?? '22:00'; dim(); fill(); list(); store.onChange(list); }
