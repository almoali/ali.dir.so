// A.D.S Guide chat. Answers arrive as text with numbered markers; every quotation shown comes from
// the source cards the server builds from its database.
import * as store from './store.js';
import * as kept from './guide-store.js';
import { render, srcCard } from './answer.js';
import { $, $$, API, copy, esc, icon, status, toast, reduced } from './ui.js';
import { keep as keepSession, session } from './sync.js';
import { said } from './identity.js';
import { cited, comma, count, lang, locale, t, to } from './i18n.js';

const log = $('[data-log]'); const form = $('[data-form]'); const box = $('#q'); const consent = $('#consent'); const newBtn = $('[data-new]');
let messages = []; let busy = null; let pending = null; let ready = false;
const save = () => kept.keep(messages);
const isAr = (s) => (s.match(/[\u0621-\u064A]/g) ?? []).length > (s.match(/[A-Za-z]/g) ?? []).length;

const STANDING = { agreed: ['check', t('The sources and the main schools broadly agree on this.')], majority: ['scales', t('This is the majority view. Some scholars hold another.')], differ: ['scales', t('Scholars differ on this.')], unclear: ['info', t('We could not confirm from our sources how widely this is agreed.')] };

function answerHtml(m) {
  const a = m.answer; const rtl = a.lang === 'ar';
  const parts = [];
  if (a.notice) parts.push(`<p class="standing is-warn">${icon('info')}<span>${esc(a.notice)}</span></p>`);
  if (a.text) parts.push(render(a.text, { ...a, id: m.id }));
  if (a.views?.length) parts.push(`<div class="views">${a.views.map((v) => `<div><strong>${esc(v.who)}</strong>${render(v.view, { ...a, id: m.id })}</div>`).join('')}</div>`);
  if (a.standing && STANDING[a.standing]) parts.push(`<p class="standing">${icon(STANDING[a.standing][0])}<span>${STANDING[a.standing][1]}</span></p>`);
  if (a.unverified?.length) parts.push(`<div class="standing is-warn">${icon('alert')}<span><strong>${esc(t('Not verified.'))}</strong> ${a.unverified.map(esc).join(' ')}</span></div>`);
  if (a.scholar) parts.push(`<div class="scholar-card"><h3>${icon('hand')}${esc(a.mode === 'crisis' ? t('You can also write to us') : t('This may need a scholar'))}</h3><p>${esc(a.scholar)}</p><p class="btn-row"><button type="button" class="btn btn-primary btn-small" data-private>${esc(t('Ask a private question'))}</button></p></div>`);
  if (a.sources.length) parts.push(`<h3 class="src-title">${esc(a.mode === 'sources' ? t('Closest sources in our library') : t('Sources'))}</h3><div class="srcs">${a.sources.map((s, i) => srcCard(s, i, m.id)).join('')}</div>`);
  parts.push(`<div class="answer-tools"><button type="button" data-copy-answer>${icon('copy')}${esc(t('Copy with sources'))}</button><button type="button" data-keep aria-pressed="${kept.isSaved(m)}">${icon('bookmark')}<span>${esc(kept.isSaved(m) ? t('Saved') : t('Save'))}</span></button><button type="button" data-report>${icon('flag')}${esc(t('Report a problem'))}</button></div>`);
  if (m.notSaved) parts.push(`<p class="help">${icon('info')} ${esc(m.notSaved)}</p>`);
  if (a.followUps?.length) parts.push(`<div class="follow">${a.followUps.map((f) => `<button type="button" class="chip" data-ask="${esc(f)}"${isAr(f) ? ' dir="rtl" lang="ar"' : ''}>${esc(f)}</button>`).join('')}</div>`);
  return `<div class="msg answer" data-id="${m.id}"${rtl ? ' dir="rtl" lang="ar"' : ' dir="ltr" lang="en"'}>${parts.join('')}</div>`;
}
const questionHtml = (m) => `<p class="msg msg-q" dir="auto">${esc(m.text)}</p>`;
function paint() {
  $$('.msg', log).forEach((x) => x.remove());
  $('[data-empty]').hidden = messages.length > 0 || !ready; newBtn.hidden = !messages.length; keepNote();
  log.insertAdjacentHTML('beforeend', messages.map((m) => (m.role === 'user' ? questionHtml(m) : answerHtml(m))).join(''));
}
const bottom = (el) => el.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });

