import test from 'node:test';
import assert from 'node:assert/strict';
import { createChecker } from '../src/guide/check.js';
import { library } from './helpers.mjs';

const check = createChecker(library);
const S = (...ids) => ids.map((id) => { const r = library.get(id); assert.ok(r, `${id} is in the library`); return r; });
const bukhari = (n) => `H${library.byNumber.get(`bukhari:${n}`)}`;
const run = (text, ids, o = {}) => { const r = check({ texts: [text], sources: S(...ids), ...o }); return { text: r.texts[0], used: r.used.map((u) => u.id), ...r.stats }; };

test('a real id becomes a numbered source, in reading order', () => {
  const r = run(`Actions depend on intentions [${bukhari(1)}]. Allah is near [Q2:186] and hears [Q2:186].`, ['Q2:186', bukhari(1)]);
  assert.equal(r.text, 'Actions depend on intentions [[1]]. Allah is near [[2]] and hears [[2]].');
  assert.deepEqual(r.used, [bukhari(1), 'Q2:186']); assert.equal(r.removed, 0);
});
test('one verse of a longer passage is accepted, a verse outside it is not', () => {
  assert.deepEqual(run('Mankind is in loss [Q103:2].', ['Q103:1-3']).used, ['Q103:1-3']);
  const r = run('Mankind is in loss [Q104:2].', ['Q103:1-3']); assert.deepEqual(r.used, []); assert.equal(r.badMarkers, 1);
});
test('ids that were not supplied never become citations', () => {
  const r = run('Wudu is needed for prayer [H999999]. Charity purifies [Q300:1]. It is kind [A:made-up].', ['Q2:186']);
  assert.deepEqual(r.used, []); assert.equal(r.badMarkers, 3); assert.doesNotMatch(r.text, /999999|300|made-up/);
});

const INVENTED = {
  'an invented hadith number': 'Prayer matters. The Prophet ﷺ said that prayer is light (Sahih al-Bukhari 99999). Keep it.',
  'a real number we did not supply': 'Prayer matters. This is in Sahih Muslim 223. Keep it.',
  'a verse that does not exist': 'Prayer matters. The Quran says this in 2:300. Keep it.',
  'a real verse we did not supply': 'Prayer matters. Read Surah Al-Baqarah, verse 45. Keep it.',
  'a surah name with a number in brackets': 'Prayer matters. Seek help in patience (Al-Baqarah 2:45). Keep it.',
  'a saying with no source': 'Prayer matters. The Prophet ﷺ said that cleanliness is half of all good. Keep it.',
  'a claim about the Quran with no source': 'Prayer matters. The Quran says that music hardens hearts. Keep it.',
  'a vague hadith': 'Prayer matters. In a famous hadith, it is taught that sleep is worship. Keep it.',
  'an attribution to a collection': 'Prayer matters. This was narrated by at-Tirmidhi and others. Keep it.',
  'a scholar’s words': 'Prayer matters. Ibn Taymiyyah said there is no doubt about this. Keep it.',
  'an invented quotation': 'Prayer matters. As is well known, “whoever prays forty nights will never be poor again”. Keep it.',
};
for (const [name, text] of Object.entries(INVENTED)) test(`removes ${name}`, () => { const r = run(text, ['Q2:186']); assert.equal(r.text, 'Prayer matters. Keep it.'); assert.equal(r.removed, 1); assert.deepEqual(r.used, []); });

test('a reference written in words is linked when the source was supplied', () => {
  assert.equal(run('Allah is near, as Quran 2:186 shows.', ['Q2:186']).text, 'Allah is near, as [[1]] shows.');
  assert.equal(run('Allah is near (Surah Al-Baqarah, verse 186).', ['Q2:186']).text, 'Allah is near [[1]].');
  assert.deepEqual(run('Do not be angry (Sahih al-Bukhari 6116).', [bukhari(6116)]).used, [bukhari(6116)]);
});
test('an exact quotation stays and gains its source', () => {
  const r = run('The Quran says, “For indeed, with hardship [will be] ease.” Take heart.', ['Q94:5-6']);
  assert.equal(r.text, 'The Quran says, “For indeed, with hardship [will be] ease.”[[1]] Take heart.'); assert.equal(r.removed, 0);
  assert.equal(run('It says “for indeed, with hardship ease” [Q94:5-6].', ['Q94:5-6']).removed, 0, 'translator’s brackets may be skipped');
});
test('a slightly altered quotation loses its quotation marks, not its source', () => {
  const r = run('It says “I am near and I respond to the invocation of the supplicant when he calls upon Me always” [Q2:186].', ['Q2:186']);
  assert.doesNotMatch(r.text, /[“”]/); assert.deepEqual(r.used, ['Q2:186']);
});
test('a quotation is matched to the right source even when the wrong one is cited', () => { assert.ok(run('It says “For indeed, with hardship [will be] ease” [Q2:186].', ['Q2:186', 'Q94:5-6']).used.includes('Q94:5-6')); });
test('a collection must match the hadith that is cited', () => { const r = run(`Anger harms. Abu Dawud recorded the advice about anger [${bukhari(6116)}]. Be calm.`, [bukhari(6116)]); assert.equal(r.text, 'Anger harms. Be calm.'); });

