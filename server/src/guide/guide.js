// A.D.S Guide: understand the question, search the library, draft an answer, check it.
import { createLibrary } from './library.js';
import { createChecker } from './check.js';
import { PLANNER, PLAN_SCHEMA, ANSWER, ANSWER_SCHEMA, plannerInput, answerInput } from './prompts.js';
import { CRISIS, CRISIS_AR, HARM, GREETING, GREETING_AR, sensitivityOf, say } from './messages.js';
import { foldLatin, hasArabic, normalizeArabic } from '../lib/text.js';
import { unavailable } from '../errors.js';

const strings = (a, n, max) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim().slice(0, max)).slice(0, n) : []);
const arabicFirst = (s) => (s.match(/[\u0621-\u064A]/g) ?? []).length > (s.match(/[A-Za-z]/g) ?? []).length;
const SENSITIVE = PLAN_SCHEMA.properties.sensitivity.enum;

/** The model sometimes writes a whole list on one line. Give each item its own. */
export function tidyLists(text) {
  if (typeof text !== 'string') return text;
  return text.replace(/[\u064B-\u0652]+(?=ﷺ)/g, '').replace(/\b(Prophet(?: Muhammad)?|Messenger(?: of Allah)?) (?:_|[\u0000-\u0008\u000B-\u001F\u0600-\u06FF\uFFFD]{1,3})(?=[ ,.;])/g, '$1 ﷺ').replace(/([A-Za-z,]) (\(?)([\u0600-\u06FF]+(?: [\u0600-\u06FF]+){3})(\)?)/g, (all, before, open, words, close) => (normalizeArabic(words) === 'صلي الله عليه وسلم' ? `${before} ﷺ` : all)).replace(/[\u0000-\u0008\u000B-\u001F]/g, '').split('\n').map((line) => {
    if (/(?:^|[:.!?\]]) *1\. \S/.test(line) && /[:.!?\]] +2\. \S/.test(line)) return line.replace(/([:.!?\]]) +(?=\d{1,2}\. \S)/g, '$1\n');
    if ((line.match(/[:.!?\]] +[-*•] \S/g) ?? []).length > 1) return line.replace(/([:.!?\]]) +(?=[-*•] \S)/g, '$1\n');
    return line;
  }).join('\n');
}

// Sources worth offering whenever these come up, whatever words were used.
const COMFORT = {
  abuse: ['H6391', 'H4711', 'H5792', 'Q4:19', 'Q30:21'], // the Prophet never struck a woman; no harm; the best to their wives; live with them in kindness
  doubt: ['H65011', 'H65013', 'H58144', 'Q2:286'], // the Companions had such thoughts too; what to do; passing thoughts are forgiven
};

/** Is the question about the visitor's own case, or about the topic in general? Arabic marks this inside words, so it counts as personal. */
const aboutSelf = (q) => hasArabic(q) || /\b(?:i|i['’]m|i['’]ve|me|my|mine|myself|we|us|our)\b/i.test(q);
// Basic questions with a settled set of sources.
const BASICS = [
  [/\bpillars?\b[^.?!]{0,20}\bislam\b|\bislam\b[^.?!]{0,20}\bpillars?\b/i, /اركان الاسلام/, ['H66512', 'A:pillar-shahadah', 'A:pillar-salah', 'A:pillar-zakat', 'A:pillar-sawm', 'A:pillar-hajj']],
  [/\b(?:pillars?|articles?)\b[^.?!]{0,12}\b(?:faith|iman)\b/i, /اركان الايمان/, ['H4563', 'Q2:285', 'A:faith-allah', 'A:faith-angels', 'A:faith-books', 'A:faith-messengers', 'A:faith-last-day', 'A:faith-decree']],
];
const basics = (q) => BASICS.filter(([en, ar]) => en.test(q) || ar.test(normalizeArabic(q))).flatMap(([, , ids]) => ids);

/** When the schools are listed under "views", the same list is not needed again in the answer. */
export function dropRepeatedViews(answer, views) {
  if (typeof answer !== 'string' || views.length < 2) return answer;
  const names = views.map((v) => (foldLatin(v.who).match(/[a-z]{4,}/g) ?? []).filter((w) => !/^(?:school|schools|some|many|most|scholars?|the)$/.test(w))).filter((n) => n.length);
  const repeated = (line) => /^\s*(?:[-*•]|\d+[.)])\s/.test(line) && names.some((n) => n.some((w) => foldLatin(line).slice(0, 70).includes(w)));
  const lines = answer.split('\n'); if (lines.filter(repeated).length < 2) return answer;
  // The sentence that introduced the list ("Here is how the schools see it:") goes with it.
  const introduces = (l, i) => /:\s*$/.test(l) && repeated(lines.slice(i + 1).find((x) => x.trim()) ?? '');
  return lines.filter((l, i) => !repeated(l) && !introduces(l, i)).join('\n').replace(/\n{3,}/g, '\n\n');
}

