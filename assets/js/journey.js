import * as store from './store.js';
import { $, api, esc, icon, load, status, toast } from './ui.js';
import { NAMES, PRAYERS } from './prayer-core.js';
import { addDays, hijri } from './hijri.js';

const week = () => Array.from({ length: 7 }, (_, i) => addDays(new Date(), i - 6));
const meter = (el, pct) => $('.meter i', el)?.style.setProperty('--w', `${pct}%`);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

async function paint() {
  const days = week(); const log = store.get('prayers', {});
  $('[data-ptable]').innerHTML = `<thead><tr><td></td>${days.map((d, i) => `<th scope="col"${i === 6 ? ' class="is-today"' : ''}>${i === 6 ? 'Today' : d.toLocaleDateString('en-GB', { weekday: 'short' })}</th>`).join('')}</tr></thead><tbody>${PRAYERS.map((p) => `<tr><th scope="row">${NAMES[p]}</th>${days.map((d) => { const k = store.dayKey(d); const on = !!log[k]?.[p]; return `<td><button type="button" data-k="${k}" data-p="${p}" aria-pressed="${on}" aria-label="${NAMES[p]}, ${d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}">${icon('star')}</button></td>`; }).join('')}</tr>`).join('')}</tbody>`;

  const learn = Object.keys(store.get('learn', {})).length; const titles = await load('learn').catch(() => []);
  const nextDay = titles.findIndex((_, i) => !store.get('learn', {})[i + 1]) + 1;
  const l = $('[data-j-learn]'); l.innerHTML = `<p class="stat"><b>${learn} / 30</b>days done</p><div class="meter"><i></i></div><a class="text-link" href="/learn${nextDay ? `#day-${nextDay}` : ''}">${!learn ? 'Begin day 1' : nextDay ? `Day ${nextDay}: ${esc(titles[nextDay - 1])}` : 'Look back over it'}${icon('right')}</a>`; meter(l, (learn / 30) * 100);

  const r = store.get('reading', {}); const marks = store.get('bookmarks', []).length; const surahs = Object.keys(r.read ?? {}).length;
  $('[data-j-quran]').innerHTML = `<p class="stat"><b>${surahs}</b>${surahs === 1 ? 'surah' : 'surahs'} opened and read from, ${plural(marks, 'bookmark')}</p><a class="text-link" href="${r.last ? `/surahs/${Number(r.last.s)}#v${Number(r.last.a)}` : '/aboutquran'}">${r.last ? `Continue ${esc(r.last.name)}, verse ${Number(r.last.a)}` : 'Begin reading'}${icon('right')}</a>`;

  const best = store.get('quiz', {}).best ?? {}; const levels = Object.entries(best);
  $('[data-j-quiz]').innerHTML = `${levels.length ? levels.map(([k, v]) => `<p>${esc(k[0].toUpperCase() + k.slice(1))}: best ${Number(v)} of 10</p>`).join('') : '<p class="help">No rounds yet.</p>'}<a class="text-link" href="/quiz">Open the quiz${icon('right')}</a>`;

  const fasts = Object.keys(store.get('fasts', {})); const y = hijri(new Date())?.y;
  const inYear = fasts.filter((k) => { const [a, b, c] = k.split('-').map(Number); return hijri(new Date(a, b - 1, c, 12))?.y === y; }).length;
  $('[data-j-fast]').innerHTML = `<p class="stat"><b>${inYear}</b>logged this Hijri year</p><a class="text-link" href="/calendar">Open the calendar${icon('right')}</a>`;

  const today = store.dayKey(); const keys = days.map((d) => store.dayKey(d)); const list = store.get('intentions', []);
  $('[data-intentions]').innerHTML = list.map((i) => `<li><button type="button" class="int-do" data-int="${esc(i.id)}" aria-pressed="${!!i.done?.[today]}" aria-label="Done today: ${esc(i.text)}">${icon('check')}</button><span class="int-text">${esc(i.text)}<br><span class="int-week">${plural(keys.filter((k) => i.done?.[k]).length, 'day')} in the last week</span></span><button type="button" class="icon-btn" data-int-del="${esc(i.id)}" aria-label="Remove: ${esc(i.text)}">${icon('close')}</button></li>`).join('');
}
$('[data-ptable]').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; const { k, p } = b.dataset; store.update('prayers', {}, (x) => { x[k] = { ...x[k], [p]: !x[k]?.[p] }; return x; }); b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); });
$('[data-add-intention]').addEventListener('submit', (e) => { e.preventDefault(); const i = $('#intention'); const t = i.value.trim(); if (!t) return; if (store.get('intentions', []).length >= 8) { toast('Eight is plenty. Remove one first.'); return; } store.update('intentions', [], (l) => [...l, { id: crypto.randomUUID().slice(0, 8), text: t.slice(0, 80), done: {} }]); i.value = ''; paint(); });
$('[data-intentions]').addEventListener('click', (e) => {
  const d = e.target.closest('[data-int]'); const x = e.target.closest('[data-int-del]'); const today = store.dayKey();
  if (d) { store.update('intentions', [], (l) => l.map((i) => (i.id === d.dataset.int ? { ...i, done: { ...i.done, [today]: !i.done?.[today] } } : i))); paint().then(() => $(`[data-int="${CSS.escape(d.dataset.int)}"]`)?.focus()); }
  if (x) { store.update('intentions', [], (l) => l.filter((i) => i.id !== x.dataset.intDel)); paint(); }
});

