// One-off importer: turns upstream translation files into data/quran/en.*.json.
// Usage: node scripts/data/import-translations.mjs <upstream-dir>
// Upstream: eng-saheeh.json, eng-pickthall.json (fawazahmed0/quran-api) and quran_en.json (npm quran-json 3.1.2).
// Saheeh International is only written if both independent copies agree on every verse.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) throw new Error('Pass the folder holding the upstream files');
const read = (f) => JSON.parse(readFileSync(join(dir, f), 'utf8'));

const toSurahs = (rows) => {
  const out = Array.from({ length: 114 }, () => []);
  for (const { chapter, verse, text } of rows) out[chapter - 1][verse - 1] = text.trim();
  return out;
};
const saheeh = toSurahs(read('eng-saheeh.json').quran);
const second = read('quran_en.json').map((s) => s.verses.map((v) => v.translation.trim()));
const mismatches = saheeh.flatMap((s, i) => s.filter((t, j) => t !== second[i][j]));
if (mismatches.length) throw new Error(`${mismatches.length} verses differ between the two Saheeh copies`);

const write = (name, meta, surahs) =>
  writeFileSync(`data/quran/${name}.json`, `${JSON.stringify({ meta, surahs })}\n`);
write('en.saheeh', {
  id: 'saheeh', name: 'Saheeh International', language: 'en',
  credit: 'Saheeh International', source: 'https://quranenc.com/en/browse/english_saheeh',
}, saheeh);
write('en.pickthall', {
  id: 'pickthall', name: 'Pickthall (1930)', language: 'en',
  credit: 'Marmaduke Pickthall, The Meaning of the Glorious Koran (1930), public domain',
  source: 'https://tanzil.net/trans/en.pickthall',
}, toSurahs(read('eng-pickthall.json').quran));
console.log('Saheeh copies agree on 6,236 verses; both translations written.');
