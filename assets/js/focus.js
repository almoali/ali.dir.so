// A quiet screen for a few minutes, and a question afterwards for those who want it. Nothing is locked, nothing is checked.
import * as store from './store.js';
import { $, $$, esc, icon } from './ui.js';
import { t } from './i18n.js';
import { gate, isOn } from './remote.js';
import { current, NAMES, next, placeDate, PRAYERS, remaining, settings } from './prayer-core.js';
import { addDays, short } from './hijri.js';

const RUN = 'ads.focus'; const prefs = () => ({ minutes: 10, ask: true, ...store.get('focus', {}) }); const set = (o) => store.set('focus', { ...store.get('focus', {}), ...o });
const SAID = { prayed: t('I have prayed'), soon: t('I will pray shortly'), later: t('I need to make this up') };
/** The prayer this is about, and the day it belongs to: after midnight, Isha is still that of the evening before. */
function which() { const place = settings(); const asked = new URLSearchParams(location.search).get('p'); if (!place) return PRAYERS.includes(asked) ? { p: asked, day: store.dayKey() } : null; const c = current(place); const p = PRAYERS.includes(asked) ? asked : c?.key; if (!p) return null; const n = next(place); const before = n.key === 'fajr' && !n.tomorrow && p === 'isha'; return { p, day: store.dayKey(before ? addDays(placeDate(place), -1) : placeDate(place)), left: p === c?.key ? c.to - new Date() : null }; }
const running = () => { try { return JSON.parse(sessionStorage.getItem(RUN)); } catch { return null; } }; const keepRun = (v) => { try { if (v) sessionStorage.setItem(RUN, JSON.stringify(v)); else sessionStorage.removeItem(RUN); } catch { /* only for this view then */ } };
let run = running(); let tick; const hush = $('[data-hush]');
function head() { const w = which(); $('[data-focus-title]').textContent = w ? t('Focus for {prayer}', { prayer: NAMES[w.p] }) : t('Ready when you are'); $('[data-focus-now]').textContent = w?.left > 0 ? t('{time} left of its time.', { time: remaining(w.left) }) : ''; }
function show() { $('[data-hush-title]').textContent = run.p ? t('Time for {prayer}', { prayer: NAMES[run.p] }) : t('A quiet moment'); if (!hush.open) hush.showModal(); down(); clearInterval(tick); tick = setInterval(down, 1000); }
function down() { const left = run.end - Date.now(); if (left <= 0) { finish(); return; } $('[data-hush-left]').textContent = remaining(left); }
function finish() { clearInterval(tick); const was = run; run = null; keepRun(null); if (hush.open) hush.close(); if (prefs().ask) { ask(was); } else $('[data-start]').focus(); }
let about = null; function ask(w) { about = w; $('[data-check]').hidden = false; msg(''); $('#typed').value = ''; $('#fc-h').focus(); $('[data-check]').scrollIntoView({ block: 'center' }); }
const msg = (x, bad) => { const p = $('[data-check-msg]'); p.innerHTML = x; p.className = `form-msg${x ? (bad ? ' is-bad' : ' is-ok') : ''}`; };
$('[data-start]').addEventListener('click', () => { const w = which(); run = { end: Date.now() + prefs().minutes * 6e4, ...(w ? { p: w.p, day: w.day } : {}) }; keepRun(run); $('[data-check]').hidden = true; show(); });
$('[data-stop]').addEventListener('click', finish); hush.addEventListener('cancel', (e) => { e.preventDefault(); finish(); });