const msg = $('[data-data-msg]'); const say = (t, bad) => { msg.textContent = t; msg.className = `form-msg ${bad ? 'is-bad' : 'is-ok'}`; };
$('[data-export]').addEventListener('click', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ site: 'ali.dir.so', saved: new Date().toISOString(), data: store.syncable() }, null, 2)], { type: 'application/json' })); a.download = `ads-islam-${store.dayKey()}.json`; a.click(); say('A copy was saved to your downloads.'); });
$('[data-import]').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; try { if (f.size > 2e6) throw new Error('too big'); const j = JSON.parse(await f.text()); store.restore(j.data ?? j); await paint(); say('Your copy was restored.'); } catch { say('That file is not a copy from this page.', true); } e.target.value = ''; });
$('[data-wipe]').addEventListener('click', () => { if (!confirm('Delete your progress, prayers, bookmarks, settings and Guide conversation from this browser? This cannot be undone.')) return; const s = session(); store.wipe(); if (s) keep(s); paint(); say('Everything on this device was deleted.'); });

// Optional account, shown only when the server has accounts switched on
const box = $('[data-account-body]'); const amsg = $('[data-account-msg]'); const asay = (t, bad) => { amsg.textContent = t; amsg.className = `form-msg ${bad ? 'is-bad' : 'is-ok'}`; };
const session = () => { try { return JSON.parse(localStorage.getItem('ads.session')); } catch { return null; } };
const keep = (s) => { if (s) localStorage.setItem('ads.session', JSON.stringify(s)); else localStorage.removeItem('ads.session'); };
async function sync() {
  const s = session(); if (!s) return;
  try { const r = await api('/account/progress', { token: s.token }); store.merge(r.data); await api('/account/progress', { method: 'PUT', token: s.token, body: { data: store.syncable() } }); await paint(); asay('Synced just now.'); } catch (e) { if (e.status === 401) { keep(null); account(); asay('Please sign in again.', true); } else asay('Could not sync. Your progress is still safe on this device.', true); }
}
function account() {
  const s = session();
  if (s) {
    box.innerHTML = `<p>Signed in as <strong>${esc(s.email)}</strong>.</p><p class="btn-row"><button type="button" class="btn btn-primary" data-sync>${icon('refresh')}Sync now</button><button type="button" class="btn btn-quiet" data-out>Sign out</button><button type="button" class="btn btn-danger" data-del>Delete account</button></p>`;
    $('[data-sync]').addEventListener('click', sync);
    $('[data-out]').addEventListener('click', async () => { await api('/account/session', { method: 'DELETE', token: s.token }).catch(() => {}); keep(null); account(); asay('Signed out. Your progress is still on this device.'); });
    $('[data-del]').addEventListener('click', async () => { if (!confirm('Delete your account and the progress stored with it? The copy on this device stays.')) return; try { await api('/account', { method: 'DELETE', token: s.token }); keep(null); account(); asay('Your account and its data were deleted.'); } catch { asay('The account could not be deleted. Please try again.', true); } });
    return;
  }
  box.innerHTML = '<p>Sign in with your email address. We send a code, so there is no password to remember. For people aged 18 or over.</p><form class="inline-form" data-start><label class="sr" for="acc-email">Email</label><input id="acc-email" type="email" autocomplete="email" required maxlength="200" placeholder="Your email address"><button class="btn btn-primary" type="submit">Send code</button></form>';
  $('[data-start]').addEventListener('submit', async (e) => {
    e.preventDefault(); const email = $('#acc-email').value.trim();
    try { await api('/account/code', { method: 'POST', body: { email } }); } catch (err) { asay(err.message, true); return; }
    asay('If that address is right, a six-digit code is on its way. It works for ten minutes.');
    box.innerHTML = '<form class="inline-form" data-verify><label class="sr" for="acc-code">Six-digit code</label><input id="acc-code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required placeholder="Six-digit code"><button class="btn btn-primary" type="submit">Sign in</button></form>';
    $('#acc-code').focus();
    $('[data-verify]').addEventListener('submit', async (ev) => { ev.preventDefault(); try { const r = await api('/account/session', { method: 'POST', body: { email, code: $('#acc-code').value.trim() } }); keep({ token: r.token, email }); account(); await sync(); } catch (err) { asay(err.message, true); } });
  });
}
await paint();
status().then((s) => { if (s?.features?.accounts) { $('[data-account]').hidden = false; account(); if (session()) sync(); } });
