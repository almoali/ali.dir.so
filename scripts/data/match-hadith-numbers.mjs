// Works out collection numbers (e.g. Sahih al-Bukhari 2044) for HadeethEnc hadiths by comparing
// ARABIC text with the six books + Malik. Only a number is kept, never the other dataset's text.
// Usage: node scripts/data/match-hadith-numbers.mjs <dir with ara-bukhari.json, ara-muslim.json, ...>
//
// A number is published only when: HadeethEnc itself attributes the hadith to that collection, AND
// at least 85% of the reported words' triples occur in the numbered hadith, AND the match is not resting on
// a short common phrase: many hadiths share "Allah hears whoever praises Him", so when only a few words
// were compared, the rest of the hadith (the story around them) has to match as well. Among several
// matches the one closest to the WHOLE text wins. Anything weaker is left out.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { normalizeArabic } from '../../server/src/lib/text.js';

const dir = process.argv[2];
if (!dir) throw new Error('Pass the folder holding the Arabic editions');
const THRESHOLD = 0.85;
const LONG = 12; // words: a match this long is distinctive by itself
const WHOLE = 0.5; // otherwise this share of the whole hadith must match too
const ONLY = 0.3; // or this share, when the phrase stands in no other hadith of that book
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
/** Names written one way: Abu/Abi/Aba, ibn/bin, Abdullah as one word. */
const plainNames = (t) => ` ${normalizeArabic(t)} `.replace(/ (?:ابي|ابا)(?= )/g, ' ابو').replace(/ بن(?= )/g, ' ابن').replace(/ عبد (?=الله |الرحمن )/g, ' عبد').replace(/ بنت(?= )/g, ' ابنه');
/** Ways a book may name the Companion HadeethEnc gives at the start ("عن أبي هريرة رضي الله عنه …"). */
const narrators = (text) => {
  const m = /^ عن (.+?) (?:رضي|قال|قالت|ان|انه|انها|مرفوعا|عن|انهما|وكان|زوج|ام المومنين|يرفعه)(?= )/.exec(plainNames(text).slice(0, 200));
  if (!m) return null;
  const w = m[1].replace(/^(?:ام المومنين|امير المومنين) /, '').split(' ');
  if (w.length > 8) return null;
  const names = new Set();
  // "Abu Abd al-Rahman, Abdullah ibn Umar": the name after the kunya counts as well.
  if (/^(?:ابو|ام|ابن)$/.test(w[0])) { names.add(w.slice(0, 2).join(' ')); if (w[0] === 'ابو' && w[3] === 'ابن') { names.add(w.slice(2, 5).join(' ')); names.add(w[2] === 'عبدالله' ? w.slice(3, 5).join(' ') : w[2]); if (w[4] === 'مسعود') names.add('عبدالله'); } }
  else { names.add(/^(?:عبدالله|عبدالرحمن|عمر|سعد|سعيد|معاويه|جابر)$/.test(w[0]) && w[1] === 'ابن' ? w.slice(0, 3).join(' ') : w[0]); if (w[1] === 'ابن') names.add(w.slice(1, 3).join(' ')); }
  const k = w.findIndex((x, i) => i > 0 && (x === 'ابو' || x === 'ام')); // "Abdullah ibn Qays, Abu Musa"
  if (k > 0 && w[k + 1]) names.add(w.slice(k, k + 2).join(' '));
  if (/^ابن (?:عمر|عباس|مسعود|عمرو|الزبير)$/.test([...names][0])) { names.add(`عبدالله ${[...names][0]}`); if (/مسعود|عمر$/.test([...names][0])) names.add('عبدالله قال'); }
  if ([...names].some((n) => /^عبدالله ابن مسعود|^ابن مسعود/.test(n))) names.add(' عبدالله ');
  return [...names].flatMap((n) => [` ${n.trim()} `, ` ${n.trim()}ا `]); // Anas / Anasan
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
const other = {}; // left out because the numbered hadith names another Companion
for (const [name, attributed] of Object.entries(COLLECTIONS)) {
  const rows = JSON.parse(readFileSync(join(dir, `ara-${name}.json`), 'utf8')).hadiths.filter((h) => h.text);
  const index = new Map();
  rows.forEach((h, i) => { for (const t of triples(h.text)) (index.get(t) ?? index.set(t, []).get(t)).push(i); });
  let eligible = 0, matched = 0;
  for (const r of src.rows) {
    if (!attributed.test(r[F.takhrij_ar])) continue;
    eligible++;
    const said = matn(r[F.hadith_text_ar]);
    const mine = triples(said);
    if (mine.size < 4) continue;
    const all = triples(r[F.hadith_text_ar]);
    const hits = new Map();
    for (const t of mine) for (const i of index.get(t) ?? []) hits.set(i, (hits.get(i) ?? 0) + 1);
    const who = narrators(r[F.hadith_text_ar]);
    const options = [];
    for (const [i, c] of hits) {
      const s = c / mine.size;
      const n = label(name, rows[i]);
      if (!n || s < THRESHOLD) continue;
      const target = triples(rows[i].text);
      const shared = [...all].filter((t) => target.has(t)).length;
      options.push({ n, whole: shared / all.size, close: shared / target.size, same: !who || who.some((n) => plainNames(rows[i].text).includes(n)), kin: / عن (?:ابيه|جده) /.test(` ${normalizeArabic(rows[i].text)} `) });
    }
    // The same Companion first, then the fullest match. Between near equals, the one with least else in it.
    const same = options.filter((o) => o.same);
    // "From his father, from his grandfather" names nobody, so it is accepted only for a clear match.
    // A named, different Companion is a different report: no number is given then, only the collection.
    const pool = same.length ? same : options.filter((o) => o.kin && o.whole >= WHOLE);
    if (options.length && !pool.length) { const o = options.sort((a, b) => b.whole - a.whole)[0]; (other[name] ??= []).push({ id: r[F.id], number: o.n, named: who.map((n) => n.trim()), whole: o.whole.toFixed(2), book: rows.find((h) => label(name, h) === o.n).text.slice(0, 260) }); }
    const top = Math.max(...pool.map((o) => o.whole));
    const best = pool.filter((o) => o.whole >= top - 0.03).sort((a, b) => b.close - a.close)[0];
    const found = options.length;
    const long = normalizeArabic(said).replace(HONORIFIC, ' ').split(' ').filter(Boolean).length >= LONG;
    if (best && (long || best.whole >= WHOLE || (found === 1 && best.whole >= ONLY))) { matched++; if (!same.length) (other.kin ??= []).push({ id: r[F.id], number: `${name} ${best.n}`, named: who.map((n) => n.trim()), whole: best.whole.toFixed(2), book: rows.find((h) => label(name, h) === best.n).text.slice(0, 420) }); (result[r[F.id]] ??= {})[name] = best.n; }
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
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(other, null, 1));
console.log('numbers', stats, '| nawawi', Object.keys(nawawi).length, 'of', forty.length);
