// The signed-in session on this device, and keeping the account's copy of the progress up to date.
import * as store from './store.js';
import { API, api } from './ui.js';
import { app, held, hold, none } from './native.js';

const KEY = 'ads.session';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
/** In the app the key itself is kept in the phone's secure storage, and only the rest lies here. */
export const session = () => { const s = read(); return s && app ? held() ? { ...s, token: held() } : null : s; };
export const keep = (s) => { if (app) hold(s?.token ?? null); try { if (s) { localStorage.setItem(KEY, JSON.stringify(app ? { ...s, token: undefined } : s)); localStorage.removeItem('ads.ended'); } else localStorage.removeItem(KEY); } catch { /* storage blocked: signed in for this page only */ } document.documentElement.toggleAttribute('data-signed', !!s); };
if (app && held() && !read()) hold(null); // an iPhone keeps the key even after the app was deleted
if (app && read() && !held()) { if (none()) localStorage.removeItem(KEY); document.documentElement.removeAttribute('data-signed'); } // signed out, and the phone closed the app before the page had written that down

/** True once after this device was signed out from somewhere else, so that a page can say so. */
export const wasEnded = () => { try { const was = localStorage.getItem('ads.ended'); localStorage.removeItem('ads.ended'); return !!was; } catch { return false; } };
function end() { keep(null); try { localStorage.setItem('ads.ended', '1'); } catch { /* only the message is missing */ } dispatchEvent(new CustomEvent('ads:ended')); }

let running = null;
/** Joins this device's progress with the account's. Resolves to true when both are the same. */
export function sync() { running ??= run().finally(() => { running = null; }); return running; }
async function run() {
  for (let turn = 0; ; turn++) {
    const s = session(); if (!s) return false;
    try {
      const { data, rev } = await api('/account/progress', { token: s.token });
      if (rev !== s.rev) store.merge(data); // Only when another device wrote. Otherwise things deleted here would come back.
      const stamp = store.stamp(); const mine = store.outgoing(data); const note = (o) => { if (session()?.token === s.token) keep({ ...session(), ...o }); }; // not after signing out in between
      if (mine) { const r = await api('/account/progress', { method: 'PUT', token: s.token, body: { data: mine, base: rev } }); note({ rev: r.rev, stamp, at: Date.now() }); } else note({ rev, stamp, at: Date.now() });
      return true;
    } catch (e) {
      if (e.code === 'changed' && turn < 3) continue; // another device saved in between: read again
      if (e.status === 401 && session()?.token === s.token) end();
      throw e;
    }
  }
}
/** Quietly, on every page while signed in: soon after a change here, at once after a change on another device, and when
 *  the page is opened again or the connection is back. Changes made without a connection wait here until then. */
export function follow() {
  let timer; const quiet = () => { /* tried again after the next change, or when the connection is back */ };
  const soon = (ms, asked = false) => { clearTimeout(timer); timer = setTimeout(() => { const s = session(); if (s && navigator.onLine !== false && (asked || s.stamp !== store.stamp() || Date.now() - (s.at ?? 0) > 6e5)) sync().catch(quiet); }, ms); };
  store.onChange(() => soon(4000)); soon(1500); addEventListener('online', () => soon(500, true)); addEventListener('pageshow', (e) => { if (e.persisted) soon(300, true); });
  listen((type) => { if (type === 'progress') soon(300, true); else dispatchEvent(new CustomEvent(`ads:${type}`)); }, () => soon(300, true));
  // The language chosen here is remembered in the account, for other devices and for emails.
  const s = session(); const lang = store.get('lang'); if (s && lang && lang !== s.lang) api('/account', { method: 'PUT', token: s.token, body: { lang } }).then(() => { const now = session(); if (now) keep({ ...now, lang }); }, () => { /* next time */ });
}
/** Keeps a line to the server open while the page can be seen, on which it says that something changed elsewhere,
 *  and at the beginning which copy the account holds, in case something changed while no line was open. */
function listen(heard, caughtUp) {
  let line = null; let wait = 0; let timer; let missed = false;
  const close = () => { clearTimeout(timer); line?.abort(); line = null; }; const later = () => { wait = Math.min(300_000, (wait || 2500) * 2); clearTimeout(timer); timer = setTimeout(open, wait * (0.8 + Math.random() * 0.4)); };
  async function open() {
    const s = session(); if (!s || line || document.hidden || navigator.onLine === false) return; const mine = new AbortController(); line = mine; let status = 0;
    try {
      const res = await fetch(`${API}/api/account/live`, { headers: { authorization: `Bearer ${s.token}` }, signal: mine.signal, cache: 'no-store' }); status = res.status; if (!res.ok || !res.body) throw new Error(String(status));
      const text = res.body.pipeThrough(new TextDecoderStream()).getReader(); let rest = '';
      for (;;) { const { value, done } = await text.read(); if (done) break; const lines = (rest + value).split('\n'); rest = lines.pop(); for (const l of lines) if (l) { const { type, rev } = JSON.parse(l); if (type !== 'hello') heard(type); else { wait = 0; if (rev === undefined ? missed : rev !== session()?.rev) caughtUp(); missed = true; } } }
    } catch { /* the line broke, or there is no server yet */ }
    if (line !== mine) return; line = null; if (status === 401) caughtUp(); else later(); // 401: signed out elsewhere, which the next sync finds and says
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) close(); else { wait = 0; open(); } }); addEventListener('online', () => { wait = 0; clearTimeout(timer); open(); }); addEventListener('pagehide', close); setTimeout(open, 1200);
}
