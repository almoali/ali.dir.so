// The shared pages as they behave inside the Android and iPhone app. The phone's own functions are played by a stand-in
// that keeps its state here, in the test. The real apps are tested on an emulator and a simulator: see app/test.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { axe, engine, devices, LONDON, open, site } from './setup.mjs';
import { forApp } from '../../app/page.mjs';
import { world } from '../../server/test/world.mjs';

let browser; before(async () => { browser = await engine.launch(); }); after(() => browser.close());
/** A phone with the plugins that the pages use. */
function phone(platform, o = {}) {
  const s = { secure: {}, pending: new Map(), channels: new Map(), log: [], granted: 'prompt', exact: 'denied', version: '1.0.0', ...o };
  const plugins = {
    'SecureStorage.internalGetItem': ({ prefixedKey: k }) => ({ data: s.secure[k] ?? null }), 'SecureStorage.internalSetItem': ({ prefixedKey: k, data }) => { s.secure[k] = data; }, 'SecureStorage.internalRemoveItem': ({ prefixedKey: k }) => { delete s.secure[k]; return { success: true }; },
    'LocalNotifications.checkPermissions': () => ({ display: s.granted }), 'LocalNotifications.requestPermissions': () => { if (s.granted === 'prompt') s.granted = s.answer ?? 'granted'; return { display: s.granted }; },
    'LocalNotifications.checkExactNotificationSetting': () => ({ exact_alarm: s.exact }), 'LocalNotifications.changeExactNotificationSetting': () => { s.exact = 'granted'; return { exact_alarm: s.exact }; },
    'LocalNotifications.getPending': () => ({ notifications: [...s.pending.values()].filter((x) => !s.unknown?.has(x.id)) }), 'LocalNotifications.cancel': ({ notifications }) => { for (const n of notifications) s.pending.delete(n.id); },
    'LocalNotifications.schedule': ({ notifications }) => { for (const n of notifications) s.pending.set(n.id, n); return { notifications }; }, 'LocalNotifications.createChannel': (c) => { s.channels.set(c.id, c); }, 'LocalNotifications.deleteChannel': ({ id }) => { s.channels.delete(id); }, 'LocalNotifications.listChannels': () => ({ channels: [...s.channels.values()] }),
    'App.getInfo': () => ({ version: s.version, build: '1' }), 'Filesystem.writeFile': ({ path }) => ({ uri: `file:///cache/${path}` }), 'Geolocation.getCurrentPosition': () => ({ coords: { latitude: 30.044, longitude: 31.236 } }),
  };
  s.call = (name, options) => { s.log.push([name, options]); return plugins[name]?.(options) ?? null; };
  s.open = async (url, opts = {}) => {
    const c = await browser.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined, serviceWorkers: 'block', bypassCSP: !!opts.bypass }); c.setDefaultTimeout(7000); const page = await c.newPage(); page.errors = []; page.on('pageerror', (e) => { if (!/^Transition was/.test(e.message)) page.errors.push(e.message); });
    await page.route((u) => u.hostname !== '127.0.0.1', (r) => r.abort());
    await page.route((u) => u.hostname === '127.0.0.1' && !/\.\w+$|^\/api\//.test(u.pathname), async (r) => { if (r.request().resourceType() !== 'document') { await r.continue(); return; } const a = await r.fetch(); await r.fulfill({ response: a, body: forApp(await a.text()) }); }); // as pack.mjs does
    await c.exposeFunction('__phone', (name, options) => s.call(name, options));
    await c.addInitScript(([p, store]) => {
      window.__heard = {}; window.Capacitor = { isNativePlatform: () => true, getPlatform: () => p, nativePromise: (plugin, method, options) => { if (p === 'ios' && method === 'schedule') for (const n of options.notifications) if (n.schedule.at && !(n.schedule.at instanceof Date)) n.schedule = {}; /* an iPhone reads only real dates, and gives such an alert at once */ return window.__phone(`${plugin}.${method}`, JSON.parse(JSON.stringify(options))); }, nativeCallback: (plugin, method, options, f) => { if (method === 'addListener') (window.__heard[`${plugin}.${options.eventName}`] ??= []).push(f); } };
      if (store && !localStorage.getItem('ads.v1')) localStorage.setItem('ads.v1', JSON.stringify(store));
    }, [platform, opts.store ?? {}]);
    const go = page.goto.bind(page); page.goto = async (to) => { const r = await go(to); await page.waitForSelector('html[data-started]', { state: 'attached' }); return r; };
    await page.goto(url + (opts.path ?? '/')); return page;
  };
  return s;
}
const prayers = (s) => [...s.pending.values()].filter((x) => x.id > 1000);

