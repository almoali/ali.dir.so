import test, { after, before } from 'node:test';
import { people } from './people.mjs';
let P; before(async () => { P = await people(); }); after(async () => { await P.stop(); });
test('probe', async () => {
  let bad = 0; const N = Number(process.env.N ?? 40);
  for (let n = 0; n < N; n++) {
    const email = `p${n}@example.com`; const u = await P.enter(email, { name: 'Sara' }); const p = await P.device('/robots.txt', { store: { private: { keys: [], guide: 'account', at: 1 } }, storageState: { cookies: [], origins: [{ origin: P.url, localStorage: [{ name: 'ads.session', value: JSON.stringify({ token: u.token, email, name: 'Sara' }) }, { name: 'ads.owner', value: u.id }] }] } });
    const log = []; let t0 = Date.now(); const put = (x) => log.push(`${Date.now() - t0} ${x}`); p.on('request', (r) => { if (/\/api\//.test(r.url())) put(`> ${r.method()} ${new URL(r.url()).pathname} ${(r.postData() ?? '').slice(0, 260)}`); }); p.on('response', (r) => { if (/\/api\//.test(r.url())) put(`< ${r.status()} ${new URL(r.url()).pathname}`); }); p.on('framenavigated', (f) => put(`page ${f.url()}`)); p.on('console', (m) => { if (m.text().startsWith('@@')) put(m.text()); });
    await p.addInitScript(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function f(k, v) { if (k === 'ads.v1') { const d = JSON.parse(v); console.log('@@ write', JSON.stringify([d.bookmarks ?? null, Object.keys(d.library ?? {}), d.updated]), (new Error('x').stack ?? '').split('\n').slice(1, 5).map((x) => x.replace(/https?:\/\/[^/]*\/assets\/js\//, '')).join(' | ')); } return set.call(this, k, v); }; for (const k of ['pointerdown', 'mousedown', 'mouseup', 'click']) addEventListener(k, (e) => console.log('@@', k, e.target.closest?.('[data-act]')?.dataset.act ?? e.target.nodeName, e.target.closest?.('.ayah')?.dataset.a ?? '', Math.round(e.clientY), Math.round(scrollY)), true); });
    if (n % 2) await p.goto(`${P.url}/surahs/94`); else { t0 = Date.now(); await p.goto(`${P.url}/surahs/94`); } put('loaded');
    await p.click('.ayah[data-a="5"] [data-act=mark]'); put('pressed'); try { await p.waitForFunction(() => JSON.parse(localStorage.getItem('ads.v1')).bookmarks?.length === 1, null, { timeout: 4000 }); await p.waitForTimeout(600); const still = await p.evaluate(() => JSON.parse(localStorage.getItem('ads.v1')).bookmarks?.length); if (still !== 1) throw new Error(`gone again: ${still}`); } catch (e) { bad++; console.log(`FAILED ${n} ${e.message.split('\n')[0]} ${await p.evaluate(() => JSON.stringify([localStorage.getItem('ads.v1').slice(0, 300), document.querySelector('.toast')?.textContent, scrollY]))}\n${log.join('\n')}\nEND`); }
    await p.context().close();
  }
  console.log(`RESULT ${bad} of ${N} failed`);
});
// again, with both remedies
