// What the tests ask of the app. This runs inside the real app, on the page that is open: on Android through the debugging
// connection of the web view, on the iPhone as a script that only test builds accept. No step pretends anything.
globalThis.T = (() => {
  const $ = (s) => document.querySelector(s); const nap = (ms) => new Promise((r) => { setTimeout(r, ms); });
  const until = async (f, what, ms = 15000) => { const end = Date.now() + ms; for (;;) { const v = await f(); if (v) return v; if (Date.now() > end) throw new Error(`waited for ${what}`); await nap(100); } };
  const mod = (n) => import(new URL(`/assets/js/${n}.js`, location.href).href); const LN = (m, o = {}) => Capacitor.nativePromise('LocalNotifications', m, o);
  const type = (sel, v) => { const e = $(sel); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
  return {
    where: () => ({ path: location.pathname + location.search, origin: location.origin, ready: document.documentElement.dataset.started === undefined ? 'starting' : document.readyState, app: document.documentElement.dataset.app ?? null, title: document.title, took: Number(document.documentElement.dataset.started ?? 0) }),
    go: (to) => { setTimeout(() => location.assign(to), 20); return true; },
    async shell() {
      const css = getComputedStyle($('.site-header')); const img = document.createElement('img'); img.src = '/assets/img/icon-192.png'; await img.decode();
      return { secure: isSecureContext, subtle: !!globalThis.crypto?.subtle, sticky: css.position, icon: img.naturalWidth, font: await document.fonts.load('16px Inter').then((f) => f.length > 0, () => false), app: (await mod('native')).app, plans: [...document.querySelectorAll('a[href$="/plans"]')].filter((a) => a.offsetParent).length, only: [...document.querySelectorAll('.web-only')].filter((a) => a.offsetParent).length };
    },
    /** Opens addresses as the pages of the website link them. */
    async pages(list) { const out = {}; for (const p of list) { const r = await fetch(p); const d = new DOMParser().parseFromString(await r.text(), 'text/html'); out[p] = d.querySelector('h1')?.textContent.trim() ?? null; } return out; },
    data: async () => { const c = await fetch('/assets/data/surahs.json'); return (await c.json()).length; },
    async place(p) { (await mod('store')).set('place', p); return true; },
    async locate() { await until(() => $('[data-geo]'), 'the page'); $('[data-geo]').click(); return until(() => (!$('[data-times]').hidden && $('[data-place]').textContent) || (/could not get/.test(document.querySelector('main').innerText) && 'The page says that it could not get the location.'), 'the place or a message', 40000); },
    async signIn(email, code) {
      if (!code) { await until(() => $('[data-part="in"]')?.hidden === false, 'the form'); type('#au-email', email); $('[data-by-code]').click(); await until(() => !$('[data-part="code"]').hidden, 'the code field'); return 'asked'; }
      type('#au-code', code); $('[data-part="code"] form').requestSubmit(); await until(() => !$('[data-part="welcome"]').hidden || !/sign-in/.test(location.pathname), 'being signed in'); return 'in';
    },
    async session() { const s = (await mod('sync')).session(); return { email: s?.email ?? null, token: !!s?.token, stored: !!s?.token && JSON.stringify({ ...localStorage, ...sessionStorage }).includes(s.token) }; },
    async signOut() { await (await mod('identity')).leave({ clean: false }); return (await mod('sync')).session(); },
    async write(key, value) { (await mod('store')).set(key, value); await (await mod('sync')).sync(); return true; },
    async reads(key, want, ms = 20000) { const s = await mod('store'); return until(() => JSON.stringify(s.get(key)) === JSON.stringify(want) && s.get(key), `${key} from the account`, ms); },
    get: async (key) => (await mod('store')).get(key) ?? null,
    async alerts(on) { const box = await until(() => $('[data-alerts-on]'), 'the settings'); await until(async () => box.closest('.app-only').offsetParent || ($('#reminders').open = true), 'the settings to open'); await until(() => box.checked === (localStorage.getItem('ads.alerts') === 'on'), 'the settings to be read'); if (box.checked !== on) box.click(); await nap(300); await (await mod('alerts')).arm(); await until(() => (on ? /alerts are set/.test($('[data-alerts-msg]').textContent) : $('[data-alerts-msg]').textContent === ''), `alerts ${on}: ${$('[data-alerts-msg]').textContent}`, 60000); return $('[data-alerts-msg]').textContent; },
    async set(name, value) { const f = $('[data-alerts]'); const e = f[name]; if (e.type === 'checkbox') { if (e.checked !== value) e.click(); } else type(`[name="${name}"]`, value); await nap(200); return (await mod('alerts')).arm(); },
    arm: async (force) => (await mod('alerts')).arm(force),
    async pending() {
      const { notifications } = await LN('getPending'); const { plan, ROOM } = await mod('alert-plan'); const core = await mod('prayer-core'); const s = await mod('store'); const ids = notifications.map((x) => Number(x.id)); const want = plan({ place: core.settings(), alerts: s.get('alerts'), room: ROOM[Capacitor.getPlatform()] });
      const at = (x) => { const v = x.schedule?.at; return v ? +new Date(v) : null; }; const by = new Map(notifications.map((x) => [Number(x.id), at(x)])); const known = want.filter((x) => x.at && by.get(x.id));
      return { n: ids.length, once: new Set(ids).size === ids.length, planned: want.length, missing: want.filter((x) => !ids.includes(x.id)).length, compared: known.length, off: known.filter((x) => Math.abs(by.get(x.id) - x.at) > 1500).length, titles: notifications.slice(0, 3).map((x) => x.title) };
    },
    /** One alert in a few seconds, through the button "Try it". */
    async tryIt(k) { await until(() => $(`[data-alerts-try="${k}"]`), 'the button'); $(`[data-alerts-try="${k}"]`).click(); await nap(700); return $('.toast')?.textContent ?? ''; },
    oneAt: (id, ms, title) => LN('schedule', { notifications: [{ id, title, body: 'test', schedule: { at: new Date(Date.now() + ms), allowWhileIdle: true }, isExactNotification: false }] }).then(() => true),
    delivered: async () => (await LN('getDeliveredNotifications')).notifications.map((x) => x.title),
    channels: async () => (await LN('listChannels')).channels.map((c) => ({ id: c.id, sound: String(c.sound ?? ''), importance: c.importance, vibration: c.vibration })),
    async play() { await until(() => $('[data-play]') && !$('[data-play]').disabled, 'the player'); $('[data-play]').click(); await nap(4000); return { label: $('[data-play]').getAttribute('aria-label'), sub: $('[data-sub]').textContent, msg: $('[data-listen-msg]').textContent }; },
    playing: () => ({ label: $('[data-play]').getAttribute('aria-label'), sub: $('[data-sub]').textContent }),
    pause: () => { if (/Pause/.test($('[data-play]').getAttribute('aria-label'))) $('[data-play]').click(); return true; },
    compass: () => new Promise((r) => { const got = (e) => { const h = e.webkitCompassHeading ?? (e.absolute && e.alpha !== null ? 360 - e.alpha : null); if (h !== null && h !== undefined) r({ heading: Math.round(h) }); }; addEventListener('deviceorientationabsolute', got); addEventListener('deviceorientation', got); setTimeout(() => r({ heading: null, api: 'DeviceOrientationEvent' in window }), 5000); }),
    menu: async (open) => { if (open) { $('.menu-btn').click(); await nap(200); } return $('#menu').open; },
    message: async (sel) => until(() => $(sel)?.textContent.trim(), sel),
    notice: async () => { sessionStorage.removeItem('ads.notice'); return $('.site-notice.update')?.textContent.trim() ?? null; },
    /** Whether the app has its own copy of a text. */
    copied: (path) => new Promise((ok, no) => { const r = indexedDB.open('ads-texts', 1); r.onerror = () => no(r.error); r.onupgradeneeded = () => r.result.createObjectStore('texts'); r.onsuccess = () => { const q = r.result.transaction('texts').objectStore('texts').get(path); q.onsuccess = () => { r.result.close(); ok(q.result?.title ?? null); }; q.onerror = () => no(q.error); }; }),
    forgetConfig: () => { localStorage.removeItem('ads.config'); return true; },
    insets: () => ({ header: getComputedStyle($('.site-header')).paddingTop, top: $('.site-header').getBoundingClientRect().top, bar: $('.brand').getBoundingClientRect().top }),
  };
})();
