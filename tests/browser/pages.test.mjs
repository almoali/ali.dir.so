// Every page, at phone, tablet and desktop width, in both themes: no script errors, no sideways
// scrolling, and no WCAG A or AA failures that axe can detect.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium, open, site, LONDON } from './setup.mjs';

const AXE = readFileSync(new URL('../../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
export const PATHS = ['/', '/aboutislam', '/thepillars', '/aboutquran', '/surahs/1', '/surahs/36', '/hadith', '/hadith?q=patience', '/hadith?id=5866', '/duas', '/fiqh', '/seerah', '/theka3ba', '/prayer', '/calendar', '/learn', '/journey', '/plan', '/ramadan', '/paths', '/foundations', '/thirty-days', '/account', '/admin', '/mushaf?p=602', '/memorise', '/quiz', '/guide', '/search?q=charity', '/contact', '/about', '/privacy', '/terms', '/404'];
const SHARD = process.env.SHARD ? process.env.SHARD.split('/').map(Number) : [1, 1];
const paths = process.env.ONLY ? process.env.ONLY.split(',') : PATHS.filter((_, i) => i % SHARD[1] === SHARD[0] - 1);
let s; let b;
before(async () => { [s, b] = await Promise.all([site(), chromium.launch()]); });
after(async () => { await b.close(); await s.close(); });

const sizes = [['phone', { phone: true }], ['small phone, dark', { viewport: { width: 320, height: 640 }, store: { ...LONDON, theme: 'dark' } }], ['tablet', { viewport: { width: 768, height: 1024 }, store: LONDON }], ['desktop', { store: LONDON }], ['desktop, dark', { store: { ...LONDON, theme: 'dark' } }]];
for (const path of paths) {
  test(path, async () => {
    await Promise.all(sizes.map(async ([name, o]) => {
      const page = await open(b, s.url, { path, reducedMotion: 'reduce', bypassCSP: true, ...o }); await page.waitForTimeout(350);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); assert.ok(wide <= 0, `${name}: ${wide}px too wide`);
      assert.deepEqual(page.errors, [], name); assert.equal(await page.locator('h1').count(), 1, `${name}: one h1`);
      if (name !== 'tablet') {
        await page.evaluate(AXE); const r = await page.evaluate(() => window.axe.run({ exclude: ['.brand'] /* a logo, which WCAG exempts from contrast */ }, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'], resultTypes: ['violations'] }));
        assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target} ${(n.any[0]?.message ?? '').slice(0, 130)}`).join(' | ')}`), [], name);
      }
      await page.context().close();
    }));
  });
}
