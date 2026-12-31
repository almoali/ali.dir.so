// What every page about accounts shares: forms that behave, signing in, and leaving again.
import * as store from './store.js';
import { $, $$, API, api, esc } from './ui.js';
import { keep, session, sync } from './sync.js';
import { lang, t, to } from './i18n.js';
import { app, call } from './native.js';

/** The name to greet someone by. Abdul Rahman, Abu Bakr and عبد الله are one name and are never cut in two. */
export const firstName = (full) => (String(full ?? '').trim().replace(/\s+/g, ' ').match(/^(?:(?:abd|عبد) (?:al|el|ar|as|ur) \S+|(?:abd\S{0,2}|abu|umm?|عبد|أبو|ابو|أم|ام) \S+|\S+)/i)?.[0] ?? '').slice(0, 40);
/** A message for the person, and the field it is about. */
export const problem = (text, field) => Object.assign(new Error(text), { field });
export const said = (e) => (e.name === 'TimeoutError' || e instanceof TypeError ? t('The server could not be reached. Please try again in a minute.') : e.message);
export const PASSWORD = 10;
/** Checks before anything is sent. The server checks again. */
export function newPassword(value, field, { optional = false } = {}) { if (optional && !value) return undefined; if (value.length < PASSWORD) throw problem(optional ? t('Choose a password with at least 10 characters, or leave it empty.') : t('Choose a password with at least 10 characters.'), field); return value; }
export function emailIn(input) { const v = input.value.trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw problem(t('Enter an email address, for example name@example.com.'), input); return v; }

/** Buttons that show a password while it is being typed. */
export function peeks(root = document) { for (const b of $$('[data-peek]', root)) { if (b.dataset.on) continue; b.dataset.on = '1'; b.addEventListener('click', () => { const i = b.closest('.pw').querySelector('input'); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.setAttribute('aria-pressed', String(show)); }); } }
/** Runs a form's work once at a time, shows that it is busy, and says beside the field what went wrong. */
export function form(f, work, say) {
  f.noValidate = true;
  f.addEventListener('input', (e) => e.target.removeAttribute?.('aria-invalid'));
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const b = $('[type=submit]', f); if (b.getAttribute('aria-busy') === 'true') return; b.setAttribute('aria-busy', 'true'); $$('[aria-invalid]', f).forEach((x) => x.removeAttribute('aria-invalid')); say(t('One moment…'));
    try { await work(); } catch (err) { say(said(err), true); if (err.field) { err.field.setAttribute('aria-invalid', 'true'); err.field.focus(); } } finally { b.removeAttribute('aria-busy'); }
  });
}
export const speaker = (p) => (text = '', bad = false) => { p.textContent = text; p.className = `form-msg${text ? bad ? ' is-bad' : ' is-ok' : ''}`; };

/** Only a page of this website, so a link can never send someone elsewhere after signing in. */
export function nextPage(fallback = '/journey') { const n = new URLSearchParams(location.search).get('next') ?? ''; return to(/^\/[\w-]*(?:\?[\w=&-]*)?$/.test(n) ? n : fallback); }

// ---- Signing in. The device remembers whose progress it holds, so two people's never mix.
const OWNER = 'ads.owner';
const owner = () => { try { return localStorage.getItem(OWNER); } catch { return null; } };
/** Resolves to the account, or throws `other` when the progress here belongs to someone else's account. */
export async function enter(token, { replace = false } = {}) {
  const me = await api('/account', { token }); const was = owner();
  if (was && was !== me.id && !replace) throw Object.assign(new Error('other'), { code: 'other', me, token });
  if (was && was !== me.id) store.wipe();
  keep({ token, email: me.email, name: me.name, lang: me.lang }); try { localStorage.setItem(OWNER, me.id); } catch { /* storage blocked */ }
  if (session()?.token !== token) throw new Error(t('Your browser is blocking storage, so it cannot keep you signed in. Allow storage for this website and try again.'));
  if (me.name && !store.get('profile', {}).name) store.update('profile', {}, (p) => ({ ...p, name: firstName(me.name) }));
  await sync().catch(() => { /* tried again on every page */ }); return me;
}
/** Leaves the account on this device. With `clean`, its progress goes from the device as well. */
export async function leave({ clean = false } = {}) {
  const s = session(); if (!s) return;
  await Promise.race([sync(), new Promise((_, no) => { setTimeout(no, 5000); })]).catch(() => { /* the last changes stay on the device */ });
  await api('/account/session', { method: 'DELETE', token: s.token, timeout: 8000 }).catch(() => {}); forget({ clean });
}
export function forget({ clean = false } = {}) { keep(null); try { sessionStorage.removeItem('ads.chat'); if (clean) { store.wipe(); localStorage.removeItem(OWNER); } } catch { /* nothing kept */ } }

// ---- Google and Apple. The secret stays in this tab; only its fingerprint travels.
const SECRET = 'ads.secret'; const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export async function secret() { const v = b64(crypto.getRandomValues(new Uint8Array(32))); sessionStorage.setItem(SECRET, v); return b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))); }
export const kept = () => sessionStorage.getItem(SECRET) ?? '';
export async function away(provider) { const challenge = await secret(); sessionStorage.setItem('ads.next', nextPage()); leaveTo(`${API}/api/auth/${provider}/start?${new URLSearchParams({ challenge, site: location.origin, lang })}`); }
/** To Google or Apple. From the app this opens the phone's own browser, as both ask for; in-app.js brings the person back. */
export const leaveTo = (url) => (app ? call('Browser', 'open', { url }) : location.assign(url));
/** What follows # in the address, taken out of it at once so that it stays in no history. */
export function handed() { const h = Object.fromEntries(new URLSearchParams(location.hash.slice(1))); if (Object.keys(h).some((k) => ['reset', 'in', 'new', 'auth', 'link', 'move', 'family'].includes(k))) { history.replaceState(null, '', location.pathname + location.search); return h; } return {}; }

/** Conversations with the Guide that this browser holds from before. */
export async function bring(token) {
  const g = await import('./guide-store.js'); const chats = g.localChats(); if (!chats.length) return 0; let n = 0;
  for (let i = 0; i < chats.length; i += 5) { const part = chats.slice(i, i + 5); n += (await api('/account/conversations', { method: 'POST', token, body: { conversations: part.map((c) => ({ title: c.title, at: c.at, messages: c.messages })) } })).added; g.dropLocal(part.map((c) => c.id)); }
  return n;
}
export const localChats = async () => (await import('./guide-store.js')).localChats().length;
/** Whether Guide conversations are saved in the account: 'account', 'device', or undefined when not chosen yet. */
export const saving = () => store.get('private', {}).guide;
export const setSaving = (guide) => store.set('private', { keys: [], ...store.get('private', {}), guide, at: Date.now() });

export const money = (amount, currency = 'gbp') => (amount / 100).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', { style: 'currency', currency: currency.toUpperCase(), ...(lang === 'ar' ? { currencyDisplay: 'name' } : {}) }); // in Arabic the name, because “£” could be read as Egyptian pounds
export const PLAN = { free: t('Free'), plus: 'A.D.S Plus', family: 'A.D.S Family' };
export const initial = (s) => esc([...(s.name || s.email || '?').trim()][0]?.toUpperCase() ?? '?');
