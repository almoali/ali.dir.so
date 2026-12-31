// Account and settings. The part about this device works without an account.
import * as store from './store.js';
import { $, $$, api, closeOnBackdrop, esc, icon, status, toast } from './ui.js';
import { keep, session, sync, wasEnded } from './sync.js';
import { settings } from './prayer-core.js';
import { emptyOut, size } from './library-core.js';
import { bring, emailIn, firstName, forget, form, handed, kept, leaveTo, localChats, money, newPassword, peeks, PLAN, problem, said, saving, secret, setSaving, speaker } from './identity.js';
import { count, lang, locale, t, to } from './i18n.js';
import { runningTrial } from './trial.js';
import { download } from './ics.js';
import { app } from './native.js';

const say = speaker($('[data-acc-msg]')); const msg = $('[data-acc-msg]'); const day = (v, o = { day: 'numeric', month: 'long', year: 'numeric' }) => new Date(v).toLocaleDateString(locale, o);
const loud = (text, bad) => { say(text, bad); msg.scrollIntoView({ block: 'center', behavior: 'smooth' }); };

// ---- This device
const call = $('#st-call'); call.value = store.get('profile', {}).name ?? '';
call.addEventListener('input', () => store.update('profile', {}, (p) => { const { name: _, ...rest } = p; const v = call.value.trim().slice(0, 40); return v ? { ...rest, name: v } : rest; }));
const theme = $('[data-st-theme]'); const paintTheme = () => { $(`input[value="${store.get('theme') === 'dark' ? 'dark' : 'light'}"]`, theme).checked = true; };
theme.addEventListener('change', (e) => store.set('theme', e.target.value === 'dark' ? 'dark' : undefined)); store.onChange(paintTheme); paintTheme();
const langs = $('[data-st-lang]'); $(`[value="${lang}"]`, langs).checked = true;
langs.addEventListener('change', async (e) => { store.set('lang', e.target.value); const s = session(); if (s) { await api('/account', { method: 'PUT', token: s.token, body: { lang: e.target.value } }).then(() => keep({ ...session(), lang: e.target.value }), () => {}); } location.href = e.target.value === 'ar' ? '/ar/account#prefs' : '/account#prefs'; });
{ const p = settings(); if (p) $('[data-st-place]').textContent = p.name; }

// ---- The account
let me = null; const token = () => session()?.token;
/** Runs one action from a button: once at a time, with an explanation when it fails. */
const press = (el, work, where = say) => el.addEventListener('click', async () => { if (el.disabled) return; el.disabled = true; try { await work(el); } catch (e) { if (e.status === 401) ended(); else where(said(e), true); } finally { el.disabled = false; } });
function ended() { forget(); me = null; paint(); loud(t('Please sign in again.'), true); }
const call1 = (path, method, body) => api(`/account${path}`, { method, body, token: token() });
async function load() { me = await api('/account', { token: token() }); const s = session(); keep({ ...s, email: me.email, name: me.name, plan: me.plan, lang: s.lang ?? me.lang }); }

