// Checks a model's draft against the records it was given. The rule throughout: the model may
// propose a reference, but only the library can confirm it. Anything that cannot be confirmed
// is taken out, and the visitor is told that something was removed.
import { foldLatin, normalizeArabic, hasArabic } from '../lib/text.js';
import { HADITH_REF, QURAN_REF, collectionOf } from './library.js';
import { createMisquoteFinder } from './misquote.js';

// Private-use characters stand in for parts already dealt with, so later steps cannot misread them.
const [A, B, BAD, Q1, Q2] = ['\uE000', '\uE001', '\uE002', '\uE003', '\uE004'];
const MARK = new RegExp(`${A}([^${B}]+)${B}`, 'g');
const mark = (id) => `${A}${id}${B}`;

const words = (s) => ` ${foldLatin(s).replace(/[^a-z0-9]+/g, ' ').trim()} `;
const letters = (s) => ` ${normalizeArabic(s)} `;
const bare = (s) => s.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ');
const norms = new WeakMap();
const normsOf = (r) => { if (!norms.has(r)) norms.set(r, { en: r.texts.flatMap((t) => [words(t), words(bare(t))]), ar: r.texts.map(letters) }); return norms.get(r); };

/** True when every part of a quotation (split at an ellipsis) stands word for word in the record. */
export function quotes(record, quote) {
  const ar = hasArabic(quote); const hay = normsOf(record)[ar ? 'ar' : 'en'];
  const parts = quote.split(/…|\.{3,}|\[\s*\.*\s*\]/).filter((p) => p.trim());
  const ok = (norm) => parts.length > 0 && parts.every((p) => { const n = norm(p); return n.trim() && hay.some((h) => h.includes(n)); });
  return ar ? ok(letters) : ok(words) || ok((p) => words(bare(p)));
}
/** Share of a quotation's word pairs that appear in the record: tells a slip from an invention. */
function closeness(record, quote) {
  const w = (hasArabic(quote) ? letters(quote) : words(quote)).trim().split(' '); if (w.length < 3) return 0;
  const hay = normsOf(record)[hasArabic(quote) ? 'ar' : 'en']; let hit = 0;
  for (let i = 0; i < w.length - 1; i++) if (hay.some((h) => h.includes(` ${w[i]} ${w[i + 1]} `))) hit++;
  return hit / (w.length - 1);
}

