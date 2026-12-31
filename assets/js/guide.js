// A.D.S Guide chat. Answers arrive as text with numbered markers; every quotation shown comes from
// the source cards the server builds from its database.
import * as store from './store.js';
import * as kept from './guide-store.js';
import { $, $$, API, copy, esc, icon, badge, status, toast, reduced } from './ui.js';
import { cited, comma, count, lang, locale, t, to } from './i18n.js';

const log = $('[data-log]'); const form = $('[data-form]'); const box = $('#q'); const consent = $('#consent'); const newBtn = $('[data-new]');
let messages = kept.current(); let busy = null; let pending = null;
const save = () => kept.keep(messages);
const isAr = (s) => (s.match(/[\u0621-\u064A]/g) ?? []).length > (s.match(/[A-Za-z]/g) ?? []).length;

/** Renders the small Markdown subset the server allows. Everything is escaped first. */
export function render(text, n) {
  const inline = (x) => esc(x).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*]+?)\*/g, '$1<em>$2</em>').replace(/\s?\[\[(\d+)\]\]/g, (_, i) => { const s = n.sources[i - 1]; return s ? ` <a class="cite" href="#s-${n.id}-${i}" data-src="${i}">${esc(s.short)}</a>` : ''; });
  return text.trim().split(/\n{2,}/).map((b) => {
    const lines = b.split('\n').filter((l) => l.trim());
    if (/^#{1,4} /.test(lines[0])) { const head = `<h3>${inline(lines[0].replace(/^#+ /, ''))}</h3>`; return lines.length > 1 ? head + render(lines.slice(1).join('\n'), n) : head; }
    const li = (re, tag) => { const i = lines.findIndex((l) => re.test(l)); if (i < 0 || !lines.slice(i).every((l) => re.test(l) || /^\s+\S/.test(l))) return ''; const items = []; lines.slice(i).forEach((l) => { if (re.test(l)) items.push(l.replace(re, '')); else items[items.length - 1] += ` ${l.trim()}`; }); return `${i ? `<p>${inline(lines.slice(0, i).join(' '))}</p>` : ''}<${tag}>${items.map((x) => `<li>${inline(x)}</li>`).join('')}</${tag}>`; };
    return li(/^[-*•] /, 'ul') || li(/^\d+[.)] /, 'ol') || `<p>${inline(lines.join(' '))}</p>`;
  }).join('');
}
const STANDING = { agreed: ['check', t('The sources and the main schools broadly agree on this.')], majority: ['scales', t('This is the majority view. Some scholars hold another.')], differ: ['scales', t('Scholars differ on this.')], unclear: ['info', t('We could not confirm from our sources how widely this is agreed.')] };
const srcCard = (s, i, id) => `<details class="src" id="s-${id}-${i + 1}"><summary>${icon(s.kind === 'quran' ? 'book' : s.kind === 'hadith' ? 'scroll' : 'text')}<strong>${esc(cited(s.label))}</strong>${s.grade ? badge(s.grade) : ''}<span class="src-prev" dir="auto">${esc((lang === 'ar' && s.ar ? s.ar : s.en).slice(0, 220))}</span></summary><div class="src-body">${s.ar ? `<p class="${s.kind === 'quran' ? 'quran' : 'arabic'}" lang="ar" dir="rtl">${esc(s.ar)}</p>` : ''}${lang === 'ar' && s.ar ? '' : `<p class="translation" lang="en" dir="ltr">${esc(s.en)}</p>`}${s.gradeText && s.grade === 'mixed' ? `<p class="help">${esc(t('Grading note: {x}', { x: s.gradeText }))}</p>` : ''}<p class="help">${esc(s.credit)}</p><p class="src-links"><a href="${esc(to(s.url))}">${esc(t('Open here'))}${icon('right')}</a>${s.verify ? `<a href="${esc(s.verify)}" target="_blank" rel="noopener external">${esc(t('Verify at {site}', { site: s.verifyName }))}${icon('external')}</a>` : ''}</p></div></details>`;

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
  if (a.followUps?.length) parts.push(`<div class="follow">${a.followUps.map((f) => `<button type="button" class="chip" data-ask="${esc(f)}"${isAr(f) ? ' dir="rtl" lang="ar"' : ''}>${esc(f)}</button>`).join('')}</div>`);
  return `<div class="msg answer" data-id="${m.id}"${rtl ? ' dir="rtl" lang="ar"' : ' dir="ltr" lang="en"'}>${parts.join('')}</div>`;
}
const questionHtml = (m) => `<p class="msg msg-q" dir="auto">${esc(m.text)}</p>`;
function paint() {
  $$('.msg', log).forEach((x) => x.remove());
  $('[data-empty]').hidden = messages.length > 0; newBtn.hidden = !messages.length;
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
  const wait = document.createElement('div'); wait.className = 'msg answer'; log.append(wait); bottom($$('.msg-q', log).at(-1));
  const st = stages(wait); busy = new AbortController(); form.querySelector('button').disabled = true;
  try {
    const res = await fetch(`${API}/api/guide`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question: q, history, adult: true }), signal: AbortSignal.any ? AbortSignal.any([busy.signal, AbortSignal.timeout(120000)]) : busy.signal });
    if (!res.ok || !res.body) { const j = await res.json().catch(() => null); throw Object.assign(new Error(j?.error?.message ?? ''), { code: j?.error?.code ?? 'server' }); }
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = ''; let answer = null;
    for (;;) {
      const { done, value } = await reader.read(); buf += value ?? '';
      const lines = buf.split('\n'); buf = done ? '' : lines.pop();
      for (const l of lines) { if (!l.trim()) continue; const e = JSON.parse(l); if (e.type === 'stage') st.to(e.stage, e.detail); if (e.type === 'answer') answer = e.answer; if (e.type === 'error') throw Object.assign(new Error(e.error.message), { code: e.error.code }); if (e.remaining !== undefined) $('[data-remaining]').textContent = e.remaining <= 5 ? t('{n} left today.', { n: count(e.remaining, 'question') }) : ''; }
      if (done) break;
    }
    if (!answer) throw Object.assign(new Error(''), { code: 'server' });
    messages.push({ role: 'guide', id: Date.now().toString(36), answer });
  } catch (e) {
    if (busy.signal.aborted) { st.stop(); busy = null; return; }
    const limited = ['rate_limited', 'daily_limit', 'invalid', 'too_long', 'adult_required'].includes(e.code);
    let sources = [];
    if (!limited) { try { sources = await offline(q); } catch { /* the library is unreachable too */ } }
    messages.push({ role: 'guide', id: Date.now().toString(36), answer: { mode: 'sources', lang, sources, notice: limited ? t(e.message) : sources.length ? t('The Guide cannot be reached right now, so no answer was written. These are the closest hadiths in our library. They may not answer your question directly.') : t('The Guide cannot be reached right now. Please check your connection and try again in a minute.') } });
  } finally { st.stop(); }
  if (!busy) return;
  busy = null; form.querySelector('button').disabled = false;
  save(); paint(); bottom($$('.msg-q', log).at(-1)); if (matchMedia('(pointer: fine)').matches) box.focus({ preventScroll: true });
}