function paint() {
  for (const x of $$('[data-member]')) x.hidden = !me; for (const x of $$('[data-guest]')) x.hidden = !!me; if (!me) return;
  const s = session();
  $('[data-p-name]').textContent = me.name || t('No name yet'); $('[data-p-email]').textContent = me.email; $('[data-p-since]').textContent = t('Member since {date}', { date: day(me.created, { month: 'long', year: 'numeric' }) });
  $('#st-name').value = me.name; $('[data-p-admin]').hidden = me.role === 'member'; $('[data-email-pw]').hidden = !me.hasPassword;
  for (const x of $$('[data-me-letter]')) x.textContent = [...(me.name || me.email)][0].toUpperCase(); for (const x of $$('[data-me-name]')) x.textContent = me.name || t('Your account');
  $('[data-pw-state]').textContent = me.hasPassword ? t('You have a password. You can always sign in with an emailed code as well.') : t('You have no password. You sign in with an emailed code, or with a connected account.'); $('[data-pw-label]').textContent = me.hasPassword ? t('Change my password') : t('Add a password');
  const NAME = { google: 'Google', apple: 'Apple' }; $('[data-ways-box]').hidden = !me.providers.length && !me.identities.length;
  $('[data-ways-list]').innerHTML = [...new Set([...me.providers, ...me.identities.map((i) => i.provider)])].map((p) => { const i = me.identities.find((x) => x.provider === p); return `<li><span><strong>${NAME[p]}</strong><small dir="auto">${i ? esc(i.email || t('Connected')) : esc(t('Not connected'))}</small></span><button type="button" class="btn btn-quiet btn-small" data-way="${p}" data-on="${i ? 1 : ''}">${esc(i ? t('Disconnect') : t('Connect'))}</button></li>`; }).join('');
  $('[data-devices]').innerHTML = me.devices.map((d) => `<li><span><strong>${esc(d.label || t('A browser'))}</strong><small>${esc(d.current ? t('This device') : d.seen ? t('Last used {date}', { date: day(d.seen, { day: 'numeric', month: 'long' }) }) : t('Signed in {date}', { date: day(d.started, { day: 'numeric', month: 'long' }) }))}</small></span>${d.current ? `<span class="tag is-on">${esc(t('Here'))}</span>` : `<button type="button" class="btn btn-quiet btn-small" data-device="${d.id}">${esc(t('Sign out'))}</button>`}</li>`).join(''); $('[data-others]').hidden = me.devices.length < 2;
  const p = store.get('private', {}); for (const b of $$('[name="where"]')) b.checked = b.value === saving(); for (const [id, keys] of Object.entries(PRIVATE)) $(`[data-pv="${id}"]`).checked = ASKED.includes(id) ? !!p.also?.includes(id) : !p.keys?.includes(keys[0]);
  $('[data-synced]').textContent = s.at ? t('Last saved {time}.', { time: new Date(s.at).toLocaleString(locale, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) }) : t('Not saved yet.'); $('[data-n-library]').textContent = count(size(), 'item');
}
const PRIVATE = { fasts: ['fasts'], prayers: ['prayers'], goals: ['intentions', 'change'], map: ['map'], tools: ['tasbih', 'names', 'alike', 'focus'], place: ['place', 'alerts'], evening: ['evening'], qada: ['qada'] }; const ASKED = ['place', 'evening', 'qada']; // only when ticked

form($('[data-f-name]'), async () => { const i = $('#st-name'); if (!i.value.trim()) throw problem(t('Please type your name.'), i); await call1('', 'PUT', { name: i.value }); store.update('profile', {}, (p) => ({ ...p, name: firstName(i.value) })); await load(); paint(); loud(t('Saved.')); }, loud);
form($('[data-f-email]'), async () => { const i = $('#st-email'); const pw = $('#st-epw'); await call1('/email', 'POST', { email: emailIn(i), ...(me.hasPassword ? { password: pw.value } : {}) }); $('[data-f-move]').hidden = false; $('#st-ecode').focus(); loud(t('We sent a code to the new address. It works for thirty minutes.')); }, loud);
const moved = async (body) => { const r = await call1('/email', 'PUT', body); keep({ ...session(), email: r.email }); $('[data-f-move]').hidden = true; $('[data-f-email]').reset(); await load(); paint(); loud(t('Your new address is confirmed. Other devices were signed out.')); };
form($('[data-f-move]'), async () => moved({ code: six($('#st-ecode')) }), loud);
const six = (i) => { const v = i.value.replace(/\D/g, ''); if (v.length !== 6) throw problem(t('Type the six digits from the email.'), i); return v; };

