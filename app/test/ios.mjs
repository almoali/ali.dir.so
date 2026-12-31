// Drives the real iPhone app in a simulator. Needs a test build that was packed with ADS_API=http://localhost:8787.
// Run on a Mac, from the main folder: node app/test/ios.mjs path/to/App.app "iPhone 17"
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { backend, report } from './server.mjs';
import { LONDON, shared } from './shared.mjs';

const ID = 'so.dir.ali.app'; const [, , build, name] = process.argv; const nap = (ms) => new Promise((r) => { setTimeout(r, ms); }); const OUT = process.env.OUT ?? 'app-shots'; mkdirSync(OUT, { recursive: true });
const here = (f) => readFileSync(new URL(f, import.meta.url), 'utf8'); const script = path.join(tmpdir(), 'ads-test.js'); writeFileSync(script, `${here('./steps.js')}\n${here('./ios-agent.js')}`);
const devices = Object.values(JSON.parse(execFileSync('xcrun', ['simctl', 'list', 'devices', 'available', '-j'], { encoding: 'utf8' })).devices).flat(); const phone = devices.find((d) => d.name === name) ?? devices.find((d) => /^iPhone/.test(d.name)); if (!phone) throw new Error('No iPhone simulator here.');
const sim = (cmd, args = [], env = {}) => execFileSync('xcrun', ['simctl', cmd, phone.udid, ...args], { encoding: 'utf8', timeout: 240_000, env: { ...process.env, ...env } }).trim(); const soft = (f) => { try { return f(); } catch (e) { return String(e.stderr ?? e.message); } };
const picture = (n) => soft(() => sim('io', ['screenshot', `${OUT}/ios-${n}.png`]));

