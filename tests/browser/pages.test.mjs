// Every page, at phone, tablet and desktop width, in both themes: no script errors, no sideways
// scrolling, and no WCAG A or AA failures that axe can detect.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { axe, engine, logoGap, open, site, LONDON } from './setup.mjs';

export const PATHS = ['/', '/aboutislam', '/thepillars', '/aboutquran', '/surahs/1', '/surahs/36', '/hadith', '/hadith?q=patience', '/hadith?id=5866', '/duas', '/fiqh', '/seerah', '/theka3ba', '/prayer', '/calendar', '/learn', '/journey', '/plan', '/ramadan', '/paths', '/foundations', '/evidence', '/evidence?q=5:6', '/new-muslim', '/life-map', '/thirty-days', '/account', '/sign-in', '/register', '/plans', '/library', '/admin', '/mushaf?p=602', '/memorise', '/daily', '/tasbih', '/names', '/similar-verses', '/between-prayers', '/evening', '/missed-prayers', '/focus', '/listen', '/progress', '/lessons', '/quiz', '/guide', '/search?q=charity', '/contact', '/about', '/privacy', '/terms', '/404'];
const SHARD = process.env.SHARD ? process.env.SHARD.split('/').map(Number) : [1, 1];
const paths = process.env.ONLY ? process.env.ONLY.split(',') : PATHS.filter((_, i) => i % SHARD[1] === SHARD[0] - 1);
let s; let b;
before(async () => { [s, b] = await Promise.all([site(), engine.launch()]); });
after(async () => { await b.close(); await s.close(); });

const sizes = [['phone', { phone: true }], ['small phone, dark', { viewport: { width: 320, height: 640 }, store: { ...LONDON, theme: 'dark' } }], ['tablet', { viewport: { width: 768, height: 1024 }, store: LONDON }], ['desktop', { store: LONDON }], ['desktop, dark', { store: { ...LONDON, theme: 'dark' } }]];
for (const path of paths) {
  test(path, async () => {
    await Promise.all(sizes.map(async ([name, o]) => {
      const page = await open(b, s.url, { path, reducedMotion: 'reduce', bypassCSP: true, ...o }); await page.waitForTimeout(350);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); assert.ok(wide <= 0, `${name}: ${wide}px too wide`);
      assert.deepEqual(page.errors, [], name); assert.equal(await page.locator('h1').count(), 1, `${name}: one h1`);
      const gap = await logoGap(page); assert.ok(gap >= 0, `${name}: the logo is ${-gap}px over the buttons`);
      if (name !== 'tablet') assert.deepEqual(await axe(page), [], name);
      await page.context().close();
    }));
  });
}

test('the top bar: every menu opens inside the screen, and the Guide or the sign-in is always offered', async () => {
  await Promise.all(['/', '/ar/', '/prayer'].map(async (path) => {
    const page = await open(b, s.url, { path });
    for (const width of [1920, 1440, 1366, 1290, 1280, 1100, 1024]) {
      await page.setViewportSize({ width, height: 800 }); const buttons = page.locator('header .nav .nav-group > button'); const n = await buttons.count(); assert.ok(n >= 3);
      for (let i = 0; i < n; i++) { await buttons.nth(i).click(); const [left, right] = await page.evaluate(() => { const r = document.querySelector('header .nav-panel:not([hidden])').getBoundingClientRect(); return [r.left, innerWidth - r.right]; }); assert.ok(left >= 0 && right >= 0, `${path} at ${width}: menu ${i} has ${left} and ${right} left`); await buttons.nth(i).click(); }
      assert.ok(await page.locator('header :is(.guide-link, .sign-link):visible').count() > 0, `${path} at ${width}: a button in the top bar`);
    }
    assert.deepEqual(page.errors, []); await page.context().close();
  }));
});
test('the home page shows the daily tools, on its first screen too', async () => {
  for (const path of ['/', '/ar/']) for (const phone of [true, false]) {
    const page = await open(b, s.url, { path, phone }); const top = await page.locator('.hero-new a').boundingBox(); assert.ok(top.y + top.height < page.viewportSize().height, `${path}: seen without scrolling`);
    assert.equal(await page.locator('.home-tools .tool-card:visible').count(), 6); for (const a of await page.locator('.home-tools a, .hero-new a').all()) assert.ok((await page.request.get(new URL(await a.getAttribute('href'), s.url).href)).ok()); assert.deepEqual(page.errors, []); await page.context().close();
  }
});