press($('[data-pw-change]'), async () => { await api('/account/code', { method: 'POST', body: { email: me.email, why: 'in', lang } }); $('[data-f-pw]').hidden = false; $('#st-pcode').focus(); loud(t('We sent a code to your email address.')); });
form($('[data-f-pw]'), async () => { const [c, n] = [$('#st-pcode'), $('#st-pnew')]; const r = await api('/account/session', { method: 'POST', body: { email: me.email, code: six(c), password: newPassword(n.value, n) } }); keep({ ...session(), token: r.token }); $('[data-f-pw]').reset(); $('[data-f-pw]').hidden = true; await load(); paint(); loud(t('Your new password is saved. Other devices were signed out.')); }, loud);
press($('[data-others]'), async () => { await call1('/others', 'DELETE'); await load(); paint(); loud(t('Other devices were signed out.')); });
$('[data-devices]').addEventListener('click', async (e) => { const b = e.target.closest('[data-device]'); if (!b) return; b.disabled = true; try { await call1(`/devices/${b.dataset.device}`, 'DELETE'); await load(); paint(); toast(t('That device was signed out')); } catch (x) { loud(said(x), true); b.disabled = false; } });
$('[data-ways-list]').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-way]'); if (!b) return; b.disabled = true;
  try { if (b.dataset.on) { await call1(`/identities/${b.dataset.way}`, 'DELETE'); await load(); paint(); toast(t('Disconnected')); } else { const challenge = await secret(); await leaveTo((await call1(`/identities/${b.dataset.way}`, 'POST', { challenge })).url); b.disabled = false; } } catch (x) { loud(said(x), true); b.disabled = false; }
});

// ---- What is saved
$('[data-private]').addEventListener('change', () => { const on = (id) => $(`[data-pv="${id}"]`).checked; const keys = Object.entries(PRIVATE).filter(([id]) => !ASKED.includes(id) && !on(id)).flatMap(([, k]) => k); store.set('private', { ...store.get('private', {}), keys, also: ASKED.filter(on).flatMap((id) => PRIVATE[id]), at: Date.now() }); save(); });
const save = () => sync().then(() => { paint(); toast(t('Saved')); }, (e) => { if (e.status === 401) ended(); else loud(said(e), true); });
press($('[data-sync]'), async () => { await sync(); paint(); toast(t('Saved')); });
for (const b of $$('[name="where"]')) b.addEventListener('change', async () => {
  setSaving(b.value); save(); if (b.value !== 'account') { loud(t('From now on, conversations stay on this device. The ones already in your account stay there until you delete them.')); return; }
  const n = await localChats(); if (!n || !confirm(t('Also move the {n} on this device to your account?', { n: count(n, 'conversation') }))) return;
  try { await bring(token()); chats(); toast(t('Moved to your account')); } catch (e) { loud(said(e), true); }
});

