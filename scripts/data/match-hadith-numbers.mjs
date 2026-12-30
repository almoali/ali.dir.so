// Works out collection numbers (e.g. Sahih al-Bukhari 2044) for HadeethEnc hadiths by comparing
// ARABIC text with the six books + Malik. Only a number is kept, never the other dataset's text.
// Usage: node scripts/data/match-hadith-numbers.mjs <dir with ara-bukhari.json, ara-muslim.json, ...>
//
// A number is published only when: HadeethEnc itself attributes the hadith to that collection, AND
// at least 85% of the hadith's word triples occur in the numbered hadith. Anything weaker is left out.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { normalizeArabic } from '../../server/src/lib/text.js';

const dir = process.argv[2];
if (!dir) throw new Error('Pass the folder holding the Arabic editions');
const THRESHOLD = 0.85;
const COLLECTIONS = {
  bukhari: /البخاري|متفق|الصحيحين/, muslim: /مسلم|متفق|الصحيحين/, abudawud: /أبو داود|أبي داود/,
  tirmidhi: /الترمذي/, nasai: /النسائي(?! في الكبرى)/, ibnmajah: /ابن ماجه/, malik: /مالك/,
};
// Honorifics are written differently in every edition, so they are ignored on both sides.
const HONORIFIC = /صلي الله عليه وسلم|عليه الصلاه والسلام|عليه السلام|رضي الله (?:تعالي )?عنه(?:ما|م|ن|ا)?/g;
const triples = (text) => {
  const w = normalizeArabic(text).replace(HONORIFIC, ' ').split(' ').filter(Boolean);
  const out = new Set();
  for (let i = 0; i + 2 < w.length; i++) out.add(`${w[i]} ${w[i + 1]} ${w[i + 2]}`);
  return out;
};
/** The reported words themselves: HadeethEnc opens with a shortened "from X, who said:" that no book contains. */
const matn = (text) => {
  const quoted = [...text.matchAll(/[«"“]([^»"”]{20,})[»"”]/g)].map((m) => m[1]).join(' ');
  if (normalizeArabic(quoted).split(' ').length >= 6) return quoted;
  const colon = text.indexOf(':');
  return colon > 0 && colon < 160 && text.length - colon > 40 ? text.slice(colon + 1) : text;
};
const letters = 'abcdefghijklmnopqrstuvwxyz';
const label = (name, h) => {
  if (name !== 'muslim') return String(h.hadithnumber);
  if (!h.arabicnumber) return null; // Muslim's introduction has no standard number
  const [n, part] = String(h.arabicnumber).split('.');
  if (!part) return n;
  const i = Number(part) - 1;
  return i < 26 ? n + letters[i] : null;
};

const src = JSON.parse(gunzipSync(readFileSync('data/hadith/hadeethenc-en-1.25.0.json.gz')));
const F = Object.fromEntries(src.fields.map((f, i) => [f, i]));
const result = {};
const stats = {};
for (const [name, attributed] of Object.entries(COLLECTIONS)) {
  const rows = JSON.parse(readFileSync(join(dir, `ara-${name}.json`), 'utf8')).hadiths.filter((h) => h.text);
  const index = new Map();
  rows.forEach((h, i) => { for (const t of triples(h.text)) (index.get(t) ?? index.set(t, []).get(t)).push(i); });
  let eligible = 0, matched = 0;
  for (const r of src.rows) {
    if (!attributed.test(r[F.takhrij_ar])) continue;
    eligible++;
    const mine = triples(matn(r[F.hadith_text_ar]));
    if (mine.size < 4) continue;
    const hits = new Map();
    for (const t of mine) for (const i of index.get(t) ?? []) hits.set(i, (hits.get(i) ?? 0) + 1);
    let best = null;
    for (const [i, c] of hits) {
      const s = c / mine.size;
      const n = label(name, rows[i]);
      if (n && s >= THRESHOLD && (!best || s > best.s + 1e-9)) best = { s, n };
    }
    if (best) { matched++; (result[r[F.id]] ??= {})[name] = best.n; }
  }
  stats[name] = `${matched}/${eligible}`;
}
// Well-known references entered by hand because the wording differs too much for the strict threshold.
// Each one still has to overlap clearly with the numbered hadith, or the script stops.
const MANUAL = {
  66511: { bukhari: '1', muslim: '1907a' }, 4560: { bukhari: '1', muslim: '1907a' }, 4563: { muslim: '8a' }, 66303: { bukhari: '3' },
  65000: { bukhari: '8', muslim: '16c' }, 66512: { bukhari: '8', muslim: '16c' }, 3185: { bukhari: '757', muslim: '397a' },
  6406: { bukhari: '3231', muslim: '1795' }, 5913: { bukhari: '5027' }, 66516: { muslim: '55a' }, 4309: { muslim: '55a' },
  66514: { bukhari: '2697', muslim: '1718a' }, 3064: { bukhari: '137' }, 10095: { bukhari: '5999' }, 3059: { bukhari: '631' },
  66540: { muslim: '2553a' }, 5141: { bukhari: '6346' }, 4828: { bukhari: '5458' }, 66521: { muslim: '1955a' }, 5326: { muslim: '2589' },
  3365: { bukhari: '527' }, 3140: { bukhari: '3818' }, 6219: { bukhari: '2262' }, 65101: { muslim: '477' }, 4440: { bukhari: '1846' },
};
for (const [id, refs] of Object.entries(MANUAL)) {
  const row = src.rows.find((r) => r[F.id] === id);
  for (const [name, number] of Object.entries(refs)) {
    const rows = JSON.parse(readFileSync(join(dir, `ara-${name}.json`), 'utf8')).hadiths;
    const target = triples(rows.find((h) => h.text && label(name, h) === number)?.text ?? '');
    const mine = triples(matn(row[F.hadith_text_ar]));
    const s = [...mine].filter((t) => target.has(t)).length / mine.size;
    if (s < 0.3) { console.warn(`manual ${id} -> ${name} ${number}: overlap ${s.toFixed(2)}, NOT used`); continue; }
    (result[id] ??= {})[name] = number;
  }
}
writeFileSync('data/hadith/numbers.json', `${JSON.stringify(result)}\n`);

// An-Nawawi's Forty: map each to its HadeethEnc counterpart (mutual overlap, best match).
const forty = JSON.parse(readFileSync(join(dir, 'ara-nawawi.json'), 'utf8')).hadiths;
const nawawi = {};
for (const h of forty) {
  const target = triples(h.text);
  let best = null;
  for (const r of src.rows) {
    const mine = triples(r[F.hadith_text_ar]);
    let c = 0; for (const t of mine) if (target.has(t)) c++;
    const s = (2 * c) / (mine.size + target.size);
    if (!best || s > best.s) best = { s, id: r[F.id] };
  }
  if (best.s >= 0.5) nawawi[h.hadithnumber] = best.id;
}
writeFileSync('data/hadith/nawawi.json', `${JSON.stringify(nawawi)}\n`);
console.log('numbers', stats, '| nawawi', Object.keys(nawawi).length, 'of', forty.length);
