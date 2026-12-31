// Signing in, opening an account, a forgotten password, and coming back from Google or Apple.
// Both pages use this script. Each step is a part of the page, and one is shown at a time.
import * as store from './store.js';
import { $, $$, api, status } from './ui.js';
import { session } from './sync.js';
import { away, bring, emailIn, enter, form, handed, kept, localChats, newPassword, nextPage, peeks, problem, said, setSaving, saving, speaker } from './identity.js';
import { count, lang, t, to } from './i18n.js';

const root = $('[data-auth]'); const mode = root.dataset.auth; const say = speaker($('[data-auth-msg]')); const part = (n) => $(`[data-part="${n}"]`, root);
let how = { why: mode === 'new' ? 'create' : 'in' }; // what the emailed code is for, and what goes with it
function show(name, focus) { for (const p of $$('[data-part]', root)) p.hidden = p.dataset.part !== name; const f = focus && $(focus, part(name)); if (f) f.focus(); else if (focus !== false) $('h1, h2', part(name))?.focus(); }
const post = (path, body) => api(path, { method: 'POST', body });
const go = () => location.assign((() => { try { const n = sessionStorage.getItem('ads.next'); sessionStorage.removeItem('ads.next'); return n; } catch { return null; } })() ?? nextPage());

/** The last step of every way in. A new member first chooses where Guide conversations are kept. */
async function inside(token, created, opts) {
  let me; try { me = await enter(token, opts); } catch (e) { if (e.code !== 'other') throw e; how = { token, created }; say(); show('other'); return; }
  if (!created && !store.get('lang') && ['en', 'ar'].includes(me.lang)) store.set('lang', me.lang); // a language chosen on this device counts more, and member.js tells the account
  if (!saving()) { const n = await localChats(); $('[data-welcome-h]').textContent = created ? me.name ? t('Welcome, {name}', { name: me.name }) : t('Welcome') : t('Welcome back'); $('[data-bring-row]').hidden = !n; $('[data-bring-n]').textContent = n ? t('Also move the {n} on this device to my account', { n: count(n, 'conversation') }) : ''; say(); show('welcome'); return; }
  say(t('You are signed in.')); go();
}

// ---- With an email address
async function send(email, why, extra = {}) { await post('/account/code', { email, why, lang }); how = { email, why, ...extra }; $('[data-code-to]').textContent = email; const f = $('form', part('code')); f.reset(); $('[data-code-pw]').hidden = why !== 'reset'; for (const b of $$('[data-code-for]')) b.hidden = b.dataset.codeFor !== why; say(t('If that address is right, a six-digit code is on its way. It works for ten minutes.')); show('code', '#au-code'); }
if (part('in')) {
  const f = $('form', part('in')); const [email, pw] = [$('#au-email'), $('#au-pw')];
  form(f, async () => { const e = emailIn(email); if (!pw.value) throw problem(t('Type your password, or ask for a code.'), pw); await inside((await post('/account/session', { email: e, password: pw.value })).token); }, say);
  $('[data-by-code]').addEventListener('click', async (x) => { x.target.disabled = true; try { await send(emailIn(email), 'in'); } catch (e) { say(said(e), true); e.field?.focus(); } finally { x.target.disabled = false; } });
  $('[data-forgot]').addEventListener('click', () => { say(); $('#au-forgot').value = email.value; show('forgot', '#au-forgot'); });
  form($('form', part('forgot')), () => send(emailIn($('#au-forgot')), 'reset'), say);
}
if (part('new')) form($('form', part('new')), async () => {
  const [name, email, pw, again] = ['#au-name', '#au-email', '#au-pw', '#au-pw2'].map((x) => $(x)); if (!name.value.trim()) throw problem(t('Please type your name.'), name); const e = emailIn(email); const password = newPassword(pw.value, pw); if (again.value !== password) throw problem(t('The two passwords are not the same.'), again);
  agreed(part('new')); await send(e, 'create', { password, name: name.value.trim() });
}, say);
const agreed = (p) => { const [adult, terms] = [$('[data-adult]', p), $('[data-terms]', p)]; if (!adult.checked) throw problem(t('Please confirm that you are 18 or over.'), adult); if (!terms.checked) throw problem(t('Please agree to the Terms of Service and the Privacy Policy.'), terms); };
form($('form', part('code')), async () => {
  const input = $('#au-code'); const code = input.value.replace(/\D/g, ''); if (code.length !== 6) throw problem(t('Type the six digits from the email.'), input); const pw = $('#au-new');
  const password = how.why === 'reset' ? newPassword(pw.value, pw) : how.password;
  try {
    if (how.why === 'finish') { const r = await post('/auth/finish', { code: how.handoff, verifier: kept(), adult: true, terms: true, name: how.name, lang, emailCode: code }); await inside(r.token, r.created); return; }
    const r = await post('/account/session', { email: how.email, code, lang, ...(password ? { password } : {}), ...(how.why === 'create' ? { create: true, adult: true, terms: true, name: how.name } : {}) }); await inside(r.token, r.created);
    if (how.why === 'create' && !r.created) say(t('This address already had an account, so you were signed in to it. Its password was not changed.'));
  } catch (e) { if (e.code === 'no_account') { show('none'); say(); return; } if (['invalid', 'use_code'].includes(e.code)) e.field ??= input; throw e; }
}, say);
$('[data-again]').addEventListener('click', async (x) => { x.target.disabled = true; try { const { email, why, ...extra } = how; await send(email, why === 'finish' ? 'in' : why, extra); how.why = why; for (const b of $$('[data-code-for]')) b.hidden = b.dataset.codeFor !== why; } catch (e) { say(said(e), true); } finally { setTimeout(() => { x.target.disabled = false; }, 60000); } });
form($('form', part('reset')), async () => { const pw = $('#au-reset'); const r = await post('/account/session', { link: how.link, password: newPassword(pw.value, pw) }); await inside(r.token); }, say);

