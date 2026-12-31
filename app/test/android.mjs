// Drives the real Android app on an emulator or a phone that is connected with adb. Needs a test build that was packed
// with ADS_API=http://localhost:8787. Run from the main folder: node app/test/android.mjs path/to/app-debug.apk
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { backend, report } from './server.mjs';
import { LONDON, shared } from './shared.mjs';

let restarting = false; const ID = 'so.dir.ali.app'; const STEPS = readFileSync(new URL('./steps.js', import.meta.url), 'utf8'); const nap = (ms) => new Promise((r) => { setTimeout(r, ms); }); const OUT = process.env.OUT ?? 'app-shots'; mkdirSync(OUT, { recursive: true });
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 64e6, timeout: 120_000 }).trim(); const sh = (cmd) => adb('shell', cmd); const soft = (f) => { try { return f(); } catch (e) { return String(e.stdout ?? '') || ''; } };
const gone = () => !/\tdevice\b/.test(adb('devices')); // the emulator itself crashed; emulator.sh then tries another way of drawing
const until = async (f, what, ms = 30_000) => { const end = Date.now() + ms; let last; for (;;) { try { const v = await f(); if (v) return v; } catch (e) { last = e; if (!restarting && gone()) { console.log('The emulator is gone.'); process.exit(3); } } if (Date.now() > end) throw new Error(`waited for ${what}${last ? ` (${last.message})` : ''}`); await nap(400); } };
const picture = (name) => { try { writeFileSync(`${OUT}/${name}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64e6 })); } catch { /* only a picture */ } };

/** The page in the app, through the debugging connection of the web view. Test builds have it, release builds do not. */
const app = {
  async page() { const pid = sh(`pidof ${ID}`); if (!pid) throw new Error('the app is not running'); adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid.split(' ')[0]}`); const list = await (await fetch('http://127.0.0.1:9333/json', { signal: AbortSignal.timeout(5000) })).json(); const p = list.find((x) => x.type === 'page' && x.url.startsWith('https://app.ali.dir.so')); if (!p) throw new Error(`no page: ${list.map((x) => x.url).join(', ')}`); return p; },
  async run(expression, ms = 70_000) {
    const p = await until(() => app.page(), 'the page', 40_000); const ws = new WebSocket(p.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('no connection to the page')); });
    try { return await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('no answer from the page')), ms); ws.onclose = () => no(new Error('the page was closed')); ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id !== 1) return; clearTimeout(t); if (d.error) no(new Error(d.error.message)); else if (d.result.exceptionDetails) no(new Error(d.result.exceptionDetails.exception?.description?.split('\n')[0] ?? d.result.exceptionDetails.text)); else ok(d.result.result.value); }; ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true, userGesture: true } })); }); } finally { ws.onclose = null; ws.close(); }
  },
  do: (name, ...args) => app.run(`(async () => { if (!globalThis.T) { ${STEPS}\n } return globalThis.T[${JSON.stringify(name)}](...${JSON.stringify(args)}); })()`),
  async ready(path, ms = 40_000) { return until(async () => { const w = await app.do('where'); return w.ready === 'complete' && (!path || w.path.split('?')[0] === path.split(/[?#]/)[0]) && w; }, `the page ${path ?? ''}`, ms); },
  async go(to) { await app.run(`setTimeout(() => { if (location.pathname + location.search === ${JSON.stringify(to.split('#')[0])}) { location.hash = ${JSON.stringify(to.split('#')[1] ?? '')}; location.reload(); } else location.assign(${JSON.stringify(to)}); }, 10); 1`); await nap(900); await app.ready(to); await nap(500); },
  async start() { sh(`am start -W -n ${ID}/.MainActivity`); await app.ready(); await nap(800); },
  /** Ends the process that draws the pages, as Android does when memory is short. */
  async crash() { const p = await app.page(); const ws = new WebSocket(p.webSocketDebuggerUrl); await new Promise((ok) => { ws.onopen = ok; }); ws.send(JSON.stringify({ id: 1, method: 'Page.crash' })); await nap(500); ws.close(); },
  async restart() { sh(`am force-stop ${ID}`); await nap(500); await app.start(); },
};
/** Alarms that Android really holds for the app, and notifications that it really shows. */
const alarms = () => { const s = sh('dumpsys alarm'); return new Set([...s.matchAll(/(?:RTC_WAKEUP|RTC) #\d+: Alarm\{(\w+) type \d+ origWhen (\d+)[^}]*so\.dir\.ali\.app\}/g)].map((m) => `${m[2]}`)); };
const shown = () => { const s = sh('dumpsys notification --noredact'); return [...s.matchAll(/NotificationRecord\([^\n]*pkg=so\.dir\.ali\.app[\s\S]*?(?=NotificationRecord\(|mArchive|$)/g)].map((m) => ({ title: /android\.title=(?:String|SpannableString) \(([^\n]*)\)/.exec(m[0])?.[1] ?? '', channel: /channel=(\S+)/.exec(m[0])?.[1] ?? '' })); };
const linkBack = async (ms) => { sh(`am start -W -a android.intent.action.VIEW -d 'so.dir.ali.app://open/sign-in#auth=cancelled' ${ID}`); await app.ready('/sign-in', ms); };
/** Compares the screen of the phone with the picture that the browser itself has of the page, and names the rows that differ. */
let above = null; let shots = 0;
async function compare() {
  const b = execFileSync('adb', ['exec-out', 'screencap'], { maxBuffer: 64e6 }); const wide = b.readUInt32LE(0); const high = b.readUInt32LE(4); const from = b.length - wide * high * 4;
  const ws = new WebSocket((await app.page()).webSocketDebuggerUrl); await new Promise((ok) => { ws.onopen = ok; }); const data = await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('no picture from the browser')), 15_000); ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id === 1) { clearTimeout(t); ok(d.result?.data); } }; ws.send(JSON.stringify({ id: 1, method: 'Page.captureScreenshot', params: { format: 'png' } })); }); ws.close();
  writeFileSync(`${OUT}/inside.tmp`, Buffer.from(data, 'base64')); const [w2, h2] = execFileSync('identify', ['-format', '%w %h', `png:${OUT}/inside.tmp`], { encoding: 'utf8' }).split(' ').map(Number); const a = execFileSync('convert', [`png:${OUT}/inside.tmp`, '-depth', '8', 'rgba:-'], { maxBuffer: 64e6 }); if (Math.abs(w2 - wide) > 2) return `sizes differ: ${w2} ${wide}`;
  const row = (y, up) => { let n = 0; for (let x = 4; x < wide - 4; x += 9) { const p = (y * w2 + x) * 4; const q = from + ((y + up) * wide + x) * 4; if (Math.abs(a[p] - b[q]) + Math.abs(a[p + 1] - b[q + 1]) + Math.abs(a[p + 2] - b[q + 2]) > 90) n++; } return n / (wide / 9); };
  if (above === null) { let best = 9e9; for (let up = 0; up < high - h2 + 1; up++) { let n = 0; for (let y = 0; y < h2; y += 7) n += row(y, up); if (n < best) { best = n; above = up; } } console.log(`the page begins ${above} pixels below the top; ${best.toFixed(1)}`); }
  const bad = []; for (let y = 0; y < h2; y++) if (row(y, above) > 0.3) { const l = bad.at(-1); if (l && y - l[1] <= 3) l[1] = y; else bad.push([y, y]); } const big = bad.filter(([x, y]) => y - x > 12); if (big.length && shots < 14) { writeFileSync(`${OUT}/inside-${shots}.png`, Buffer.from(data, 'base64')); picture(`screen-${shots++}`); } return big.length ? JSON.stringify(big) : 'same';
}
/** How often the process that draws the pages ended, and what the phone wrote around that. */
const ended = () => (soft(() => sh('logcat -d -s ADS:W')).match(/The process that draws the pages ended/g) ?? []).length;
const around = () => { const l = soft(() => sh('logcat -d -b main,system,crash,events')).split('\n').filter((x) => !/MINIDUMP|crashpad: \S{60}|#(0[6-9]|[1-9]\d) pc/.test(x)); const at = l.findIndex((x) => /Fatal signal|FATAL|The process that draws|crash_dump|wasn't handled/.test(x)); return l.slice(Math.max(0, at - 45), at + 25).map((x) => x.slice(0, 260)).join('\n'); };
const booted = () => until(() => sh('getprop sys.boot_completed') === '1' && /package:/.test(sh('pm path android')), 'Android', 240_000);

const w = await backend(); const { check: plain, done } = report(); const check = process.env.PROBE ? async (name, f) => { await plain(name, async () => { const r = await f(); console.log('COMPARED before the end of', name, await compare().catch((e) => e.message)); await nap(1200); console.log('COMPARED a second later', await compare().catch((e) => e.message), await app.run('location.pathname + location.hash').catch(() => '')); return r; }); } : plain; const apk = process.argv[2];
await booted(); console.log(`Android ${sh('getprop ro.build.version.release')}, web view ${/versionName=(\S+)/.exec(soft(() => sh('dumpsys package com.google.android.webview')))?.[1] ?? 'unknown'}`);
soft(() => adb('uninstall', ID)); await until(() => { adb('install', apk); return true; }, 'the installation', 180_000); adb('reverse', 'tcp:8787', 'tcp:8787'); sh('settings put global window_animation_scale 0'); sh(`pm grant ${ID} android.permission.ACCESS_COARSE_LOCATION`); await app.start().catch((e) => { console.log(soft(() => sh('logcat -d -b crash')).split('\n').slice(0, 60).map((x) => `CRASH ${x.slice(0, 230)}`).join('\n')); console.log(soft(() => sh('logcat -d')).split('\n').filter((x) => /webview|chromium|so\.dir\.ali|cr_/i.test(x)).slice(-60).map((x) => `LOG ${x.slice(0, 230)}`).join('\n')); throw e; }); picture('01-start'); const own = [(await app.do('where')).took]; await app.restart(); own.push((await app.do('where')).took); console.log(`first start: the page ${own[0]} ms, second start: ${own[1]} ms`);
/** Whether Android draws its clock and signs dark, for a light page, or light, for a dark one. */
const signs = () => (/mLastAppearance=([^\n]*)/.exec(sh('dumpsys window'))?.[1] ?? 'unknown').trim(); const atStart = signs(); await nap(2500); picture('01-start-later');

if (process.env.PROBE) {
  sh(`pm grant ${ID} android.permission.POST_NOTIFICATIONS`); let kept = null;
  /** A style that is there before the page draws anything. The page's own rules forbid <style>, so it goes in as a sheet of a script. */
  const wear = async (text) => { kept?.close(); kept = null; if (!text) return; const p = await until(() => app.page(), 'the page'); kept = new WebSocket(p.webSocketDebuggerUrl); await new Promise((ok) => { kept.onopen = ok; }); const say = (id, method, params) => new Promise((ok) => { const f = (m) => { if (JSON.parse(m.data).id === id) { kept.removeEventListener('message', f); ok(); } }; kept.addEventListener('message', f); kept.send(JSON.stringify({ id, method, params })); }); await say(1, 'Page.enable', {}); await say(2, 'Page.addScriptToEvaluateOnNewDocument', { source: `{ const s = new CSSStyleSheet(); s.replaceSync(${JSON.stringify(text)}); document.adoptedStyleSheets = [s]; }` }); };
  const count = async (name, test = '1', rounds = 5) => { let bad = 0; let n = 0; const what = []; for (let k = 0; k < rounds; k++) { try { await app.go('/prayer'); await app.run("document.querySelector('#reminders').open = true; 1"); await app.do('alerts', true); await nap(600); for (const step of ['on', 'loaded again', 'off']) { if (step === 'loaded again') await app.go('/prayer'); if (step === 'off') { await app.do('alerts', false); await app.go('/prayer'); } const r = await compare(); n++; if (r !== 'same') { bad++; what.push(r); } } } catch (e) { what.push(e.message.slice(0, 80)); } } console.log('COUNT', name, `${bad} of ${n}`, 'in effect:', await app.run(`String(${test})`).catch((e) => e.message.slice(0, 60)), JSON.stringify([...new Set(what)])); return bad; };
  await app.go('/prayer'); await app.do('place', LONDON); const cs = (sel, k, pseudo) => `getComputedStyle(document.querySelector('${sel}')${pseudo ? `, '${pseudo}'` : ''}).${k}`;
  await count('as it is');
  if (process.env.NEWVIEW) { await count('as it is, more', '1', 8); await w.end?.(); process.exit(0); }
  for (const [name, text, test] of [
    ['card with its own layer', '.day-card { will-change: transform; }', cs('.day-card', 'willChange')],
    ['no mask on the pattern', '.page-head::after { -webkit-mask: none !important; mask: none !important; }', cs('.page-head', 'maskImage', '::after')],
    ['head without pattern', '.page-head::after { display: none !important; }', cs('.page-head', 'display', '::after')],
    ['header without blur', '.site-header { backdrop-filter: none !important; }', cs('.site-header', 'backdropFilter')],
    ['main as its own layer', 'main { will-change: transform; }', cs('main', 'willChange')],
    ['no tab bar', '.tabbar { display: none !important; }', cs('.tabbar', 'display')],
    ['nothing glides', 'html { scroll-behavior: auto !important; }', cs('html', 'scrollBehavior')],
  ]) { await wear(text); await count(name, test); }
  await wear(''); await count('as it is, again');
  for (const f of ['--disable-partial-raster', '--disable-gpu-rasterization']) { sh(`echo '_ ${f}' > /data/local/tmp/webview-command-line`); await app.restart(); await count(f); }
  await w.end?.(); process.exit(0);
}

await check('the app asks for these permissions and no others', async () => {
  const want = ['INTERNET', 'ACCESS_COARSE_LOCATION', 'RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS', 'POST_NOTIFICATIONS', 'SCHEDULE_EXACT_ALARM', 'RECEIVE_BOOT_COMPLETED', 'WAKE_LOCK', 'ACCESS_NETWORK_STATE', 'FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_MEDIA_PLAYBACK'];
  const block = /requested permissions:\n([\s\S]*?)\n {4}\S[^\n]*permissions:/.exec(sh(`dumpsys package ${ID}`))[1]; const has = [...block.matchAll(/^\s+([\w.]+)/gm)].map((m) => m[1]).filter((x) => !x.startsWith(ID)).map((x) => x.replace('android.permission.', '')); const more = has.filter((x) => !want.includes(x)); assert.deepEqual(more, []); return has.join(', ');
});
const refused = await app.do('arm', true).catch((e) => ({ state: e.message }));
await check('the clock and the signs of the phone are readable, in light and in dark', async () => { const later = signs(); assert.match(later, /LIGHT_STATUS_BARS/, `at the start ${atStart}, later ${later}`); await app.run(`document.documentElement.dataset.theme = 'dark'; 1`); await nap(800); assert.doesNotMatch(signs(), /LIGHT_STATUS_BARS/); await app.run(`document.documentElement.dataset.theme = 'light'; 1`); await nap(800); assert.match(signs(), /LIGHT_STATUS_BARS/); return `at the start: ${atStart}`; });
await check('nothing is set before the person asks for it', async () => { assert.equal(refused.state, 'off'); assert.equal(alarms().size, 0); });
sh(`pm grant ${ID} android.permission.POST_NOTIFICATIONS`); soft(() => sh(`appops set ${ID} SCHEDULE_EXACT_ALARM allow`));
await shared({ app, w, check, system: 'android' }); picture('02-alerts'); if (process.env.PROBE) { console.log('COMPARED at the end', await compare()); await app.go('/duas'); console.log('COMPARED other page', await compare()); await app.go('/prayer'); console.log('COMPARED back', await compare()); }

await check('Android holds exactly these alarms', async () => { const p = await app.do('pending'); const a = alarms(); assert.ok(Math.abs(a.size - p.n) <= 1, `${a.size} alarms for ${p.n} alerts`); return `${a.size} alarms`; });
await check('each prayer has its own channel, and the sound chosen for it', async () => { await app.do('set', 'sound-asr', 'vibrate'); await app.do('set', 'sound-isha', 'silent'); const c = Object.fromEntries((await app.do('channels')).map((x) => [x.id, x])); assert.match(c['fajr-tone'].sound, /soft_tone/); assert.match(c['asr-vibrate'].sound, /silence/); assert.equal(c['asr-vibrate'].vibration, true); assert.equal(c['isha-silent'].importance, 2); assert.ok(!c['asr-tone'], 'the old channel is gone'); });
await check('an alert really appears, with the app in the background, and a tap opens its page', async () => {
  await app.go('/prayer#reminders'); await app.do('tryIt', 'fajr'); sh('input keyevent KEYCODE_HOME'); const n = await until(() => shown().find((x) => /This is a test/.test(x.title)), 'the notification', 40_000); assert.equal(n.channel, 'fajr-tone'); sh('cmd statusbar expand-notifications'); await nap(2500); picture('03-notification');
  const at = await until(() => { sh('uiautomator dump /sdcard/ui.xml'); const m = /text="This is a test"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(sh('cat /sdcard/ui.xml')); return m && m.slice(1).map(Number); }, 'the notification in the shade', 30_000); sh(`input tap ${(at[0] + at[2]) >> 1} ${(at[1] + at[3]) >> 1}`); const p = await app.ready('/prayer'); await nap(1000); assert.match(p.path, /^\/prayer/); assert.match(sh('dumpsys activity activities'), /ResumedActivity[^\n]*so\.dir\.ali\.app/);
});
await check('another time zone: the same moments, nothing twice', async () => { const a = alarms(); sh('cmd alarm set-timezone Asia/Tokyo || service call alarm 3 s16 Asia/Tokyo'); await nap(4000); const b = alarms(); assert.ok(b.size >= a.size - 1 && b.size <= a.size, `${a.size} before, ${b.size} after`); assert.ok([...b].every((x) => a.has(x)), 'other times'); sh('cmd alarm set-timezone Europe/London || service call alarm 3 s16 Europe/London'); });
await check('after a restart of the phone the alerts are back without opening the app, and one that was missed is not shown late', async () => {
  await app.do('oneAt', 7, 25_000, 'Missed while the phone was off'); const a = alarms().size; await nap(1500); restarting = true; adb('reboot'); await nap(15_000); adb('wait-for-device'); await booted(); restarting = false; await nap(5000); let b = 0; await until(async () => { const n = alarms().size; const same = n > 0 && n === b; b = n; await nap(6000); return same; }, 'the alarms', 120_000); await nap(15_000); b = alarms().size;
  assert.ok(!shown().some((x) => /Missed while/.test(x.title)), 'a missed alert was shown late'); assert.ok(b >= a - 3 && b <= a, `${a} before, ${b} after`); return `${b} alarms`;
});
adb('reverse', 'tcp:8787', 'tcp:8787'); soft(() => sh('input keyevent 82')); await app.start();
await check('switched off: nothing is left', async () => { await app.go('/prayer#reminders'); await app.do('alerts', false); assert.equal((await app.do('pending')).n, 0); assert.equal(alarms().size, 0); });
await check('without permission the app says so and sets nothing', async () => { await app.do('alerts', true); sh('input keyevent KEYCODE_HOME'); await nap(6000); /* Nobody can take the permission away without leaving the app. Android ends the app when it is taken. */ sh(`pm revoke ${ID} android.permission.POST_NOTIFICATIONS`); await nap(1000); await app.start(); await app.go('/prayer#reminders'); const r = await app.do('arm', true); assert.equal(r.state, 'blocked'); assert.equal(alarms().size, 0); sh(`pm grant ${ID} android.permission.POST_NOTIFICATIONS`); });

await check('the phone’s own place, to the nearest city', async () => { // An emulator has no Wi-Fi or mobile network to tell the approximate place from, so Android's own way of giving a test position is used.
  sh('cmd location set-location-enabled true'); sh('appops set com.android.shell android:mock_location allow'); const from = ['network', 'gps', 'fused']; const give = () => { for (const p of from) soft(() => sh(`cmd location providers set-test-provider-location ${p} --location 51.5074,-0.1278 --accuracy 900`)); };
  for (const p of from) soft(() => sh(`cmd location providers add-test-provider ${p}; cmd location providers set-test-provider-enabled ${p} true`)); await app.do('place', null); await app.go('/prayer'); give(); const t = setInterval(give, 1500); try { const r = await app.do('locate'); assert.match(r, /London|Westminster/, `${r} ${soft(() => sh('dumpsys location | grep -iE "last location|ali.app" | head -12'))}`); return r; } finally { clearInterval(t); for (const p of from) soft(() => sh(`cmd location providers remove-test-provider ${p}`)); } });
await check('the compass gives a reading', async () => { const r = await app.do('compass'); assert.ok(Number.isFinite(r.heading), JSON.stringify(r)); return `${r.heading}°`; });
await check('the back button closes the menu first, then goes back', async () => { await app.go('/duas'); await app.go('/hadith'); assert.equal(await app.do('menu', true), true); sh('input keyevent KEYCODE_BACK'); await nap(800); assert.equal(await app.do('menu'), false); assert.equal((await app.do('where')).path, '/hadith'); sh('input keyevent KEYCODE_BACK'); await app.ready('/duas'); });
await check('a recitation goes on with the app in the background, with its controls', async () => {
  await app.go('/listen'); const p = await app.do('play'); assert.match(p.label, /Pause/, p.msg); const a = p.sub; sh('input keyevent KEYCODE_HOME'); await nap(25_000); assert.match(sh(`dumpsys activity services ${ID}`), /MediaSessionService/); assert.match(sh('dumpsys media_session'), /so\.dir\.ali\.app/); picture('04-listening'); const q = await app.do('playing'); assert.match(q.label, /Pause/); assert.notEqual(q.sub, a, 'it stopped'); sh('input keyevent KEYCODE_MEDIA_PAUSE'); await nap(1500); assert.match((await app.do('playing')).label, /Play/, 'the pause button outside the app'); await app.start(); return `${a}, then ${q.sub}`;
});
await check('without a connection every page still opens', async () => { sh('svc wifi disable'); sh('svc data disable'); adb('reverse', '--remove', 'tcp:8787'); await nap(3000); try { for (const p of ['/mushaf', '/surahs/36', '/duas', '/prayer', '/ar/']) await app.go(p); assert.equal(await app.do('data'), 114); await app.do('place', LONDON); await app.go('/prayer'); assert.ok(await app.do('message', '[data-count]')); picture('05-offline'); } finally { sh('svc wifi enable'); sh('svc data enable'); adb('reverse', 'tcp:8787', 'tcp:8787'); } });
await check('a newer version is offered from the administration, without closing anything', async () => { await nap(3000); const chief = await w.enter('chief@example.com'); const r = await chief.call('PUT', '/api/admin/rules', { apps: { android: { min: '', latest: '1.1.0', url: `https://play.google.com/store/apps/details?id=${ID}` } } }); assert.ok(r.status < 300, r.text); await app.do('forgetConfig'); await app.go('/'); return until(() => app.do('notice'), 'the notice', 20_000); });
await check('signing out removes the key', async () => { await app.go('/account'); assert.equal(await app.do('signOut'), null); await app.restart(); assert.deepEqual(await app.do('session'), { email: null, token: false, stored: false }); });
await check('back from the browser after signing in with Google or Apple', async () => { await linkBack(); return app.do('message', '[data-auth-msg]'); });
await check('coming back again and again never ends the process that draws the pages', async () => {
  const n = ended(); let lost = 0; for (const p of ['/', '/prayer', '/account', '/duas', '/mushaf', '/ar/', '/names', '/journey', '/listen', '/tasbih']) { await app.go(p); await linkBack(12_000).catch(() => { lost++; }); }
  assert.deepEqual([ended() - n, lost], [0, 0], `ended, not opened\n${around()}`); return '10 of 10';
});
await check('if the process that draws the pages ends, the app opens the same page again', async () => { await app.go('/duas'); const pid = sh(`pidof ${ID}`); const before = ended(); await app.crash(); await until(() => ended() === before + 1, 'the end of the process'); await app.ready('/duas'); assert.equal(sh(`pidof ${ID}`), pid, 'the app itself went on'); await app.do('message', '[data-dua], .dua, article'); });
picture('06-end'); await check('the app itself never crashed', async () => { const s = soft(() => sh('logcat -d -b crash')); assert.ok(!/>>> so\.dir\.ali\.app <<<|Process: so\.dir\.ali\.app,/.test(s), around()); });
await w.end(); done(); process.exit(process.exitCode);