const STAGES = { understanding: t('Working out what you are asking'), searching: t('Searching the Quran, hadith and articles'), writing: t('Writing an answer from the sources'), checking: t('Checking every reference') };
function stages(el) {
  let cur = null; const seen = [];
  const draw = (extra = '') => { el.innerHTML = `<ul class="stages">${seen.map((s) => `<li>${icon('check')}${esc(s)}</li>`).join('')}${cur ? `<li><span class="spin">${icon('star')}</span>${esc(cur)}…</li>` : ''}</ul>${extra}`; };
  const first = t('Sending your question'); cur = first; draw();
  const slow = setTimeout(() => draw(`<p class="help">${esc(t('The server may be waking up. The first question can take up to a minute.'))}</p>`), 7000);
  return { to(s, detail) { clearTimeout(slow); if (cur && cur !== first) seen.push(cur); cur = STAGES[s] ?? s; if (detail && lang === 'en' && seen.length) seen[seen.length - 1] = detail; draw(); }, stop() { clearTimeout(slow); } };
}

/** When the server cannot be reached, the library itself is still searchable. */
async function offline(q) {
  const { find, full } = await import('./hadith-core.js');
  const { hits } = await find(q, 4);
  return Promise.all(hits.map(async (h) => { const f = await full(h.id); return { kind: 'hadith', label: h.cite, short: h.cite, ar: f.ar, en: f.en, grade: h.grade, gradeText: f.gradeText, credit: 'HadeethEnc.com', url: `/hadith?id=${h.id}`, verify: f.refs[0]?.[2] ?? f.url, verifyName: f.refs.length ? 'Sunnah.com' : 'HadeethEnc.com' }; }));
}

async function ask(q) {
  q = q.trim(); if (!q || busy) return;
  if (!store.get('guideOk')) { pending = q; consent.showModal(); return; }
  box.value = ''; grow();
  const history = messages.slice(-6).map((m) => ({ role: m.role, text: m.role === 'user' ? m.text : (m.answer.text ?? '').replace(/\[\[\d+\]\]/g, '').slice(0, 1500) })).filter((m) => m.text);
  messages.push({ role: 'user', text: q }); save(); paint();
  const conversation = kept.where() === 'account' ? kept.openId() : null; const s = session();
  const wait = document.createElement('div'); wait.className = 'msg answer'; log.append(wait); bottom($$('.msg-q', log).at(-1));
  const st = stages(wait); busy = new AbortController(); form.querySelector('button').disabled = true;
  try {
    const res = await fetch(`${API}/api/guide`, { method: 'POST', headers: { 'content-type': 'application/json', ...(s ? { authorization: `Bearer ${s.token}` } : {}) }, body: JSON.stringify({ question: q, history, adult: true, ...(kept.where() === 'account' ? { save: true, ...(conversation ? { conversation } : {}) } : {}) }), signal: AbortSignal.any ? AbortSignal.any([busy.signal, AbortSignal.timeout(120000)]) : busy.signal });
    if (!res.ok || !res.body) { const j = await res.json().catch(() => null); throw Object.assign(new Error(j?.error?.message ?? ''), { code: j?.error?.code ?? 'server' }); }
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = ''; let answer = null; let end = {};
    for (;;) {
      const { done, value } = await reader.read(); buf += value ?? '';
      const lines = buf.split('\n'); buf = done ? '' : lines.pop();
      for (const l of lines) { if (!l.trim()) continue; const e = JSON.parse(l); if (e.type === 'stage') st.to(e.stage, e.detail); if (e.type === 'answer') { answer = e.answer; end = e; } if (e.type === 'error') throw Object.assign(new Error(e.error.message), { code: e.error.code }); if (e.remaining !== undefined) $('[data-remaining]').textContent = e.remaining <= 5 ? t('{n} left today.', { n: count(e.remaining, 'question') }) : ''; }
      if (done) break;
    }
    if (!answer) throw Object.assign(new Error(''), { code: 'server' });
    messages.push({ role: 'guide', id: end.id ?? Date.now().toString(36), answer, ...(end.notSaved ? { notSaved: t(end.notSaved) } : {}) }); if (end.conversation) { kept.setOpen(end.conversation.id); paintPast(); }
  } catch (e) {
    if (busy.signal.aborted) { st.stop(); busy = null; return; }
    // Deleted on another device while it was open here: the question begins a new one.
    if (e.code === 'no_conversation') { st.stop(); busy = null; form.querySelector('button').disabled = false; kept.setOpen(null); messages.pop(); paint(); ask(q); return; }
    if (e.code === 'signed_out') keepSession(null);
    const limited = ['rate_limited', 'daily_limit', 'invalid', 'too_long', 'adult_required', 'signed_out', 'long', 'full'].includes(e.code);
    let sources = [];
    if (!limited) { try { sources = await offline(q); } catch { /* the library is unreachable too */ } }
    messages.push({ role: 'guide', id: Date.now().toString(36), answer: { mode: 'sources', lang, sources, notice: limited ? t(e.message) : sources.length ? t('The Guide cannot be reached right now, so no answer was written. These are the closest hadiths in our library. They may not answer your question directly.') : t('The Guide cannot be reached right now. Please check your connection and try again in a minute.') } });
  } finally { st.stop(); }
  if (!busy) return;
  busy = null; form.querySelector('button').disabled = false;
  save(); paint(); if (kept.where() === 'device') paintPast(); bottom($$('.msg-q', log).at(-1)); if (matchMedia('(pointer: fine)').matches) box.focus({ preventScroll: true });
}

