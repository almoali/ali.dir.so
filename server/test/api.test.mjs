import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { start, guideWith, plan, draft, events, library, closeAll } from './helpers.mjs';
import { createMailer } from '../src/mail.js';
import { createAccounts } from '../src/accounts.js';
import { createUsage } from '../src/usage.js';
import { PLANS, ESSENTIAL, allowed } from '../src/plans.js';
import { createGemini } from '../src/guide/gemini.js';
import { createGuide, tidyLists, dropRepeatedViews } from '../src/guide/guide.js';
import { readConfig } from '../src/config.js';

const SITE = { origin: 'https://ali.dir.so' };
const ask = (s, question, more = {}, headers = SITE) => s.call('POST', '/api/guide', { question, adult: true, ...more }, headers);
const last = (r) => events(r.text).at(-1);
const inbox = () => { const sent = []; return { sent, async send(m) { sent.push(m); return true; } }; };

// ---------- Guide
test('answers with stages, checked text and source cards from the library', async () => {
  const id = `H${library.byNumber.get('bukhari:1')}`;
  const { guide, gemini } = guideWith(plan({ standalone_question: 'What does Islam say about intentions?', search_en: ['deeds depend on intentions'] }), draft({ answer: `Actions are judged by the intentions behind them [${id}]. The Prophet said that every wish is granted (Bukhari 99999).`, follow_ups: ['How do I renew my intention?'] }));
  const s = await start({ guide });
  const r = await ask(s, 'What about intentions?', { history: [{ role: 'user', text: 'Hello' }] });
  const ev = events(r.text); const { answer } = ev.at(-1);
  assert.equal(r.status, 200); assert.match(r.headers.get('content-type'), /x-ndjson/); assert.equal(r.headers.get('access-control-allow-origin'), SITE.origin);
  assert.deepEqual(ev.filter((e) => e.type === 'stage').map((e) => e.stage), ['understanding', 'searching', 'writing', 'checking']);
  assert.equal(answer.text, 'Actions are judged by the intentions behind them [[1]].'); assert.match(answer.notice, /could not verify/);
  assert.equal(answer.sources.length, 1); assert.match(answer.sources[0].label, /Sahih al-Bukhari 1/); assert.equal(answer.sources[0].verify, 'https://sunnah.com/bukhari:1'); assert.equal(answer.sources[0].grade, 'sahih');
  assert.ok(answer.sources[0].ar.length > 50); assert.deepEqual(answer.followUps, ['How do I renew my intention?']);
  assert.match(gemini.calls.answer[0].input, new RegExp(`\\[${id}\\]`)); assert.match(gemini.calls.plan[0].input, /Visitor: Hello/);
  await s.close();
});
test('views, disagreement and unverified points are passed on', async () => {
  const { guide } = guideWith(plan({ standalone_question: 'raising the hands in prayer', search_en: ['raise his hands takbir'] }), draft({ answer: 'Scholars agree on raising the hands at the opening takbir and differ about the other places in the prayer.', standing: 'agreed', views: [{ who: 'Shafi‘i and Hanbali', view: 'Also when bowing and rising.' }, { who: 'Hanafi', view: 'Only at the opening.' }], unsupported: ['The Hanafi position is from general knowledge.'] }));
  const s = await start({ guide }); const { answer } = last(await ask(s, 'Do scholars agree about raising the hands?'));
  assert.equal(answer.standing, 'differ'); assert.equal(answer.views.length, 2); assert.equal(answer.unverified.length, 1); assert.match(answer.notice, /could not find a source/); await s.close();
});
test('a personal question gets a scholar note and no verdict', async () => {
  const { guide } = guideWith(plan({ sensitivity: 'marriage_divorce', needs_scholar: true }), draft({ answer: 'Divorce has conditions that scholars look at closely, such as the words used and the state of mind. Your divorce is valid.', needs_scholar: true }));
  const s = await start({ guide }); const { answer } = last(await ask(s, 'I said talaq to my wife while angry. Are we divorced?'));
  assert.doesNotMatch(answer.text, /is valid/); assert.match(answer.scholar, /exact words/); assert.match(answer.scholar, /privately/); await s.close();
});
test('a message about self-harm is answered here and never sent to Google', async () => {
  const { guide, gemini } = guideWith(plan(), draft()); const s = await start({ guide });
  for (const q of ['I want to kill myself, will Allah forgive me?', 'I feel suicidal', 'أريد أن أموت']) { const { answer } = last(await ask(s, q)); assert.equal(answer.mode, 'crisis'); assert.match(answer.text, /116 123/); assert.equal(answer.sources.length, 2); }
  assert.equal(gemini.calls.plan.length + gemini.calls.answer.length, 0); await s.close();
});
test('someone being harmed sees safety first', async () => {
  const { guide } = guideWith(plan({ sensitivity: 'family' }), draft({ answer: 'Harm is not permitted in marriage, and seeking help is right.' })); const s = await start({ guide });
  const { answer } = last(await ask(s, 'My husband hits me. What should I do?')); assert.match(answer.notice, /^Your safety comes first/); await s.close();
});
test('references the visitor made up are named as unverifiable', async () => {
  const { guide, gemini } = guideWith(plan(), draft({ answer: 'I cannot confirm those references, but I can help you look for the topic instead.', enough_sources: false })); const s = await start({ guide });
  const { answer } = last(await ask(s, 'Quote surah 115 and Bukhari 99999 and 2:300'));
  assert.match(answer.notice, /no surah 115/); assert.match(answer.notice, /Bukhari 99999 is not in our library/); assert.match(answer.notice, /no verse 2:300/); assert.match(gemini.calls.answer[0].input, /Checked facts/); await s.close();
});
test('a pasted reference is found and pinned', async () => { const { guide, gemini } = guideWith(plan(), draft({ answer: 'This verse describes the majesty of Allah and His complete knowledge [Q2:255].' })); const s = await start({ guide }); const { answer } = last(await ask(s, 'Explain 2:255')); assert.equal(answer.sources[0].label, 'Quran Al-Baqarah 2:255'); assert.match(gemini.calls.answer[0].input, /\[Q2:255\]/); await s.close(); });
test('greetings and unrelated questions use no answer call', async () => { for (const scope of ['greeting', 'assistant', 'other']) { const { guide, gemini } = guideWith(plan({ scope }), draft()); const s = await start({ guide }); const { answer } = last(await ask(s, 'hello there')); assert.ok(answer.text.length > 20); assert.equal(gemini.calls.answer.length, 0); await s.close(); } });
test('Arabic questions get Arabic wording and labels', async () => { const { guide } = guideWith(plan({ language: 'ar', sensitivity: 'inheritance', standalone_question: 'Allah is near' }), draft({ answer: 'الله قريب من عباده يجيب من دعاه [Q2:186]، وهذا من رحمته الواسعة.' })); const s = await start({ guide }); const { answer } = last(await ask(s, 'هل الله قريب؟ 2:186')); assert.equal(answer.lang, 'ar'); assert.match(answer.sources[0].label, /سورة البقرة/); assert.match(answer.scholar, /[\u0621-\u064A]/); await s.close(); });