test('Arabic text in an English answer must come from a source', () => {
  assert.match(run('The word is صلاة and he is remembered with صلى الله عليه وسلم.', ['Q2:186']).text, /صلاة .*صلى الله عليه وسلم/);
  assert.match(run('It reads فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا [Q94:5-6].', ['Q94:5-6']).text, /يُسْرًا/);
  assert.doesNotMatch(run('It reads من صلى اربعين ليلة نجا and more [Q94:5-6].', ['Q94:5-6']).text, /[\u0600-\u06FF]/);
});
test('Arabic answers are checked too', () => {
  const o = { lang: 'ar' };
  assert.equal(run('الصلاة عماد. قال رسول الله ﷺ إن النوم عبادة عظيمة. حافظ عليها.', ['Q2:186'], o).text, 'الصلاة عماد. حافظ عليها.');
  assert.equal(run('الصلاة عماد. كما في قوله (البقرة: ٣٠٠). حافظ عليها.', ['Q2:186'], o).removed, 1);
  assert.deepEqual(run('اليسر قريب «فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا».', ['Q94:5-6'], o).used, ['Q94:5-6']);
  assert.equal(run('اليسر قريب «من صام يوما نال كل شيء يريده». اصبر.', ['Q94:5-6'], o).text, 'اليسر قريب «من صام يوما نال كل شيء يريده». اصبر.'.replace(/^.*?» ?\. /, '') );
});

test('honest statements about missing sources are kept', () => {
  for (const s of ['I could not find a hadith in our library that says this.', 'We cannot verify that the Prophet said this.', 'I will not invent a reference, and no verse 2:300 can be found.']) { const r = run(s, []); assert.equal(r.removed, 0, s); assert.ok(r.text.length > 30); }
});
test('verdicts on a person are removed, general teaching and advice stay', () => {
  for (const s of ['You are divorced.', 'You are still married.', 'Your divorce is valid.', 'You are a kafir.', 'Your talaq did not count.']) assert.equal(run(`Take care. ${s} Speak to someone.`, []).text, 'Take care. Speak to someone.', s);
  for (const s of ['A scholar must decide whether your divorce is valid.', 'A divorce has conditions.', 'If you pass wind, your wudu is broken.']) assert.equal(run(s, []).removed, 0, s);
  assert.equal(run('Take care. Your fast is invalid. Ask.', [], { personal: true }).text, 'Take care. Ask.');
});
test('links and headings with nothing left are removed', () => {
  assert.equal(run('See [this page](https://example.com/x) or https://evil.example now.', []).text, 'See this page or now.');
  assert.equal(run('Prayer has times.\n\n## Evidence\n\nThe Prophet said that it is light.', []).text, 'Prayer has times.');
});
test('ordinary text passes through unchanged', () => {
  const t = 'Wudu has a few steps:\n\n1. Make the intention.\n2. Wash the face, e.g. with both hands.\n3. A Muslim, 5 times a day, stands to pray at 5:30 or later.\n\nIt takes **two minutes**.';
  assert.equal(run(t, []).text, t);
});

test('a verse recited with a wrong, missing or extra word is removed, in either spelling', () => {
  const ar = (t, ids = ['Q112:1-4']) => run(t, ids, { lang: 'ar' });
  // Written by Gemini in the first real evaluation: "lam yulad" for "lam yalid".
  const real = ar('سورة الإخلاص سورة قصيرة [Q112:1-4]. وتؤكد أنه تعالى أحد صمد لم يولد ولم يولد ولم يكن له كفوا أحد [Q112:1-4].');
  assert.equal(real.removed, 1); assert.doesNotMatch(real.text, /لم يولد ولم يولد/); assert.match(real.text, /سورة قصيرة/);
  assert.equal(ar('وتؤكد أنه تعالى أحد صمد لم يلد ولم يولد ولم يكن له كفوا أحد [Q112:1-4].').removed, 0);
  assert.equal(ar('والمعنى: إن الله مع الصابرين دائما في كل حال [Q2:153].', ['Q2:153']).removed, 0, 'plain prose around a verse is fine');
  assert.equal(ar('يا أيها الذين آمنوا استعينوا بالصبر والزكاة إن الله مع الصابرين [Q2:153].', ['Q2:153']).removed, 1);
});
test('a correct verse in the standard spelling counts as word for word', () => {
  for (const q of ['﴿يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ﴾', '«يا أيها الذين آمنوا استعينوا بالصبر والصلاة»']) { const r = run(`يأمر الله بالصبر: ${q} [Q2:153].`, ['Q2:153'], { lang: 'ar' }); assert.equal(r.removed, 0, q); assert.match(r.text, /استعينوا|اسْتَعِينُوا/); }
});
test('an honest sentence keeps its sense when a reference is taken out', () => {
  assert.equal(run('We cannot give the text of Sahih al-Bukhari 99999 because it is not in our library.', []).text, 'We cannot give the text of that reference because it is not in our library.');
  assert.equal(run('Sahih al-Bukhari 99999 is not in our library. Please check it.', []).text, 'That reference is not in our library. Please check it.');
});
test('every published hadith number belongs to the hadith it stands on', () => {
  // Found while reading the first answers: a short phrase shared by many hadiths had matched the wrong ones.
  for (const [id, wrong] of [[3095, 'muslim:675a'], [3773, 'bukhari:6414'], [4963, 'bukhari:6436'], [4965, 'bukhari:6014'], [65043, 'bukhari:1291'], [4528, 'muslim:1205b']]) assert.notEqual(String(library.byNumber.get(wrong)), String(id), wrong);
  assert.equal(String(library.byNumber.get('bukhari:735')), '3095'); assert.equal(String(library.byNumber.get('bukhari:5334')), '6091');
});