const grow = () => { box.style.height = 'auto'; box.style.height = `${Math.min(box.scrollHeight, 170)}px`; };
box.addEventListener('input', grow);
box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) { e.preventDefault(); form.requestSubmit(); } });
form.addEventListener('submit', (e) => { e.preventDefault(); ask(box.value); });
$('[data-agree]').addEventListener('click', () => { store.set('guideOk', store.dayKey()); consent.close(); const q = pending; pending = null; if (q) ask(q); });
$('[data-decline]').addEventListener('click', () => { consent.close(); if (pending) box.value = pending; pending = null; });
$('[data-about]').addEventListener('click', () => $('#how').showModal());
const begin = () => { stop(); messages = []; kept.setOpen(null); ready = true; paint(); paintPast(); past.close(); box.focus(); };
for (const b of [newBtn, $('[data-side-new]')]) b.addEventListener('click', begin);

const plainAnswer = (m) => { const a = m.answer; const i = messages.indexOf(m); const q = messages[i - 1]?.text ?? ''; return { q, text: `${(a.text ?? a.notice ?? '').replace(/\[\[(\d+)\]\]/g, (_, n) => `[${n}]`).replace(/\*+/g, '')}${a.sources.length ? `\n\n${t('Sources')}:\n${a.sources.map((s, n) => `[${n + 1}] ${cited(s.label)}${s.verify ? ` ${s.verify}` : ''}`).join('\n')}` : ''}` }; };
$('[data-guide]').addEventListener('click', (e) => {
  const b = e.target.closest('[data-ask]'); if (b) { ask(b.dataset.ask); return; }
  const wrap = e.target.closest('.answer'); const m = wrap && messages.find((x) => x.id === wrap.dataset.id);
  const c = e.target.closest('[data-src]');
  if (c) { e.preventDefault(); const d = $(c.getAttribute('href')); d.open = true; $$('.is-flash').forEach((x) => x.classList.remove('is-flash')); d.classList.add('is-flash'); d.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }); $('summary', d).focus({ preventScroll: true }); return; }
  if (!m) return;
  if (e.target.closest('[data-copy-answer]')) { const p = plainAnswer(m); copy(`${p.q}\n\n${p.text}\n\n${t('From A.D.S Guide, an AI assistant. Check the sources.')} https://ali.dir.so${to('/guide')}`); }
  const k = e.target.closest('[data-keep]'); if (k) { const on = kept.toggleSaved(m, plainAnswer(m).q); if (on === null) { toast(t('Your library is full. Take something out first.')); return; } k.setAttribute('aria-pressed', String(on)); $('span', k).textContent = on ? t('Saved') : t('Save'); toast(on ? t('Saved to your library') : t('Taken out of your library')); }
  if (e.target.closest('[data-private]')) { hand(m); location.href = to('/contact#private'); }
  if (e.target.closest('[data-report]')) { hand(m, 'report'); location.href = to('/contact?topic=correction'); }
});
// Handed to the contact page in this tab only. Nothing is sent until the person chooses to include it.
function hand(m, kind = 'private') { const p = plainAnswer(m); try { sessionStorage.setItem('ads.context', JSON.stringify({ kind, question: p.q, text: `${t('Question')}: ${p.q}\n\n${t('Answer from A.D.S Guide')}:\n${p.text}` })); } catch { toast(t('Your browser did not keep the conversation')); } }