// ---- With Google or Apple
form($('form', part('finish')), async () => {
  const p = part('finish'); const name = $('#au-fname'); if (!name.value.trim()) throw problem(t('Please type your name.'), name); agreed(p);
  if (how.prove) { const { handoff, email } = how; await send(email, 'create', { handoff, name: name.value.trim() }); how.why = 'finish'; return; }
  const r = await post('/auth/finish', { code: how.handoff, verifier: kept(), adult: true, terms: true, name: name.value.trim(), lang }); await inside(r.token, r.created);
}, say);
const AWAY = { cancelled: t('Nothing was changed. You can try again, or use your email address.'), expired: t('That sign-in took too long or was already used. Please try again.'), failed: t('Signing in that way did not work. Please try again, or use your email address.'), email: t('That account has no confirmed email address, so it cannot be used here.'), taken: t('There is already an account with this address. Sign in to it first, and then connect Google or Apple in your settings.') };

for (const b of $$('[data-back]')) b.addEventListener('click', () => { say(); show(mode); });
$('[data-other-yes]').addEventListener('click', () => inside(how.token, how.created, { replace: true }).catch((e) => say(said(e), true)));
$('[data-other-no]').addEventListener('click', async () => { await api('/account/session', { method: 'DELETE', token: how.token }).catch(() => {}); say(); show(mode); });
$('[data-welcome]').addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target; const where = new FormData(f).get('where'); if (!where) { say(t('Please choose one of the two.'), true); return; } setSaving(where);
  if (where === 'account' && !$('[data-bring-row]').hidden && $('[data-bring]').checked) { say(t('One moment…')); try { await bring(session().token); } catch (err) { say(said(err), true); return; } } go();
});
peeks(root);

// ---- Beginning
const h = handed(); const s = await status(); const on = !!s?.features?.accounts;
for (const b of $$('[data-provider]')) { const p = b.dataset.provider; b.hidden = !s?.providers?.includes(p); b.addEventListener('click', () => { b.disabled = true; away(p).catch((e) => { b.disabled = false; say(said(e), true); }); }); }
for (const w of $$('[data-ways]')) w.hidden = !s?.providers?.length;
if (!on) { $('[data-wait]').textContent = s ? t('Accounts are not open yet. Everything on this website works without one, and your progress is kept in this browser.') : t('The account service cannot be reached right now. Everything else works without it, and your progress is kept in this browser.'); show('wait', false); } else if (h.reset) { how = { link: h.reset }; show('reset', '#au-reset'); } else if (h.in || h.new) {
  show('wait', false); try {
    const r = await post('/auth/collect', { kind: h.in ? 'in' : 'new', code: h.in ?? h.new, verifier: kept() });
    if (r.token) await inside(r.token); else { how = { handoff: h.new, ...r.finish }; $('[data-finish-email]').textContent = r.finish.email; $('#au-fname').value = r.finish.name; show('finish', '#au-fname'); }
  } catch (e) { show(mode, false); say(said(e), true); }
} else if (session()) { $('[data-here-email]').textContent = session().email; show('here', false); } else if (mode === 'new' && s.registration === false) show('closed', false); else { show(mode, false); if (h.auth) say(AWAY[h.auth] ?? AWAY.failed, h.auth !== 'cancelled'); }
