// Draws the icons of both apps from the emblem that the website uses.
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, ''); const emblem = `data:image/webp;base64,${readFileSync(`${root}/assets/img/emblem-512.webp`).toString('base64')}`; const RES = `${root}/app/android/app/src/main/res`; const DEEP = '#044e3c';
const b = await chromium.launch(); const p = await b.newPage();
const draw = async (w, h, size, bg, file, round) => { await p.setViewportSize({ width: w, height: h }); await p.setContent(`<style>*{margin:0}html,body{background:transparent}div{width:${w}px;height:${h}px;display:grid;place-items:center;background:${bg};${round ? 'border-radius:50%' : ''}}img{width:${size}px;height:${size}px;object-fit:contain}</style><div><img src="${emblem}"></div>`); await p.waitForFunction(() => document.images[0].complete); writeFileSync(file, await p.screenshot({ omitBackground: bg === 'transparent' || round })); };
const D = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [d, k] of Object.entries(D)) { const dir = `${RES}/mipmap-${d}`; await draw(48 * k, 48 * k, 40 * k, DEEP, `${dir}/ic_launcher.png`); await draw(48 * k, 48 * k, 38 * k, DEEP, `${dir}/ic_launcher_round.png`, true); await draw(108 * k, 108 * k, 64 * k, 'transparent', `${dir}/ic_launcher_foreground.png`); }
await draw(1024, 1024, 780, DEEP, `${root}/app/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`);
await draw(1366, 1366, 280, DEEP, `${root}/app/ios/App/App/Assets.xcassets/Splash.imageset/splash.png`);
await b.close();