// ---- Earlier conversations: beside the conversation on a wide screen, in a sheet on a small one
const past = $('#past'); const side = $('[data-side]'); const pane = $('[data-past-pane]'); const find = $('#past-q'); const lists = $('[data-past-lists]'); const wide = matchMedia('(min-width: 1100px)'); let archived = false; let acting = null; let run = 0;
const place = () => { if (wide.matches) { past.close(); side.append(pane); } else past.append(pane); }; wide.addEventListener('change', place); place();
const when = (ms) => new Date(ms).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: new Date(ms).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
const WHERE = { account: () => `${esc(t('Saved in your account, encrypted. No one else can open them here.'))} <a href="${to('/account')}#prefs">${esc(t('Change'))}</a>`, device: () => (session() ? `${esc(t('Kept on this device only, as you chose.'))} <a href="${to('/account')}#prefs">${esc(t('Change'))}</a>` : esc(t('Kept in this browser only, up to 30. Clearing its data deletes them.'))) };
const row = (c) => { const title = c.title || t('Conversation'); const open = acting === c.id; return `<li${c.id === kept.openId() ? ' class="is-open"' : ''}><div class="past-row"><button type="button" class="past-open" data-chat="${esc(c.id)}"${c.id === kept.openId() ? ' aria-current="true"' : ''}><strong dir="auto">${esc(title)}</strong><small>${esc(`${when(c.at)}${comma}${count(c.questions, 'question')}`)}</small></button><button type="button" class="icon-btn" data-more="${esc(c.id)}" aria-expanded="${open}" aria-label="${esc(t('Rename, archive or delete: {x}', { x: title }))}">${icon('more')}</button></div>${open ? `<div class="past-acts"><button type="button" data-name="${esc(c.id)}">${icon('edit')}${esc(t('Rename'))}</button><button type="button" data-arch="${esc(c.id)}">${icon('archive')}${esc(c.archived ? t('Bring back') : t('Archive'))}</button><button type="button" class="is-danger" data-drop="${esc(c.id)}">${icon('trash')}${esc(t('Delete'))}</button></div>` : ''}</li>`; };
let rows = [];
async function paintPast(again = true) {
  const mine = ++run; if (again) { try { const got = await kept.list(find.value); if (mine !== run) return; rows = got; } catch (e) { if (mine === run) lists.innerHTML = `<p class="empty">${esc(said(e))}</p>`; return; } }
  $('[data-past-where]').innerHTML = WHERE[kept.where()](); const old = rows.filter((r) => r.archived); const shown = rows.filter((r) => archived === !!r.archived); if (archived && !old.length && !find.value) { archived = false; paintPast(false); return; }
  lists.innerHTML = `${shown.length ? `<ul class="past-list">${shown.map(row).join('')}</ul>` : `<p class="empty">${esc(find.value ? t('Nothing here matches those words.') : t('Your conversations will be listed here.'))}</p>`}${old.length || archived ? `<p><button type="button" class="text-btn" data-archived>${esc(archived ? t('Back to all conversations') : t('Archived ({n})', { n: old.length.toLocaleString(locale) }))}</button></p>` : ''}`;
  $('[data-past-clear]').hidden = !rows.length || !!find.value; find.closest('.field').hidden = !rows.length && !find.value;
}
const stop = () => { if (busy) { busy.abort(); busy = null; form.querySelector('button').disabled = false; } };
async function show(id) {
  stop(); ready = false; messages = []; paint(); let got = null; try { got = await kept.messagesOf(id); } catch (e) { toast(said(e)); }
  messages = got ?? []; kept.setOpen(got ? id : null); ready = true; paint(); paintPast(false); if (messages.length) bottom($$('.msg-q', log).at(-1));
}
$('[data-past]').addEventListener('click', () => { find.value = ''; acting = null; paintPast(); past.showModal(); }); let typing; find.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(() => paintPast(), kept.where() === 'account' ? 350 : 0); });
lists.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return; const { chat, more, name, arch, drop } = b.dataset; const back = (id) => ($(`[data-more="${CSS.escape(id ?? '')}"]`, lists) ?? $('.past-open', lists) ?? $('[data-side-new]')).focus();
  if (chat) { past.close(); show(chat); return; }
  if (more) { acting = acting === more ? null : more; await paintPast(false); back(more); return; }
  if ('archived' in b.dataset) { archived = !archived; acting = null; await paintPast(false); $('.past-open', lists)?.focus(); return; }
  try {
    if (name) { const now = rows.find((r) => r.id === name).title; const title = prompt(t('A new title for this conversation'), now); if (!title?.trim() || title === now) return; await kept.change(name, { title }); }
    if (arch) { const r = rows.find((x) => x.id === arch); await kept.change(arch, { archived: !r.archived }); toast(r.archived ? t('Moved back') : t('Archived')); }
    if (drop) { const r = rows.find((x) => x.id === drop); if (!confirm(t('Delete “{x}”? This cannot be undone.', { x: r.title }))) return; const open = kept.openId() === drop; await kept.remove(drop); if (open) { stop(); messages = []; paint(); } toast(t('Deleted')); }
    acting = null; await paintPast(); back(name);
  } catch (x) { toast(said(x)); }
});
$('[data-past-clear]').addEventListener('click', async () => { if (!confirm(kept.where() === 'account' ? t('Delete every Guide conversation in your account? This cannot be undone.') : t('Delete all conversations from this browser? This cannot be undone.'))) return; try { await kept.removeAll(); stop(); messages = []; paint(); paintPast(); } catch (x) { toast(said(x)); } });

// ---- Says where this conversation is kept, and offers guests a way to keep it for good
let accounts = false;
function keepNote() { const p = $('[data-keep-note]'); const guest = !session(); p.hidden = !messages.length || !guest || !accounts; if (!p.hidden && !p.innerHTML) p.innerHTML = `${esc(t('This conversation is kept in this browser only.'))} <a href="${to('/register')}?next=/guide">${esc(t('Create a free account to save it'))}</a>`; }

const p = new URLSearchParams(location.search); const [q, chat] = [p.get('q'), p.get('chat')]; if (q || chat || p.has('history')) history.replaceState(null, '', to('/guide'));
paint(); if (chat ?? kept.openId()) await show(chat ?? kept.openId()); else { ready = true; paint(); } paintPast();
if (p.has('history')) { if (wide.matches) { find.closest('.field').hidden = false; find.focus(); } else past.showModal(); }
if (q && messages.at(-1)?.role !== 'user') ask(q.slice(0, 1000));
status().then((s) => { accounts = !!s?.features?.accounts && s.registration !== false; keepNote(); }); // also wakes a sleeping server while the question is being typed
addEventListener('ads:conversations', () => { if (kept.where() === 'account') paintPast(); });
