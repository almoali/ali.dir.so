// Uses each learning and daily tool the way a visitor would.
import base, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { engine, open, site, LONDON } from './setup.mjs';

// SHARD=1/2 runs half of the tests, so two halves can run at once.
const [part, of] = (process.env.SHARD ?? '1/1').split('/').map(Number); let nth = 0;
const test = (name, fn) => { if (nth++ % of === part - 1) base(name, fn); };

let s; let b; before(async () => { [s, b] = await Promise.all([site(), engine.launch()]); }); after(async () => { await b.close(); await s.close(); });
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ads.v1')));
const done = async (page) => { assert.deepEqual(page.errors, []); await page.context().close(); };

test('menu, theme and search work on a phone', async () => {
  const page = await open(b, s.url, { phone: true });
  await page.getByRole('button', { name: /menu/i }).click(); await page.locator('.menu a[href="/fiqh"]').click(); await page.waitForURL('**/fiqh');
  await page.getByRole('button', { name: /menu/i }).click(); await page.click('.menu [data-theme-toggle]'); assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark'); await page.reload(); assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
  await page.goto(`${s.url}/`); await page.fill('.hero input[type="search"]', 'ayat 2:255'); await page.press('.hero input[type="search"]', 'Enter'); await page.waitForURL('**/search?q=*'); await done(page);
});
test('desktop menus open by click and close with Escape', async () => { const page = await open(b, s.url); const btn = page.locator('header').getByRole('button', { name: 'Learn' }); await btn.click(); assert.equal(await btn.getAttribute('aria-expanded'), 'true'); await page.keyboard.press('Escape'); assert.equal(await btn.getAttribute('aria-expanded'), 'false'); await btn.click(); await page.locator('header a[href="/seerah"]').first().click(); await page.waitForURL('**/seerah'); await done(page); });

