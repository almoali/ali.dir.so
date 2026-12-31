// Learning paths, the Foundations lessons, and the 30-Day Muslim Transformation.
import { icon, esc, inline, markdown, source } from '../html.mjs';
import { pageHead } from '../layout.mjs';
import { slot } from './content.mjs';
import { star } from '../pattern.mjs';
import { subjects, lessonCount } from '../content/foundations.mjs';
import { goals, review as questions } from '../content/change.mjs';
import { review } from './articles.mjs';

const pick = (name, legend, options, type = 'radio') => `<fieldset class="choices"><legend>${legend}</legend><div class="choice-row">${options.map(([v, l], i) => `<label class="choice"><input type="${type}" name="${name}" value="${v}"${type === 'radio' && i === 0 ? ' required' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>`;
const SUBJECTS = [['quran', 'The Quran'], ['prayer', 'Prayer and worship'], ['belief', 'Belief'], ['prophet', 'The Prophet ﷺ'], ['rulings', 'How rulings work'], ['history', 'History']];

export function pathsPage() {
  return { path: '/paths', title: 'Learning paths', description: 'Find where to start: a gentle 30-day introduction, a Foundations path in aqeedah, fiqh, hadith, tafsir and history, or a 30-day programme of small habits.',
    body: `${pageHead({ title: 'Where would you like to begin?', lead: 'Answer four short questions, or choose a path yourself. You can change your mind at any time.' })}
<div class="wrap">${slot('path course lesson article')}</div>
<div class="wrap" data-paths>
  <div class="paths-grid"><form class="card assess" data-assess novalidate>
      ${pick('level', 'How would you describe yourself?', [['new', 'New to Islam, or exploring it'], ['basics', 'I know the basics'], ['return', 'I want to build better habits'], ['more', 'I have studied before']])}
      ${pick('subjects', 'What interests you?', SUBJECTS, 'checkbox')}
      ${pick('minutes', 'How much time on a normal day?', [['5', '5 minutes'], ['10', '10 minutes'], ['20', '20 minutes'], ['30', '30 minutes']])}
      ${pick('goal', 'How often would you like to learn?', [['3', '3 days a week'], ['5', '5 days a week'], ['7', 'Every day']])}
      <p><button class="btn btn-primary" type="submit">Show my path</button></p><p class="form-msg" data-assess-msg role="status"></p></form>
    <section class="path-result" data-path-result aria-live="polite" tabindex="-1"><p data-pr-label>Your suggestion</p><h2 data-pr-title>It will appear here</h2><p data-pr-text>Your answers stay on this device. They only choose what to show you first.</p><p data-pr-go hidden><a class="btn btn-gold" href="/learn"><span>Begin</span>${icon('right')}</a></p><ul data-pr-extra></ul></section></div>
  <section class="section-tight" aria-labelledby="pl-h"><h2 id="pl-h" class="section-title">All paths</h2><div class="path-list">
    <article data-path="learn"><p>Beginner</p><h3><a href="/learn">30-day introduction</a></h3><p>What Muslims believe, how to pray, the Quran, and the life of the Prophet ﷺ. For new Muslims and for anyone starting again.</p><p class="path-state" data-path-state>30 days, about 5 minutes each</p></article>
    <article data-path="foundations"><p>Intermediate</p><h3><a href="/foundations">Foundations</a></h3><p>How belief, rulings, hadith, tafsir and history fit together. ${lessonCount} lessons with a question at the end of each.</p><p class="path-state" data-path-state>${lessonCount} lessons, about 6 minutes each</p></article>
    <article data-path="change"><p>Habits</p><h3><a href="/thirty-days">30-Day Muslim Transformation</a></h3><p>Choose your own goals, take small daily steps, and look back at the end of each week.</p><p class="path-state" data-path-state>30 days at your own pace</p></article>
    <article class="is-later"><p>Advanced</p><h3>With a teacher</h3><p>Advanced study needs a qualified teacher who knows you, corrects you and answers for what they teach. We have not opened such courses. We will do so only with named, verified teachers.</p><p class="path-state">Until then, ask at your local mosque</p></article></div></section>
</div>`, scripts: ['paths'] };
}

export function foundationsPage() {
  let n = 0;
  const lesson = (l) => { n += 1; return `<li class="lday" id="${l.id}" data-lesson="${l.id}"><details><summary><span class="num"><svg viewBox="-13 -13 26 26" aria-hidden="true"><path d="${star(12)}"/></svg><b>${n}</b></span><span class="lday-title"><strong>${inline(l.title)}</strong><span>${l.minutes} min</span></span></summary>
    <div class="lday-body prose">${markdown(l.body)}<form class="lesson-q" data-q="${l.id}" data-a="${l.a}" novalidate><fieldset><legend>${inline(l.q)}</legend>${l.options.map((o, i) => `<label><input type="radio" name="q-${l.id}" value="${i}"><span>${inline(o)}</span></label>`).join('')}</fieldset><button class="btn btn-primary" type="submit">Check my answer</button><p class="lesson-why" data-why role="status" hidden><strong></strong> <span>${inline(l.why)}</span></p></form><p><button type="button" class="save-btn" data-save="lesson:${l.id}" data-k="lesson" aria-pressed="false">${icon('bookmark')}<span>Save</span></button></p></div></details></li>`; };
  return { path: '/foundations', title: 'Foundations of Islamic learning', description: `${lessonCount} short intermediate lessons in aqeedah, fiqh, hadith, tafsir and Islamic history, with sources and a question at the end of each.`,
    body: `${pageHead({ title: 'Foundations', lead: `${lessonCount} short lessons on how Islamic knowledge fits together. Take them in order, or begin with the subject you need.` })}
<div class="wrap narrow" data-foundations>
  <div class="learn-status"><div><p data-fd-label>Ready when you are</p><strong data-fd-next></strong></div><a class="btn btn-gold" data-fd-go href="#tawhid">Open lesson 1</a><div class="meter" aria-hidden="true"><i data-fd-meter></i></div></div>
  ${review([{}])}
  ${subjects.map((s) => `<section id="${s.id}" class="fd-subject"><h2 class="section-title">${s.title}</h2><p class="section-lead">${s.sub}. <span data-fd-sub="${s.id}"></span></p><ol class="learn-days">${s.lessons.map(lesson).join('')}</ol></section>`).join('')}
  <section class="record" id="record" data-record aria-labelledby="rec-h"><h2 id="rec-h" class="section-title">Your record</h2><p data-rec-wait>When you have finished all ${lessonCount} lessons and their questions, you can print a personal record here.</p>
    <div data-rec-ready hidden><form class="inline-form" data-rec-form><label class="sr" for="rec-name">Your name, as it should appear</label><input id="rec-name" maxlength="60" autocomplete="name" placeholder="Your name"><button class="btn btn-primary" type="submit">Print my record</button></form><p class="help">Your name is not sent or stored.</p>
      <div class="record-sheet" data-rec-sheet><img src="/assets/img/emblem-96.webp" width="72" height="72" alt=""><p>A.D.S Islam</p><h3>Record of personal study</h3><p class="rec-name" data-rec-name></p><p>read the ${lessonCount} introductory lessons of the Foundations path and answered the question at the end of each one.</p><p data-rec-date></p><p class="rec-small">This is a personal record of self-study. It was not supervised or examined, and it is not a qualification, an ijazah or permission to teach.</p></div></div></section>
</div>`, scripts: ['foundations'] };
}

export function changePage() {
  return { path: '/thirty-days', title: '30-Day Muslim Transformation', description: 'Choose your own goals, take one small step a day, and review each week. Private, without streaks or scores.',
    body: `${pageHead({ title: '30-Day Muslim Transformation', lead: 'Thirty days will not make anyone perfect. They can help you begin a few good habits, and keep the ones that last.' })}
<div class="wrap" data-change>
  <noscript><p class="empty">Your goals are kept in your browser, so this page needs JavaScript.</p></noscript>
  <form data-ch-setup novalidate><h2 class="section-title">Choose up to four goals</h2><p class="section-lead">Fewer is better. Each one starts very small and grows a little each week. You can change them whenever you like.</p>
    <div class="goal-grid">${goals.map((g) => `<label class="goal"><input type="checkbox" name="goal" value="${g.id}"><span>${icon(g.icon)}<strong>${g.title}</strong><small>First week: ${esc(g.steps[0][0].toLowerCase() + g.steps[0].slice(1))}.</small></span></label>`).join('')}</div>
    <div class="field own-goal"><label for="own">Something of your own <span>(optional)</span></label><input id="own" maxlength="80" autocomplete="off"></div>
    <p class="btn-row"><button class="btn btn-primary" type="submit" data-ch-save>Begin my 30 days</button><button class="btn btn-quiet" type="button" data-ch-cancel hidden>Cancel</button></p><p class="form-msg" data-ch-msg role="status"></p></form>
  <div data-ch-now hidden>
    <section class="ch-hero" aria-labelledby="ch-h"><div><p data-ch-week></p><h2 id="ch-h" data-ch-day></h2><p data-ch-sub></p></div><div class="learn-dots" data-ch-dots role="img"></div></section>
    <div class="ch-grid"><section class="card" aria-labelledby="ct-h"><h2 id="ct-h">Today</h2><p class="notice" data-ch-back hidden><span>It has been a few days. Nothing is lost.</span> <button type="button" class="btn btn-quiet" data-ch-resume>Continue from where I stopped</button></p><ul class="ch-tasks" data-ch-tasks></ul></section>
      <section class="card" aria-labelledby="cr-h"><h2 id="cr-h" data-ch-review-h>End of week review</h2><p class="help" data-ch-review-note></p><form data-ch-review>${questions.map((q, i) => `<div class="field"><label for="rv${i}">${q}</label><textarea id="rv${i}" rows="2" maxlength="400" data-rv="${i}"></textarea></div>`).join('')}<p><button class="btn btn-primary" type="submit">Save my review</button></p><p class="form-msg" data-rv-msg role="status"></p></form><details class="fold" data-ch-past hidden><summary>${icon('text')}My earlier reviews</summary><div data-ch-past-list></div></details></section></div>
    <section class="card" data-ch-end hidden aria-labelledby="ce-h"><h2 id="ce-h">Your thirty days are complete</h2><p>Alhamdulillah. Choose what you would like to keep. It will move to your intentions, where you can go on with it quietly.</p><ul class="ch-keep" data-ch-keep></ul><p class="btn-row"><button type="button" class="btn btn-primary" data-ch-finish>Keep these and finish</button></p></section>
    <p class="btn-row ch-more"><button type="button" class="btn btn-quiet" data-ch-edit>${icon('settings')}Change my goals</button><a class="btn btn-quiet" href="/prayer#reminders">${icon('bell')}Set a daily reminder</a><button type="button" class="btn btn-danger" data-ch-stop>${icon('trash')}Stop and delete</button></p>
  </div>
  <section class="section-tight" aria-labelledby="gs-h"><h2 id="gs-h" class="section-title">Why these goals</h2><div class="goal-why">${goals.map((g) => `<details class="fold"><summary>${icon(g.icon)}${g.title}</summary><div>${source(g.ref)}${g.note ? `<p class="help">${esc(g.note)}</p>` : ''}<ol>${g.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div></details>`).join('')}</div></section>
</div>`, scripts: ['change'] };
}