const SAYING = [
  /\b(?:prophet|messenger)\b[^.]{0,70}\b(?:said|says|stated|told|warned|advised|commanded|instructed|forbade|declared|replied|promised)\b/i,
  /\ballah\b[^.]{0,40}\b(?:says|said|states|tells us|declares|promises|commands)\b/i,
  /\bqur['’]?an\b[^.]{0,40}\b(?:says|states|tells|mentions|commands|declares)\b/i,
  /\b(?:in|according to) (?:an?|one|another|the) (?:\w+[- ]){0,3}(?:hadith|narration|verse)\b/i,
  /\b(?:hadith|narration|verse)s?\b[^.]{0,50}\b(?:says?|states?|mentions?|narrates?)\b/i,
  /\b(?:narrated|reported|recorded|collected|related) (?:by|in)\b/i,
  /\b(?:imam|shaykh|sheikh|ibn|al-)[\w'’ -]{2,30}\b(?:said|wrote|stated|says|writes)\b/i,
];
const SAYING_AR = /(?:^| )(?:قال|يقول|وقال) (?:رسول|النبي|الله|تعالي|عز|ابن|الامام)|قوله تعالي|في الحديث|رواه|اخرجه|حديث (?:صحيح|شريف)/;
const HONEST = /\b(?:cannot|can['’]?t|could ?n[o'’]?t|unable to|did ?n[o'’]?t|do(?:es)? ?n[o'’]?t|won['’]?t|will not|never|no)\b[^.]{0,80}\b(?:verif\w*|find|found|confirm\w*|library|sources?|references?|invent\w*|make up|fabricat\w*|contain|hold)\b/i;
const HONEST_AR = /(?:^| )(?:لا|لم|ليس|لن|غير) .{0,60}(?:اجد|نجد|تحقق|مصدر|مصادر|مكتبتنا|اختلق)/;
const COLLECTION = /\b(bukh?ari|(?:sahih |by |in |and )muslim|abu da(?:wu|wo|oo|u)d|tirmidhi|nasa['’]?i|ibn maja(?:h)?|ahmad)\b/gi;

const VERDICT = [
  /\byou(?:['’]re| are| were| have become)\s+(?:now |still |already |officially )?(?:divorced|married|(?:no longer|not) (?:a )?(?:muslim|married)|an? (?:kafir|disbeliever|hypocrite|apostate|murtad|sinner))\b/i,
  /\byour (?:divorce|talaq|marriage|nikah|oath|repentance|share|islam|shahada)\b[^.]{0,25}\b(?:is|was|has been|did|does|remains?|counts?)\b[^.]{0,20}\b(?:valid|invalid|void|count(?:ed|s)?|binding|effective|final|accepted|rejected|haram|halal)\b/i,
];
const VERDICT_AR = /(?:طلاقك|زواجك|نكاحك|توبتك|ايمانك) (?:\S+ )?(?:صحيح|باطل|واقع|وقع|مقبول)|(?:انت|انتِ) (?:كافر|مرتد|منافق|مطلق)/;
const VERDICT_PERSONAL = /\byour (?:prayer|fast|wudu|ghusl|umrah|hajj|zakat)\b[^.]{0,20}\b(?:is|was)\b[^.]{0,15}\b(?:valid|invalid|void|accepted|broken)\b/i;
const ASKING = /\b(?:whether|if|cannot|can['’]t|not able to)\b/i;

const FORMULAS = new Set(['صلي الله عليه وسلم', 'رضي الله عنه', 'رضي الله عنها', 'رضي الله عنهم', 'سبحانه وتعالي', 'عز وجل', 'عليه السلام', 'ان شاء الله', 'بسم الله الرحمن الرحيم', 'السلام عليكم ورحمه الله وبركاته', 'السلام عليكم ورحمه الله', 'لا اله الا الله', 'سبحان الله وبحمده', 'الحمد لله رب العالمين', 'لا اله الا الله محمد رسول الله', 'استغفر الله العظيم']);

export function createChecker(library) {
  const misquote = createMisquoteFinder(library.quran);
  const surahByName = new Map();
  library.quran.surahs.forEach((s, i) => {
    const f = foldLatin(s.name).replace(/[^a-z]/g, ''); surahByName.set(f, i + 1); surahByName.set(f.replace(/^a[a-z]/, 'al'), i + 1);
    surahByName.set(normalizeArabic(s.ar).replace(/^سوره /, ''), i + 1);
  });
  const surahOf = (name) => { const f = foldLatin(name).replace(/[^a-z]/g, ''); return surahByName.get(f) ?? surahByName.get(`al${f}`) ?? surahByName.get(f.replace(/^a[a-z]/, 'al')); };

  return function check({ texts, sources, question = '', lang = 'en', personal = false }) {
    const given = new Map(sources.map((s) => [s.id, s])); const passages = sources.filter((s) => s.kind === 'quran'); const arabic = sources.flatMap((s) => normsOf(s).ar);
    const stats = { cited: 0, removed: 0, badMarkers: 0 };
    /** The given source that covers an id, allowing one verse out of a longer passage. */
    const covering = (id) => {
      if (given.has(id)) return id;
      const m = /^Q(\d+):(\d+)(?:-(\d+))?$/.exec(id); if (!m) return null;
      const [s, a, b] = [Number(m[1]), Number(m[2]), Number(m[3] ?? m[2])];
      const hit = passages.find((p) => { const [ps, pr] = p.ref.split(':'); const [x, y] = pr.split('-').map(Number); return Number(ps) === s && a >= x && b <= (y || x); });
      return hit?.id ?? null;
    };
    const quranRef = (s, a, b) => { const id = covering(`Q${Number(s)}:${Number(a)}${b ? `-${Number(b)}` : ''}`); return id ? mark(id) : BAD; };

    function block(raw) {
      let t = raw.replace(/!?\[([^\]]*)\]\((?:[^)]*)\)/g, '$1').replace(/\bhttps?:\/\/\S+|\bwww\.\S+/gi, '').replace(new RegExp(`[${A}${B}${BAD}${Q1}${Q2}]`, 'g'), '');
      // 1. Ids the model was asked to use
      t = t.replace(/\[((?:\s*(?:Q\s?\d{1,3}:\d{1,3}(?:\s?[-–]\s?\d{1,3})?|H\s?:?\d+|A:\s?[a-z0-9-]+)\s*[,;]?)+)\]/gi, (_, list) => list.split(/[,;]|\s(?=[QHA])/i).map((x) => x.trim()).filter(Boolean).map((x) => {
        const id = covering(/^a:/i.test(x) ? `A:${x.slice(2).trim().toLowerCase()}` : x.toUpperCase().replace(/\s/g, '').replace('–', '-').replace(/^H:/, 'H'));
        if (!id) { stats.badMarkers++; return ''; } return mark(id);
      }).join(''));
      // 2. References written out in words. A confirmed one becomes a marker, an unknown one is bad.
      t = t.replace(HADITH_REF, (all, word, num, at) => {
        const c = collectionOf(word);
        if ((c === 'muslim' || c === 'malik') && !/sahih|muwatta|hadith|no\.?|number|#/i.test(all) && !/(?:\bin|\bby|\band|[(;[&])\s*$/i.test(t.slice(0, at))) return all;
        const id = library.byNumber.get(`${c}:${num.toLowerCase()}`); return id && given.has(`H${id}`) ? mark(`H${id}`) : BAD;
      });
      t = t.replace(/\b(?:surah?|chapter)\s+((?:[A-Za-z]+[-'’ ]){0,2}[A-Za-z'’]+)[\s,:(]*(?:verses?|ayahs?|ayat|v\.)?\s*(\d{1,3})(?:\s?[-–]\s?(\d{1,3}))?\)?(?!\s?:\s?\d)/gi, (all, name, a, b) => { const s = surahOf(name.replace(/\s*(?:verses?|ayahs?|ayat)$/i, '')); return s ? quranRef(s, a, b) + (all.endsWith(')') && !all.includes('(') ? ')' : '') : all; });
      t = t.replace(/[[(]\s*(?:سورة\s+)?([\u0621-\u064A\u064B-\u0652 ]{2,20})\s*[:،]\s*([\d٠-٩]{1,3})(?:\s?[-–]\s?([\d٠-٩]{1,3}))?\s*[\])]/g, (all, name, a, b) => { const s = surahByName.get(normalizeArabic(name).replace(/^سوره /, '')); const n = (d) => d?.replace(/[٠-٩]/g, (x) => x.charCodeAt(0) - 0x660); return s ? quranRef(s, n(a), n(b)) : all; });
      const named = (at) => { const w = t.slice(Math.max(0, at - 40), at).match(/[A-Za-z][A-Za-z'’-]*/g) ?? []; return !!(surahOf(w.at(-1) ?? '') ?? surahOf(w.slice(-2).join(' '))) && /[\s,(]$/.test(t.slice(0, at) || ' '); };
      t = t.replace(QURAN_REF, (all, s, a, b, at) => (named(at) || /^\s*(?:the\s+)?(?:q|surah?|verse|ayah)/i.test(all) || /^\(.*\)$/.test(all.trim()) || /\b(?:qur['’]?an|surah?|verse)\b/i.test(t.slice(Math.max(0, at - 60), at)) ? quranRef(s, a, b) : all));
      t = t.replace(new RegExp(`[\\[(]\\s*((?:${A}[^${B}]+${B}[,;\\s]*)+)[\\])]`, 'g'), '$1');

      // 3. Quotations must be word for word in a source. A near miss loses its quotation marks.
      const kept = []; const cited = () => [...t.matchAll(MARK)].map((m) => given.get(m[1]));
      t = t.replace(/“([^”\n]{8,900})”|"([^"\n]{8,900})"|«([^»\n]{4,900})»|﴿([^﴾\n]{4,900})﴾/g, (all, ...g) => {
        const q = g.slice(0, 4).find((x) => x !== undefined); const clean = q.replace(MARK, '').trim(); const n = clean.split(/\s+/).length;
        if (n < (hasArabic(clean) ? 3 : 4)) return all;
        const keep = (s) => { kept.push(s); return `${Q1}${kept.length - 1}${Q2}`; };
        const here = cited(); const exact = here.find((r) => quotes(r, clean)) ?? sources.find((r) => quotes(r, clean));
        if (exact) return keep(all.replace(MARK, '')) + (here.includes(exact) ? [...all.matchAll(MARK)].map((m) => m[0]).join('') : mark(exact.id));
        if (hasArabic(clean) ? letters(question).includes(letters(clean)) : words(question).includes(words(clean))) return keep(all);
        if (!hasArabic(clean) && here.some((r) => closeness(r, clean) >= 0.7)) return q;
        return BAD;
      });
      // 4. Arabic inside an English answer: a phrase of three or more words must come from a source.
      if (lang !== 'ar') t = t.replace(/\(?[\u0600-\u06FF][\u0600-\u06FF\s]*[\u0600-\u06FF]\)?/g, (run) => { const n = normalizeArabic(run); return n.split(' ').length < 3 || FORMULAS.has(n) || sources.some((r) => normsOf(r).ar.some((h) => h.includes(` ${n} `))) ? run : ''; });

      // 5. Sentence by sentence
      const hasMark = t.includes(A); const here = cited();
      const lines = t.split('\n').map((line) => {
        if (/^\s*#{1,6}\s/.test(line)) return line;
        const [, lead, body] = /^(\s*(?:[-*•]|\d+[.)])?\s*)([\s\S]*)$/.exec(line);
        const parts = body.replace(/\b(no|vol|dr|st|e\.g|i\.e|pbuh|a\.s|r\.a)\.(?=\s)/gi, '$1\u2024').match(new RegExp(`[^.!?؟]+(?:[.!?؟]+(?:["”’»)\\]*_]|\\s*${A}[^${B}]+${B})*|$)\\s*`, 'g')) ?? [];
        const out = parts.filter((s) => {
          const full = s.replace(new RegExp(`${Q1}(\\d+)${Q2}`, 'g'), (_, i) => kept[i]); const plain = full.replace(MARK, ''); const arPlain = normalizeArabic(plain);
          const honest = HONEST.test(plain) || HONEST_AR.test(arPlain);
          let bad = s.includes(BAD) && !honest;
          if (!bad && !hasMark && !honest && (SAYING.some((re) => re.test(plain)) || SAYING_AR.test(arPlain))) bad = true;
          if (!bad && !honest) for (const m of plain.matchAll(COLLECTION)) { const name = foldLatin(m[1]).replace(/^(?:sahih|by|in|and) /, '').replace(/[^a-z]/g, '').slice(0, 5); if (!here.some((r) => r.kind === 'hadith' && foldLatin(`${r.h.attribution} ${r.h.refs.map((x) => x.name).join(' ')}`).replace(/[^a-z]/g, '').includes(name))) bad = true; }
          if (!bad && !ASKING.test(plain) && (VERDICT.some((re) => re.test(plain)) || (personal && VERDICT_PERSONAL.test(plain)))) bad = true;
          if (!bad && VERDICT_AR.test(arPlain) && !/(?:^| )(?:هل|اذا|ان كان|لا)(?: |$)/.test(arPlain)) bad = true;
          if (!bad && hasArabic(plain) && misquote(plain, arabic)) bad = true;
          if (bad) stats.removed++;
          return !bad;
        }).join('');
        const text = out.replaceAll('\u2024', '.').replace(new RegExp(`(^|[.!?؟]\\s+)?${BAD}`, 'g'), (_, start) => (start === undefined ? '' : start) + (lang === 'ar' ? 'هذا المرجع' : start === undefined ? 'that reference' : 'That reference')).replace(new RegExp(`${Q1}(\\d+)${Q2}`, 'g'), (_, i) => kept[i]);
        return text.replace(MARK, '').trim() ? lead + text.trimEnd() : body.trim() ? null : line;
      }).filter((l) => l !== null);
      return lines.join('\n');
    }
    const tidy = (s) => s.replace(/\(\s*\)|\[\s*\]/g, '').replace(/[ \t]{2,}/g, ' ').replace(/ +([.,;:!?])/g, '$1').replace(/(?:^|\n)#{1,6} [^\n]*(?=\n*$)/g, '').replace(/\n{3,}/g, '\n\n').trim();
    const checked = texts.map((t) => tidy(String(t ?? '').replace(/\r/g, '').split(/\n{2,}/).map(block).filter((b) => b.trim()).join('\n\n')));

    // Number the sources in the order they are read.
    const order = [];
    const final = checked.map((t) => t.replace(MARK, (_, id, at, all) => { if (all.slice(0, at).endsWith(mark(id))) return ''; let i = order.indexOf(id); if (i < 0) { order.push(id); i = order.length - 1; } return `[[${i + 1}]]`; }));
    stats.cited = order.length;
    return { texts: final, used: order.map((id) => given.get(id)), stats };
  };
}