/** Keeps what was said, and marks the prayer in the tracker only when the person says that they prayed. */
function keep(id, v) { const [day, p] = id.split('/'); const was = store.get('focus', {}).said?.[id]; set({ said: Object.fromEntries(Object.entries({ ...store.get('focus', {}).said, [id]: v }).filter(([, x]) => x).sort().slice(-20)) }); if (v === 'prayed' || was === 'prayed') store.update('prayers', {}, (o) => { o[day] = { ...o[day], [p]: v === 'prayed' }; return o; }); }
function said(v) {
  const id = about?.p ? `${about.day}/${about.p}` : null; $('[data-check]').hidden = v === 'skip'; if (v === 'skip') { about = null; $('[data-start]').focus(); return; } if (id) keep(id, v);
  if (v === 'later' && about?.p && isOn('missed_prayers')) msg(`${esc(t('Kept.'))} <button type="button" class="text-link" data-plan-it="${about.p}">${esc(t('Add one to my missed prayers'))}</button>`); else msg(esc(id ? t('Kept, for you only. You can change it below.') : t('Thank you. Nothing was kept, because no place is set.'))); list();
}
/** The person's own words, when they clearly mean one of the four answers. */
export function meant(text) { const s = text.toLowerCase().replace(/[’']/g, "'").replace(/[\u064B-\u0652]/g, ''); if (/make (it|this|that) up|missed|قضاء|أقضي|اقضي|فاتتني/.test(s)) return 'later'; if (/shortly|soon|will pray|going to pray|سأصلي|ساصلي|قريبا|بعد قليل/.test(s)) return 'soon'; if (/\b(not|no|never|haven't|didn't|hasn't)\b|لم |ما صليت/.test(s)) return /not now|^no\b|no thanks/.test(s) ? 'skip' : null; if (/prayed|done|صليت/.test(s)) return 'prayed'; if (/skip|later|تخط|ليس الآن|ليس الان/.test(s)) return 'skip'; return null; }
$('[data-answers]').addEventListener('click', (e) => { const b = e.target.closest('[data-say]'); if (b) said(b.dataset.say); });
$('[data-typed]').addEventListener('submit', (e) => { e.preventDefault(); const x = $('#typed').value.trim(); if (!x) return; const v = meant(x); if (v) said(v); else msg(esc(t('That was not clear to this page. Please choose one of the four buttons.')), true); });
$('[data-check]').addEventListener('click', (e) => { const b = e.target.closest('[data-plan-it]'); if (!b) return; const p = b.dataset.planIt; store.update('qada', {}, (q) => { const o = q.owed?.[p] ?? { min: 0, max: 0 }; q.owed = { ...q.owed, [p]: { min: o.min + 1, max: o.max + 1 } }; return q; }); msg(esc(t('Added. You find it under Missed prayers.'))); });
function list() {
  const all = Object.entries(store.get('focus', {}).said ?? {}).sort().reverse(); $('[data-said-box]').hidden = !all.length;
  $('[data-said]').innerHTML = all.map(([id, v]) => { const [day, p] = id.split('/'); const [y, m, d] = day.split('-').map(Number); const name = `${NAMES[p]}, ${short(new Date(y, m - 1, d, 12))}`; return `<li><strong>${esc(name)}</strong><select data-change-said="${id}" aria-label="${esc(name)}">${Object.entries(SAID).map(([k, l]) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select><button type="button" class="icon-btn" data-del-said="${id}" aria-label="${esc(t('Delete: {what}', { what: name }))}">${icon('trash')}</button></li>`; }).join('');
}
$('[data-said]').addEventListener('change', (e) => { if (e.target.dataset.changeSaid) keep(e.target.dataset.changeSaid, e.target.value); }); $('[data-said]').addEventListener('click', (e) => { const b = e.target.closest('[data-del-said]'); if (b) { keep(b.dataset.delSaid, undefined); list(); $('[data-start]').focus(); } });
$$('[name="minutes"]').forEach((r) => r.addEventListener('change', () => set({ minutes: Number(r.value) }))); $('[data-ask]').addEventListener('change', (e) => set({ ask: e.target.checked })); $('[data-plain]').addEventListener('change', (e) => set({ plain: e.target.checked }));
if (await gate('focus', $('[data-gate]'))) { const p = prefs(); const r = $(`[name="minutes"][value="${p.minutes}"]`); if (r) r.checked = true; $('[data-ask]').checked = p.ask; $('[data-plain]').checked = !!p.plain; head(); setInterval(head, 30_000); list(); if (run) show(); }