const w = await backend(); const { check, done } = report();
const app = {
  do: (n, ...args) => w.ask(n, args),
  async go(to) { await w.ask('open', [to]); const end = Date.now() + 40_000; const want = to.split(/[?#]/)[0]; await nap(400); for (;;) { const p = await w.ask('where', [], 20_000).catch(() => null); if (p?.path.split('?')[0] === want && p.ready === 'complete') break; if (Date.now() > end) throw new Error(`the page ${to} did not open: ${JSON.stringify(p)}`); await nap(300); } await nap(500); },
  async start() { soft(() => sim('terminate', [ID])); await nap(500); sim('launch', [ID], { SIMCTL_CHILD_ADS_TEST: script }); const t = Date.now(); for (;;) { const p = await w.ask('where', [], 90_000); if (p.ready === 'complete') break; if (Date.now() - t > 60_000) throw new Error(`the app did not start: ${JSON.stringify(p)}`); await nap(200); } app.took = Date.now() - t; app.own = (await w.ask('where', [])).took; await nap(700); },
  restart: () => app.start(),
};
soft(() => sim('boot')); const from = Date.now(); execFileSync('xcrun', ['simctl', 'bootstatus', phone.udid, '-b'], { timeout: 900_000, maxBuffer: 64e6 }); console.log(`The simulator took ${Math.round((Date.now() - from) / 1000)} s to start.`); console.log(`${phone.name}, ${Object.entries(JSON.parse(execFileSync('xcrun', ['simctl', 'list', 'devices', '-j'], { encoding: 'utf8' })).devices).find(([, l]) => l.some((d) => d.udid === phone.udid))?.[0].split('.').at(-1)}`);
soft(() => sim('uninstall', [ID])); sim('install', [build]); soft(() => sim('privacy', ['grant', 'location', ID])); soft(() => sim('location', ['set', '51.5074,-0.1278'])); 
// The simulator asks whether a link from outside may open the app, and nobody can tap here. This answer is only for the simulator.
soft(() => sim('spawn', ['defaults', 'write', 'com.apple.launchservices.schemeapproval', `com.apple.CoreSimulator.CoreSimulatorBridge-->${ID}`, '-string', ID]));
await app.start(); picture('01-start'); const first = [app.took, app.own]; await app.start(); console.log(`first start: ${(first[0] / 1000).toFixed(1)} s, of which the page ${first[1]} ms; second start: ${(app.took / 1000).toFixed(1)} s, of which the page ${app.own} ms`);

await check('nothing is set before the person asks for it', async () => { assert.equal((await app.do('arm', true)).state, 'off'); assert.equal((await app.do('pending')).n, 0); });
await shared({ app, w, check, system: 'ios' }); picture('02-alerts');
await check('no more alerts than an iPhone keeps', async () => { const p = await app.do('pending'); assert.ok(p.n <= 60 && p.n > 40, String(p.n)); return `${p.n} alerts`; });
await check('the header lies below the clock and the camera', async () => { const i = await app.do('insets'); assert.ok(i.bar >= 40, JSON.stringify(i)); return i; });
await check('an alert comes at its time and not before, with the app in the background', async () => { await app.go('/prayer#reminders'); await app.do('oneAt', 7, 12_000, 'Delivered in the test'); await nap(3000); assert.ok(!(await app.do('delivered')).includes('Delivered in the test'), 'it came at once'); sim('launch', ['com.apple.Preferences']); await nap(14_000); picture('03-background'); await app.start(); const l = await app.do('delivered'); assert.ok(l.includes('Delivered in the test'), JSON.stringify(l)); });
await check('alerts wait in the phone, not in the app: they are there after the app was closed', async () => { const a = await app.do('pending'); await app.restart(); await app.go('/prayer#reminders'); const b = await app.do('pending'); assert.equal(b.n, a.n); assert.equal(b.missing, 0); });
await check('switched off: nothing is left', async () => { await app.do('alerts', false); assert.equal((await app.do('pending')).n, 0); });
await check('the phone’s own place, to the nearest city', async () => { await app.do('place', null); await app.go('/prayer'); const r = await app.do('locate'); assert.match(r, /London|Westminster/); return r; });
await check('a recitation goes on with the app in the background', async () => { await app.go('/listen'); const p = await app.do('play'); assert.match(p.label, /Pause/, p.msg); sim('launch', ['com.apple.Preferences']); await nap(25_000); const q = await app.do('playing'); assert.match(q.label, /Pause/); assert.notEqual(q.sub, p.sub, 'it stopped'); picture('04-listening'); await app.start(); return `${p.sub}, then ${q.sub}`; });
await check('without the server every page still opens, with prayer times', async () => { await app.do('place', LONDON); w.cut(true); try { for (const p of ['/mushaf', '/surahs/36', '/duas', '/ar/', '/prayer']) await app.go(p); assert.equal(await app.do('data'), 114); assert.ok(await app.do('message', '[data-count]')); picture('05-prayer'); } finally { w.cut(false); } });
await check('a newer version is offered from the administration, without closing anything', async () => { const chief = await w.enter('chief@example.com'); const r = await chief.call('PUT', '/api/admin/rules', { apps: { ios: { min: '', latest: '1.1.0', url: 'https://apps.apple.com/app/id1' } } }); assert.ok(r.status < 300, r.text); await app.do('forgetConfig'); await app.go('/'); const end = Date.now() + 20_000; for (;;) { const n = await app.do('notice'); if (n) return n; if (Date.now() > end) throw new Error('no notice'); await nap(500); } });
await check('signing out removes the key', async () => { await app.go('/account'); assert.equal(await app.do('signOut'), null); await app.restart(); assert.deepEqual(await app.do('session'), { email: null, token: false, stored: false }); });
await check('back from the browser after signing in with Google or Apple', async () => { sim('openurl', ['so.dir.ali.app://open/sign-in#auth=cancelled']); await nap(3000); picture('06-back'); const p = await app.do('where'); assert.match(p.path, /^\/sign-in/, 'the simulator asks "Open in A.D.S Islam?" first, and nobody taps here'); });
await w.end(); done(); process.exit(process.exitCode);
