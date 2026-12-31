import * as store from './store.js';
import { $, $$, esc, icon, load, toast } from './ui.js';
import './article.js';
import { count, num, t, to } from './i18n.js';
import { LENGTH, resume, state, stepOf } from './change-core.js';

const goals = await load('change'); const of = (id) => goals.find((g) => g.id === id);
const setup = $('[data-ch-setup]'); const now = $('[data-ch-now]'); const msg = $('[data-ch-msg]');
const get = () => store.get('change'); const put = (fn) => { store.update('change', {}, fn); paint(); };
const boxes = $$('[name="goal"]'); const own = $('#own');

function edit(c) { setup.hidden = false; now.hidden = true; boxes.forEach((b) => { b.checked = !!c?.goals.some((g) => g.id === b.value); }); own.value = c?.goals.find((g) => g.id === 'own')?.text ?? ''; $('[data-ch-cancel]').hidden = !c; $('[data-ch-save]').textContent = c ? t('Save my goals') : t('Begin my 30 days'); msg.textContent = ''; }
setup.addEventListener('submit', (e) => {
  e.preventDefault(); const c = get(); const old = Object.fromEntries((c?.goals ?? []).map((g) => [g.id, g])); const picked = boxes.filter((b) => b.checked).map((b) => old[b.value] ?? { id: b.value }); const text = own.value.trim(); if (text) picked.push({ id: 'own', text });
  if (!picked.length) { msg.textContent = t('Choose at least one goal.'); return; } if (picked.length > 4) { msg.textContent = t('Four goals is the most. Leave some for later.'); return; }
  store.set('change', c ? { ...c, goals: picked } : { start: store.dayKey(), goals: picked, done: {}, review: {} }); paint(); $('[data-ch-day]').scrollIntoView({ block: 'center' });
});
$('[data-ch-cancel]').addEventListener('click', paint); $('[data-ch-edit]').addEventListener('click', () => { edit(get()); setup.scrollIntoView(); });
$('[data-ch-stop]').addEventListener('click', () => { if (confirm(t('Delete this programme and your reviews from this device?'))) { store.set('change', undefined); paint(); } });
$('[data-ch-resume]').addEventListener('click', () => put((c) => resume(c, store.dayKey())));

function paint() {
  const c = get(); if (!c?.start) { edit(null); return; }
  setup.hidden = true; now.hidden = false; const key = store.dayKey(); const s = state(c, key); const done = c.done?.[key] ?? [];
  $('[data-ch-week]').textContent = t('Week {n}', { n: num(s.week) }); $('[data-ch-day]').textContent = t('Day {a} of {b}', { a: num(s.day), b: num(LENGTH) }); $('[data-ch-sub]').textContent = s.active ? t('You have taken a step on {n}.', { n: count(s.active, 'day') }) : t('Begin with one thing. That is enough.');
  $('[data-ch-dots]').innerHTML = Array.from({ length: LENGTH }, (_, i) => { const k = new Date(Date.parse(`${c.start}T00:00Z`) + i * 864e5).toISOString().slice(0, 10); return `<i class="${c.done?.[k]?.length ? 'is-done' : ''}${i + 1 === s.day ? ' is-now' : ''}"></i>`; }).join(''); $('[data-ch-dots]').setAttribute('aria-label', t('{a} of {b} days with a step taken', { a: num(s.active), b: num(LENGTH) }));
  $('[data-ch-back]').hidden = s.away < 3 || !s.last || s.over;
  $('[data-ch-tasks]').innerHTML = c.goals.map((g) => { const x = of(g.id); const i = x ? stepOf(x, s.week, g.level) : 0; const on = done.includes(g.id); return `<li><button type="button" class="int-do" data-do="${g.id}" aria-pressed="${on}" aria-label="${esc(t('Done today: {x}', { x: x ? t(x.steps[i]) : g.text }))}">${icon('check')}</button><div><strong>${esc(x ? t(x.steps[i]) : g.text)}</strong><span>${esc(x ? t(x.title) : t('My own goal'))}${x?.link ? ` · <a href="${to(x.link[0])}">${esc(t(x.link[1]))}</a>` : ''}</span>${x ? `<p class="ch-level"><button type="button" class="text-link" data-level="${g.id}" data-by="-1"${i === 0 ? ' disabled' : ''}>${esc(t('Make it lighter'))}</button><button type="button" class="text-link" data-level="${g.id}" data-by="1"${i === 3 ? ' disabled' : ''}>${esc(t('Do a little more'))}</button></p>` : ''}</div></li>`; }).join('');
  const w = s.reviewDue ?? s.week; const r = c.review?.[w]; $('[data-ch-review-h]').textContent = t('Review of week {n}', { n: num(w) }); $('[data-ch-review-note]').textContent = s.reviewDue ? t('A good moment to look back. Write as much or as little as you like. It stays private.') : t('Open at the end of the week, or whenever it helps.');
  $$('[data-rv]').forEach((x) => { if (document.activeElement !== x) x.value = r?.[x.dataset.rv] ?? ''; });
  const past = Object.entries(c.review ?? {}).filter(([k]) => Number(k) !== w); $('[data-ch-past]').hidden = !past.length; $('[data-ch-past-list]').innerHTML = past.map(([k, v]) => `<h3>${esc(t('Week {n}', { n: num(k) }))}</h3>${v.filter(Boolean).map((x) => `<p>${esc(x)}</p>`).join('')}`).join('');
  $('[data-ch-end]').hidden = !(s.over || (s.day === LENGTH && done.length)); $('[data-ch-keep]').innerHTML = c.goals.map((g) => { const x = of(g.id); const text = x ? t(x.steps[stepOf(x, 4, g.level)]) : g.text; return `<li><label class="check"><input type="checkbox" value="${esc(text)}" checked><span>${esc(text)}</span></label></li>`; }).join('');
}
$('[data-ch-tasks]').addEventListener('click', (e) => {
  const d = e.target.closest('[data-do]'); const l = e.target.closest('[data-level]'); const key = store.dayKey();
  if (d) { const id = d.dataset.do; put((c) => { const x = new Set(c.done?.[key] ?? []); if (x.has(id)) x.delete(id); else x.add(id); const done = { ...c.done, [key]: [...x] }; if (!x.size) delete done[key]; return { ...c, done }; }); $(`[data-do="${id}"]`).focus(); }
  if (l) { const id = l.dataset.level; put((c) => ({ ...c, goals: c.goals.map((g) => (g.id === id ? { ...g, level: Math.max(-3, Math.min(3, (g.level ?? 0) + Number(l.dataset.by))) } : g)) })); $(`[data-do="${id}"]`).focus(); }
});
$('[data-ch-review]').addEventListener('submit', (e) => { e.preventDefault(); const c = get(); const s = state(c, store.dayKey()); const w = s.reviewDue ?? s.week; const v = $$('[data-rv]').map((x) => x.value.trim().slice(0, 400)); document.activeElement?.blur(); put((x) => ({ ...x, review: { ...x.review, [w]: v } })); $('[data-rv-msg]').textContent = t('Saved. You can change your goals below if you need to.'); });
$('[data-ch-finish]').addEventListener('click', () => {
  const keep = $$('[data-ch-keep] input:checked').map((x) => x.value); store.update('intentions', [], (l) => [...l, ...keep.filter((k) => !l.some((i) => i.text === k)).map((text) => ({ id: crypto.randomUUID().slice(0, 8), text: text.slice(0, 80), done: {} }))].slice(0, 8));
  store.set('change', undefined); toast(t('Saved to your intentions')); location.href = to('/journey');
});
store.onChange(paint); paint();