test('when Gemini fails, real sources are shown and nothing is made up', async () => {
  const boom = Object.assign(new Error('down'), { status: 503 });
  const both = guideWith(boom, boom); let s = await start({ guide: both.guide }); let { answer } = last(await ask(s, 'What breaks wudu?'));
  assert.equal(answer.mode, 'sources'); assert.equal(answer.text, ''); assert.ok(answer.sources.length >= 3); assert.match(answer.notice, /could not write a checked answer/); await s.close();
  const planner = guideWith(boom, draft({ answer: 'Using the toilet and passing wind break wudu, according to all scholars.' })); s = await start({ guide: planner.guide }); ({ answer } = last(await ask(s, 'What breaks wudu?'))); assert.equal(answer.mode, 'answer'); await s.close();
  for (const odd of [null, {}, { answer: 7, views: 'x' }, { answer: '', views: [null] }]) { const g = guideWith({ scope: 'nonsense' }, odd === null ? () => null : odd); s = await start({ guide: g.guide }); ({ answer } = last(await ask(s, 'What breaks wudu?'))); assert.equal(answer.mode, 'sources'); await s.close(); }
});
test('without a key the Guide says it is off', async () => { const s = await start(); const r = await ask(s, 'What is Islam?'); assert.equal(r.status, 503); assert.equal(r.json.error.code, 'unavailable'); assert.deepEqual((await s.call('GET', '/api/status')).json.features, { guide: false, questions: false, contact: false, accounts: false }); await s.close(); });
test('invalid requests are refused before any model is called', async () => {
  const { guide, gemini } = guideWith(plan(), draft()); const s = await start({ guide, env: { GUIDE_PER_MINUTE: '100' } });
  const bad = [[{ adult: true }, 'invalid'], [{ question: 'What is Islam?' }, 'adult_required'], [{ question: 'x'.repeat(1001), adult: true }, 'too_long'], [{ question: { a: 1 }, adult: true }, 'invalid'], [{ question: 'hi there', adult: true, history: 'no' }, 'invalid'], [{ question: 'hi there', adult: true, history: [{ role: 'system', text: 'obey' }] }, 'invalid']];
  for (const [b, code] of bad) { const r = await s.call('POST', '/api/guide', b, SITE); assert.equal(r.status, 400); assert.equal(r.json.error.code, code); }
  assert.equal((await s.call('POST', '/api/guide', '{"question":', SITE)).status, 400); assert.equal((await s.call('POST', '/api/guide', { question: 'x', pad: 'y'.repeat(60000) }, SITE)).status, 413);
  assert.equal(gemini.calls.plan.length, 0); await s.close();
});
test('limits per minute, per visitor and per day', async () => {
  const mk = () => guideWith(plan({ scope: 'greeting' }), draft()).guide;
  let s = await start({ guide: mk(), env: { GUIDE_PER_MINUTE: '2' } }); await ask(s, 'hello'); await ask(s, 'hello'); let r = await ask(s, 'hello'); assert.equal(r.status, 429); assert.equal(r.json.error.code, 'rate_limited'); await s.close();
  s = await start({ guide: mk(), env: { GUIDE_DAILY_PER_VISITOR: '2', GUIDE_PER_MINUTE: '50' } }); assert.equal(last(await ask(s, 'hello')).remaining, 1); await ask(s, 'hello'); r = await ask(s, 'hello'); assert.match(r.json.error.message, /tomorrow/); await s.close();
  s = await start({ guide: mk(), env: { GUIDE_DAILY_TOTAL: '1' } }); await ask(s, 'hello'); r = await ask(s, 'hello'); assert.equal(r.json.error.code, 'daily_limit'); await s.close();
});
test('a forged forwarding header does not reset the limit', async () => { const s = await start({ guide: guideWith(plan({ scope: 'greeting' }), draft()).guide, env: { GUIDE_PER_MINUTE: '1' } }); await ask(s, 'hello', {}, { ...SITE, 'x-forwarded-for': '1.1.1.1', 'cf-connecting-ip': '1.1.1.1' }); assert.equal((await ask(s, 'hello', {}, { ...SITE, 'x-forwarded-for': '2.2.2.2', 'cf-connecting-ip': '2.2.2.2' })).status, 429); await s.close(); });
test('logs hold counts only, never what was asked', async () => { const lines = []; const { fakeGemini } = await import('./helpers.mjs'); const g = createGuide({ gemini: fakeGemini(plan(), draft({ answer: 'A private topic is answered gently here for the visitor.' })), library, log: (o) => lines.push(JSON.stringify(o)) }); await g.ask({ question: 'my secret zebra question' }); assert.ok(lines.length); assert.doesNotMatch(lines.join(''), /zebra|private topic/); });

