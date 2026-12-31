// The counter. It is saved as you go, so a closed page or a locked phone loses nothing.
import * as store from './store.js';
import { $, $$, esc } from './ui.js';
import { lang, num, t } from './i18n.js';
import { addDays, short } from './hijri.js';

const phrases = JSON.parse($('[data-phrases]').textContent); const root = $('[data-tasbih]'); const KEEP = 60;
const s = { id: 'subhan', n: 0, target: null, own: '', buzz: true, keep: false, log: {}, ...store.get('tasbih', {}) }; if (s.id !== 'own' && !phrases.some((p) => p.id === s.id)) s.id = 'subhan';
const phrase = () => phrases.find((p) => p.id === s.id); const target = () => s.target ?? phrase()?.n ?? 0;
let late; const save = () => { clearTimeout(late); late = null; store.set('tasbih', { ...s, log: s.keep ? Object.fromEntries(Object.entries(s.log).sort().slice(-KEEP)) : undefined }); };
const soon = () => { late ??= setTimeout(save, 700); }; // a tap must feel instant, whatever the size of the store
addEventListener('pagehide', () => { if (late) save(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && late) save(); });

const bead = $('[data-bead]'); const say = $('[data-bead-say]');
function number() { $('[data-bead-n]').textContent = num(s.n); const m = target(); $('[data-bead-of]').textContent = m ? t('of {n}', { n: num(m) }) : ''; bead.classList.toggle('is-done', m > 0 && s.n >= m); bead.style.setProperty('--part', m ? Math.min(1, s.n / m) : 0); $('[data-back]').disabled = s.n < 1; }
function paint() {
  const p = phrase(); $(`[name="phrase"][value="${s.id}"]`).checked = true; $('[data-own]').hidden = s.id !== 'own'; $('#own-words').value = s.own;
  $('[data-bead-ar]').textContent = p ? p.ar : s.own; $('[data-bead-ar]').hidden = !p && !s.own; $('[data-bead-means]').textContent = p && lang !== 'ar' ? p.en : '';
  const m = target(); const listed = ['0', '33', '34', '100'].includes(String(m)); $('[data-target]').value = listed ? String(m) : 'own'; $('[data-target-own]').hidden = listed; if (!listed) $('#bead-own').value = m; $('[data-buzz]').checked = s.buzz; $('[data-keep]').checked = s.keep; number(); totals();
}
function totals() {
  const box = $('[data-totals]'); if (!s.keep) { box.innerHTML = ''; return; } const days = Array.from({ length: 7 }, (_, i) => addDays(new Date(), -i)).map((d) => [d, s.log[store.dayKey(d)] ?? 0]).filter(([, n]) => n);
  box.innerHTML = days.length ? `<ul class="plain-list">${days.map(([d, n]) => `<li><span>${esc(short(d))}</span><b>${num(n)}</b></li>`).join('')}</ul><button type="button" class="text-link" data-forget>${t('Delete the totals')}</button>` : `<p class="help">${t('Nothing counted yet.')}</p>`;
}
const count = (by) => { if (s.keep) { const k = store.dayKey(); s.log[k] = Math.max(0, (s.log[k] ?? 0) + by); if (!s.log[k]) delete s.log[k]; } };
bead.addEventListener('click', () => {
  const m = target(); s.n = m && s.n >= m ? 1 : s.n + 1; count(1); number(); soon();
  if (m && s.n === m) { say.textContent = t('Finished: {n}', { n: num(m) }); if (s.buzz) navigator.vibrate?.(70); save(); totals(); } else if (s.n % 10 === 0) say.textContent = num(s.n);
});
$('[data-back]').addEventListener('click', () => { if (s.n > 0) { s.n--; count(-1); number(); save(); totals(); } });
$('[data-zero]').addEventListener('click', () => { s.n = 0; number(); save(); bead.focus(); });
$$('[name="phrase"]').forEach((r) => r.addEventListener('change', () => { s.id = r.value; s.n = 0; s.target = null; paint(); save(); if (s.id === 'own' && !s.own) $('#own-words').focus(); }));
$('#own-words').addEventListener('input', (e) => { s.own = e.target.value.slice(0, 80); $('[data-bead-ar]').textContent = s.own; $('[data-bead-ar]').hidden = !s.own; soon(); });
$('[data-target]').addEventListener('change', (e) => { if (e.target.value === 'own') { s.target = Number($('#bead-own').value) || 10; } else s.target = Number(e.target.value); if (target() && s.n > target()) s.n = 0; paint(); save(); if (e.target.value === 'own') { $('[data-target-own]').hidden = false; $('[data-target]').value = 'own'; $('#bead-own').value = s.target; $('#bead-own').focus(); } });
$('#bead-own').addEventListener('change', (e) => { s.target = Math.min(10000, Math.max(1, Math.round(Number(e.target.value)) || 1)); e.target.value = s.target; if (s.n > s.target) s.n = 0; number(); save(); });
$('[data-buzz]').addEventListener('change', (e) => { s.buzz = e.target.checked; save(); });
$('[data-keep]').addEventListener('change', (e) => { s.keep = e.target.checked; if (!s.keep) s.log = {}; save(); totals(); });
root.addEventListener('click', (e) => { if (e.target.closest('[data-forget]')) { s.log = {}; save(); totals(); $('[data-keep]').focus(); } });
paint();
