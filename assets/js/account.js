// Account and settings. The settings work without an account; the account part appears when the server has it switched on.
import * as store from './store.js';
import { $, api, closeOnBackdrop, esc, icon, status, toast } from './ui.js';
import { keep, session, sync } from './sync.js';
import { settings } from './prayer-core.js';
import { count, lang, locale, t, to } from './i18n.js';

// ---- Settings on this device
const name = $('#st-name'); name.value = store.get('profile', {}).name ?? '';
name.addEventListener('input', () => store.update('profile', {}, (p) => { const { name: _, ...rest } = p; const v = name.value.trim().slice(0, 40); return v ? { ...rest, name: v } : rest; }));
const theme = $('[data-st-theme]'); const paintTheme = () => { $(`input[value="${store.get('theme') === 'dark' ? 'dark' : 'light'}"]`, theme).checked = true; };
theme.addEventListener('change', (e) => store.set('theme', e.target.value === 'dark' ? 'dark' : undefined)); store.onChange(paintTheme); paintTheme();
const langs = $('[data-st-lang]'); $(`[value="${lang}"]`, langs).checked = true;
langs.addEventListener('change', (e) => { store.set('lang', e.target.value); location.href = e.target.value === 'ar' ? '/ar/account' : '/account'; });
{ const p = settings(); if (p) $('[data-st-place]').textContent = p.name; }

// ---- Account
const box = $('[data-acc]'); const msg = $('[data-acc-msg]'); const sheet = $('[data-del-sheet]'); closeOnBackdrop(sheet); $('[data-x]', sheet).addEventListener('click', () => sheet.close());
const say = (text, bad) => { msg.textContent = text; msg.className = `form-msg ${bad ? 'is-bad' : 'is-ok'}`; };
const show = (html, focus) => { box.innerHTML = html; if (focus) $(focus, box)?.focus(); $('[data-show-pw]', box)?.addEventListener('change', (e) => { for (const i of box.querySelectorAll('[data-pw]')) i.type = e.target.checked ? 'text' : 'password'; }); };
const emailField = (v = '') => `<div class="field"><label for="ac-email">${esc(t('Email'))}</label><input id="ac-email" type="email" autocomplete="username" maxlength="200" required value="${esc(v)}" dir="ltr"></div>`;
const pwField = (label, kind, help = '') => `<div class="field"><label for="ac-pw">${label}</label><input id="ac-pw" data-pw type="password" autocomplete="${kind}-password" maxlength="200" dir="ltr"${help ? ' aria-describedby="ac-pw-h"' : ''}>${help ? `<p class="help" id="ac-pw-h">${esc(help)}</p>` : ''}</div><label class="check"><input type="checkbox" data-show-pw><span>${esc(t('Show password'))}</span></label>`;
/** Runs a form's work once at a time and says what went wrong. */
function form(selector, work) {
  const f = $(selector, box); f.noValidate = true;
  f.addEventListener('submit', async (e) => { e.preventDefault(); const b = $('[type=submit]', f); if (b.disabled) return; b.disabled = true; say(t('One moment…')); try { await work(); } catch (err) { say(err.name === 'TimeoutError' || err instanceof TypeError ? t('The server could not be reached. Please try again in a minute.') : err.message, true); } finally { b.disabled = false; } });
}
const emailNow = () => $('#ac-email', box).value.trim();
async function entered(email, r) { keep({ token: r.token, email }); await member(); say(r.created ? t('Your account is ready.') : t('You are signed in.')); sync().then(paintSync, () => say(t('You are signed in, but syncing did not work yet. Your progress is safe on this device.'), true)); }

