// Offline support. Pages, styles and scripts come from the network first, so they always match each other.
// Fonts and images come from the cache first.
const VERSION = '19340808a29a';
const SHELL = ["/","/ar/","/ar/aboutquran","/ar/prayer","/ar/duas","/ar/journey","/ar/mushaf","/ar/plan","/ar/ramadan","/assets/js/ar.js","/assets/fonts/plex-arabic-400.woff2","/assets/fonts/plex-arabic-600.woff2","/assets/fonts/amiri-arabic.woff2","/aboutquran","/prayer","/duas","/journey","/learn","/mushaf","/plan","/ramadan","/404.html","/assets/css/site.css","/assets/js/theme.js","/assets/js/site.js","/assets/js/store.js","/tasbih","/ar/tasbih","/assets/js/tasbih.js","/assets/js/duas.js","/assets/js/article.js","/assets/js/remote.js","/assets/js/sync.js","/assets/js/join.js","/assets/js/prayer-core.js","/assets/js/prayer.js","/assets/js/ui.js","/assets/js/i18n.js","/assets/js/hijri.js","/assets/js/ics.js","/assets/js/mushaf.js","/assets/js/mushaf-data.js","/assets/js/plan.js","/assets/js/plan-core.js","/assets/img/icons.svg","/assets/img/emblem-96.webp","/assets/fonts/inter-latin.woff2","/assets/fonts/playfair-latin.woff2","/assets/fonts/amiri-quran.woff2"];
const CACHE = `ads-${VERSION}`;
const DATA = 'ads-data-1';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('ads-') && k !== CACHE && k !== DATA).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  if (e.request.mode === 'navigate') {
    // Queries and private text never become part of a cache key.
    const key = url.origin + url.pathname;
    e.respondWith(fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(key, copy)); }
      return res;
    }).catch(async () => (await caches.match(key)) ?? (await caches.match('/404.html')) ?? Response.error()));
    return;
  }
  if (url.pathname.startsWith('/assets/data/')) {
    e.respondWith(caches.open(DATA).then(async (c) => {
      const hit = await c.match(e.request);
      const fresh = fetch(e.request).then((res) => { if (res.ok) c.put(e.request, res.clone()); return res; });
      if (hit) { fresh.catch(() => {}); return hit; }
      return fresh;
    }));
    return;
  }
  if (/^\/assets\/(css|js|vendor)\//.test(url.pathname)) {
    e.respondWith(fetch(e.request).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return res; }).catch(async () => (await caches.match(e.request)) ?? Response.error()));
    return;
  }
  if (url.pathname.startsWith('/assets/')) {
    e.respondWith(caches.match(e.request).then((hit) => hit ?? fetch(e.request).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return res; })));
  }
});
// A prayer alert opens the prayer page.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((all) => all.find((c) => new URL(c.url).pathname.endsWith('/prayer'))?.focus() ?? self.clients.openWindow(e.notification.lang === 'ar' ? '/ar/prayer' : '/prayer')));
});
