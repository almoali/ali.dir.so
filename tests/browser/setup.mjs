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
/** Verses get their real height only when they come into view. A test would press while the button still moves, and let go
 *  beside it: 37 of 180 times in Safari's engine. So a test waits until the button stands still, as a person does. In Safari's
 *  engine the page also jumps instead of gliding. Chrome's covers the gliding. */
const scriptless = new WeakSet(); // pages without JavaScript, where no timer ever ends
function patient(page) {
  // Only frames that were really drawn count. On a busy machine nothing moves for a while because nothing is drawn yet.
  const inside = (l) => l.evaluate((e) => new Promise((done) => {
    if (globalThis.__pwClock) { done(false); return; } // the test has stopped the page's clock
    const at = () => { const r = e.getBoundingClientRect(); return `${r.x},${r.y},${r.width},${r.height}`; }; let was = at(); let since = performance.now(); let frames = 0; setTimeout(done, 3000, true);
    const look = () => { const now = at(); if (now !== was) { was = now; since = performance.now(); frames = 0; } else if (++frames >= 4 && performance.now() - since > 120) { done(true); return; } requestAnimationFrame(look); }; requestAnimationFrame(look);
  }), undefined, { timeout: 7000 }).catch(() => true); // the press itself reports what is wrong
  const outside = async (l) => { let was = ''; for (let i = 0, same = 0; i < 60 && same < 3; i++) { const now = JSON.stringify(await l.boundingBox({ timeout: 3000 }).catch(() => null)); same = now === was ? same + 1 : 0; was = now; await new Promise((r) => { setTimeout(r, 40); }); } };
  const still = async (l) => { if (scriptless.has(l.page()) || !await inside(l)) await outside(l); };
  const locator = Object.getPrototypeOf(page.locator('html')); if (!locator.patient) { locator.patient = true; for (const k of ['click', 'check', 'uncheck']) { const press = locator[k]; locator[k] = async function patiently(o) { await this.scrollIntoViewIfNeeded(o?.timeout ? { timeout: o.timeout } : undefined).catch(() => { /* hidden, or gone */ }); await still(this); return press.call(this, o); }; } }
  for (const k of ['click', 'check', 'uncheck']) page[k] = (selector, o) => page.locator(selector).first()[k](o);
}
export async function open(browser, url, { path = '/', phone = false, store = {}, block = true, ...ctx } = {}) {
  if (safari && ctx.permissions) ctx.permissions = ctx.permissions.filter((x) => x !== 'clipboard-write'); // Safari knows no such permission
  const context = await browser.newContext({ ...(phone ? devices['iPhone 13'] : { viewport: { width: 1280, height: 900 } }), defaultBrowserType: undefined, serviceWorkers: 'block', ...(safari ? { reducedMotion: 'reduce' } : {}), ...ctx });
  await context.addInitScript((s) => { if (!localStorage.getItem('ads.v1')) localStorage.setItem('ads.v1', JSON.stringify(s)); }, store);
  if (process.env.RECORD) await context.addInitScript(() => { const t0 = Date.now(); const log = globalThis.__seen = []; const put = (x) => { if (log.length < 90) log.push(`${Date.now() - t0} ${x}`); }; const set = Storage.prototype.setItem; Storage.prototype.setItem = function f(k, v) { if (k === 'ads.v1') { const d = JSON.parse(v); put(`write ${JSON.stringify([d.bookmarks ?? null, Object.keys(d.library ?? {})])} ${(new Error('x').stack ?? '').split('\n').slice(1, 4).map((x) => x.replace(/https?:\/\/[^/]*\/assets\/js\//, '')).join(' | ')}`); } return set.call(this, k, v); }; for (const k of ['pointerdown', 'mousedown', 'mouseup', 'click', 'scroll', 'DOMContentLoaded', 'load', 'error', 'ads:ended']) addEventListener(k, (e) => put(`${k} ${e.target?.closest?.('[data-act]')?.dataset.act ?? e.target?.nodeName ?? ''} ${e.target?.closest?.('.ayah')?.dataset.a ?? ''} ${Math.round(e.clientY ?? 0)} ${Math.round(scrollY)}`), true); });
  context.setDefaultTimeout(7000);
  const page = await context.newPage(); page.errors = []; patient(page); if (ctx.javaScriptEnabled === false) scriptless.add(page);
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