function signIn(email = '') {
  show(`<h3>${esc(t('Sign in'))}</h3><form data-in>${emailField(email)}${pwField(esc(t('Password')), 'current')}<p class="btn-row"><button class="btn btn-primary" type="submit">${esc(t('Sign in'))}</button><button class="btn btn-quiet" type="button" data-by-code>${esc(t('Email me a code instead'))}</button></p></form>
    <p class="acc-other"><button type="button" class="text-btn" data-forgot>${esc(t('Forgot your password?'))}</button><button type="button" class="text-btn" data-create>${esc(t('Create an account'))}</button></p>`);
  form('[data-in]', async () => { const e = emailNow(); const password = $('#ac-pw').value; if (!password) throw new Error(t('Type your password, or ask for a code.')); await entered(e, await api('/account/session', { method: 'POST', body: { email: e, password } })); });
  $('[data-by-code]', box).addEventListener('click', async (e) => { e.target.disabled = true; try { await code(emailNow(), 'in'); } catch (err) { say(err.message, true); e.target.disabled = false; } });
  $('[data-forgot]', box).addEventListener('click', () => forgot(emailNow())); $('[data-create]', box).addEventListener('click', () => create(emailNow()));
}
function forgot(email) {
  say(''); show(`<h3>${esc(t('Choose a new password'))}</h3><form data-f>${emailField(email)}<p class="btn-row"><button class="btn btn-primary" type="submit">${esc(t('Email me a code'))}</button><button class="btn btn-quiet" type="button" data-back>${esc(t('Back'))}</button></p></form>`, '#ac-email');
  form('[data-f]', () => code(emailNow(), 'reset')); $('[data-back]', box).addEventListener('click', () => { say(''); signIn(email); });
}
function create(email) {
  say(''); show(`<h3>${esc(t('Create an account'))}</h3><form data-c>${emailField(email)}${pwField(`${esc(t('Password'))} <span>${esc(t('(optional)'))}</span>`, 'new', t('At least 10 characters. Without one, we email you a code each time you sign in.'))}
    <label class="check"><input type="checkbox" data-adult><span>${esc(t('I am 18 or over, and I agree that my email address and the progress I sync are stored in my account.'))} <a href="${to('/privacy')}#account">${esc(t('What we store'))}</a></span></label>
    <p class="btn-row"><button class="btn btn-primary" type="submit">${esc(t('Email me a code'))}</button><button class="btn btn-quiet" type="button" data-back>${esc(t('I have an account'))}</button></p></form>`, '#ac-email');
  form('[data-c]', async () => { const password = $('#ac-pw').value; if (password && password.length < 10) throw new Error(t('Choose a password with at least 10 characters, or leave it empty.')); if (!$('[data-adult]', box).checked) throw new Error(t('Please tick the box first.')); await code(emailNow(), 'create', password || undefined); });
  $('[data-back]', box).addEventListener('click', () => { say(''); signIn(email); });
}
/** Sends a code, then asks for it. `why` is in, create or reset. */
async function code(email, why, password) {
  await api('/account/code', { method: 'POST', body: { email } });
  say(t('If that address is right, a six-digit code is on its way. It works for ten minutes.'));
  show(`<h3>${esc(t('Check your email'))}</h3><p class="help" dir="auto">${esc(email)}</p><form data-v><div class="field"><label for="ac-code">${esc(t('Six-digit code'))}</label><input id="ac-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" dir="ltr"></div>${why === 'reset' ? pwField(esc(t('New password')), 'new', t('At least 10 characters. Other devices will be signed out.')) : ''}
    <p class="btn-row"><button class="btn btn-primary" type="submit">${esc(why === 'create' ? t('Create my account') : why === 'reset' ? t('Save the new password') : t('Sign in'))}</button><button class="btn btn-quiet" type="button" data-back>${esc(t('Back'))}</button></p></form><p class="help">${esc(t('Nothing arrived after a minute? Look in the spam folder, or go back and ask again.'))}</p>`, '#ac-code');
  form('[data-v]', async () => {
    const pw = why === 'reset' ? $('#ac-pw').value : password; if (why === 'reset' && pw.length < 10) throw new Error(t('Choose a password with at least 10 characters.'));
    try { await entered(email, await api('/account/session', { method: 'POST', body: { email, code: $('#ac-code').value.trim(), ...(pw ? { password: pw } : {}), ...(why === 'create' ? { create: true, adult: true } : {}) } })); } catch (e) { if (e.code !== 'no_account') throw e; create(email); say(t('There is no account with this address yet. You can create one here.'), true); }
  });
  $('[data-back]', box).addEventListener('click', () => { say(''); if (session()) member(); else signIn(email); });
}

