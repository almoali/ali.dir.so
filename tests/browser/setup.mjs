// Runs the real server and website, with stand-ins for Gemini and email, and opens a browser on it.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { start, guideWith, plan, draft, library } from '../../server/test/helpers.mjs';

const playwright = createRequire(import.meta.url)('playwright'); export const { devices } = playwright;
/** Chrome's engine, or with ENGINE=webkit the one of Safari and of every browser on an iPhone. */
export const safari = process.env.ENGINE === 'webkit'; export const engine = safari ? playwright.webkit : playwright.chromium;
export const bukhari = (n) => `H${library.byNumber.get(`bukhari:${n}`)}`;
export { plan, draft };
export async function site({ p = plan(), a = draft(), mailer = null, accounts = null, env = {} } = {}) {
  const { guide, gemini } = guideWith(p, a);
  return { gemini, ...(await start({ guide, mailer, accounts, env: { GUIDE_PER_MINUTE: '100', ...env } })) };
}
export async function open(browser, url, { path = '/', phone = false, store = {}, block = true, ...ctx } = {}) {
  if (safari && ctx.permissions) ctx.permissions = ctx.permissions.filter((x) => x !== 'clipboard-write'); // Safari knows no such permission
  const context = await browser.newContext({ ...(phone ? devices['iPhone 13'] : { viewport: { width: 1280, height: 900 } }), defaultBrowserType: undefined, serviceWorkers: 'block', ...(safari ? { reducedMotion: 'reduce' } : {}), ...ctx }); // In Safari's engine the page glides to a button and the test would press while it still moves. Chrome's engine covers the movement.
  await context.addInitScript((s) => { if (!localStorage.getItem('ads.v1')) localStorage.setItem('ads.v1', JSON.stringify(s)); }, store);
  context.setDefaultTimeout(7000);
  const page = await context.newPage(); page.errors = [];
  // Safari's engine also notes requests that ended because the page was left, and the drawing of its own audio player.
  const noise = safari ? /Failed to load resource|\/127\.0\.0\.1:\d+\/\S* due to access control checks|^Button failed to load, iconName/ : /Failed to load resource/;
  page.on('console', (m) => { if (m.type() === 'error' && !noise.test(m.text())) page.errors.push(m.text()); });
  page.on('pageerror', (e) => { if (!/^Transition was (?:aborted|skipped)/.test(e.message) && !(safari && /^\/127\.0\.0\.1:\d+\/\S* due to access control checks\.$/.test(e.message))) page.errors.push(e.message); }); // Chromium reports a page fade it chose not to run
  if (block) await page.route((u) => u.hostname !== '127.0.0.1', (r) => r.abort());
  await page.goto(url + path, { waitUntil: 'load' });
  return page;
}
export const LONDON = { place: { name: 'London', cc: 'GB', lat: 51.507, lng: -0.128, tz: 'Europe/London', method: 'MoonsightingCommittee', madhab: 'shafi' } };

/** How far the written logo is from the buttons beside it; below zero, they overlap. */
export const logoGap = (page) => page.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('.bar .brand-name')); const a = r.getBoundingClientRect(); const b = [...document.querySelectorAll('.nav, .bar-actions > *')].map((e) => e.getBoundingClientRect()).filter((x) => x.width > 1); return Math.min(...b.map((x) => Math.max(x.left - a.right, a.left - x.right))); });

const AXE = readFileSync(new URL('../../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const audit = (page) => page.evaluate(async () => (await window.axe.run({ exclude: ['.brand'] /* a logo, which WCAG exempts from contrast */ }, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'], resultTypes: ['violations'] })).violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target} ${(n.any[0]?.message ?? '').slice(0, 130)}`)));
/** WCAG A and AA failures. A button that happens to be half under the fixed bar at the bottom is measured again after scrolling. */
export async function axe(page) {
  await page.addStyleTag({ content: '*{content-visibility:visible!important}' }); // parts not drawn yet have only an estimated place
  await page.evaluate(AXE); const found = await audit(page); if (!found.some((x) => x.includes('obscured'))) return found.slice(0, 6);
  await page.evaluate(() => scrollBy(0, 160)); await page.waitForTimeout(100); const name = (x) => x.replace(/ Target has.*/, ''); const again = (await audit(page)).map(name);
  return found.filter((x) => !x.includes('obscured') || again.includes(name(x))).slice(0, 6);
}
