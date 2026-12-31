// Puts the built pages of the website into www/, from where Capacitor takes them into the Android and iPhone app.
// Run `node scripts/build.mjs` in the main folder first. Only the way the scripts start is changed (page.mjs), so the app and the website show the same pages.
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { forApp } from './page.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)); const out = path.join(root, 'app', 'www');
/** The administration is for a computer. Plans are not sold in the apps, so the page with prices is not in them either. */
const LEFT = new Set(['admin.html', 'plans.html']); const NOT = new Set(['og.jpg', 'admin.js', 'admin-content.js', 'admin-rules.js', 'plans.js']);
await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
const keep = (from) => !NOT.has(path.basename(from));
for (const f of await readdir(root)) if (f.endsWith('.html') && !LEFT.has(f)) await cp(path.join(root, f), path.join(out, f));
for (const d of ['assets', 'surahs', 'ar']) await cp(path.join(root, d), path.join(out, d), { recursive: true, filter: (from) => keep(from) && !(d === 'ar' && LEFT.has(path.basename(from))) });
for (const f of ['soft_tone.wav', 'update.html']) await cp(path.join(root, 'app', 'resources', f), path.join(out, f)); // the sound of an alert on the iPhone, and the page for a phone whose web view is too old

// Only for tests: another server than the live one, for example http://localhost:8787.
const test = process.env.ADS_API; let n = 0; const LIVE = /content="(https:\/\/[^"]+)"/.exec(await readFile(path.join(out, 'index.html'), 'utf8').then((s) => s.slice(s.indexOf('name="ads-api"'))))[1];
for (const d of ['', 'ar', 'surahs']) for (const f of await readdir(path.join(out, d))) {
  if (!f.endsWith('.html')) continue; n++; if (test && !/^http:\/\/localhost:\d+$/.test(test)) throw new Error('ADS_API has to be a server on this computer.');
  const p = path.join(out, d, f); const html = forApp(await readFile(p, 'utf8')); await writeFile(p, test ? html.replaceAll(LIVE, test) : html);
}
console.log(`${n} pages in app/www${test ? `, for tests with ${test}` : ''}`);
