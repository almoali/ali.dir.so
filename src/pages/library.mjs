import { icon, esc, inline, quranSource, gradeBadge, cite } from '../html.mjs';
import { pageHead } from '../layout.mjs';
import * as R from '../content/resolve.mjs';
import { duaGroups, duas } from '../content/duas.mjs';
import { quizLevels, quiz } from '../content/quiz.mjs';

export const hadithTopics = ['intention', 'prayer', 'fasting', 'charity', 'parents', 'anger', 'patience', 'repentance', 'truthfulness', 'marriage', 'neighbour', 'knowledge', 'dua', 'death', 'trade', 'mercy'];

export function hadithPage() {
  const forty = [...R.hadithData.hadith.values()].filter((h) => h.forty).sort((a, b) => a.forty - b.forty);
  return { path: '/hadith', title: 'Hadith library', description: `${R.hadithData.hadith.size.toLocaleString('en-GB')} hadiths in Arabic and English with grade, collection, number and explanation. Search by topic or read an-Nawawi’s Forty.`,
    body: `${pageHead({ title: 'Hadith library', lead: `${R.hadithData.hadith.size.toLocaleString('en-GB')} hadiths in Arabic and English. Each one shows its grade, its collection and an explanation.` })}
<div class="wrap" data-hadith>
  <form class="filter-bar" data-hadith-form role="search"><label class="field-search">${icon('search')}<span class="sr">Search hadiths in English or Arabic</span><input type="search" name="q" placeholder="Search in English or Arabic, or type “bukhari 13”" autocomplete="off" maxlength="200"></label><button class="btn btn-primary" type="submit">Search</button></form>
  <div class="chips" role="group" aria-label="Topics">${hadithTopics.map((t) => `<button type="button" class="chip" data-topic="${t}">${t[0].toUpperCase()}${t.slice(1)}</button>`).join('')}</div>
  <div data-results aria-live="polite" hidden></div>
  <article class="hadith-full" data-hadith-full hidden></article>
  <section data-forty aria-labelledby="forty-title"><h2 id="forty-title" class="section-title">An-Nawawi’s Forty</h2><p class="section-lead">A short collection chosen by Imam an-Nawawi (d. 676 AH) because each hadith carries a great principle. Hadith 32 is not in our dataset, so it is not shown.</p>
    <ol class="forty">${forty.map((h) => `<li><a href="/hadith?id=${h.id}" data-open="${h.id}"><b>${h.forty}</b><span><strong>${esc(h.title)}</strong><em>${esc(R.hadithCitation(h))}</em></span>${gradeBadge(h)}</a></li>`).join('')}</ol></section>
  <p class="data-credit">Text, translation, explanation and grading: <a href="https://hadeethenc.com/en" rel="noopener external">HadeethEnc.com</a>, English version ${R.hadithData.version}, shown unchanged. Collection numbers were matched by A.D.S Islam from the Arabic text. HadeethEnc does not endorse this website.</p>
</div>`, scripts: ['hadith'] };
}

const duaBody = (d) => {
  if (d.q) return `${d.q.map((r) => quranSource(r)).join('')}`;
  const h = R.hadith(d.h);
  const line = (l) => `${l.label ? `<p class="dua-who">${esc(l.label)}</p>` : ''}<p class="dua-ar" lang="ar" dir="rtl">${esc(R.excerptAr(h.ar, l.ar))}</p><!--en--><p class="dua-translit">${esc(l.translit)}</p><p class="dua-en">${esc(cap(R.excerptEn(h.en, l.en)))}</p><!--/en-->`;
  return (d.lines ?? [d]).map(line).join('');
};
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/** One dua with its source, counters and buttons. */
export const duaItem = (d) => {
  const refs = [d.h && `h:${d.h}`, d.related && `h:${d.related}`].filter(Boolean);
  const h = d.h && R.hadith(d.h);
  return `<article class="dua" id="${d.id}"><header><h3>${inline(d.title)}</h3>${d.times ? `<span class="times">${d.times} times</span>` : ''}</header>${duaBody(d)}${d.note ? `<p class="dua-note">${inline(d.note)}</p>` : ''}
  ${d.counter ? `<div class="counters">${d.counter.map(([t, n]) => `<button type="button" class="counter" data-counter="${n}"><b>0</b> <span>of ${n}</span> ${t}<span class="sr" data-hint>. Tap to count</span></button>`).join('')}</div>` : d.times ? `<div class="counters"><button type="button" class="counter" data-counter="${d.times}"><b>0</b> <span>of ${d.times}</span> Tap to count</button></div>` : ''}
  ${refs.length ? `<footer>${refs.map(cite).join('')}${h ? gradeBadge(h) : ''}<button type="button" class="copy-dua" data-copy-dua>${icon('copy')}Copy</button><button type="button" class="save-btn" data-save="dua:${d.id}" data-k="dua" aria-pressed="false">${icon('bookmark')}<span>Save</span></button></footer>` : ''}</article>`;
};
export function duasPage() {
  return { path: '/duas', title: 'Duas and adhkar', description: 'Duas for morning, evening, prayer, travel, sleep and hardship with Arabic, transliteration, meaning, source and grade.',
    body: `${pageHead({ title: 'Duas and adhkar', lead: 'Words to remember Allah by, from the Quran and graded hadith. The Arabic is taken directly from the source.' })}
<div class="wrap dua-grid"><nav class="dua-nav" aria-label="Occasions">${duaGroups.map((g) => `<a href="#g-${g.id}">${icon(g.icon)}${g.title}</a>`).join('')}</nav>
<div>${duaGroups.map((g) => `<section id="g-${g.id}" class="dua-group"><h2>${g.title}</h2><p class="section-lead">${g.intro}</p>${duas.filter((d) => d.group === g.id).map(duaItem).join('')}</section>`).join('')}
<!--en--><p class="data-credit">Transliterations are our own reading aid. The Arabic is what should be learned.</p><!--/en--></div></div>`, scripts: ['duas'], preload: ['/assets/fonts/amiri-arabic.woff2'] };
}

export function quizPage() {
  return { path: '/quiz', title: 'Islamic quiz', description: `${quiz.length} questions about Islam in three levels, with an explanation and source for every answer, and a new daily question.`,
    body: `${pageHead({ title: 'Quiz', lead: 'Check what you know. Every answer comes with an explanation, and a source wherever there is one to show.' })}
<div class="wrap narrow" data-quiz>
  <section class="daily-q" aria-labelledby="dq"><h2 id="dq">Today’s question</h2><div data-daily-question><p class="empty">Loading today’s question.</p></div></section>
  <section data-quiz-start aria-labelledby="ql"><h2 id="ql">Choose a level</h2><div class="levels">${quizLevels.map((l) => `<button type="button" class="level" data-level="${l.id}"><strong>${l.title}</strong><span>${inline(l.text)}</span><em data-best="${l.id}">Ten questions</em></button>`).join('')}</div></section>
  <section data-quiz-run hidden aria-live="polite"></section>
  <noscript><p class="empty">The quiz needs JavaScript to run.</p></noscript>
</div>`, scripts: ['quiz'] };
}