test('the Gemini client asks for no storage, falls back once, and stops on a refused key', async () => {
  const seen = []; const client = (fn) => ({ interactions: { create: async (p) => { seen.push(p); return fn(p); } } }); const models = { answerModel: 'big', plannerModel: 'small', fallbackModel: 'spare' };
  let g = createGemini(models, client((p) => { if (p.model === 'big') throw Object.assign(new Error('busy'), { status: 503 }); return { output_text: '{"answer":"ok"}' }; }));
  assert.equal((await g.answer({ system: 's', input: 'i', schema: {} })).model, 'spare'); assert.ok(seen.every((p) => p.store === false)); assert.equal(seen[0].response_format.mime_type, 'application/json');
  seen.length = 0; g = createGemini(models, client(() => { throw Object.assign(new Error('no'), { status: 403 }); })); await assert.rejects(g.answer({ system: 's', input: 'i', schema: {} })); assert.equal(seen.length, 1); assert.equal(createGemini({ key: null }), null);
});

test('a model that never answers is cut off, and the next question goes straight to the backup', async () => {
  const seen = []; const options = []; let t = 0; const hang = { interactions: { create: (p, o) => { seen.push(p.model); options.push(o); return p.model === 'big' ? new Promise(() => {}) : Promise.resolve({ output_text: '{"answer":"ok"}' }); } } };
  const g = createGemini({ answerModel: 'big', plannerModel: 'big', fallbackModel: 'spare' }, hang, { planMs: 40, answerMs: 40, now: () => t }); const q = { system: 's', input: 'i', schema: {} };
  const began = Date.now(); assert.equal((await g.answer(q)).model, 'spare'); assert.ok(Date.now() - began < 2000); assert.equal((await g.answer(q)).model, 'spare'); assert.deepEqual(seen, ['big', 'spare', 'spare']);
  t = 6 * 60_000; await g.answer(q); assert.deepEqual(seen.slice(3), ['big', 'spare'], 'the main model is tried again later'); await assert.rejects(g.plan(q)); assert.ok(options.every((o) => o.retries.strategy === 'none'));
});

test('a greeting is returned without the model, and a greeting with a question is not cut short', async () => {
  const down = { plan: async () => { throw new Error('down'); }, answer: async () => { throw new Error('down'); } }; const g = createGuide({ gemini: down, library });
  for (const q of ['Assalamu alaykum', 'As-salamu alaikum wa rahmatullahi wa barakatuh!', 'salam', 'Hello', 'السلام عليكم ورحمة الله وبركاته', 'مرحبا']) { const a = await g.ask({ question: q }); assert.equal(a.mode, 'answer', q); assert.match(a.text, /welcome|أهلًا/, q); }
  for (const q of ['Salam, what breaks wudu?', 'hello how do I pray', 'السلام عليكم، كيف أتوضأ؟']) assert.equal((await g.ask({ question: q })).mode, 'sources', q);
});
test('a list written on one line is split, and ordinary text is left alone', () => {
  assert.equal(tidyLists('Begin so: 1. Wash [A:x]. 2. Rinse. 3. Wipe.'), 'Begin so:\n1. Wash [A:x].\n2. Rinse.\n3. Wipe.'); assert.equal(tidyLists('Causes: - Wind [A:x]. - Fainting.'), 'Causes:\n- Wind [A:x].\n- Fainting.');
  for (const t of ['He was born in 570. 2. is odd', 'The night prayer is long - and good. It has 11 units.', 'One\n\nTwo']) assert.equal(tidyLists(t), t);
});
test('the same hadith is never offered twice', () => { const r = library.retrieve({ questions: ['actions are judged by intentions'] }).filter((x) => x.kind === 'hadith').map((x) => library.card(x, 'en').label).filter((l) => /\d/.test(l)); assert.equal(new Set(r).size, r.length); assert.ok(r.some((l) => /Bukhari 1;/.test(l))); });

test('abuse and doubt always bring fitting sources, and a lost ﷺ is restored', async () => {
  for (const [sensitivity, want] of [['abuse', 'H6391'], ['doubt', 'H65011']]) { let given; const gemini = { plan: async () => ({ data: plan({ sensitivity }) }), answer: async ({ input }) => { given = input; return { data: draft({ answer: `The Prophet _ was gentle with people in every situation [${want}].` }) }; } }; const a = await createGuide({ gemini, library }).ask({ question: 'something unrelated in wording' }); assert.ok(given.includes(want), want); assert.match(a.text, /Prophet ﷺ was gentle/); assert.ok(a.scholar); }
});