export function createGuide({ gemini, library = createLibrary(), log = () => {} }) {
  const check = createChecker(library);

  const reply = (o) => ({ mode: 'answer', lang: 'en', text: '', views: [], standing: null, unverified: [], scholar: null, sources: [], followUps: [], notice: null, ...o });
  const cards = (records, lang) => records.map((r) => library.card(r, lang));

  function crisis(lang) {
    return reply({ mode: 'crisis', lang, text: say(lang).crisis, sources: cards([library.get('Q2:186'), library.get('Q94:5-6')], lang), scholar: say(lang).scholar.crisis });
  }

  /** Used when the planner cannot be reached: the question itself is the search. */
  const plainPlan = (question) => ({ scope: 'islam', language: arabicFirst(question) ? 'ar' : 'en', standalone_question: question, search_en: [], search_ar: [], quran_refs: [], sensitivity: 'none', needs_scholar: false });
  function cleanPlan(p, question) {
    const plain = plainPlan(question);
    return {
      scope: PLAN_SCHEMA.properties.scope.enum.includes(p?.scope) ? p.scope : 'islam', language: ['en', 'ar'].includes(p?.language) ? p.language : plain.language,
      standalone_question: typeof p?.standalone_question === 'string' && p.standalone_question.trim() ? p.standalone_question.trim().slice(0, 1200) : question,
      search_en: strings(p?.search_en, 4, 160), search_ar: strings(p?.search_ar, 3, 160), quran_refs: strings(p?.quran_refs, 6, 14).map((r) => r.replace(/[^\d:-]/g, '')),
      sensitivity: SENSITIVE.includes(p?.sensitivity) ? p.sensitivity : 'none', needs_scholar: p?.needs_scholar === true,
    };
  }

  async function ask({ question, history = [] }, { stage = () => {}, signal, spent = () => {} } = {}) {
    const started = Date.now(); const lang0 = arabicFirst(question) ? 'ar' : 'en';
    // Decided here, without sending the message anywhere.
    if (CRISIS.some((re) => re.test(question)) || CRISIS_AR.test(normalizeArabic(question))) { log({ mode: 'crisis' }); return crisis(lang0); }
    if (!gemini) throw unavailable('The Guide is not switched on yet.');
    if (GREETING.test(question) || GREETING_AR.test(normalizeArabic(question))) return reply({ lang: lang0, text: say(lang0).greeting });

    stage('understanding');
    let plan; let planned = true;
    try { const p = await gemini.plan({ system: PLANNER, input: plannerInput(question, history), schema: PLAN_SCHEMA, signal }); spent(p.usage); plan = cleanPlan(p.data, question); } catch (e) { if (signal?.aborted) throw e; planned = false; plan = plainPlan(question); log({ warn: 'planner', status: e?.status ?? e?.name }); }
    const lang = plan.language; const t = say(lang);
    if (plan.sensitivity === 'crisis') { log({ mode: 'crisis' }); return crisis(lang); }
    if (plan.sensitivity === 'none') plan.sensitivity = sensitivityOf(question, normalizeArabic(question)) === 'abuse' || !planned ? sensitivityOf(question, normalizeArabic(question)) : 'none';
    if (plan.sensitivity === 'none' && plan.needs_scholar) plan.sensitivity = 'personal_ruling';
    if (plan.scope !== 'islam' && plan.sensitivity === 'none') return reply({ lang, text: t[plan.scope] ?? t.other });

    stage('searching');
    const asked = library.askedFor(question);
    const missing = asked.missing.slice(0, 3).map((m) => (m.type === 'surah' ? t.noSurah(m.label) : m.type === 'quran' ? (Number(m.label.split(':')[0]) > 114 || Number(m.label.split(':')[0]) < 1 ? t.noSurah(m.label.split(':')[0]) : t.noVerse(m.label)) : t.unknownHadith(m.label)));
    const sources = library.retrieve({ questions: [plan.standalone_question, ...(question === plan.standalone_question ? [] : [question]), ...plan.search_en, ...plan.search_ar], quranRefs: plan.quran_refs, pinned: [...asked.found, ...basics(`${question}\n${plan.standalone_question}`), ...(COMFORT[plan.sensitivity] ?? [])] });
    const personal = plan.sensitivity !== 'none';
    const notices = [...missing];
    if (HARM.test(question) || plan.sensitivity === 'abuse') notices.unshift(t.abuse);
    else if (/\bsuicid/i.test(question) || /انتحار/.test(normalizeArabic(question))) notices.unshift(t.suicide);
    const scholar = personal ? (t.scholar[plan.sensitivity === 'personal_ruling' && !aboutSelf(question) ? 'general' : plan.sensitivity] ?? t.scholar.personal_ruling) + t.offer : null;
    const closest = () => cards([...new Map([...asked.found.map((id) => library.get(id)), ...sources].filter((r) => r && (r.coverage === undefined || r.coverage > 0.3)).map((r) => [r.id, r])).values()].slice(0, 5), lang);

    stage('writing', lang === 'ar' ? undefined : `Found ${sources.length} possible sources`);
    let draft; let usage;
    try { ({ data: draft, usage } = await gemini.answer({ system: ANSWER, input: answerInput({ question, history, plan, sources, facts: missing }), schema: ANSWER_SCHEMA, signal })); spent(usage); } catch (e) {
      if (signal?.aborted) throw e;
      log({ warn: 'answer', status: e?.status ?? e?.name });
      return reply({ mode: 'sources', lang, sources: closest(), scholar, notice: [...notices, t.sourcesOnly].join(' ') });
    }

    stage('checking');
    const views = (Array.isArray(draft?.views) ? draft.views : []).filter((v) => v && typeof v.who === 'string' && typeof v.view === 'string').slice(0, 6);
    const { texts: [text, ...viewTexts], used, stats } = check({ texts: [dropRepeatedViews(tidyLists(draft?.answer), views), ...views.map((v) => v.view)], sources, question, lang, personal });
    // A remark about our own library, or the whole answer pasted again, is not an unverified point.
    const unsupported = strings(draft?.unsupported, 4, 1000).filter((u) => u.length <= 260 && !/\b(?:our|the|this) (?:library|sources)\b/i.test(u) && !/مكتبتنا|المصادر المتاحة/.test(u)); const nUnsupported = unsupported.length;
    const soft = check({ texts: [...unsupported, ...strings(draft?.follow_ups, 3, 120)], sources: [], question, lang, personal }).texts;
    log({ mode: 'answer', ms: Date.now() - started, sources: sources.length, ...stats, tokensIn: usage?.total_input_tokens, tokensOut: usage?.total_output_tokens, tokensThought: usage?.total_thought_tokens });

    // Too little left after checking, so show the evidence instead of a broken answer.
    if (text.replace(/\[\[\d+\]\]|\W/g, '').length < 40 && !(hasArabic(text) && normalizeArabic(text).length > 30)) return reply({ mode: 'sources', lang, sources: closest(), scholar, notice: [...notices, stats.removed ? t.removed : '', t.sourcesOnly].filter(Boolean).join(' ') });
    if (stats.removed || stats.badMarkers) notices.push(t.removed);
    // Said once, and not where a warning or "that reference does not exist" already explains it.
    if (!notices.length || stats.removed) { if (!used.length) notices.push(t.noSources); else if (draft.enough_sources === false) notices.push(t.partly); }
    const keptViews = views.map((v, i) => ({ who: v.who.replace(/\[[^\]]*\]/g, '').trim().slice(0, 90), view: viewTexts[i] })).filter((v) => v.view && v.who);
    let standing = ['agreed', 'majority', 'differ', 'unclear'].includes(draft.standing) ? draft.standing : null;
    if (keptViews.length > 1 && standing === 'agreed') standing = 'differ';
    if (standing === 'agreed' && !used.length) standing = 'unclear';
    return reply({ lang, text, views: keptViews.length > 1 ? keptViews : [], standing, unverified: soft.slice(0, nUnsupported).filter(Boolean), scholar: scholar ?? (draft.needs_scholar === true ? t.scholar[aboutSelf(question) ? 'personal_ruling' : 'general'] + t.offer : null), sources: cards(used, lang), followUps: soft.slice(nUnsupported).filter((f) => f && !/\[\[/.test(f)), notice: notices.join(' ') || null });
  }
  return { ask, library, enabled: !!gemini };
}