// ---- Membership
const STATUS = { active: t('Active'), trialing: t('Active'), past_due: t('Payment not received'), canceled: t('Ended'), unpaid: t('Ended'), paused: t('Paused'), incomplete: t('Waiting for the first payment'), incomplete_expired: t('Not completed') };
const PAID = { paid: t('Paid'), pending: t('Waiting'), refunded: t('Refunded'), partially_refunded: t('Partly refunded'), void: t('Cancelled') }; const REASON = { subscription_create: t('First payment'), subscription_cycle: t('Renewal'), subscription_update: t('Change of plan') };
let plan = null;
async function membership(fresh) { plan = await api(`/account/membership${fresh ? '?fresh=1' : ''}`, { token: token() }); paintPlan(); return plan; }
function paintPlan() {
  const { subscription: s, access: a, payments, family: f, manage } = plan; const live = s && s.accessUntil && new Date(s.accessUntil) > new Date(); const name = a.via === 'family' ? PLAN.family : PLAN[a.plan] ?? a.plan;
  const line = a.plan === 'free' ? s ? t('Your paid plan has ended. Nothing you saved was deleted, and everything free keeps working.') : t('Everything for worship and learning is included.') : a.via === 'family' ? t('You have a seat in a family plan. The person who pays for it cannot see your progress, library or conversations.') : a.via === 'trial' ? t('You are trying A.D.S Plus.') : a.via === 'granted' ? a.until ? t('Given to you by A.D.S Islam until {date}. Nothing is charged.', { date: day(a.until) }) : t('Given to you by A.D.S Islam. Nothing is charged.') : s?.status === 'past_due' ? t('Your last payment did not go through. Please check your card before {date}, when the plan ends.', { date: day(s.accessUntil) }) : s?.endsAtRenewal ? t('Your plan ends on {date}. Nothing more will be charged.', { date: day(s.renews) }) : t('Renews on {date}.', { date: day(s.renews) });
  $('[data-plan-now]').innerHTML = `<p class="plan-name"><strong>${esc(name)}</strong>${live && a.via === 'subscription' ? `<span class="tag${s.status === 'past_due' ? '' : ' is-on'}">${esc(s.endsAtRenewal ? t('Ending') : STATUS[s.status] ?? s.status)}</span>` : ''}</p><p>${esc(line)}</p>${s?.next && s.next !== s.plan ? `<p class="help">${esc(t('Changes to {plan} on {date}.', { plan: PLAN[s.next], date: day(s.renews) }))}</p>` : ''}
    <p class="btn-row"><a class="btn btn-quiet" href="${to('/plans')}">${esc(live ? t('Change plan') : t('See the plans'))}</a>${live && manage ? `<button type="button" class="btn btn-quiet web-only" data-card>${esc(t('Change my card'))}</button>${s.endsAtRenewal ? `<button type="button" class="btn btn-primary web-only" data-stay>${esc(t('Keep my plan'))}</button>` : `<button type="button" class="btn btn-quiet" data-cancel>${esc(t('Cancel my plan'))}</button>`}` : ''}</p>`;
  const box = $('[data-plan-trial]'); box.innerHTML = ''; if (plan.trial?.active && a.via === 'trial') runningTrial(box, plan.trial, async (_, text) => { await membership(); if (text) loud(text); });
  $('[data-plan-pay]').innerHTML = payments.length ? `<h3>${esc(t('Payments'))}</h3><div class="table-scroll" tabindex="0" role="region" aria-label="${esc(t('Payments'))}"><table class="pay-table"><thead><tr><th scope="col">${esc(t('Date'))}</th><th scope="col">${esc(t('For'))}</th><th scope="col">${esc(t('Amount'))}</th><th scope="col">${esc(t('Status'))}</th><td></td></tr></thead><tbody>${payments.map((p) => `<tr><td>${esc(day(p.paid_at, { day: 'numeric', month: 'short', year: 'numeric' }))}</td><td>${esc(REASON[p.reason] ?? t('Payment'))}</td><td>${esc(money(p.amount, p.currency))}${p.refunded ? `<small>${esc(t('{n} returned', { n: money(p.refunded, p.currency) }))}</small>` : ''}</td><td>${esc(PAID[p.status] ?? p.status)}</td><td>${p.status === 'pending' || !manage ? '' : `<button type="button" class="text-btn" data-receipt="${esc(p.id)}">${esc(t('Receipt'))}</button>`}</td></tr>`).join('')}</tbody></table></div>` : '';
  const owns = a.plan === 'family' && a.via !== 'family';
  $('[data-plan-family]').innerHTML = f.member ? `<h3>${esc(t('Your family plan'))}</h3><p>${esc(t('Your seat comes from {name}.', { name: f.member.name || f.member.email }))}</p><p class="btn-row"><button type="button" class="btn btn-quiet" data-leave>${esc(t('Leave this family plan'))}</button></p>`
    : owns || f.seats.length ? `<h3>${esc(t('Your family'))}</h3><p>${esc(t('{a} of {b} seats used. Everyone has their own private account.', { a: f.seats.length, b: f.max }))}</p><ul class="set-rows">${f.seats.map((x) => `<li><span><strong>${esc(x.name || x.email)}</strong><small${x.name ? ' dir="ltr"' : ''}>${esc(x.joined ? x.name ? x.email : t('Joined') : x.expired ? t('The invitation has expired') : t('Invited, waiting for an answer'))}</small></span><button type="button" class="btn btn-quiet btn-small" data-seat="${x.id}">${esc(t('Remove'))}</button></li>`).join('')}</ul>${owns && f.seats.length < f.max ? `<form data-invite class="inline-form"><label class="sr" for="fam-email">${esc(t('Email address of the person to invite'))}</label><input id="fam-email" type="email" maxlength="200" dir="ltr" placeholder="name@example.com"><button class="btn btn-primary" type="submit">${esc(t('Invite'))}</button></form>` : ''}` : '';
  const act = (sel, f2) => { const el = $(sel); if (el) press(el, f2, loud); }; const put = (body) => call1('/membership', 'PUT', body).then((r) => { plan = { ...plan, ...r }; paintPlan(); });
  act('[data-card]', async () => location.assign((await call1('/membership/card', 'POST')).url));
  act('[data-cancel]', async () => { if (!confirm(t('Cancel your plan? You keep it until {date}, and nothing more is charged.', { date: day(s.renews) }))) return; await put({ action: 'cancel' }); loud(t('Your plan is cancelled. You keep it until {date}.', { date: day(s.renews) })); });
  act('[data-stay]', async () => { await put({ action: 'keep' }); loud(t('Your plan continues.')); });
  act('[data-leave]', async () => { if (!confirm(t('Leave this family plan? You go back to the free plan, and nothing you saved is deleted.'))) return; await call1('/family/me', 'DELETE'); await load(); paint(); await membership(); });
  for (const b of $$('[data-receipt]')) press(b, async () => { const w = open('', '_blank'); try { const { url } = await call1(`/payments/${b.dataset.receipt}/receipt`, 'GET'); if (w) { w.opener = null; w.location = url; } else location.assign(url); } catch (e) { w?.close(); throw e; } }, loud);
  for (const b of $$('[data-seat]')) press(b, async () => { plan.family = await call1(`/family/${b.dataset.seat}`, 'DELETE'); paintPlan(); }, loud);
  const inv = $('[data-invite]'); if (inv) form(inv, async () => { plan.family = await call1('/family', 'POST', { email: emailIn($('#fam-email')) }); paintPlan(); loud(t('The invitation was sent. It works for fourteen days.')); }, loud);
}
/** Back from the payment page. The plan starts when the provider has confirmed it to our server, not before. */
async function paid() {
  history.replaceState(null, '', `${location.pathname}#plan`); loud(t('Waiting for the payment to be confirmed…'));
  for (let i = 0; i < 12; i++) { const p = await membership(true).catch(() => null); if (p?.access.via === 'subscription') { await load(); paint(); loud(t('Your payment is confirmed. {plan} is active.', { plan: PLAN[p.access.plan] })); return; } await new Promise((ok) => { setTimeout(ok, 2500); }); }
  loud(t('The payment is not confirmed yet. If you completed it, your plan starts by itself as soon as it is. You do not need to pay again.'), true);
}