const PRIVATE = [['fasts', ['fasts'], t('My fasting record')], ['prayers', ['prayers'], t('My prayer record')], ['goals', ['intentions', 'change'], t('My intentions and 30-day goals')], ['map', ['map'], t('My Life Map')]];
const paintSync = () => { const s = session(); const el = $('[data-synced]', box); if (el && s) el.textContent = s.at ? t('Last synced {time}.', { time: new Date(s.at).toLocaleString(locale, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) }) : t('Not synced yet.'); };
async function member() {
  const s = session(); let me;
  try { me = await api('/account', { token: s.token }); } catch (e) { if (e.status === 401) { keep(null); signIn(s.email); say(t('Please sign in again.'), true); return; } me = null; }
  const PLAN = { free: t('Free'), plus: 'A.D.S Plus', family: 'A.D.S Family', academy: 'A.D.S Academy' }; const off = new Set(store.get('private', {}).keys ?? []);
  show(`<div class="acc-who"><span aria-hidden="true">${icon('user')}</span><p><strong dir="ltr">${esc(s.email)}</strong>${me ? `<small>${esc(t('Member since {date}', { date: new Date(me.created).toLocaleDateString(locale, { month: 'long', year: 'numeric' }) }))}</small>` : `<small>${esc(t('The server cannot be reached right now.'))}</small>`}</p>${me && me.role !== 'member' ? `<a class="btn btn-quiet btn-small" href="/admin">${icon('shield')}${esc(t('Administration'))}</a>` : ''}</div>
    <div class="acc-part"><h3>${esc(t('Your progress'))}</h3><p>${esc(t('While you are signed in, changes are saved to your account by themselves. Your location, reminders and Guide conversations stay on this device.'))}</p><p class="btn-row"><button type="button" class="btn btn-primary" data-sync>${icon('refresh')}${esc(t('Sync now'))}</button></p><p class="help" data-synced></p>
      <fieldset class="choices"><legend>${esc(t('Save in my account'))}</legend>${PRIVATE.map(([id, keys, label]) => `<label class="check"><input type="checkbox" data-pv="${id}"${off.has(keys[0]) ? '' : ' checked'}><span>${esc(label)}</span></label>`).join('')}<p class="help">${esc(t('Anything you untick stays on this device and is removed from your account.'))}</p></fieldset></div>
    <div class="acc-part"><h3>${esc(t('Membership'))}</h3><p>${esc(me ? t('Your plan: {plan}. Nothing is for sale at the moment, and worship tools stay free.', { plan: PLAN[me.plan] ?? me.plan }) : '')}</p></div>
    <div class="acc-part"><h3>${esc(t('Sign-in and security'))}</h3><p>${esc(me ? t('Signed in on {n}.', { n: count(me.devices, 'device') }) : '')}</p><p class="btn-row"><button type="button" class="btn btn-quiet" data-pw-change>${icon('lock')}${esc(me?.hasPassword ? t('Change password') : t('Add a password'))}</button><button type="button" class="btn btn-quiet" data-others>${esc(t('Sign out other devices'))}</button><button type="button" class="btn btn-quiet" data-out>${esc(t('Sign out'))}</button></p></div>
    <div class="acc-part"><h3>${esc(t('Your data'))}</h3><p class="btn-row"><button type="button" class="btn btn-quiet" data-dl>${icon('download')}${esc(t('Download everything'))}</button><button type="button" class="btn btn-danger" data-del>${icon('trash')}${esc(t('Delete account'))}</button></p></div>`);
  paintSync(); const on = (sel, f) => $(sel, box).addEventListener('click', async (e) => { e.currentTarget.disabled = true; const b = e.currentTarget; try { await f(); } catch (err) { if (err.status === 401) { keep(null); signIn(s.email); say(t('Please sign in again.'), true); return; } say(err.code ? err.message : t('The server could not be reached. Please try again in a minute.'), true); } finally { b.disabled = false; } });
  on('[data-sync]', async () => { await sync(); paintSync(); say(t('Synced just now.')); });
  on('[data-out]', async () => { await api('/account/session', { method: 'DELETE', token: s.token }).catch(() => {}); keep(null); signIn(s.email); say(t('Signed out. Your progress is still on this device.')); });
  on('[data-others]', async () => { await api('/account/others', { method: 'DELETE', token: s.token }); await member(); say(t('Other devices were signed out.')); });
  on('[data-pw-change]', async () => { await code(s.email, 'reset'); });
  on('[data-dl]', async () => { const d = await api('/account/export', { token: s.token }); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })); a.download = `ads-islam-account-${store.dayKey()}.json`; a.click(); say(t('A copy was saved to your downloads.')); });
  $('[data-del]', box).addEventListener('click', () => { $('[data-del-here]').checked = false; sheet.showModal(); });
}
box.addEventListener('change', (e) => { const id = e.target.dataset?.pv; if (!id) return; const keys = PRIVATE.filter(([x]) => !$(`[data-pv="${x}"]`, box).checked).flatMap(([, k]) => k); store.set('private', { keys, at: Date.now() }); toast(e.target.checked ? t('Will be saved in your account') : t('Stays on this device')); sync().then(paintSync, () => {}); });
$('[data-del-yes]').addEventListener('click', async (e) => {
  const s = session(); e.target.disabled = true;
  try { await api('/account', { method: 'DELETE', token: s.token }); keep(null); if ($('[data-del-here]').checked) store.wipe(); signIn(); say(t('Your account and everything stored in it were deleted.')); } catch { say(t('The account could not be deleted. Please try again.'), true); } finally { e.target.disabled = false; sheet.close(); }
});

const s = await status();
if (s?.features?.accounts) { $('[data-acc-off]').hidden = true; if (session()) { await member(); sync().then(paintSync, () => {}); } else signIn(); } else if (session()) { $('[data-acc-off]').hidden = true; await member(); } else $('[data-acc-wait]').textContent = s ? t('Accounts are not open yet. Everything on this website works without one, and your progress is kept in this browser.') : t('The account service cannot be reached right now. Everything else works without it, and your progress is kept in this browser.');
