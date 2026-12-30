// Runs the real server and website, with stand-ins for Gemini and email, and opens a browser on it.
import { createRequire } from 'node:module';
import { start, guideWith, plan, draft, library } from '../../server/test/helpers.mjs';

export const { chromium, devices } = createRequire(import.meta.url)('playwright');
export const bukhari = (n) => `H${library.byNumber.get(`bukhari:${n}`)}`;
export { plan, draft };
export async function site({ p = plan(), a = draft(), mailer = null, accounts = null, env = {} } = {}) {
  const { guide, gemini } = guideWith(p, a);
  return { gemini, ...(await start({ guide, mailer, accounts, env: { GUIDE_PER_MINUTE: '100', ...env } })) };
}
export async function open(browser, url, { path = '/', phone = false, store = {}, block = true, ...ctx } = {}) {
  const context = await browser.newContext({ ...(phone ? devices['iPhone 13'] : { viewport: { width: 1280, height: 900 } }), defaultBrowserType: undefined, serviceWorkers: 'block', ...ctx });
  await context.addInitScript((s) => { if (!localStorage.getItem('ads.v1')) localStorage.setItem('ads.v1', JSON.stringify(s)); }, store);
  context.setDefaultTimeout(7000);
  const page = await context.newPage(); page.errors = [];
  page.on('pageerror', (e) => { if (!/^Transition was (?:aborted|skipped)/.test(e.message)) page.errors.push(e.message); }); // Chromium reports a page fade it chose not to run
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  if (block) await page.route((u) => u.hostname !== '127.0.0.1', (r) => r.abort());
  await page.goto(url + path, { waitUntil: 'load' });
  return page;
}
export const LONDON = { place: { name: 'London', cc: 'GB', lat: 51.507, lng: -0.128, tz: 'Europe/London', method: 'MoonsightingCommittee', madhab: 'shafi' } };
