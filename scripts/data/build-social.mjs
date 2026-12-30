// Renders the sharing image and the app icon from the site's own artwork. Needs Playwright.
//   node scripts/data/build-social.mjs
import { createRequire } from 'node:module';
import { serve } from '../serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const { server, url } = await serve();
const browser = await chromium.launch();
const fonts = `@font-face{font-family:PF;src:url(${url}/assets/fonts/playfair-latin.woff2);font-weight:400 900}`;
async function shot(file, w, h, body, css) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.route('**/__blank', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><style>${fonts}*{margin:0;box-sizing:border-box}body{width:${w}px;height:${h}px;overflow:hidden;${css}}</style>${body}` }));
  await page.goto(`${url}/__blank`); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(200);
  await page.screenshot({ ...(file.endsWith('.jpg') ? { type: 'jpeg', quality: 88 } : {}), path: new URL(`../../assets/img/${file}`, import.meta.url).pathname });
}
const bg = `background:radial-gradient(circle at 75% 45%,#0a6b52,#04503d 45%,#022c22)`;
await shot('og.jpg', 1200, 630, `<div style="position:absolute;inset:0;background:url(/assets/img/lattice-dark.svg)"></div><img src="/assets/img/emblem-512.webp" style="position:absolute;right:70px;top:95px;height:440px"><div style="position:absolute;left:76px;top:170px;font:700 82px/1.08 PF;letter-spacing:-2px">Seek Knowledge,<br><span style="color:#ecc77f">Find Peace.</span><p style="font:400 34px/1.3 PF;letter-spacing:0;color:#d6e6dd;margin-top:38px">A.D.S <span style="color:#ecc77f">ISLAM</span></p></div>`, `${bg};color:#fff;position:relative`);
await shot('icon-maskable.png', 512, 512, '<img src="/assets/img/emblem-512.webp" style="height:330px">', `${bg};display:grid;place-items:center`);
await browser.close(); server.close();