// ---- Data
const chats = async () => { const n = (await api('/account/conversations', { token: token() }).catch(() => null))?.rows.length; $('[data-n-chats]').textContent = n === undefined ? '' : t('{n} in your account', { n: count(n, 'conversation') }); };
press($('[data-dl]'), async () => { const d = await api('/account/export', { token: token() }); download(JSON.stringify(d, null, 2), `ads-islam-account-${store.dayKey()}.json`, 'application/json'); if (!app) loud(t('A copy was saved to your downloads.')); }, loud);
press($('[data-del-chats]'), async () => { if (!confirm(t('Delete every Guide conversation in your account? This cannot be undone.'))) return; await call1('/conversations', 'DELETE'); try { sessionStorage.removeItem('ads.chat'); } catch { /* nothing kept */ } await chats(); loud(t('Your Guide conversations were deleted.')); }, loud);
press($('[data-del-library]'), async () => { if (!confirm(t('Delete everything in your library, with your notes? This cannot be undone.'))) return; emptyOut(); await sync(); paint(); loud(t('Your library is empty now.')); }, loud);
const sheet = $('[data-del-sheet]'); closeOnBackdrop(sheet); for (const x of $$('[data-x]', sheet)) x.addEventListener('click', () => sheet.close()); const delSay = speaker($('[data-del-msg]'));
$('[data-del]').addEventListener('click', () => { $('#del-word').value = ''; $('[data-del-here]').checked = false; delSay(); sheet.showModal(); });
press($('[data-del-yes]'), async () => { const i = $('#del-word'); if (i.value.trim().toLowerCase() !== me.email) { i.focus(); throw new Error(t('That is not the address of this account.')); } delSay(t('One moment…')); await call1('', 'DELETE'); forget({ clean: $('[data-del-here]').checked }); me = null; sheet.close(); paint(); loud(t('Your account and everything stored in it were deleted.')); }, delSay);
form($('[data-f-help]'), async () => { const i = $('#hp-text'); if (i.value.trim().length < 10) throw problem(t('Please write a few more words.'), i); await call1('/support', 'POST', { topic: $('#hp-topic').value, message: i.value }); $('[data-f-help]').reset(); loud(t('Your message was sent. We answer by email.')); }, loud);

