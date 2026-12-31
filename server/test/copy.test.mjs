// The check for a restored copy: it counts, opens every private text, and notices a wrong key or a damaged row.
import test from 'node:test';
import assert from 'node:assert/strict';
import { world } from './world.mjs';
import { checkCopy } from '../scripts/check-copy.mjs';

test('a restored copy is checked with the key that belongs to it', async () => {
  const w = await world(); const a = await w.enter('a@example.com'); assert.equal((await a.call('PUT', '/api/account/progress', { data: { learn: { 1: 'x' } } })).status, 200); assert.equal((await a.call('POST', '/api/account/conversations', { conversations: [{ title: 'On patience', at: w.time.now, messages: [{ role: 'user', text: 'What is patience?' }] }] })).status, 200); assert.equal((await a.call('POST', '/api/account/support', { topic: 'other', message: 'A question about my account.' })).status, 200);
  const good = await checkCopy(w.db, ['s'.repeat(40)]); assert.deepEqual(good.missing, []); assert.equal(good.counts.accounts, 1); assert.deepEqual(good.texts.map((x) => [x.good, x.all]), [[1, 1], [1, 1], [1, 1], [1, 1]]); assert.ok(!JSON.stringify(good).includes('patience'), 'numbers only');
  assert.ok((await checkCopy(w.db, ['another key'.repeat(4)])).texts.every((x) => x.good === 0)); assert.deepEqual((await checkCopy(w.db, ['another key'.repeat(4), 's'.repeat(40)])).texts.map((x) => x.good), [1, 1, 1, 1]);
  await w.db.query("UPDATE messages SET body = overlay(body placing 'AAAA' from 40)"); assert.equal((await checkCopy(w.db, ['s'.repeat(40)])).texts[2].good, 0); await w.db.query("DELETE FROM migrations WHERE name LIKE '002%'"); assert.deepEqual((await checkCopy(w.db, ['s'.repeat(40)])).missing, ['002_platform.sql']); await w.stop();
});