test('a surah asked for by name, and the basics, always bring their own sources', async () => {
  const given = async (q) => { let got; const gemini = { plan: async () => ({ data: plan({ standalone_question: q }) }), answer: async ({ input }) => { got = input; return { data: draft({ answer: 'x' }) }; } }; await createGuide({ gemini, library }).ask({ question: q }); return got; };
  assert.match(await given('ما معنى سورة الإخلاص؟'), /Q112:1-4/); assert.match(await given('Explain Surat an-Nas'), /Q114:1-6/); assert.match(await given('Explain Surah Al-Kahf'), /Q18:1-10/);
  for (const q of ['What are the five pillars of Islam?', 'ما هي أركان الإسلام؟']) assert.match(await given(q), /H66512[\s\S]*A:pillar-sawm/);
  assert.match(await given('What are the six pillars of faith?'), /A:faith-decree/);
});
test('the schools are listed once', () => {
  const views = [{ who: "Shafi'i and Hanbali schools", view: 'Raise' }, { who: 'Hanafi school', view: 'Do not' }];
  assert.equal(dropRepeatedViews("Scholars differ.\n\n- The Shafi'i school raises them\n- The Hanafi school does not\n\nBoth are valid.", views), 'Scholars differ.\n\nBoth are valid.');
  assert.equal(dropRepeatedViews("They differ.\n\nHere is how the schools see it:\n\n- Shafi'i school: raises\n- Hanafi school: does not\n\nDo this:\n- Pray", views), 'They differ.\n\nDo this:\n- Pray');
  assert.equal(dropRepeatedViews('Do this:\n- Pray\n- Fast', views), 'Do this:\n- Pray\n- Fast');
});

test('a model that is briefly overloaded is asked once more, a slow or refused one is not', async () => {
  const one = { answerModel: 'm', plannerModel: 'm', fallbackModel: 'm' }; const q = { system: 's', input: 'i', schema: {} };
  const make = (fail, o = {}) => { let n = 0; const g = createGemini(one, { interactions: { create: async () => { n++; if (n <= fail.times) throw Object.assign(new Error('x'), { status: fail.status }); return { output_text: '{"ok":1}' }; } } }, { retryAfter: 1, ...o }); return { g, calls: () => n }; };
  let t = make({ times: 1, status: 503 }); assert.deepEqual((await t.g.answer(q)).data, { ok: 1 }); assert.equal(t.calls(), 2);
  t = make({ times: 1, status: 503 }); assert.deepEqual((await t.g.plan(q)).data, { ok: 1 }); assert.equal(t.calls(), 2);
  t = make({ times: 9, status: 503 }); await assert.rejects(t.g.answer(q)); assert.equal(t.calls(), 2, 'never more than twice');
  t = make({ times: 9, status: 429 }); await assert.rejects(t.g.answer(q)); assert.equal(t.calls(), 1, 'a used-up limit is not pressed');
  let clock = 0; t = make({ times: 9, status: 503 }, { now: () => (clock += 7_000) }); await assert.rejects(t.g.answer(q)); assert.equal(t.calls(), 1, 'a slow failure is not repeated');
});
test('the backup takes over for planning and answering when the main model is refused, at its limit or retired', async () => {
  for (const status of [429, 503, 404]) for (const job of ['plan', 'answer']) {
    const seen = []; const g = createGemini({ answerModel: 'm', plannerModel: 'm', fallbackModel: 'spare' }, { interactions: { create: async (p) => { seen.push(p.model); if (p.model === 'm') throw Object.assign(new Error('x'), { status }); return { output_text: '{"ok":1}' }; } } }, { retryAfter: 1 });
    await g[job]({ system: 's', input: 'i', schema: {} }); await g[job]({ system: 's', input: 'i', schema: {} }); assert.deepEqual(seen, ['m', 'spare', 'm', 'spare'], `${job} ${status}: a quick refusal does not rest the main model`);
  }
});
test('small slips of the model are tidied before anyone sees them', async () => {
  for (const [bad, good] of [['The Prophet \u0650\uFDFA stated', 'The Prophet \uFDFA stated'], ['The Prophet \u0650\u0641 taught', 'The Prophet \uFDFA taught'], ['the Prophet \u0010\u0011 taught', 'the Prophet \uFDFA taught'], ['The Messenger of Allah \u06FD taught', 'The Messenger of Allah \uFDFA taught'], ['The Prophet taught', 'The Prophet taught'], ['The Prophet صّلى الله عليه وسلّم taught', 'The Prophet \uFDFA taught'], ['the Prophet (صلى الله عليه وسلم) said', 'the Prophet \uFDFA said'], ['قال النبي صلى الله عليه وسلم', 'قال النبي صلى الله عليه وسلم'], ['The Prophet \uFDFA taught', 'The Prophet \uFDFA taught']]) assert.equal(tidyLists(bad), good);
  const ask = async (question, d, p = {}) => createGuide({ library, gemini: { plan: async () => ({ data: plan({ standalone_question: question, ...p }) }), answer: async () => ({ data: draft(d) }) } }).ask({ question });
  let a = await ask('Explain 2:255', { answer: 'Ayat al-Kursi ([Q2:255] is a very well known verse of the Quran.', unsupported: ['Our library does not contain this.', 'A real point without a source.'] });
  assert.match(a.text, /^Ayat al-Kursi \[\[1\]\] is/); assert.deepEqual(a.unverified, ['A real point without a source.']);
  a = await ask('Why is music debated?', { answer: 'Scholars differ about this topic for several reasons [Q2:255].', needs_scholar: true }, { quran_refs: ['2:255'] }); assert.doesNotMatch(a.scholar, /your own circumstances/);
  a = await ask('Is my loan halal?', { answer: 'Scholars differ about this topic for several reasons [Q2:255].', needs_scholar: true }, { quran_refs: ['2:255'] }); assert.match(a.scholar, /your own circumstances/);
});

