// Loads the verified source texts. Everything the site or the Guide displays as Quran or hadith
// comes from here; nothing is ever taken from a model's output.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const DATA = join(dirname(fileURLToPath(import.meta.url)), '../../../data');
const json = (p) => JSON.parse(readFileSync(join(DATA, p), 'utf8'));

const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';

// Six surah names whose hamza is missing or inflected in Tanzil's list. Names only: the text of the Quran is untouched.
const SPELLING = { 14: 'إبراهيم', 34: 'سبأ', 76: 'الإنسان', 78: 'النبأ', 82: 'الانفطار', 84: 'الانشقاق' };
export function loadQuran() {
  const surahs = json('quran/surahs.json').map((x) => ({ ...x, ar: SPELLING[x.n] ?? x.ar }));
  const saheeh = json('quran/en.saheeh.json');
  const pickthall = json('quran/en.pickthall.json');
  const verses = new Map();
  for (const line of readFileSync(join(DATA, 'quran/quran-uthmani.txt'), 'utf8').split('\n')) {
    const m = /^(\d+)\|(\d+)\|(.+)$/.exec(line);
    if (!m) continue;
    const [s, a] = [Number(m[1]), Number(m[2])];
    // Tanzil prefixes the basmala to verse 1 of most surahs. It is shown as a heading instead.
    let ar = m[3];
    let basmala = false;
    if (a === 1 && s !== 1 && s !== 9) {
      const cut = basmalaLength(ar);
      if (cut) { ar = ar.slice(cut).trim(); basmala = true; }
    }
    verses.set(`${s}:${a}`, {
      key: `${s}:${a}`, surah: s, ayah: a, ar, basmala,
      en: saheeh.surahs[s - 1][a - 1], en2: pickthall.surahs[s - 1][a - 1],
    });
  }
  // The same verses in the standard modern spelling (الصلاة beside الصلوة). Used to compare, never shown.
  for (const line of readFileSync(join(DATA, 'quran/quran-simple.txt'), 'utf8').split('\n')) {
    const m = /^(\d+)\|(\d+)\|(.+)$/.exec(line); if (!m) continue;
    const v = verses.get(`${m[1]}:${m[2]}`); v.simple = v.basmala ? m[3].split(' ').slice(4).join(' ') : m[3];
  }
  return { surahs, verses, translations: { saheeh: saheeh.meta, pickthall: pickthall.meta }, basmala: BASMALA };
}

/** Number of characters taken up by a leading basmala (four words), or 0. */
function basmalaLength(text) {
  const words = text.split(' ');
  const bare = (w) => w.replace(/[^\u0621-\u063A\u0641-\u064A\u0671]/g, '');
  const want = ['بسم', 'ٱلله', 'ٱلرحمن', 'ٱلرحيم'];
  if (words.length <= 4 || !want.every((w, i) => bare(words[i] ?? '') === w)) return 0;
  return words.slice(0, 4).join(' ').length;
}

export const COLLECTIONS = {
  bukhari: 'Sahih al-Bukhari', muslim: 'Sahih Muslim', abudawud: 'Sunan Abi Dawud',
  tirmidhi: "Jami' at-Tirmidhi", nasai: "Sunan an-Nasa'i", ibnmajah: 'Sunan Ibn Majah', malik: "Muwatta' Malik",
};
const NAMED = [
  [/البخاري/, 'al-Bukhari'], [/مسلم/, 'Muslim'], [/أب[وي] داود/, 'Abu Dawud'], [/الترمذي/, 'at-Tirmidhi'],
  [/النسائي/, "an-Nasa'i"], [/ابن ماجه/, 'Ibn Majah'], [/أحمد/, 'Ahmad'], [/مالك/, 'Malik'], [/الدارمي/, 'ad-Darimi'],
  [/ابن حبان/, 'Ibn Hibban'], [/ابن خزيمة/, 'Ibn Khuzaymah'], [/البيهقي/, 'al-Bayhaqi'], [/الدارقطني/, 'ad-Daraqutni'],
  [/الحاكم/, 'al-Hakim'], [/الطبراني/, 'at-Tabarani'], [/عبد الرزاق/, "'Abd ar-Razzaq"], [/ابن أبي شيبة/, 'Ibn Abi Shaybah'],
];

export function attributionLabel(takhrijAr, takhrijEn) {
  const agreed = /متفق/.test(takhrijAr);
  const names = NAMED.filter(([re, n]) => re.test(takhrijAr) && !(agreed && (n === 'al-Bukhari' || n === 'Muslim'))).map(([, n]) => n);
  if (agreed) return `Agreed upon: al-Bukhari and Muslim${names.length ? `; also ${list(names)}` : ''}`;
  if (names.length) return `Narrated by ${list(names)}`;
  return takhrijEn.replace(/^\[|\]$/g, '').trim() || 'Attribution: see source';
}
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

/** sahih / hasan when HadeethEnc grades the whole hadith so; 'mixed' when the grade carries conditions. */
export function gradeCode(gradeAr) {
  const g = gradeAr.trim();
  if (/ضعيف|دون|لكن|لم نجد|\n|موقوف/.test(g)) return 'mixed';
  if (/^(إسناده |سنده )?صحيح|^الحديثان صحيح|^حديث صحيح|^قال النووي: حديث صحيح|^صححه|^حسن صحيح/.test(g)) return 'sahih';
  if (/حسن/.test(g)) return 'hasan';
  return 'mixed';
}
export const GRADE_LABEL = { sahih: 'Sahih (authentic)', hasan: 'Hasan (sound)', mixed: 'See grading note' };

export function loadHadith() {
  const src = JSON.parse(gunzipSync(readFileSync(join(DATA, 'hadith/hadeethenc-en-1.25.0.json.gz'))));
  const numbers = json('hadith/numbers.json');
  const nawawi = json('hadith/nawawi.json');
  const forty = Object.fromEntries(Object.entries(nawawi).map(([n, id]) => [id, Number(n)]));
  const F = Object.fromEntries(src.fields.map((f, i) => [f, i]));
  const hadith = new Map();
  for (const r of src.rows) {
    const id = r[F.id];
    const refs = Object.entries(numbers[id] ?? {}).map(([c, n]) => ({
      collection: c, name: COLLECTIONS[c], number: n, url: `https://sunnah.com/${c}:${n}`,
    }));
    const code = gradeCode(r[F.grade_ar]);
    hadith.set(id, {
      id, title: r[F.title], titleAr: r[F.title_ar], ar: r[F.hadith_text_ar], en: r[F.hadith_text],
      explanation: r[F.explanation], explanationAr: r[F.explanation_ar], benefits: r[F.benefits],
      grade: code, gradeLabel: GRADE_LABEL[code], gradeOriginal: r[F.grade].replace(/^\[|\]$/g, ''), gradeAr: r[F.grade_ar],
      attribution: attributionLabel(r[F.takhrij_ar], r[F.takhrij]), attributionAr: r[F.takhrij_ar],
      refs, forty: forty[id] ?? null, url: r[F.link],
    });
  }
  return { hadith, version: src.version, updated: src.updated, info: src.info, categories: src.categories };
}

/** "Sahih al-Bukhari 1; Sahih Muslim 1907a" or the attribution line when no number is known. */
export const hadithCitation = (h) => (h.refs.length ? h.refs.map((r) => `${r.name} ${r.number}`).join('; ') : h.attribution);
