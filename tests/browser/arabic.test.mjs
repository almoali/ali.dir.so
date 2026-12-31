// The Arabic pages: nothing left in English, laid out from right to left, readable, and easy to switch.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { axe, engine, logoGap, open, site, LONDON } from './setup.mjs';
import { AR, arUrl } from '../../src/ar/list.mjs';

const CAIRO = { place: { name: 'القاهرة', cc: 'EG', lat: 30.05, lng: 31.25, tz: 'Africa/Cairo', method: 'Egyptian', madhab: 'shafi' } };
const FULL = { ...CAIRO, lang: 'ar', plan: { start: '2026-12-01', end: '2027-02-01', from: 1, to: 604, done: 40, days: [0, 1, 2, 3, 4, 5, 6], log: {}, updated: 1 }, mushaf: { page: 41 }, bookmarks: ['2:255'], fasts: { '2026-12-28': 1, '2026-12-24': { s: 'missed', up: true } }, change: { start: '2026-12-20', goals: [{ id: 'prayer' }, { id: 'quran' }], done: { '2026-12-28': ['prayer'] }, review: {} }, intentions: [{ id: 'a', text: 'قراءة صفحة', done: {} }], hifz: { items: [{ id: 'h', s: 112, a: 1, b: 4, due: '2026-12-01', step: 1, log: [['2026-11-30', 'new']] }], target: 3 } };
// Names and addresses that stay in Latin letters.
const LATIN = /A\.D\.S( Islam| ISLAM| Plus| Family)?|Apple|Polar|Resend|Web3Forms|GitHub|Render|GeoNames|cdn\.islamic\.network|\(ali\.dir\.so\)|\(hash\)|\bIP\b|\bAPI\b|ISLAM|Founded by Ali Mohamed|English|\bEN\b|admin@ali\.dir\.so|name@example\.com|GeoNames|CC BY [\d.]+|Adhan|QuranEnc\.com|[Qq]uran\.com|Islamic Network|iPhone|iPad|Mac\b|Android|Windows|Sunnah\.com|HadeethEnc\.com|Gemini|Google|JavaScript|ISNA|Moonsighting Committee|\b[AP]M\b/g;
const only = process.env.ONLY?.split(','); const [part, of] = (process.env.SHARD ?? '1/1').split('/').map(Number); // SHARD=1/3 looks at a third of the pages
let s; let b;
before(async () => { [s, b] = await Promise.all([site(), engine.launch()]); });
after(async () => { await b.close(); await s.close(); });

/** Everything a reader or a screen reader meets, apart from parts marked as another language. */
const texts = (page) => page.evaluate(() => {
  const out = new Set(); const skip = (el) => el.closest('script, style, noscript, [lang="en"], [data-theme-toggle] svg');
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (!skip(w.currentNode.parentElement)) out.add(w.currentNode.data.trim());
  for (const el of document.body.querySelectorAll('*')) if (!skip(el)) for (const a of ['aria-label', 'placeholder', 'title', 'alt']) if (el.getAttribute(a)) out.add(el.getAttribute(a));
  out.add(document.title); return [...out];
});
for (const path of AR.filter((p, i) => (only ? only.includes(p) : i % of === part - 1))) {
  test(arUrl(path), async () => {
    const sizes = [['phone, nothing saved', { phone: true, store: { lang: 'ar' } }], ['small phone, dark', { viewport: { width: 320, height: 640 }, store: { ...FULL, theme: 'dark' } }], ['tablet', { viewport: { width: 768, height: 1024 }, store: FULL }], ['desktop', { store: FULL }]];
    await Promise.all(sizes.map(async ([name, o]) => {
      const page = await open(b, s.url, { path: arUrl(path), reducedMotion: 'reduce', bypassCSP: true, ...o }); await page.waitForTimeout(500);
      assert.deepEqual(page.errors, [], name); assert.equal(await page.evaluate(() => `${document.documentElement.lang} ${getComputedStyle(document.body).direction}`), 'ar rtl', name);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); assert.ok(wide <= 0, `${name}: ${wide}px too wide`);
      const left = (await texts(page)).filter((t) => /[A-Za-z]{2,}/.test(t.replace(LATIN, ''))); assert.deepEqual(left, [], `${name}: still in English`);
      const gap = await logoGap(page); assert.ok(gap >= 0, `${name}: the logo is ${-gap}px over the buttons`);
      if (name !== 'tablet') assert.deepEqual(await axe(page), [], name);
      await page.context().close();
    }));
  });
}
test('switching the language keeps the page, is remembered, and can be undone', async () => {
  const page = await open(b, s.url, { path: '/plan', store: {} });
  await page.click('.bar-actions .lang-link'); await page.waitForURL('**/ar/plan'); assert.equal(await page.textContent('h1'), 'خطتك لختم القرآن');
  await page.goto(`${s.url}/`); await page.waitForURL('**/ar/'); await page.goto(`${s.url}/prayer#reminders`); await page.waitForURL('**/ar/prayer#reminders');
  await page.goto(`${s.url}/learn`); assert.equal(new URL(page.url()).pathname, '/learn', 'a page without Arabic opens in English');
  await page.goto(`${s.url}/ar/mushaf?p=50`); await page.waitForSelector('.mushaf-text'); await page.click('.bar-actions .lang-link'); await page.waitForURL('**/mushaf?p=50'); assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
  await page.goto(`${s.url}/`); await page.waitForTimeout(200); assert.equal(new URL(page.url()).pathname, '/'); assert.deepEqual(page.errors, []); await page.context().close();
});
test('the language can also be chosen in the settings', async () => {
  const page = await open(b, s.url, { path: '/account', store: {} }); await page.waitForSelector('text=Accounts are not open yet'); await page.click('[data-st-lang] [value="ar"]', { force: true }); await page.waitForURL('**/ar/account#prefs'); await page.waitForSelector('[data-st-lang] [value="ar"]:checked', { state: 'attached' }); await page.context().close();
});
test('a city is found by its Arabic name, and shown in Arabic', async () => {
  const page = await open(b, s.url, { path: '/ar/prayer', store: { lang: 'ar' } });
  await page.fill('#city', 'الاسكندريه'); await page.waitForSelector('#city-list [data-i]'); assert.match(await page.textContent('#city-list'), /^الإسكندرية، مصر$/); await page.keyboard.press('Enter');
  await page.waitForSelector('[data-times-list] li'); assert.equal(await page.textContent('[data-place]'), 'الإسكندرية'); assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem('ads.v1')).place)).method, 'Egyptian');
  assert.match(await page.textContent('[data-times-list]'), /الفجر[٠-٩]/); await page.context().close();
});
test('a reference opens the page of the mushaf at that verse', async () => {
  const page = await open(b, s.url, { path: '/ar/calendar', store: { ...LONDON, lang: 'ar' } }); const href = await page.getAttribute('a[href="/ar/mushaf?v=2:185"]', 'href'); await page.goto(s.url + href);
  await page.waitForSelector('#m2-185.is-here'); assert.match(await page.textContent('#m2-185'), /شَهْرُ رَمَضَانَ/); assert.equal(await page.inputValue('[data-m-page]'), '28'); assert.equal(await page.locator('.mushaf-tr').count(), 0, 'no English beside it'); await page.context().close();
});
test('a dua is counted and copied in Arabic, without transliteration', async () => {
  const page = await open(b, s.url, { path: '/ar/duas', store: { lang: 'ar' } }); assert.equal(await page.locator('.dua-translit, .dua-en, .translation').count(), 0);
  const c = page.locator('.counter').first(); await c.click(); assert.equal(await c.locator('b').textContent(), '١'); await page.context().close();
});
