// Runs on every page: menus, theme and offline support.
import * as store from './store.js';
import { $, $$, closeOnBackdrop } from './ui.js';
import { app } from './native.js';

const groups = $$('.nav-group');
const closeAll = (except) => groups.forEach((g) => { if (g !== except) { g.querySelector('button').setAttribute('aria-expanded', 'false'); g.querySelector('.nav-panel').hidden = true; } });
for (const g of groups) {
  const btn = $('button', g); const panel = $('.nav-panel', g);
  btn.addEventListener('click', () => { const open = btn.getAttribute('aria-expanded') === 'true'; closeAll(g); btn.setAttribute('aria-expanded', String(!open)); panel.hidden = open; });
  g.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { closeAll(); btn.focus(); } });
  g.addEventListener('focusout', (e) => { if (!g.contains(e.relatedTarget)) closeAll(); });
}
document.addEventListener('click', (e) => { if (!e.target.closest('.nav-group')) closeAll(); });

const menu = $('#menu'); const menuBtn = $('.menu-btn');
menuBtn?.addEventListener('click', () => { menu.showModal(); menuBtn.setAttribute('aria-expanded', 'true'); });
menu?.addEventListener('close', () => menuBtn.setAttribute('aria-expanded', 'false'));
$('[data-menu-close]')?.addEventListener('click', () => menu.close());
menu?.addEventListener('click', (e) => { if (e.target.closest('a')) menu.close(); });
if (menu) closeOnBackdrop(menu);

const toggles = $$('[data-theme-toggle]');
const paint = () => { const dark = store.get('theme') === 'dark'; if (dark) document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme; for (const x of toggles) x.setAttribute('aria-pressed', String(dark)); };
for (const x of toggles) x.addEventListener('click', () => { store.set('theme', store.get('theme') === 'dark' ? undefined : 'dark'); paint(); });
store.onChange(paint);
paint();

// The other language, on the same page where there is one. The choice is remembered.
for (const a of $$('[data-lang]')) a.addEventListener('click', () => {
  store.set('lang', a.dataset.lang);
  const same = (p) => p.replace(/^\/ar(?=\/)/, ''); if (same(a.pathname) !== same(location.pathname)) return;
  a.hash = location.hash; if (/\/(mushaf|prayer)$/.test(location.pathname)) a.search = location.search;
});

for (const d of $$('dialog.sheet')) { closeOnBackdrop(d); $('[data-close]', d)?.addEventListener('click', () => d.close()); }

if (app) import('./in-app.js'); // alerts, the back button, the version. The app carries its pages with it, so it needs no service worker
else if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => { /* offline support is optional */ }));

// Switches, a notice and texts from the administration.
import('./remote.js').then((r) => r.start()).catch(() => { /* the page is complete without them */ });

// Signed in: the menu with one's own pages, and the account's copy kept up to date.
try { if (localStorage.getItem('ads.session')) import('./member.js'); } catch { /* storage blocked */ }
