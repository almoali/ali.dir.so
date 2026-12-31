// The source under a hadith is written in Arabic for Arabic readers, whichever hadith the day or a question brings up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { COLLECTIONS } from '../../server/src/lib/corpus.js';

const at = (f) => new URL(`../../assets/${f}`, import.meta.url); const read = (f) => readFileSync(at(f), 'utf8');
globalThis.document = { documentElement: { lang: 'ar' }, querySelector: () => null }; (0, eval)(read('js/ar.js')); // as on an Arabic page
const { cited } = await import('../../assets/js/i18n.js');

test('every source of every hadith has an Arabic name', () => {
  const all = new Set(Object.values(COLLECTIONS).map((n) => `${n} 12`)); for (const f of readdirSync(at('data/hadith'))) if (/^\d+\.json$/.test(f)) for (const h of Object.values(JSON.parse(read(`data/hadith/${f}`)))) { all.add(h.attribution); for (const r of h.refs) all.add(`${r.name ?? COLLECTIONS[r[0]] ?? r[0]} 12`); }
  assert.ok(all.size > 60, `${all.size} sources`); assert.deepEqual([...all].filter((s) => /[A-Za-z]/.test(cited(s))), []);
});
test('they read as Arabic does', () => {
  assert.equal(cited('Agreed upon: al-Bukhari and Muslim'), 'متفق عليه: البخاري ومسلم');
  assert.equal(cited('Agreed upon: al-Bukhari and Muslim; also at-Tirmidhi and Ahmad'), 'متفق عليه: البخاري ومسلم؛ والترمذي وأحمد');
  assert.equal(cited('Narrated by Ahmad, Malik and al-Hakim'), 'رواه أحمد، مالك والحاكم');
  assert.equal(cited('Sahih al-Bukhari 13'), 'صحيح البخاري ١٣'); assert.equal(cited('Quran 2:255'), 'البقرة: ٢٥٥');
});