const grow = () => { box.style.height = 'auto'; box.style.height = `${Math.min(box.scrollHeight, 170)}px`; };
box.addEventListener('input', grow);
box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) { e.preventDefault(); form.requestSubmit(); } });
form.addEventListener('submit', (e) => { e.preventDefault(); ask(box.value); });
$('[data-agree]').addEventListener('click', () => { store.set('guideOk', store.dayKey()); consent.close(); const q = pending; pending = null; if (q) ask(q); });
$('[data-decline]').addEventListener('click', () => { consent.close(); if (pending) box.value = pending; pending = null; });
$('[data-about]').addEventListener('click', () => $('#how').showModal());
newBtn.addEventListener('click', () => { stop(); messages = []; kept.fresh(); paint(); box.focus(); });

const plainAnswer = (m) => { const a = m.answer; const i = messages.indexOf(m); const q = messages[i - 1]?.text ?? ''; return { q, text: `${(a.text ?? a.notice ?? '').replace(/\[\[(\d+)\]\]/g, (_, n) => `[${n}]`).replace(/\*+/g, '')}${a.sources.length ? `\n\n${t('Sources')}:\n${a.sources.map((s, n) => `[${n + 1}] ${cited(s.label)}${s.verify ? ` ${s.verify}` : ''}`).join('\n')}` : ''}` }; };
$('[data-guide]').addEventListener('click', (e) => {
  const b = e.target.closest('[data-ask]'); if (b) { ask(b.dataset.ask); return; }
  const wrap = e.target.closest('.answer'); const m = wrap && messages.find((x) => x.id === wrap.dataset.id);
  const c = e.target.closest('[data-src]');
  if (c) { e.preventDefault(); const d = $(c.getAttribute('href')); d.open = true; $$('.is-flash').forEach((x) => x.classList.remove('is-flash')); d.classList.add('is-flash'); d.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }); $('summary', d).focus({ preventScroll: true }); return; }
  if (!m) return;
  if (e.target.closest('[data-copy-answer]')) { const p = plainAnswer(m); copy(`${p.q}\n\n${p.text}\n\n${t('From A.D.S Guide, an AI assistant. Check the sources.')} https://ali.dir.so${to('/guide')}`); }
  const k = e.target.closest('[data-keep]'); if (k) { const on = kept.toggleSaved(m, plainAnswer(m).q); k.setAttribute('aria-pressed', String(on)); $('span', k).textContent = on ? t('Saved') : t('Save'); toast(on ? t('Saved on this device') : t('Removed from saved answers')); }
  if (e.target.closest('[data-private]')) { hand(m); location.href = to('/contact#private'); }
  if (e.target.closest('[data-report]')) { hand(m, 'report'); location.href = to('/contact?topic=correction'); }
});
// Handed to the contact page in this tab only. Nothing is sent until the person chooses to include it.
function hand(m, kind = 'private') { const p = plainAnswer(m); try { sessionStorage.setItem('ads.context', JSON.stringify({ kind, question: p.q, text: `${t('Question')}: ${p.q}\n\n${t('Answer from A.D.S Guide')}:\n${p.text}` })); } catch { toast(t('Your browser did not keep the conversation')); } }