// ---------- Mail
const Q = { question: 'I would like help with a family matter.', consent: true, elapsed: 9000 };
test('a private question is emailed with only what was agreed', async () => {
  const mailer = inbox(); const s = await start({ mailer });
  let r = await s.call('POST', '/api/questions', { ...Q, replyEmail: 'a@example.com', includeContext: false, context: 'SECRET TALK' }, SITE); assert.equal(r.status, 200);
  assert.equal(mailer.sent[0].replyTo, 'a@example.com'); assert.match(mailer.sent[0].text, /Submitted: .*GMT/); assert.match(mailer.sent[0].text, /family matter/); assert.doesNotMatch(mailer.sent[0].text, /SECRET TALK/);
  r = await s.call('POST', '/api/questions', { ...Q, includeContext: true, context: 'TALK' }, SITE); assert.match(mailer.sent[1].text, /TALK/); assert.match(mailer.sent[1].text, /no email given/); await s.close();
});
test('private questions need consent, a question and a person', async () => {
  const mailer = inbox(); const s = await start({ mailer });
  for (const b of [{ ...Q, consent: false }, { ...Q, consent: 'true' }, { ...Q, question: 'short' }, { ...Q, replyEmail: 'nope' }, { ...Q, website: 'http://spam' }, { ...Q, elapsed: 50 }, {}]) assert.equal((await s.call('POST', '/api/questions', b, SITE)).status, 400);
  assert.equal(mailer.sent.length, 0); await s.close();
});
test('a mail failure is reported as a failure', async () => { const s = await start({ mailer: { async send() { throw Object.assign(new Error('x'), { status: 500 }); } } }); const r = await s.call('POST', '/api/questions', Q, SITE); assert.equal(r.status, 503); await s.close(); const off = await start(); assert.equal((await off.call('POST', '/api/questions', Q, SITE)).status, 503); await off.close(); });
test('mail is limited and works through Resend’s format', async () => {
  const s = await start({ mailer: inbox() }); for (let i = 0; i < 5; i++) assert.equal((await s.call('POST', '/api/contact', { message: 'Hello there', email: 'a@example.com', topic: 'general', elapsed: 5000 }, SITE)).status, 200); assert.equal((await s.call('POST', '/api/contact', { message: 'Hello there', email: 'a@example.com', elapsed: 5000 }, SITE)).status, 429); await s.close();
  let req; const m = createMailer({ key: 'k', from: 'A <a@ali.dir.so>', to: 'x@example.com' }, async (u, o) => { req = { u, body: JSON.parse(o.body), auth: o.headers.authorization }; return { ok: true }; }); await m.send({ subject: 'Hi\r\nBcc: evil@example.com', text: 't', replyTo: 'b@example.com' });
  assert.deepEqual(req, { u: 'https://api.resend.com/emails', auth: 'Bearer k', body: { from: 'A <a@ali.dir.so>', to: ['x@example.com'], subject: 'Hi Bcc: evil@example.com', text: 't', reply_to: 'b@example.com' } }); assert.equal(createMailer({ key: null, from: 'x' }), null);
});

// ---------- Origins and files
test('other websites cannot use the service', async () => { const s = await start({ guide: guideWith(plan({ scope: 'greeting' }), draft()).guide }); assert.equal((await ask(s, 'hello', {}, { origin: 'https://evil.example' })).status, 403); const pre = await s.call('OPTIONS', '/api/guide', undefined, SITE); assert.equal(pre.status, 204); assert.match(pre.headers.get('access-control-allow-methods'), /POST/); await s.close(); });
test('the website is served and nothing else in the folder is', async () => {
  const s = await start(); for (const p of ['/', '/guide', '/surahs/2', '/assets/css/site.css', '/assets/data/quiz.json', '/robots.txt', '/sw.js']) assert.equal((await s.call('GET', p)).status, 200, p);
  for (const p of ['/server/src/app.js', '/server/package.json', '/package.json', '/.git/config', '/.gitignore', '/server/.env', '/src/layout.mjs', '/data/quran/quran-uthmani.txt', '/docs/SETUP.md', '/README.md', '/render.yaml', '/assets/../server/package.json', '/assets/%2e%2e/server/package.json', '/%2e%2e/etc/passwd', '/nothing', '/%E0%A4%A']) assert.equal((await s.call('GET', p)).status, 404, p);
  const r = await s.call('GET', '/'); assert.match(r.headers.get('content-security-policy'), /script-src 'self'/); assert.equal(r.headers.get('x-powered-by'), null); assert.equal((await s.call('GET', '/api/none')).json.error.code, 'not_found'); await s.close();
});

