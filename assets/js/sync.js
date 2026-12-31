// The signed-in session on this device, and keeping the account's copy of the progress up to date.
import * as store from './store.js';
import { api } from './ui.js';

const KEY = 'ads.session';
export const session = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
export const keep = (s) => { try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch { /* storage blocked: signed in for this page only */ } document.documentElement.toggleAttribute('data-signed', !!s); };

let running = null;
/** Joins this device's progress with the account's. Resolves to true when both are the same. */
export function sync() { running ??= run().finally(() => { running = null; }); return running; }
async function run() {
  for (let turn = 0; ; turn++) {
    const s = session(); if (!s) return false;
    try {
      const { data, rev } = await api('/account/progress', { token: s.token });
      if (rev !== s.rev) store.merge(data); // Only when another device wrote. Otherwise things deleted here would come back.
      const stamp = store.stamp(); const note = (o) => { if (session()?.token === s.token) keep({ ...session(), ...o }); }; // not after signing out in between
      if (rev !== s.rev || stamp !== s.stamp) { const r = await api('/account/progress', { method: 'PUT', token: s.token, body: { data: store.syncable(), base: rev } }); note({ rev: r.rev, stamp, at: Date.now() }); } else note({ at: Date.now() });
      return true;
    } catch (e) {
      if (e.code === 'changed' && turn < 3) continue; // another device saved in between: read again
      if (e.status === 401) keep(null);
      throw e;
    }
  }
}
/** Quietly, on every page while signed in: soon after a change, and when the last time was a while ago. */
export function follow() {
  let timer; const soon = (ms) => { clearTimeout(timer); timer = setTimeout(() => { const s = session(); if (s && (s.stamp !== store.stamp() || Date.now() - (s.at ?? 0) > 6e5)) sync().catch(() => { /* tried again after the next change */ }); }, ms); };
  store.onChange(() => soon(4000)); soon(1500);
  // The language chosen here is remembered in the account, for other devices and for emails.
  const s = session(); const lang = store.get('lang'); if (s && lang && lang !== s.lang) api('/account', { method: 'PUT', token: s.token, body: { lang } }).then(() => { const now = session(); if (now) keep({ ...now, lang }); }, () => { /* next time */ });
}
