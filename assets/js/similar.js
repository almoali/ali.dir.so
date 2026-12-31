// Five questions a day on verses that begin alike. The text comes from the same checked file as the Quran reader.
import * as store from './store.js';
import { $, $$, api, esc, icon, load } from './ui.js';
import { lang, num, surahName, t, to } from './i18n.js';
import { gate } from './remote.js';
import { app } from './native.js';
import { session as account } from './sync.js';
import { answered, session } from './tools-core.js';

const run = $('[data-run]'); let set; let names; let round = []; let at = 0; let right = 0; const today = store.dayKey();
const where = (ref) => { const [s, a] = ref.split(':').map(Number); return `${surahName(s, names[s - 1][0])} ${num(s)}:${num(a)}`; }; const link = (ref) => to(`/surahs/${ref.split(':')[0]}#v${ref.split(':')[1]}`);
/** The words that belong to one verse and not to the other are marked. A verse shown from its middle begins with dots. */
const verse = (x) => `<p class="quran alike-ar" lang="ar" dir="rtl">${x.cut ? '… ' : ''}${x.text.split(' ').map((w, i) => (x.marks.includes(i) ? `<mark>${esc(w)}</mark>` : esc(w))).join(' ')}</p>`;
const both = (p) => ['a', 'b'].map((k) => `<div class="alike-side"><p class="alike-ref"><a href="${link(p[k].ref)}">${esc(where(p[k].ref))}</a></p>${verse(p[k])}</div>`).join('');
const record = () => store.get('alike', {}); const kept = (id) => !!record()[id]?.k;
const keep = (id) => { store.update('alike', {}, (o) => { o[id] = { ...o[id], k: o[id]?.k ? undefined : 1 }; return o; }); saved(); };
const keepButton = (id) => `<button type="button" class="btn btn-quiet" data-keep-pair="${esc(id)}" aria-pressed="${kept(id)}">${icon('bookmark')}<span>${esc(kept(id) ? t('Kept for later') : t('Keep this pair'))}</span></button>`;

function question() {
  const q = round[at]; const x = q.pair[q.side];
  run.innerHTML = `<p class="alike-step">${esc(t('Question {a} of {b}', { a: num(at + 1), b: num(round.length) }))}</p><h2 tabindex="-1">${esc(t('How does {verse} go on?', { verse: where(x.ref) }))}</h2><p class="quran alike-ar" lang="ar" dir="rtl">${x.cut ? '… ' : ''}${esc(x.start)} …</p>
    <div class="alike-options" role="group" aria-label="${esc(t('Choose the ending'))}">${q.options.map((k) => `<button type="button" class="alike-option quran" lang="ar" dir="rtl" data-pick="${k}">${esc(q.pair[k].next)}${q.pair[k].more ? ' …' : ''}</button>`).join('')}</div>`;
  if (at || right) $('h2', run).focus({ preventScroll: true });
}
function answer(k) {
  const q = round[at]; const ok = k === q.side; if (ok) right++; store.update('alike', {}, (o) => { o[q.pair.id] = answered(o[q.pair.id], ok, today); return o; }); saved();
  run.innerHTML = `<p class="alike-step">${esc(t('Question {a} of {b}', { a: num(at + 1), b: num(round.length) }))}</p><h2 tabindex="-1" class="${ok ? 'is-right' : 'is-other'}">${icon(ok ? 'check' : 'info')}${esc(ok ? t('That is right') : t('That ending belongs to {verse}', { verse: where(q.pair[k].ref) }))}</h2>${both(q.pair)}<p class="help">${esc(t('The words that differ are marked.'))}</p><div class="btn-row"><button type="button" class="btn btn-primary" data-go-on>${esc(at + 1 < round.length ? t('Next question') : t('Finish'))}</button>${keepButton(q.pair.id)}</div>`; $('h2', run).focus({ preventScroll: true });
}
function done() { run.innerHTML = `<h2 tabindex="-1">${esc(t('That is all for today'))}</h2><p>${esc(t('{a} of {b} the first time. What you missed comes back another day.', { a: num(right), b: num(round.length) }))}</p><div class="btn-row"><button type="button" class="btn btn-quiet" data-more-round>${icon('refresh')}${esc(t('Five more'))}</button></div>`; $('h2', run).focus({ preventScroll: true }); }
let extra = 0; const begin = () => { round = session(set.pairs, record(), today, 5, extra); at = 0; right = 0; question(); };
run.addEventListener('click', (e) => { const p = e.target.closest('[data-pick]'); if (p) answer(p.dataset.pick); else if (e.target.closest('[data-go-on]')) { at++; if (at < round.length) question(); else done(); } else if (e.target.closest('[data-more-round]')) { extra++; begin(); } });
document.addEventListener('click', (e) => { const k = e.target.closest('[data-keep-pair]'); if (!k) return; keep(k.dataset.keepPair); for (const b of $$(`[data-keep-pair="${CSS.escape(k.dataset.keepPair)}"]`)) { b.setAttribute('aria-pressed', String(kept(k.dataset.keepPair))); $('span', b).textContent = kept(k.dataset.keepPair) ? t('Kept for later') : t('Keep this pair'); } });
function saved() {
  const open = new Set($$('details[open]', $('[data-saved]')).map((d) => d.dataset.id)); const list = Object.entries(record()).filter(([, r]) => r?.k || r?.m).map(([id]) => set.pairs.find((p) => p.id === id)).filter(Boolean);
  $('[data-saved-none]').hidden = list.length > 0; $('[data-saved]').innerHTML = list.map((p) => `<li><details class="fold" data-id="${esc(p.id)}"${open.has(p.id) ? ' open' : ''}><summary>${esc(where(p.a.ref))} · ${esc(where(p.b.ref))}</summary><div>${both(p)}${keepButton(p.id)}</div></details></li>`).join('');
}
/** Everyone has the first pairs. With A.D.S Plus the server sends all of them. */
async function pairs() {
  const first = await load('similar'); const token = account()?.token; if (!token) return first;
  try { return await api('/account/similar-verses', { token, timeout: 15_000 }); } catch { return first; }
}
if (await gate('similar_verses', $('[data-gate]'))) {
  try {
    [set, names] = await Promise.all([pairs(), load('surahs')]); const n = set.pairs.length;
    $('[data-about]').textContent = `${t('You have {n} of the {all} pairs we found.', { n: num(n), all: num(set.all) })} ${t('Text: {source}. List number {v}.', { source: lang === 'ar' ? 'تنزيل، الرسم العثماني' : set.source, v: num(set.version) })} ${set.review ? t('Read by {name}, {what}, on {date}.', set.review) : t('A Quran teacher has not reviewed the list yet.')}`;
    if (n < set.all) $('[data-more]').innerHTML = `${esc(app ? t('All {all} pairs are part of A.D.S Plus, which cannot be bought in the app.', { all: num(set.all) }) : t('All {all} pairs are part of A.D.S Plus.', { all: num(set.all) }))} <a href="${to('/plans')}">${esc(t('See the plans'))}</a>`; begin(); saved();
  } catch { run.innerHTML = `<p class="empty">${esc(t('The verses could not be loaded. Check your connection.'))}</p>`; }
}