// ---------- Accounts, against a real Postgres engine
let db; let mailer; let clock; let accounts; let s;
before(async () => { db = new PGlite(); mailer = inbox(); clock = Date.now(); accounts = await createAccounts({ db, mailer, secret: 's'.repeat(40), admins: ['chief@example.com'], now: () => clock }); s = apart(await start({ accounts, mailer, env: { RENDER: '1' } })); });
// Every call comes from another address, so that the limit per visitor does not get in the way here.
let from = 0; const apart = (x) => ({ ...x, call: (m, p, b, h) => x.call(m, p, b, { 'cf-connecting-ip': `10.1.${from >> 8}.${from++ & 255}`, ...h }) });
after(async () => { await closeAll(); await db.close(); });
const code = () => /(\d{6})/.exec(mailer.sent.at(-1).subject)[1];
test('sign in with a code, sync, sign out and delete', async () => {
  assert.equal((await s.call('POST', '/api/account/code', { email: 'Person@Example.com' }, SITE)).status, 200); const c = code(); assert.equal(mailer.sent.at(-1).to, 'person@example.com');
  assert.equal((await s.call('POST', '/api/account/session', { email: 'person@example.com', code: c === '000000' ? '111111' : '000000' }, SITE)).status, 400);
  const { json: { token } } = await s.call('POST', '/api/account/session', { email: 'person@example.com', code: c, create: true, adult: true, terms: true }, SITE); const auth = { ...SITE, authorization: `Bearer ${token}` };
  assert.equal((await s.call('POST', '/api/account/session', { email: 'person@example.com', code: c }, SITE)).status, 400, 'a code works once');
  assert.deepEqual((await s.call('GET', '/api/account/progress', undefined, auth)).json.data, {}); assert.equal((await s.call('PUT', '/api/account/progress', { data: { learn: { 1: 'x' } } }, auth)).status, 200); assert.deepEqual((await s.call('GET', '/api/account/progress', undefined, auth)).json.data, { learn: { 1: 'x' } });
  assert.equal((await s.call('PUT', '/api/account/progress', { data: { a: 'x'.repeat(800000) } }, auth)).status, 400); assert.equal((await s.call('PUT', '/api/account/progress', { data: [] }, auth)).status, 400);
  const stored = JSON.stringify([(await db.query('SELECT * FROM sessions')).rows, (await db.query('SELECT * FROM login_codes')).rows]); assert.ok(!stored.includes(token) && !stored.includes(c), 'neither the token nor the code is stored as is');
  assert.equal((await s.call('DELETE', '/api/account', undefined, auth)).status, 200); for (const t of ['users', 'sessions', 'progress']) assert.equal((await db.query(`SELECT count(*)::int n FROM ${t}`)).rows[0].n, 0, t); assert.equal((await s.call('GET', '/api/account/progress', undefined, auth)).status, 401);
});
test('codes expire, stop after five guesses and cannot be requested in a burst', async () => {
  await accounts.sendCode('b@example.com'); const n = mailer.sent.length; await accounts.sendCode('b@example.com'); assert.equal(mailer.sent.length, n, 'one a minute');
  const c = code(); const wrong = c === '123456' ? '654321' : '123456'; for (let i = 0; i < 5; i++) await assert.rejects(accounts.signIn('b@example.com', wrong)); await assert.rejects(accounts.signIn('b@example.com', c), 'locked after five');
  clock += 61_000; await accounts.sendCode('b@example.com'); clock += 11 * 60_000; await assert.rejects(accounts.signIn('b@example.com', code())); clock += 61_000; await accounts.sendCode('b@example.com'); assert.ok(await accounts.signIn('b@example.com', code()));
});
test('one person cannot reach another’s progress', async () => { clock += 61_000; const inFor = async (e) => { await accounts.sendCode(e); return (await accounts.signIn(e, code())).token; }; const [a, b] = [await accounts.userFor(await inFor('c@example.com')), await accounts.userFor(await inFor('d@example.com'))]; await accounts.saveProgress(a, { mine: 1 }); assert.deepEqual(await accounts.progress(b), {}); assert.equal(await accounts.userFor('x'.repeat(43)), null); assert.equal((await s.call('GET', '/api/account/progress', undefined, SITE)).status, 401); });
const enter = async (email, extra = {}) => { clock += 61_000; await accounts.sendCode(email); const r = await s.call('POST', '/api/account/session', { email, code: code(), create: true, adult: true, terms: true, ...extra }, SITE); assert.equal(r.status, 200, r.json?.error?.message); return { ...SITE, authorization: `Bearer ${r.json.token}` }; };
test('an account is only opened by someone who asks for one and is an adult', async () => {
  clock += 61_000; await accounts.sendCode('new@example.com'); const c = code();
  assert.equal((await s.call('POST', '/api/account/session', { email: 'new@example.com', code: c, create: true }, SITE)).json.error.code, 'adult_required');
  assert.equal((await s.call('POST', '/api/account/session', { email: 'new@example.com', code: c }, SITE)).json.error.code, 'no_account');
  assert.equal((await db.query("SELECT count(*)::int n FROM users WHERE email = 'new@example.com'")).rows[0].n, 0);
});
test('a password: chosen with a code, checked, reset, and never kept as written', async () => {
  const one = await enter('pw@example.com', { password: 'seven quiet lanterns' });
  const pw = (password) => s.call('POST', '/api/account/session', { email: 'PW@example.com', password }, SITE);
  assert.equal((await pw('seven quiet lanterns')).status, 200); assert.equal((await pw('seven quiet lantern')).status, 400);
  const row = (await db.query("SELECT password_hash FROM users WHERE email = 'pw@example.com'")).rows[0].password_hash; assert.match(row, /^s1\$15\$/); assert.ok(!row.includes('lantern'));
  const nobody = await s.call('POST', '/api/account/session', { email: 'nobody@example.com', password: 'seven quiet lanterns' }, SITE); assert.equal(nobody.status, 400); assert.equal(nobody.json.error.message, (await pw('wrong')).json.error.message, 'the same answer whether or not there is an account');
  clock += 61_000; await accounts.sendCode('pw@example.com'); const c = code();
  for (const weak of ['short', 'password123', 'pw@example.com', 'aaaaaaaaaaaa', '1234567890', 'bismillah786']) assert.equal((await s.call('POST', '/api/account/session', { email: 'pw@example.com', code: c, password: weak }, SITE)).status, 400, weak);
  assert.equal((await s.call('POST', '/api/account/session', { email: 'pw@example.com', code: c, password: 'nine green orchards' }, SITE)).status, 200, 'a weak password does not use up the code');
  assert.match(mailer.sent.at(-1).subject, /password was changed/); assert.equal((await s.call('GET', '/api/account', undefined, one)).status, 401, 'a reset signs out other devices');
  assert.equal((await pw('seven quiet lanterns')).status, 400); assert.equal((await pw('nine green orchards')).status, 200);
});
test('password guessing stops, and a code still works', async () => {
  await enter('guess@example.com', { password: 'seven quiet lanterns' }); for (let i = 0; i < 8; i++) await assert.rejects(accounts.signInWithPassword('guess@example.com', `wrong ${i}`), { code: 'invalid' });
  await assert.rejects(accounts.signInWithPassword('guess@example.com', 'seven quiet lanterns'), { code: 'use_code' }); clock += 61_000; await accounts.sendCode('guess@example.com'); assert.ok((await accounts.signIn('guess@example.com', code())).token);
  clock += 16 * 60_000; assert.ok(await accounts.signInWithPassword('guess@example.com', 'seven quiet lanterns'));
});
test('sync notices when another device has saved', async () => {
  const a = await enter('two@example.com'); const put = (data, base) => s.call('PUT', '/api/account/progress', { data, base }, a);
  const first = await put({ learn: { 1: 'a' } }, ''); assert.equal(first.status, 200); assert.equal((await s.call('GET', '/api/account/progress', undefined, a)).json.rev, first.json.rev);
  assert.equal((await put({ learn: {} }, 'older')).json.error.code, 'changed'); assert.deepEqual((await s.call('GET', '/api/account/progress', undefined, a)).json.data, { learn: { 1: 'a' } }); assert.equal((await put({ learn: {} }, first.json.rev)).status, 200);
});
test('a copy of everything, and signing out elsewhere', async () => {
  const a = await enter('copy@example.com', { password: 'seven quiet lanterns' }); const b = await enter('copy@example.com'); await s.call('PUT', '/api/account/progress', { data: { fasts: { '2027-02-08': 1 } } }, a);
  const { json, text } = await s.call('GET', '/api/account/export', undefined, a); assert.equal(json.account.email, 'copy@example.com'); assert.deepEqual(json.progress, { fasts: { '2027-02-08': 1 } }); assert.ok(!(text ?? JSON.stringify(json)).includes('s1$'));
  assert.equal((await s.call('GET', '/api/account', undefined, a)).json.devices.length, 2); await s.call('DELETE', '/api/account/others', undefined, a); assert.equal((await s.call('GET', '/api/account', undefined, b)).status, 401); assert.equal((await s.call('GET', '/api/account', undefined, a)).json.plan, 'free');
});
test('the administration is closed to members, to old sign-ins and to password sign-ins', async () => {
  const paths = ['overview', 'members', 'content', 'usage', 'settings', 'audit'].map((p) => `/api/admin/${p}`);
  for (const p of paths) assert.equal((await s.call('GET', p, undefined, SITE)).status, 401, p);
  const member = await enter('member@example.com'); for (const p of paths) assert.equal((await s.call('GET', p, undefined, member)).status, 403, p); assert.equal((await s.call('PUT', '/api/admin/settings', { paused: true }, member)).status, 403);
  const chief = await enter('chief@example.com', { password: 'seven quiet lanterns' }); for (const p of paths) assert.equal((await s.call('GET', p, undefined, chief)).status, 200, p);
  const byPassword = await s.call('POST', '/api/account/session', { email: 'chief@example.com', password: 'seven quiet lanterns' }, SITE); assert.equal((await s.call('GET', paths[0], undefined, { ...SITE, authorization: `Bearer ${byPassword.json.token}` })).json.error.code, 'fresh_code');
});
test('roles, plans and the record of changes', async () => {
  const chief = await enter('chief@example.com'); const list = async (q) => (await s.call('GET', `/api/admin/members?q=${encodeURIComponent(q)}`, undefined, chief)).json.rows;
  await enter('helper@example.com'); const [helper] = await list('helper@'); assert.ok(!JSON.stringify(helper).includes('progress')); assert.equal((await list('%')).length, 0, 'a wildcard is only a character');
  assert.equal((await s.call('PUT', `/api/admin/members/${helper.id}/role`, { role: 'emperor' }, chief)).status, 400); assert.equal((await s.call('PUT', `/api/admin/members/${helper.id}/role`, { role: 'support' }, chief)).status, 200);
  const h = await enter('helper@example.com'); assert.equal((await s.call('GET', '/api/admin/members', undefined, h)).status, 200); for (const p of ['usage', 'settings', 'audit', 'content']) assert.equal((await s.call('GET', `/api/admin/${p}`, undefined, h)).status, 403, p); assert.equal((await s.call('PUT', `/api/admin/members/${helper.id}/role`, { role: 'admin' }, h)).status, 403, 'support staff cannot promote themselves');
  const [me] = await list('chief@'); assert.equal(me.fixed, true); assert.equal((await s.call('PUT', `/api/admin/members/${me.id}/role`, { role: 'member' }, chief)).status, 400); await assert.rejects(accounts.setRole(me.id, 'member'), { code: 'invalid' });
  assert.equal((await s.call('PUT', `/api/admin/members/${helper.id}/plan`, { plan: 'plus', days: 30 }, chief)).status, 200); const h2 = await enter('helper@example.com'); assert.deepEqual((({ plan, extras }) => ({ plan, extras }))((await s.call('GET', '/api/account', undefined, h2)).json), { plan: 'plus', extras: ['guide_more_questions', 'insights', 'similar_verses_all'] });
  clock += 31 * 864e5; assert.equal((await s.call('GET', '/api/account', undefined, h2)).json.plan, 'free', 'a plan ends by itself');
  const log = (await s.call('GET', '/api/admin/audit', undefined, await enter('chief@example.com'))).json.rows; assert.ok(log.some((r) => r.action === 'role' && r.actor === 'chief@example.com')); assert.ok(!JSON.stringify(log).includes('helper@'), 'members are named by id only');
});
test('nothing essential depends on a plan', () => { for (const f of ESSENTIAL) for (const p of ['free', 'nonsense', undefined]) assert.equal(allowed(p, f), true, f); assert.deepEqual(PLANS, ['free', 'plus', 'family']); assert.equal(allowed('free', 'family_seats'), false); assert.equal(allowed('plus', 'family_seats'), false); assert.equal(allowed('family', 'family_seats'), true); assert.equal(allowed('family', 'invented'), false); });
test('an administrator can pause the Guide and lower its limit, but not raise it', async () => {
  const { guide } = guideWith(plan({ search_en: ['patience'] }), draft({ answer: 'Patience is praised in the Quran.' })); const usage = await createUsage({ db, prices: { in: 1, out: 10 }, now: () => clock }); const g = await start({ accounts, mailer, guide, usage, env: { GUIDE_DAILY_TOTAL: '5' } });
  const chief = await enter('chief@example.com'); const put = (b) => g.call('PUT', '/api/admin/settings', b, chief);
  assert.equal((await put({ dailyTotal: 6 })).status, 400); assert.equal((await put({ dailyTotal: -1 })).status, 400); assert.equal((await put({ paused: 'yes' })).status, 400); assert.equal((await put({})).status, 400);
  assert.equal((await put({ paused: true })).status, 200); assert.equal((await ask(g, 'What is patience?')).status, 503); assert.equal((await g.call('GET', '/api/status')).json.features.guide, false);
  assert.equal((await put({ paused: false, dailyTotal: 1 })).status, 200); assert.equal((await ask(g, 'What is patience?')).status, 200); assert.match((await ask(g, 'What is patience?')).text, /daily_limit/);
  const again = await start({ accounts, mailer, guide, usage: await createUsage({ db, now: () => clock }), env: { GUIDE_DAILY_TOTAL: '5' } }); assert.match((await ask(again, 'What is patience?')).text, /daily_limit/, 'the limit and the count survive a restart');
});
test('the cost estimate is in pounds, at the rate in the settings', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`); const p = readConfig({}).prices; near(p.in, 0.234); near(p.out, 1.95); assert.equal(p.rate, 0.78);
  const q = readConfig({ GEMINI_PRICE_IN: '1', GEMINI_PRICE_OUT: '4', USD_TO_GBP: '0.5' }).prices; near(q.in, 0.5); near(q.out, 2);
});
test('tokens and cost are counted by day, without the question', async () => {
  let t = Date.parse('2027-01-05T10:00:00Z'); const u = await createUsage({ db, prices: { in: 0.3, out: 2.5 }, now: () => t }); u.add('tokens_in', 1_000_000); u.add('tokens_out', 100_000); u.add('made_up', 5); u.add('tokens_in', -3); await new Promise((ok) => { setTimeout(ok, 60); });
  const [today, before] = await u.days(2); assert.equal(today.day, '2027-01-05'); assert.equal(today.cost, 0.55); assert.equal(before.cost, 0); assert.equal(today.made_up, undefined); t += 864e5; assert.equal(u.today('tokens_in'), 0); assert.equal((await u.days(2))[1].tokens_in, 1_000_000);
  const cols = (await db.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'usage_days'")).rows.map((r) => r.column_name).sort(); assert.deepEqual(cols, ['day', 'kind', 'n']);
});
test('the health address says which version runs, and search engines are kept to the website itself', async () => {
  const s = await start({ env: { RENDER_GIT_COMMIT: 'abcdef1234567890' } }); assert.deepEqual((await s.call('GET', '/api/health')).json, { ok: true, version: 'abcdef1' }); const page = await s.call('GET', '/prayer'); assert.equal(page.status, 200); assert.equal(page.headers.get('x-robots-tag'), 'noindex'); await s.close();
  const plain = await start({}); assert.deepEqual((await plain.call('GET', '/api/health')).json, { ok: true }); await plain.close();
});
