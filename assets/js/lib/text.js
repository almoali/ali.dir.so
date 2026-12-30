// Copied from server/src/lib/text.js by scripts/build.mjs. Edit the original.
// Text normalisation shared by the search index, the citation checker and the data scripts.

const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

/** Arabic reduced to bare letters: no vowels, one form of alef/ya/ta marbuta, single spaces. */
export function normalizeArabic(input) {
  return String(input)
    .replace(/\u0640?\u0670/g, '') // dagger alef
    .replace(MARKS, '')
    .replace(/\u0640/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\u0621-\u064A]+/g, ' ')
    .trim();
}

/** Lower-case Latin text with diacritics, apostrophes and ayn/hamza marks removed (ṣalāh -> salah). */
export function foldLatin(input) {
  return String(input)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[‘’ʿʾʻʼ'`´]/g, '')
    .toLowerCase();
}

export const hasArabic = (s) => /[\u0621-\u064A]/.test(s);

/** True when most letters in the text are Arabic. */
export function isMostlyArabic(s) {
  const ar = (String(s).match(/[\u0621-\u064A]/g) ?? []).length;
  const la = (String(s).match(/[A-Za-z]/g) ?? []).length;
  return ar > la;
}