test('search finds verses, surahs, hadiths and articles, in both languages', async () => {
  const page = await open(b, s.url, { path: '/search?q=2:255' }); await page.waitForSelector('.result'); assert.equal(await page.locator('.result').first().getAttribute('href'), '/surahs/2#v255');
  const top = async (q, sel) => { await page.fill('[data-search] input', q); await page.press('[data-search] input', 'Enter'); await page.waitForFunction((x) => document.title.startsWith(x) && !/Searching…/.test(document.querySelector('[data-out]').textContent), q); return page.locator(sel).first().getAttribute('href'); };
  assert.equal(await top('yasin', '.result'), '/surahs/36'); assert.equal(await top('Fatiha', '.result'), '/surahs/1'); assert.match(await top('how to make wudu', '.result'), /\/fiqh#wudu/); assert.match(await top('bukhari 6116', '.result[href*="hadith"]'), /hadith\?id=/); assert.equal(await top('يسرا', '.result[href*="surahs"]'), '/surahs/18#v88');
  await top('zzqqxx', 'a'); assert.match(await page.locator('[data-out]').textContent(), /Nothing matched/);
  await page.goto(`${s.url}/search?q=${encodeURIComponent('<img src=x onerror=alert(1)>')}`); await page.waitForTimeout(500); assert.equal(await page.locator('[data-out] img').count(), 0); await done(page);
});
test('the Quran reader remembers settings, bookmarks and place', async () => {
  const page = await open(b, s.url, { path: '/surahs/18#v10' }); await page.waitForFunction(() => JSON.parse(localStorage.getItem('ads.v1')).reading?.last?.s === 18);
  assert.ok(await page.locator('#v10').evaluate((e) => e.getBoundingClientRect().top < 400));
  await page.locator('#v10 [data-act="mark"]').click(); assert.deepEqual((await saved(page)).bookmarks, ['18:10']);
  await page.click('[data-reader-settings]'); await page.selectOption('[data-translation]', 'pickthall'); await page.waitForFunction(() => /Pickthall/.test(document.querySelector('[data-credit]').textContent)); assert.match(await page.locator('#v10 .translation').textContent(), /young men/);
  await page.fill('[data-jump]', '110'); await page.press('[data-jump]', 'Enter'); await page.waitForTimeout(300); assert.ok(await page.locator('#v110').isVisible()); assert.match(page.url(), /#v110/);
  await page.locator('#v110 [data-act="more"]').click(); assert.match(await page.locator('#verse-more a').first().getAttribute('href'), /quran\.com\/18:110\/tafsirs/); await page.keyboard.press('Escape');
  await page.goto(`${s.url}/aboutquran`); assert.match(await page.locator('[data-cc-link]').getAttribute('href'), /surahs\/18#v/); await page.fill('[data-filter]', 'rahman'); assert.equal(await page.locator('[data-name]:visible').count(), 1); await done(page);
});
test('audio asks the recitation service only after a tap, and fails politely', async () => { const page = await open(b, s.url, { path: '/surahs/2' }); const urls = []; page.on('request', (r) => { if (/islamic\.network/.test(r.url())) urls.push(r.url()); }); await page.waitForTimeout(400); assert.equal(urls.length, 0); await page.locator('#v5 [data-act="play"]').click(); await page.waitForSelector('.toast', { state: 'attached' }).catch(async () => { const now = await page.evaluate(() => ({ player: !document.querySelector('[data-player]').hidden, title: document.querySelector('[data-player-title]').textContent, scrolled: scrollY })); assert.fail(`no message: ${JSON.stringify({ urls, ...now })}`); }); assert.match(urls[0], /ar\.alafasy\/12\.mp3$/); assert.match(await page.locator('.toast').textContent(), /could not be loaded/); await done(page); });
test('old surah links still arrive', async () => { const page = await open(b, s.url, { path: '/surah.html?id=36' }); await page.waitForURL('**/surahs/36'); await done(page); });
test('hadith library opens, searches and goes back', async () => {
  const page = await open(b, s.url, { path: '/hadith' }); await page.click('[data-topic="anger"]'); await page.waitForSelector('[data-results] .result'); await page.locator('[data-results] .result').first().click(); await page.waitForSelector('[data-hadith-full] .arabic'); assert.ok(await page.locator('[data-hadith-full] .meta-list').textContent()); await page.goBack(); await page.waitForSelector('[data-results] .result'); await page.goBack(); assert.ok(await page.locator('[data-forty]').isVisible());
  await page.goto(`${s.url}/hadith?id=nope`); await page.waitForSelector('text=could not find that hadith'); await done(page);
});

test('what someone types before a slow page is ready still finds the city and the surah', async () => {
  const page = await open(b, s.url, { path: '/about' });
  for (const [path, slow, box, word, hit] of [['/ar/prayer', '**/js/cities-ar.js', '#city', 'London', '#city-list [data-i]'], ['/ar/aboutquran', '**/js/quran-index.js', '[data-filter]', 'kahf', '.surah-list li[data-n="18"]']]) {
    let go; const held = new Promise((ok) => { go = ok; }); await page.route(slow, async (r) => { await held; await r.continue(); }); await page.goto(s.url + path, { waitUntil: 'commit' }); await page.fill(box, word); await page.waitForTimeout(300);
    const found = () => page.evaluate(([h, p]) => (p === '/ar/prayer' ? !!document.querySelector(h) : [...document.querySelectorAll('.surah-list li')].filter((x) => !x.hidden).length === 1 && !document.querySelector(h).hidden), [hit, path]);
    assert.equal(await found(), false, `${path}: the script is still on its way`); go(); await page.waitForFunction(([h, p]) => (p === '/ar/prayer' ? !!document.querySelector(h) : [...document.querySelectorAll('.surah-list li')].filter((x) => !x.hidden).length === 1 && !document.querySelector(h).hidden), [hit, path], { timeout: 8000 }); await page.unroute(slow);
  }
  await done(page);
});

test('prayer times: choose a city, log a prayer, see a month and export reminders', async () => {
  const page = await open(b, s.url, { path: '/prayer', timezoneId: 'Europe/London' }); assert.ok(await page.locator('[data-loc-card]').isVisible());
  await page.locator('#city').pressSequentially('istan'); await page.waitForSelector('#city-list li'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForSelector('[data-times-list] time');
  assert.equal(await page.locator('[data-place]').textContent(), 'Istanbul'); assert.equal((await saved(page)).place.method, 'Turkey'); const t = await page.locator('[data-times-list] time').allTextContents(); assert.equal(t.length, 6); assert.deepEqual([...t].sort(), t, 'times rise through the day');
  assert.match(await page.locator('[data-qibla-text]').textContent(), /15[0-3]° from true north/);
  const asr = t[3]; await page.locator('details', { has: page.locator('[data-madhab]') }).locator('summary').click(); await page.selectOption('[data-madhab]', 'hanafi'); assert.ok((await page.locator('[data-times-list] time').nth(3).textContent()) > asr, 'Hanafi Asr is later');
  const log = page.locator('[data-p]:visible').first(); if (await log.count()) { await log.click(); assert.match(await page.locator('[data-tracked]').textContent(), /1 of 5/); }
  await page.locator('[data-month-fold] summary').click(); await page.waitForSelector('[data-month] tbody tr'); assert.equal(await page.locator('[data-month] tbody tr').count(), 30);
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('[data-remind-fold] summary').click().then(() => page.click('[data-ics]'))]); const ics = readFileSync(await file.path(), 'utf8'); assert.equal((ics.match(/BEGIN:VEVENT/g) ?? []).length, 150); assert.match(ics, /BEGIN:VALARM/); await done(page);
});
test('prayer times: a refused location is explained, a given one is used', async () => {
  let page = await open(b, s.url, { path: '/prayer' }); await page.click('[data-geo]'); await page.waitForFunction(() => /could not get your location/.test(document.querySelector('[data-loc-msg]').textContent)); await done(page);
  page = await open(b, s.url, { path: '/prayer', geolocation: { latitude: 21.42, longitude: 39.83 }, permissions: ['geolocation'], timezoneId: 'Asia/Riyadh' }); await page.click('[data-geo]'); await page.waitForSelector('[data-times-list] time'); assert.match(await page.locator('[data-place]').textContent(), /Mecca|Makkah/); await done(page);
});
test('calendar logs a fast and refuses Eid', async () => {
  const page = await open(b, s.url, { path: '/calendar' }); await page.locator('[data-cal] .is-today').click(); assert.match(await page.locator('[data-fast-msg]').textContent(), /Fast logged/); assert.equal(Object.keys((await saved(page)).fasts).length, 1);
  const title = await page.locator('[data-cal-title]').textContent(); await page.click('[data-cal-next]'); assert.notEqual(await page.locator('[data-cal-title]').textContent(), title); await page.locator('[data-cal] button').first().click(); assert.match(await page.locator('[data-fast-msg]').textContent(), /once the day has come/);
  for (let i = 0; i < 14 && !/^Shawwal/.test(await page.locator('[data-cal-title]').textContent()); i++) await page.click('[data-cal-prev]'); await page.locator('[data-cal] button').first().click(); assert.match(await page.locator('[data-fast-msg]').textContent(), /not allowed on the two Eids/); assert.equal(await page.locator('[data-upcoming] li').count(), 4); await done(page);
});
test('quiz: today’s question is kept, and a full round is scored', async () => {
  const page = await open(b, s.url, { path: '/quiz' }); await page.locator('[data-daily-question] .q-options button').first().click(); await page.waitForSelector('[data-daily-question] .q-why'); await page.reload(); await page.waitForSelector('[data-daily-question] .q-why');
  await page.click('[data-level="beginner"]'); for (let i = 0; i < 10; i++) { await page.locator('[data-q] .q-options button').first().click(); await page.waitForSelector('[data-q] .q-why'); await page.click('[data-next]'); }
  await page.waitForSelector('.score'); const [score] = (await page.locator('.score').textContent()).split(' / ').map(Number); assert.equal((await saved(page)).quiz.best.beginner, score); assert.equal(await page.locator('.q-review > li').count(), 10 - score); await done(page);
});
test('duas count and copy with their source', async () => { const page = await open(b, s.url, { path: '/duas', permissions: ['clipboard-read', 'clipboard-write'] }); const c = page.locator('.counter').first(); await c.click(); assert.equal(await c.locator('b').textContent(), '1'); await page.locator('[data-copy-dua]').first().click(); const text = await page.evaluate(() => navigator.clipboard.readText()); assert.match(text, /[\u0621-\u064A]/); assert.match(text, /ali\.dir\.so\/duas#/); await done(page); });
test('the 30-day path moves on and feeds the journey page', async () => {
  const page = await open(b, s.url, { path: '/learn' }); await page.click('[data-learn-go]'); await page.locator('[data-done="1"]').click(); assert.match(await page.locator('[data-learn-next]').textContent(), /^Day 2/);
  await page.goto(`${s.url}/journey`); await page.waitForFunction(() => /1 \/ 30/.test(document.querySelector('[data-j-learn]').textContent)); await page.locator('[data-p="fajr"]').last().click(); await page.fill('#intention', 'Read one page <b>daily</b>'); await page.press('#intention', 'Enter'); assert.equal(await page.locator('[data-intentions] b').count(), 0); await page.locator('[data-int]').click(); await page.waitForSelector('text=1 day in the last week');
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('[data-export]')]); const path = await file.path(); page.on('dialog', (d) => d.accept()); await page.click('[data-wipe]'); await page.waitForFunction(() => /0 \/ 30/.test(document.querySelector('[data-j-learn]').textContent)); await page.setInputFiles('[data-import]', path); await page.waitForFunction(() => /1 \/ 30/.test(document.querySelector('[data-j-learn]').textContent)); await page.setInputFiles('[data-import]', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('not json') }); await page.waitForSelector('text=not a copy from this page'); assert.ok(await page.locator('[data-account]').isHidden(), 'no account box when accounts are off'); await done(page);
});
test('the Ka’aba model turns by button, keyboard and part', async () => { const page = await open(b, s.url, { path: '/theka3ba' }); const y = () => page.locator('[data-scene]').evaluate((e) => parseFloat(e.style.getPropertyValue('--ky'))); const a = await y(); await page.locator('[data-turn]').last().focus(); await page.keyboard.press('Enter'); assert.notEqual(await y(), a); await page.click('[data-part="yemeni"]'); assert.equal((((await y()) % 360) + 360) % 360, 135); assert.equal(await page.locator('[data-part="yemeni"]').getAttribute('aria-expanded'), 'true'); await done(page); });
test('reading works without JavaScript', async () => { const page = await open(b, s.url, { path: '/surahs/112', javaScriptEnabled: false }); assert.match(await page.locator('#v1 .quran').textContent(), /قُلْ هُوَ/); await page.goto(`${s.url}/fiqh`); assert.ok(await page.locator('text=How to perform wudu').first().isVisible()); await page.context().close(); });
test('pages open again offline after a first visit', async () => {
  const w = await site(); const page = await open(b, w.url, { path: '/', store: LONDON, serviceWorkers: 'allow', block: false }); // The site registers this itself over https only.
  await page.evaluate(async () => { await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready; }); await page.waitForTimeout(300); await page.goto(`${w.url}/surahs/67`); await page.waitForTimeout(700); await w.close(); await page.goto(`${w.url}/surahs/67`); assert.match(await page.locator('h1').textContent(), /Mulk/); await page.goto(`${w.url}/`); assert.match(await page.locator('h1').textContent(), /Seek Knowledge/); await page.context().close();
});