// ---- Earlier conversations and saved answers
const past = $('#past'); const find = $('#past-q'); const lists = $('[data-past-lists]');
const when = (ms) => new Date(ms).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: new Date(ms).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
function paintPast() {
  const { chats, saved, any } = kept.find(find.value); const row = (kind, key, title, sub) => `<li><button type="button" class="past-open" data-${kind}="${esc(key)}" dir="auto"><strong>${esc(title)}</strong><small>${esc(sub)}</small></button><button type="button" class="icon-btn" data-drop-${kind}="${esc(key)}" aria-label="${esc(t('Delete: {x}', { x: title }))}">${icon('trash')}</button></li>`;
  find.closest('.field').hidden = !any; $('[data-past-clear]').hidden = !any;
  lists.innerHTML = !any ? `<p class="empty">${esc(t('Your conversations will be listed here. They are kept in this browser only.'))}</p>` : !(chats.length + saved.length) ? `<p class="empty">${esc(t('Nothing here matches those words.'))}</p>` : `${saved.length ? `<h3>${esc(t('Saved answers'))}</h3><ul class="past-list">${saved.map((s) => row('saved', s.m.id, s.q || t('Saved answer'), when(s.at))).join('')}</ul>` : ''}${chats.length ? `<h3>${esc(t('Conversations'))}</h3><ul class="past-list">${chats.map((c) => { const n = c.messages.filter((m) => m.role === 'user').length; return row('chat', c.id, c.title ?? t('Conversation'), `${when(c.at)}${comma}${count(n, 'question')}`); }).join('')}</ul>` : ''}`;
}
const stop = () => { if (busy) { busy.abort(); busy = null; form.querySelector('button').disabled = false; } };
const reopen = () => { messages = kept.current(); paint(); };
$('[data-past]').addEventListener('click', () => { find.value = ''; paintPast(); past.showModal(); }); find.addEventListener('input', paintPast);
lists.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const { chat, saved, dropChat, dropSaved } = b.dataset;
  if (dropChat || dropSaved) { if (dropChat) { const open = kept.current() === messages || !messages.length; kept.removeChat(dropChat); if (open && !kept.current().length) { stop(); reopen(); } } else { kept.removeSaved(dropSaved); paint(); } paintPast(); ($('.past-open', lists) ?? $('[data-close]', past)).focus(); return; }
  stop(); if (chat) kept.openChat(chat); else kept.openSaved(saved); reopen(); past.close(); const at = saved ? $(`.answer[data-id="${CSS.escape(saved)}"]`, log) : $$('.msg-q', log).at(-1); if (at) bottom(at);
});
$('[data-past-clear]').addEventListener('click', () => { if (!confirm(t('Delete all conversations from this browser? Saved answers stay.'))) return; stop(); kept.removeChats(); reopen(); paintPast(); });

paint();
if (messages.length) bottom($$('.msg-q', log).at(-1));
const q = new URLSearchParams(location.search).get('q');
if (q) { history.replaceState(null, '', to('/guide')); if (messages.at(-1)?.role !== 'user') ask(q.slice(0, 1000)); }
status(); // wakes a sleeping server while the question is being typed
