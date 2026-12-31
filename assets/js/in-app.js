// Runs on every page inside the Android and iPhone app, and never on the website.
import * as store from './store.js';
import { $, esc, icon } from './ui.js';
import { t, to } from './i18n.js';
import { app, call, heard } from './native.js';
import { config } from './remote.js';

// ---- Alerts: set again at the start, when the app comes back, and when the place or the settings change
const arm = () => import('./alerts.js').then((x) => x.arm()).catch(() => { /* at the next start */ });
arm(); store.onChange(arm); heard('App', 'appStateChange', (s) => { if (s.isActive) arm(); });
const page = /^(\/ar)?\/[a-z0-9-]*(\?p=[a-z]+)?(#[a-z-]+)?$/; // an alert opens a page of the app and nothing else
heard('LocalNotifications', 'localNotificationActionPerformed', (e) => { const url = e?.notification?.extra?.url; if (page.test(url ?? '')) location.assign(url); });

// ---- The back button of Android closes what is open, then goes back, then leaves the app without ending it
if (app === 'android') heard('App', 'backButton', ({ canGoBack }) => { const d = $('dialog[open]'); if (d) d.close(); else if (canGoBack) history.back(); else call('App', 'minimizeApp').catch(() => {}); });

// ---- No fade between pages on Android. When the app comes back from the browser, a fade can end the process that draws the pages:
// 3 times in 5 on Android 16 with web view 133, and never without the fade.
if (app === 'android') addEventListener('pageswap', (e) => { e.viewTransition?.skipTransition(); });

// ---- Back from signing in with Google or Apple in the phone's browser. What arrives works only together with a secret that this page kept.
heard('App', 'appUrlOpen', ({ url }) => {
  const m = /^so\.dir\.ali\.app:\/\/open((?:\/ar)?\/(?:sign-in|account))#([\w=&.-]+)$/.exec(url ?? ''); if (!m) return;
  if (app === 'ios') call('Browser', 'close').catch(() => {}); location.replace(`${m[1]}?back=${Date.now()}#${m[2]}`);
});

// ---- The clock and battery signs stay readable in light and dark
const bars = () => call('SystemBars', 'setStyle', { style: document.documentElement.dataset.theme === 'dark' ? 'DARK' : 'LIGHT' }).catch(() => {});
bars(); new MutationObserver(bars).observe(document.documentElement, { attributeFilter: ['data-theme'] });

// ---- The version. A notice, never a lock: prayer times, the Quran and everything on the phone keep working in every version.
const parts = (v) => String(v).split('.').map((x) => parseInt(x, 10) || 0);
export const older = (a, b) => { const [x, y] = [parts(a), parts(b)]; for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) < (y[i] ?? 0); return false; };
const STORE = { android: /^https:\/\/play\.google\.com\//, ios: /^https:\/\/apps\.apple\.com\// };
async function version() {
  const [{ version: mine }, c] = await Promise.all([call('App', 'getInfo'), config()]); const x = c.app; if (!x) return;
  const must = x.min && older(mine, x.min); if (!must && !(x.latest && older(mine, x.latest))) return; const key = `${must ? 'min' : 'new'} ${must ? x.min : x.latest}`; if (!must && localStorage.getItem('ads.update') === key) return;
  const p = document.createElement('div'); p.className = 'site-notice update'; p.setAttribute('role', 'status'); const link = STORE[app].test(x.url ?? '') ? ` <a href="${esc(x.url)}" rel="noopener external">${esc(t('Update the app'))}</a>` : '';
  p.innerHTML = `${icon('info')}<p>${esc(must ? t('This version of the app is too old for your account and the Guide. Everything on your phone keeps working. Please update when you can.') : t('A new version of the app is ready.'))}${link}</p>${must ? '' : `<button type="button" class="icon-btn" aria-label="${esc(t('Close'))}">${icon('close')}</button>`}`;
  $('button', p)?.addEventListener('click', () => { localStorage.setItem('ads.update', key); p.remove(); }); $('#main')?.before(p);
}
version().catch(() => { /* without a connection there is nothing to compare */ });
