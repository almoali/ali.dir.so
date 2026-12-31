// Evidence Explorer, New Muslim Journey and Life Map.
import { cite, esc, icon, inline, markdown, plain, refsIn, source, strip } from '../html.mjs';
import { pageHead } from '../layout.mjs';
import { articles, seerah } from '../content/articles.mjs';
import { subjects } from '../content/foundations.mjs';
import { stages, questions, stepCount } from '../content/new-muslim.mjs';
import * as R from '../content/resolve.mjs';
import { anchorOf, review } from './articles.mjs';

// ── Evidence Explorer: every topic we teach, with the sources it rests on
const AREAS = { aboutislam: 'Belief', thepillars: 'Pillars and faith', fiqh: 'Worship', ramadan: 'Nights of Ramadan', theka3ba: 'The Ka’aba', foundations: 'Foundations', seerah: 'The Seerah' };
const differs = (body) => body.trim().split(/\n{2,}/).filter((b) => b.startsWith('> differ:'));
const firstSentence = (s) => /^.*?[.!?](?=\s|$)/s.exec(s)?.[0] ?? s;
export const topics = [
  ...articles.map((a) => ({ id: a.id, area: a.page, title: a.title, claim: a.summary, url: `/${a.page}#${anchorOf(a)}`, refs: refsIn(a.body), differ: differs(a.body), words: plain(a.body) })),
  ...subjects.flatMap((s) => s.lessons.map((l) => ({ id: `lesson-${l.id}`, area: 'foundations', title: l.title, claim: firstSentence(plain(l.body)), url: `/foundations#${l.id}`, refs: refsIn(l.body), differ: differs(l.body), words: `${s.title} ${plain(l.body)}` }))),
  ...seerah.map((e) => ({ id: `seerah-${e.id}`, area: 'seerah', title: `${e.title} (${e.year})`, claim: firstSentence(e.body), url: `/seerah#${e.id}`, refs: e.refs, differ: [], words: plain(e.body) })),
].filter((x) => x.refs.length);
const used = [...new Set(topics.flatMap((x) => x.refs))];
/** Source cards and search words, loaded when someone opens a topic or searches. */
export const evidenceData = () => ({
  cards: Object.fromEntries(used.map((r) => [r, source(r)])),
  topics: topics.map((x) => [x.id, strip(inline(x.title)), strip(inline(x.claim)), x.words, x.refs]),
  numbers: Object.fromEntries(used.filter((r) => r[0] === 'h').flatMap((r) => R.hadith(r.slice(2)).refs.map((x) => [`${x.collection}:${x.number}`, r]))),
});
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;

export function evidencePage() {
  const topic = (x) => {
    const q = x.refs.filter((r) => r[0] === 'q'); const h = x.refs.filter((r) => r[0] === 'h');
    const part = (title, list) => (list.length ? `<div class="ev-part"><h3>${title}</h3><p class="ev-refs">${list.map(cite).join(' ')}</p><div data-ev-cards="${list.join(' ')}"></div></div>` : '');
    return `<details class="fold ev" id="${x.id}" data-ev="${x.refs.join(' ')}"${x.differ.length ? ' data-differ' : ''}><summary><span class="ev-title"><strong>${inline(x.title)}</strong><small>${[q.length && many(q.length, 'passage', 'passages'), h.length && many(h.length, 'hadith', 'hadiths'), x.differ.length && 'scholars differ'].filter(Boolean).join(', ')}</small></span></summary>
    <div><p>${inline(x.claim)}</p>${part('Quran', q)}${part('Hadith', h)}${x.differ.map((d) => markdown(d)).join('')}<p><a class="text-link" href="${x.url}">Read the full text${icon('right')}</a></p></div></details>`;
  };
  return { path: '/evidence', title: 'Evidence Explorer', description: `See which verses and graded hadiths stand behind ${topics.length} topics, where scholars differ, and where a verse or hadith is used.`,
    body: `${pageHead({ title: 'Evidence Explorer', lead: `Open any of ${topics.length} topics to see the verses and hadiths it rests on. Or type a reference to see where it is used.` })}
<div class="wrap narrow" data-evidence>
  <form class="filter-bar" data-ev-form role="search"><label class="field-search">${icon('search')}<span class="sr">Search topics, or type a reference</span><input type="search" name="q" placeholder="A topic, “2:255” or “bukhari 8”" autocomplete="off" maxlength="120"></label><button class="btn btn-primary" type="submit">Search</button></form>
  <div class="chips" role="group" aria-label="Show topics with"><button type="button" class="chip" data-ev-kind="q" aria-pressed="false">Quran</button><button type="button" class="chip" data-ev-kind="h" aria-pressed="false">Hadith</button><button type="button" class="chip" data-ev-kind="d" aria-pressed="false">Scholars differ</button></div>
  <p class="ev-msg" data-ev-msg role="status"></p>
  <details class="fold ev-how"><summary>${icon('info')}How to read the evidence</summary><div><ul class="ticks"><li>Each hadith shows its grade as given by HadeethEnc. We do not grade hadiths ourselves.</li><li>A source on this page supports what the topic says. It is not a ruling for your own situation, which can depend on other evidence and on details.</li><li>Notes on where scholars differ are short summaries by A.D.S Islam. They do not quote the books of the schools, because we have no licensed copies of them yet.</li></ul></div></details>
  ${review([{}])}
  ${Object.entries(AREAS).map(([k, name]) => `<section data-ev-area aria-labelledby="ev-${k}"><h2 id="ev-${k}" class="section-title">${name}</h2>${topics.filter((x) => x.area === k).map(topic).join('')}</section>`).join('')}
</div>`, scripts: ['evidence'] };
}

