import * as store from './store.js';
import { $, $$, esc, icon, toast } from './ui.js';
import { fastedIn } from './fasts.js';
import { hijri } from './hijri.js';
import { locale, num, t } from './i18n.js';
import { statusOf } from './plan-core.js';

const map = () => store.get('map', {});
const daysAgo = (key) => (Date.now() - new Date(`${key}T12:00`)) / 864e5;
/** What the site already knows. Only what is there is shown: nothing is counted as missing. */
function facts(id) {
  const out = []; const size = (k) => Object.keys(store.get(k, {})).length;
  if (id === 'worship') {
    const n = Object.entries(store.get('prayers', {})).filter(([k]) => daysAgo(k) < 30).reduce((s, [, v]) => s + Object.values(v).filter(Boolean).length, 0); if (n) out.push(t('Prayers logged in the last 30 days: {n}', { n: num(n) }));
    const y = hijri(new Date())?.y; const f = fastedIn((h) => h?.y === y).length; if (f) out.push(t('Fasts logged this Hijri year: {n}', { n: num(f) }));
  }
  if (id === 'quran') {
    const plan = store.get('plan'); if (plan) { const s = statusOf(plan, store.dayKey()); out.push(t('{p} of {q} pages read', { p: num(s.read), q: num(s.total) })); }
    const k = store.get('khatm', []).length; if (k) out.push(t('Times I finished the Quran here: {n}', { n: num(k) })); const h = store.get('hifz', {}).items?.length; if (h) out.push(t('Passages I am memorising: {n}', { n: num(h) }));
  }
  if (id === 'knowledge') { const a = size('learn'); const b = size('found'); if (a) out.push(t('Introduction: {a} of {b} days', { a: num(a), b: num(30) })); if (b) out.push(t('Foundations: {a} of {b} lessons', { a: num(b), b: num(20) })); }
  if (id === 'character' && store.get('change')?.start) out.push(t('My 30 days are in progress'));
  return out;
}
function paint() {
  const areas = map().areas ?? {};
  for (const el of $$('[data-lm]')) {
    const id = el.dataset.lm; const a = areas[id]; const f = facts(id); const list = $('[data-lm-facts]', el); list.hidden = !f.length; list.innerHTML = f.map((x) => `<li>${esc(x)}</li>`).join('');
    const has = !!(a?.aim || a?.step); const editing = el.dataset.editing === '1'; $('[data-lm-view]', el).hidden = !has || editing; const form = $('form', el); form.hidden = !editing; $('[data-lm-empty]', el).hidden = has || editing;
    $('[data-lm-aim]', el).textContent = a?.aim ?? ''; $('[data-lm-aim]', el).hidden = !a?.aim; $('[data-lm-step-row]', el).hidden = !a?.step; $('[data-lm-step]', el).textContent = a?.step ?? '';
    $('[data-lm-do]', el).setAttribute('aria-label', t('Finished: {x}', { x: a?.step ?? '' })); $('[data-lm-old]', el).hidden = !(has && a.at && daysAgo(a.at) > 90);
    if (!editing) { form.aim.value = a?.aim ?? ''; form.step.value = a?.step ?? ''; }
  }
  line();
}
/** Steps finished here, together with what was finished elsewhere on the site. */
function line() {
  const last = (o) => Object.values(o).filter((x) => typeof x === 'string').sort().at(-1); const learn = store.get('learn', {}); const found = store.get('found', {});
  const list = [...(map().done ?? []).map((x) => ({ at: x.at, text: x.text, id: x.id })), ...store.get('khatm', []).filter((k) => k.end).map((k) => ({ at: k.end, text: t('Finished reading the Quran') }))];
  if (Object.keys(learn).length >= 30) list.push({ at: last(learn), text: t('Finished the 30-day introduction') }); if (Object.keys(found).length >= 20) list.push({ at: last(found), text: t('Finished the Foundations lessons') });
  const rows = list.filter((x) => /^\d{4}-\d\d-\d\d/.test(x.at ?? '')).sort((a, b) => (a.at < b.at ? 1 : -1));
  $('[data-lm-none]').hidden = !!rows.length;
  $('[data-lm-line]').innerHTML = rows.map((x) => `<li><time datetime="${esc(x.at.slice(0, 10))}">${esc(new Date(`${x.at.slice(0, 10)}T12:00`).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }))}</time><span>${esc(x.text)}</span>${x.id ? `<button type="button" class="icon-btn" data-lm-del="${esc(x.id)}" aria-label="${esc(t('Remove: {x}', { x: x.text }))}">${icon('close')}</button>` : ''}</li>`).join('');
}
const change = (id, fn) => store.update('map', {}, (m) => { m.areas = { ...m.areas, [id]: { ...fn(m.areas?.[id] ?? {}), at: store.dayKey(), t: Date.now() } }; return m; });
const focusEdit = (el) => $$('[data-lm-edit]', el).find((b) => b.offsetParent)?.focus();
const box = $('[data-lifemap]');
box.addEventListener('submit', (e) => { e.preventDefault(); const el = e.target.closest('[data-lm]'); const aim = e.target.aim.value.trim().slice(0, 200); const step = e.target.step.value.trim().slice(0, 120); change(el.dataset.lm, () => ({ aim, step })); el.dataset.editing = ''; paint(); toast(t('Saved')); focusEdit(el); });
box.addEventListener('click', (e) => {
  const el = e.target.closest('[data-lm]');
  if (e.target.closest('[data-lm-edit]')) { el.dataset.editing = '1'; paint(); $('form', el).aim.focus(); }
  if (e.target.closest('[data-lm-cancel]')) { el.dataset.editing = ''; paint(); focusEdit(el); }
  if (e.target.closest('[data-lm-do]')) {
    const id = el.dataset.lm; const text = map().areas?.[id]?.step; if (!text) return;
    store.update('map', {}, (m) => { m.done = [...(m.done ?? []), { id: crypto.randomUUID().slice(0, 8), area: id, text, at: store.dayKey() }].slice(-300); return m; }); change(id, (a) => ({ ...a, step: '' })); el.dataset.editing = '1'; paint(); $('form', el).step.focus(); toast(t('Kept in your record. What is next?'));
  }
  const del = e.target.closest('[data-lm-del]'); if (del) { store.update('map', {}, (m) => ({ ...m, done: m.done.filter((x) => x.id !== del.dataset.lmDel), gone: [...(m.gone ?? []), del.dataset.lmDel].slice(-300) })); paint(); }
});
store.onChange(() => { if (!$$('[data-lm]').some((x) => x.contains(document.activeElement) && document.activeElement.matches('input, textarea'))) paint(); });
paint();