// ---- An invitation to a family plan
let invitation = null; const box = $('[data-invited]');
async function invited() {
  try { invitation = sessionStorage.getItem('ads.family'); } catch { /* blocked */ } if (!invitation) return;
  if (!me) { $('[data-acc-wait]').textContent = t('To accept the invitation to a family plan, sign in or create an account with the address it was sent to.'); return; }
  try { const r = await call1('/family/look', 'POST', { invitation }); $('[data-inv-text]').textContent = r.forYou ? t('{name} ({email}) has a seat for you in A.D.S Family.', { name: r.from, email: r.address }) : t('This invitation was sent to another email address. Sign in with that one, or ask for a new invitation.'); $('[data-inv-yes]').hidden = !r.forYou; box.hidden = false; } catch (e) { sessionStorage.removeItem('ads.family'); loud(said(e), true); }
}
press($('[data-inv-yes]'), async () => { await call1('/family/accept', 'POST', { invitation }); sessionStorage.removeItem('ads.family'); box.hidden = true; await load(); paint(); await membership(); loud(t('You now have a seat in the family plan.')); }, loud);
$('[data-inv-no]').addEventListener('click', () => { sessionStorage.removeItem('ads.family'); box.hidden = true; });

// ---- Beginning
peeks(); const h = handed(); if (h.family) { try { sessionStorage.setItem('ads.family', h.family); } catch { /* blocked */ } }
const wait = $('[data-acc-wait]'); const s = await status(); const on = !!s?.features?.accounts;
const over = () => { me = null; wasEnded(); wait.textContent = t('You were signed out. Please sign in again.'); };
if (session() && on) { try { await load(); } catch (e) { if (e.status === 401) { forget(); over(); } else wait.textContent = said(e); } } else if (!session() && wasEnded()) over();
addEventListener('ads:ended', () => { over(); paint(); });
paint();
if (me) {
  const jobs = [membership().catch((e) => loud(said(e), true)), chats(), sync().then(paint, () => {})]; const q = new URLSearchParams(location.search);
  if (h.move) await moved({ link: h.move }).catch((e) => loud(said(e), true));
  if (h.link) await api('/auth/collect', { method: 'POST', token: token(), body: { kind: 'link', code: h.link, verifier: kept() } }).then(async () => { await load(); paint(); loud(t('Connected. You can use it to sign in from now on.')); }, (e) => loud(said(e), true));
  if (h.auth && h.auth !== 'cancelled') loud(t('Connecting did not work. Please try again.'), true);
  await Promise.all(jobs); if (q.has('paid')) paid();
} else if (on) { if (wait.textContent === t('Checking…')) wait.textContent = h.move ? t('Sign in on this device first, and then open the link in the email again.') : t('You never need an account to pray, read or learn here. It keeps your progress, library and conversations on every device.'); $('[data-acc-in]').hidden = false; if (s.registration === false) $('[data-to-new]').hidden = true; } else wait.textContent = s ? t('Accounts are not open yet. Everything on this website works without one, and your progress is kept in this browser.') : t('The account service cannot be reached right now. Everything else works without it, and your progress is kept in this browser.');
await invited();
if (location.hash) $(`[id="${CSS.escape(location.hash.slice(1))}"]`)?.scrollIntoView();
addEventListener('ads:account', () => { if (session()) load().then(() => { paint(); return membership(); }).catch(() => { /* shown again when the page is opened */ }); });
