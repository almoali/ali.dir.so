import { $, $$, esc, load } from './ui.js';
import { hadithNumber } from './hadith-core.js';
import { SearchIndex } from './lib/search.js';
import './article.js';

const form = $('[data-ev-form]'); const msg = $('[data-ev-msg]'); const all = $$('[data-ev]'); const kinds = new Set(); let only = null;
let index;
const words = () => (index ??= load('evidence').then((d) => { const ix = new SearchIndex(); for (const [id, title, claim, text] of d.topics) ix.add(id, 't', [[title, 5], [claim, 2], [text, 1]]); ix.finish(); return ix; }).catch((e) => { index = null; throw e; }));

/** "2:255", or a range that contains it. */
export const holds = (ref, s, a) => { const m = /^q:(\d+):(\d+)(?:-(\d+))?$/.exec(ref); return !!m && +m[1] === s && a >= +m[2] && a <= +(m[3] ?? m[2]); };
function paint() {
  for (const el of all) el.hidden = !(!only || only.has(el.id)) || (kinds.has('q') && !/(^| )q:/.test(el.dataset.ev)) || (kinds.has('h') && !/(^| )h:/.test(el.dataset.ev)) || (kinds.has('d') && !('differ' in el.dataset));
  for (const s of $$('[data-ev-area]')) s.hidden = !$$('[data-ev]', s).some((x) => !x.hidden);
  return all.filter((x) => !x.hidden).length;
}
const topics = (n) => `${n} ${n === 1 ? 'topic' : 'topics'}`;
async function run() {
  const q = form.q.value.trim(); const clear = q ? ' <button type="button" class="link-btn" data-ev-clear>Show all topics</button>' : '';
  if (!q) { only = null; const n = paint(); msg.textContent = kinds.size ? topics(n) : ''; return; }
  const v = /^(?:quran|surah|q)?\s*(\d{1,3})\s*[:.]\s*(\d{1,3})$/i.exec(q); const d = await load('evidence'); const h = v ? null : hadithNumber(q);
  if (v || h) {
    const id = h && (d.numbers[h] ?? d.numbers[Object.keys(d.numbers).find((k) => k.replace(/[a-z]$/, '') === h)]);
    const hit = d.topics.filter((t) => t[4].some((r) => (v ? holds(r, +v[1], +v[2]) : r === id))).map((t) => t[0]); only = new Set(hit); const n = paint();
    const name = v ? `Quran ${+v[1]}:${+v[2]}` : q; const open = v ? `/surahs/${+v[1]}#v${+v[2]}` : `/hadith?q=${encodeURIComponent(q)}`; const real = !v || (+v[2] >= 1 && +v[2] <= ((await load('surahs'))[v[1] - 1]?.[3] ?? 0));
    msg.innerHTML = `${hit.length ? `${esc(name)} is used in ${topics(n)}.` : real ? `None of our topics uses ${esc(name)} yet.` : `There is no verse ${esc(name)}.`}${real ? ` <a href="${open}">Open it</a>` : ''}${clear}`; return;
  }
  const ix = await words(); only = new Set(ix.search(q, { limit: 12 }).filter((x) => x.coverage > 0.4).map((x) => x.id)); const n = paint();
  msg.innerHTML = `${n ? `${topics(n)} for “${esc(q)}”.` : `No topic matches “${esc(q)}”.`} <a href="/search?q=${encodeURIComponent(q)}">Search the whole library</a>${clear}`;
}
const go = () => run().catch(() => { msg.textContent = 'The search could not load. Check your connection and try again.'; });
form.addEventListener('submit', (e) => { e.preventDefault(); const q = form.q.value.trim(); history.replaceState(null, '', q ? `?q=${encodeURIComponent(q)}` : location.pathname); go(); });
msg.addEventListener('click', (e) => { if (e.target.closest('[data-ev-clear]')) { form.q.value = ''; history.replaceState(null, '', location.pathname); go(); form.q.focus(); } });
for (const b of $$('[data-ev-kind]')) b.addEventListener('click', () => { const k = b.dataset.evKind; if (kinds.has(k)) kinds.delete(k); else kinds.add(k); b.setAttribute('aria-pressed', String(kinds.has(k))); go(); });

// The full sources are fetched once, when the first topic is opened. Until then the references are links.
for (const el of all) el.addEventListener('toggle', async () => {
  if (!el.open || el.dataset.filled) return;
  try { const { cards } = await load('evidence'); for (const box of $$('[data-ev-cards]', el)) { box.innerHTML = box.dataset.evCards.split(' ').map((r) => cards[r]).join(''); box.previousElementSibling.hidden = true; } el.dataset.filled = '1'; } catch { /* the links stay */ }
});
const q = new URLSearchParams(location.search).get('q'); if (q) { form.q.value = q.slice(0, 120); go(); }