// ── New Muslim Journey
export function newMuslimPage() {
  const link = (l, cls) => (l ? `<a class="${cls}" href="${l[0]}">${esc(l[1])}${cls === 'text-link' ? icon('right') : ''}</a>` : '');
  return { path: '/new-muslim', title: 'New Muslim Journey', description: 'Just become Muslim? What to do in the first days, weeks, months and year, one step at a time, with honest answers to common questions.',
    body: `${pageHead({ title: 'Welcome. Begin here', lead: 'If you have just become Muslim, or are about to, this is an order that works. Take one step at a time. Nobody is counting.' })}
<div class="wrap narrow" data-nm>
  <p class="nm-now" data-nm-now hidden></p>
  ${review([{}])}
  ${stages.map((s, i) => `<section class="nm-stage" id="${s.id}" aria-labelledby="${s.id}-h"><p class="nm-n" aria-hidden="true">${i + 1}</p><h2 id="${s.id}-h" class="section-title">${s.title}</h2><p class="section-lead">${inline(s.lead)}</p><ol class="nm-steps">${s.steps.map((x) => `<li id="${x.id}" data-nm-step="${x.id}"><div><h3>${inline(x.title)}</h3><p>${inline(x.text)}</p>${x.link ? `<p class="nm-links">${link(x.link, 'text-link')}${link(x.more, 'text-link')}</p>` : ''}</div><button type="button" class="btn btn-quiet btn-small" data-nm-done="${x.id}" aria-pressed="false" aria-label="Done: ${esc(strip(inline(x.title)))}">${icon('check')}<span>Done</span></button></li>`).join('')}</ol></section>`).join('')}
  <section class="nm-q" aria-labelledby="nmq-h"><h2 id="nmq-h" class="section-title">Questions people often have</h2>${questions.map((x) => `<details class="fold"><summary>${esc(x.q)}</summary><div><p>${inline(x.a)}</p>${x.differ ? markdown(`> differ: ${x.differ}`) : ''}${x.link ? `<p>${link(x.link, 'text-link')}</p>` : ''}</div></details>`).join('')}</section>
  <p class="help">The ${stepCount} steps you mark are kept on this device, and in your account if you have one.</p>
</div>`, scripts: ['new-muslim'] };
}

// ── Life Map
export const lifeAreas = [['worship', 'Prayer and fasting', 'mosque'], ['quran', 'Quran', 'book'], ['knowledge', 'Knowledge', 'quiz'], ['character', 'Character', 'heart'], ['family', 'Family', 'people'], ['giving', 'Giving and community', 'hand']];
export function lifeMapPage() {
  const area = ([id, name, ic]) => `<section class="card lm-area" data-lm="${id}" aria-labelledby="lm-${id}"><h2 id="lm-${id}">${icon(ic)}${name}</h2><ul class="lm-facts" data-lm-facts></ul>
    <div data-lm-view hidden><p class="lm-aim" data-lm-aim></p><p class="lm-step" data-lm-step-row><button type="button" class="int-do" data-lm-do>${icon('check')}</button><span data-lm-step></span></p><p class="help" data-lm-old hidden>You wrote this a while ago. Is it still what you want?</p><p><button type="button" class="btn btn-quiet btn-small" data-lm-edit>Change</button></p></div>
    <p data-lm-empty><button type="button" class="btn btn-quiet btn-small" data-lm-edit>${icon('plus')}Add an aim</button></p>
    <form data-lm-form novalidate hidden><div class="field"><label for="aim-${id}">What I hope for</label><textarea id="aim-${id}" name="aim" rows="2" maxlength="200"></textarea></div><div class="field"><label for="step-${id}">My next small step</label><input id="step-${id}" name="step" maxlength="120" autocomplete="off"></div><p class="btn-row"><button class="btn btn-primary btn-small" type="submit">Save</button><button class="btn btn-quiet btn-small" type="button" data-lm-cancel>Cancel</button></p></form></section>`;
  return { path: '/life-map', title: 'My Life Map', noindex: true, description: 'A private view of where you hope to be in the years ahead: one aim and one small step for each part of life.',
    body: `${pageHead({ title: 'My Life Map', lead: 'Where you hope to be in the years ahead, and one small step towards it. Private, without scores. Fill in one part or all six.' })}
<div class="wrap" data-lifemap>
  <noscript><p class="empty">Your map is kept in your browser, so this page needs JavaScript.</p></noscript>
  <div class="lm-grid">${lifeAreas.map(area).join('')}</div>
  <section class="lm-done" aria-labelledby="lmd-h"><h2 id="lmd-h" class="section-title">What I have finished</h2><p class="empty" data-lm-none>Steps you finish will be kept here.</p><ol class="lm-line" data-lm-line></ol></section>
  <p class="help">Your map is kept on this device, and in your account if you have one. You can keep it out of your account in <a href="/account">Account and settings</a>. It is never shown to anyone else.</p>
</div>`, scripts: ['life-map'] };
}
