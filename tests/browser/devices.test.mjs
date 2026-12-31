// One account on two devices: changes arrive by themselves, also after working without a connection.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { people } from './people.mjs';

let P; before(async () => { P = await people(); }); after(async () => { await P.stop(); });
const put = (p, key, value) => p.evaluate(async ([k, v]) => { const s = await import('/assets/js/store.js'); s.set(k, v ?? undefined); }, [key, value]); const has = (p, f, arg, ms = 15_000) => p.waitForFunction(f, arg, { timeout: ms }); const both = async (email) => [await P.member(email, '/journey'), await P.member(email, '/journey')];
const lined = (p) => p.waitForTimeout(1800); // the line to the server opens a moment after the page

test('a prayer ticked on the phone shows on the laptop without touching it, and so does taking the tick away', async () => {
  const [a, b] = await both('both@example.com'); await lined(a); const day = await a.evaluate(async () => (await import('/assets/js/store.js')).dayKey());
  await put(a, 'prayers', { [day]: { fajr: true, dhuhr: true } }); await has(b, (d) => JSON.parse(localStorage['ads.v1']).prayers?.[d]?.dhuhr === true, day); await b.waitForFunction(() => document.querySelectorAll('main [aria-pressed="true"], main input:checked').length > 0);
  await put(b, 'prayers', { [day]: { fajr: true, dhuhr: false } }); await has(a, (d) => JSON.parse(localStorage['ads.v1']).prayers[d].dhuhr === false, day); assert.equal((await P.row('both@example.com')).prayers[day].dhuhr, false); assert.deepEqual([...a.errors, ...b.errors], []);
});
test('a change made while the page was closed is there soon after it is opened again', async () => {
  const [a, b] = await both('closed@example.com'); await lined(b); await P.synced(b); const at = new URL('/duas', b.url()).href; await b.goto('about:blank'); await put(a, 'bookmarks', ['36:1']); await P.synced(a); await b.goto(at); await has(b, () => JSON.parse(localStorage['ads.v1']).bookmarks?.[0] === '36:1', undefined, 6000);
  const asked = []; b.on('request', (r) => { if (/account\/progress/.test(r.url())) asked.push(r.method()); }); await P.synced(b); await b.reload(); await b.waitForTimeout(2500); assert.deepEqual(asked, [], 'nothing is fetched when nothing changed');
});
test('changes made on both devices while one has no connection are joined when it comes back', async () => {
  const [a, b] = await both('offline@example.com'); await put(a, 'intentions', [{ id: 'one', text: 'Read', done: {} }, { id: 'two', text: 'Give', done: {} }]); await has(b, () => JSON.parse(localStorage['ads.v1']).intentions?.length === 2);
  await b.context().setOffline(true); await put(b, 'reading', { last: { s: 18, a: 10, name: 'al-Kahf' } }); await put(b, 'intentions', [{ id: 'one', text: 'Read', done: { '2026-12-31': true } }, { id: 'two', text: 'Give', done: {} }]); await put(a, 'intentions', [{ id: 'one', text: 'Read', done: {} }]); await P.synced(a);
  assert.equal(await b.evaluate(() => JSON.parse(localStorage['ads.v1']).intentions.length), 2, 'still as it was, without a connection'); await b.context().setOffline(false);
  await has(b, () => { const x = JSON.parse(localStorage['ads.v1']).intentions; return x.length === 1 && x[0].done['2026-12-31']; }); await has(a, () => { const x = JSON.parse(localStorage['ads.v1']); return x.reading?.last?.s === 18 && x.intentions[0].done['2026-12-31']; }); const kept = await P.row('offline@example.com'); assert.equal(kept.intentions.length, 1); assert.equal(kept.reading.last.a, 10);
});
test('the line closes while the page is hidden, and another person’s change is never announced', async () => {
  const [a] = await both('mine@example.com'); const other = await P.member('other@example.com', '/journey'); await lined(other); const asked = []; other.on('request', (r) => { if (/progress/.test(r.url())) asked.push(r.url()); }); await put(a, 'bookmarks', ['2:255']); await P.synced(a); await other.waitForTimeout(1200); assert.deepEqual(asked, []);
  const lines = () => P.app.locals.live?.count?.(); if (lines) { const n = lines(); await other.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await other.waitForTimeout(600); assert.equal(lines(), n - 1); }
});