test('alerts: asked for first, set for a month, changed one by one, and gone when switched off', async () => {
  const w = await site(); const s = phone('android'); const page = await s.open(w.url, { path: '/prayer#reminders', store: LONDON });
  await page.locator('[data-alerts-on]').waitFor(); assert.equal(s.pending.size, 0); assert.ok(!s.log.some(([n]) => n === 'LocalNotifications.requestPermissions'), 'nothing is asked before the person switches it on');
  await page.locator('[data-alerts-on]').check(); await page.locator('[data-alerts-msg]', { hasText: 'alerts are set' }).waitFor(); assert.ok(prayers(s).length > 140, String(prayers(s).length)); assert.ok(s.channels.has('fajr-tone')); assert.equal(prayers(s)[0].isExactNotification, false, 'no exact alarm without permission');
  await page.locator('[data-alerts-late]').waitFor(); await page.locator('[data-alerts-late-go]').click(); await page.locator('[data-alerts-late]').waitFor({ state: 'hidden' }); assert.ok(prayers(s).every((x) => x.isExactNotification));
  const before_ = new Map(prayers(s).map((x) => [x.id, x.schedule.at])); await page.locator('[name="on-fajr"]').uncheck(); await page.waitForFunction(() => !JSON.parse(localStorage.getItem('ads.v1')).alerts.p.fajr.on); await page.waitForTimeout(300); assert.ok(!prayers(s).some((x) => /Fajr/.test(x.title))); assert.ok(!s.channels.has('fajr-tone')); assert.ok(prayers(s).every((x) => before_.get(x.id) === x.schedule.at || !before_.has(x.id)));
  await page.locator('[name="before-asr"]').selectOption('15'); await page.locator('[name="sound-asr"]').selectOption('silent'); await page.waitForTimeout(400); const asr = prayers(s).filter((x) => /Asr/.test(x.title)); const early = asr.filter((x) => x.id % 2); assert.ok(early.length > 25); for (const x of early) assert.equal(new Date(s.pending.get(x.id - 1).schedule.at) - new Date(x.schedule.at), 15 * 6e4); // the number of an early reminder follows that of its prayer assert.ok(asr.every((x) => x.channelId === 'asr-silent')); assert.equal(s.channels.get('asr-silent').importance, 2);
  assert.equal(new Set(prayers(s).map((x) => x.schedule.at + x.title)).size, prayers(s).length, 'no alert twice');
  await page.locator('[name="day-quran"]').check(); await page.waitForTimeout(300); assert.deepEqual(s.pending.get(1).schedule.on, { hour: 20, minute: 0 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  if (process.env.SHOTS) { await page.locator('#reminders').scrollIntoViewIfNeeded(); await page.locator('#reminders').screenshot({ path: `${process.env.SHOTS}/alerts.png` }); }
  const lost = prayers(s).at(-1).id + 10; s.pending.set(lost, { id: lost, title: 'Set just before Android closed the app', schedule: {} }); s.unknown = new Set([lost]);
  await page.locator('[data-alerts-on]').uncheck(); await page.waitForTimeout(400); assert.deepEqual([...s.pending.values()], [], 'also what the app has no note of'); assert.deepEqual(page.errors, []); await page.context().close(); await w.close();
});
test('alerts: a refusal is said plainly with the way to change it, and an iPhone gets at most sixty', async () => {
  const w = await site(); const no = phone('android', { answer: 'denied' }); const a = await no.open(w.url, { path: '/prayer#reminders', store: LONDON, bypass: true }); await a.locator('[data-alerts-on]').check(); await a.locator('[data-alerts-msg]', { hasText: 'does not allow this app' }).waitFor(); assert.equal(no.pending.size, 0); assert.deepEqual(await axe(a), []); await a.context().close();
  const s = phone('ios'); const page = await s.open(w.url, { path: '/ar/prayer#reminders', store: LONDON }); await page.locator('[data-alerts-on]').check(); await page.waitForTimeout(500); assert.equal(s.pending.size, 60); assert.ok(prayers(s).every((x) => x.schedule.at), 'each with its time'); assert.equal(s.channels.size, 0); const one = prayers(s)[0]; assert.equal(one.sound, 'soft_tone.wav'); assert.match(one.title, /[\u0600-\u06ff]/); assert.equal(one.extra.url, '/ar/prayer'); assert.equal(await page.locator('[name="sound-fajr"] [data-android]').first().evaluate((e) => getComputedStyle(e).display), 'none');
  // "Vibrate only", chosen on an Android phone, is silent here and stays chosen there.
  await page.evaluate(async () => { const m = await import('/assets/js/store.js'); const a = structuredClone(m.get('alerts')); a.p.asr.sound = 'vibrate'; m.set('alerts', a); }); assert.equal(await page.locator('[name="sound-asr"]').inputValue(), 'silent'); await page.locator('[name="before-isha"]').selectOption('10'); await page.waitForTimeout(400); assert.equal(await page.evaluate(() => JSON.parse(localStorage['ads.v1']).alerts.p.asr.sound), 'vibrate'); await page.locator('[name="before-isha"]').selectOption('0'); await page.waitForTimeout(400);
  // Opening another page sets nothing again; a new start of the app does.
  const n = () => s.log.filter(([x]) => x === 'LocalNotifications.schedule').length; const was = n(); await page.goto(`${w.url}/ar/duas`); await page.waitForTimeout(500); assert.equal(n(), was); await page.evaluate(() => sessionStorage.clear()); await page.goto(`${w.url}/ar/`); await page.waitForTimeout(500); assert.ok(n() > was); assert.equal(s.pending.size, 60);
  // A tap on an alert opens a page of the app, and never anything else.
  const tap = (url) => page.evaluate((u) => window.__heard['LocalNotifications.localNotificationActionPerformed'][0]({ notification: { extra: { url: u } } }), url); await tap('https://evil.example/'); await tap('//evil.example/x'); await page.waitForTimeout(200); assert.equal(new URL(page.url()).pathname, '/ar/'); await tap('/ar/focus?p=asr'); await page.waitForURL('**/ar/focus?p=asr'); await page.context().close(); await w.close();
});
test('the key of the session lies in the phone’s secure storage, never in the page’s, and is gone after signing out', async () => {
  const w = await world(); const s = phone('android'); const a = await w.enter('app@example.com', { name: 'Amina' }); await a.call('PUT', '/api/account/password', { password: 'seven quiet lanterns' }).catch(() => {});
  const page = await s.open(w.server.url, { path: '/sign-in' }); await page.locator('#au-email').fill('app@example.com'); w.time.now += 61_000; await page.locator('[data-by-code]').click(); await page.locator('#au-code').waitFor(); await w.settled(); await page.locator('#au-code').fill(w.code('app@example.com')); await page.locator('[data-part="code"] .btn-primary:visible').first().click(); await page.locator('[data-part="welcome"]').waitFor();
  const token = s.secure.ads_session; assert.ok(token?.length > 30); const kept = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })); assert.ok(!kept.includes(token), 'not in the page’s storage'); assert.ok(kept.includes('app@example.com'));
  await page.goto(`${w.server.url}/account`); await page.locator('[data-acc-name], [data-member]').first().waitFor({ state: 'attached' }); assert.equal(await page.evaluate(async () => (await import('/assets/js/sync.js')).session().email), 'app@example.com');
  assert.equal(await page.locator('a[href$="/plans"]:visible').count(), 0, 'no way to the prices'); await page.evaluate(async () => (await import('/assets/js/identity.js')).leave({ clean: false })); assert.equal(s.secure.ads_session, undefined); await page.context().close(); await w.stop();
});
test('coming back from the browser, the back button, files, the place, and a notice about the version', async () => {
  const w = await site(); const s = phone('android'); const page = await s.open(w.url, { path: '/journey' });
  const say = (name, e) => page.evaluate(([n, x]) => window.__heard[n][0](x), [name, e]); await page.waitForFunction(() => window.__heard['App.appUrlOpen']);
  await say('App.appUrlOpen', { url: 'so.dir.ali.app://open//evil.example/#in=x' }); await say('App.appUrlOpen', { url: 'so.dir.ali.app://open/admin#in=x' }); await page.waitForTimeout(200); assert.equal(new URL(page.url()).pathname, '/journey');
  await page.locator('[data-export]').click(); await page.waitForTimeout(300); assert.ok(s.log.some(([n, o]) => n === 'Share.share' && /ads-islam-.*\.json$/.test(o.files[0])));
  await say('App.appUrlOpen', { url: 'so.dir.ali.app://open/sign-in#auth=cancelled' }); await page.waitForURL('**/sign-in?back=*'); await page.goto(`${w.url}/duas`); await page.waitForFunction(() => window.__heard['App.backButton']); await page.locator('.menu-btn').click(); await say('App.backButton', { canGoBack: true }); assert.equal(await page.locator('#menu').evaluate((d) => d.open), false); assert.equal(new URL(page.url()).pathname, '/duas', 'the open menu closes first'); await say('App.backButton', { canGoBack: false }); await page.waitForTimeout(100); assert.ok(s.log.some(([n]) => n === 'App.minimizeApp'));
  await page.goto(`${w.url}/prayer`); await page.locator('[data-geo]').click(); await page.locator('[data-place]', { hasText: 'Cairo' }).waitFor();
  const cfg = (app) => page.evaluate((x) => localStorage.setItem('ads.config', JSON.stringify({ at: Date.now(), app: x })), app); const notice = page.locator('.site-notice.update');
  await cfg({ min: '1.0.0', latest: '1.0.0', url: '' }); await page.goto(`${w.url}/`); await page.waitForTimeout(400); assert.equal(await notice.count(), 0); await cfg({ min: '1.0.0', latest: '1.2.0', url: 'https://play.google.com/store/apps/details?id=so.dir.ali.app' }); await page.goto(`${w.url}/`); await notice.waitFor(); assert.match(await notice.textContent(), /A new version/); await notice.locator('button').click(); await page.goto(`${w.url}/`); await page.waitForTimeout(400); assert.equal(await notice.count(), 0, 'said once');
  await cfg({ min: '1.1.0', latest: '1.2.0', url: 'https://evil.example/' }); await page.goto(`${w.url}/prayer`); await notice.waitFor(); await page.evaluate(() => import('/assets/js/remote.js').then((r) => r.start())); assert.match(await notice.textContent({ timeout: 1000 }), /too old/, 'it stays when the announcements are read again'); assert.equal(await notice.locator('a').count(), 0, 'only the two stores'); await page.locator('[data-times-list] li').first().waitFor(); assert.deepEqual(page.errors, []); await page.context().close(); await w.close();
});
test('signed out just before the phone closed the app: the header says so at the next start', async () => {
  const w = await site(); const s = phone('android'); const page = await s.open(w.url, { path: '/duas' }); const signed = () => page.evaluate(() => [document.documentElement.hasAttribute('data-signed'), localStorage.getItem('ads.session')]);
  await page.evaluate(() => localStorage.setItem('ads.session', JSON.stringify({ email: 'a@example.com', name: 'A' }))); await page.goto(`${w.url}/duas`); assert.deepEqual(await signed(), [false, null]); assert.deepEqual(page.errors, []); await page.context().close(); await w.close();
});
test('on the website nothing of this is there', async () => {
  const w = await site(); const page = await open(browser, w.url, { path: '/prayer#reminders', store: LONDON }); assert.equal(await page.locator('.app-only:visible').count(), 0); await page.locator('[data-ics]').waitFor(); assert.equal(await page.locator('.site-footer a[href="/plans"]').isVisible(), true); assert.equal(await page.evaluate(() => document.documentElement.dataset.app), undefined); await page.context().close(); await w.close();
});
