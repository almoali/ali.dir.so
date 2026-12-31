import { icon, esc, inline, cite, source, markdown } from '../html.mjs';
import { pageHead } from '../layout.mjs';
import { slot } from './content.mjs';
import { star } from '../pattern.mjs';
import { lessons, voluntary } from '../content/ramadan.mjs';
import { ramadanNotes } from '../content/calendar.mjs';
import { articles } from '../content/articles.mjs';
import { section, review } from './articles.mjs';

export const hijriShift = `<div class="field-line hijri-shift"><label for="hshift">My community’s dates are</label><select id="hshift" data-hijri-shift><option value="0">the same as shown</option><option value="1">one day later</option><option value="2">two days later</option><option value="-1">one day earlier</option></select></div>`;

export function ramadanPage() {
  const night = articles.filter((a) => a.page === 'ramadan');
  const lesson = (l, i) => `<li class="lday" id="lesson-${i + 1}" data-lesson="${i + 1}"><details><summary><span class="num"><svg viewBox="-13 -13 26 26" aria-hidden="true"><path d="${star(12)}"/></svg><b>${i + 1}</b></span><span class="lday-title"><strong>${inline(l.title)}</strong><span>${l.topic}</span></span></summary>
    <div class="lday-body"><p>${inline(l.text)}</p>${source(l.ref)}<div class="small-step"><h3>${icon('path')}Try this today</h3><p>${inline(l.step)}</p></div><p><button type="button" class="btn btn-quiet" data-read-lesson="${i + 1}" aria-pressed="false">${icon('check')}<span>Mark as read</span></button></p></div></details></li>`;
  return { path: '/ramadan', title: 'Ramadan companion', description: 'Suhur and iftar times where you live, a private fasting record, a Quran plan, thirty short lessons with sources, and guidance on taraweeh, witr and the last ten nights.',
    body: `${pageHead({ title: 'Ramadan companion', lead: 'Times for suhur and iftar, a private record of your fasts, and one short lesson for each day.' })}
<div class="wrap">${slot('ramadan')}</div>
<div class="wrap" data-ramadan>
  <section class="ram-now" aria-labelledby="rn-h"><div><p data-rn-label>Ramadan</p><h2 id="rn-h" data-rn-title>The month of fasting</h2><p data-rn-sub></p></div>
    <div class="ram-times" data-ram-times hidden><div><p>Suhur ends</p><strong data-suhur></strong><span>Fajr</span></div><div><p>Iftar</p><strong data-iftar></strong><span>Maghrib</span></div><p class="ram-count" data-ram-count role="timer" aria-live="off"></p></div>
    <p class="ram-place" data-ram-place hidden></p>
    <p class="btn-row" data-ram-set hidden><a class="btn btn-gold" href="/prayer">${icon('pin')}Set your location for exact times</a></p></section>
  <div class="ram-grid">
    <section class="card" aria-labelledby="rf-h"><h2 id="rf-h">My fasts</h2><p class="help">Choose a day to record it. No reason is ever asked.</p><ol class="ram-days" data-ram-days></ol>
      <p class="cal-key"><span class="key-fast is-solid"></span>Fasted<span class="key-missed"></span>Not fasted<span class="key-note"></span>Has a note</p><p class="help">The month can have 29 or 30 days, depending on the moon. A thirtieth day can be recorded in the <a href="/calendar">calendar</a>.</p><dl class="figures ram-fig"><div><dt>Fasted</dt><dd data-rf-n></dd></div><div><dt>To make up</dt><dd data-rf-up></dd></div></dl></section>
    <div class="ram-side"><section class="card" aria-labelledby="rq-h"><h2 id="rq-h">Quran this Ramadan</h2><p data-rq-text>One juz a day finishes the Quran in thirty days, about four pages after each prayer.</p><p><a class="btn btn-primary" href="/plan" data-rq-go>${icon('target')}<span>Make a Ramadan plan</span></a></p></section>
      <section class="card" aria-labelledby="rd-h"><h2 id="rd-h">Dates and reminders</h2>${hijriShift}
        <div class="field-line"><label for="r-suhur">Wake me before Fajr</label><select id="r-suhur" data-r-suhur><option value="30">30 minutes</option><option value="45" selected>45 minutes</option><option value="60">1 hour</option><option value="90">1½ hours</option></select></div>
        <div class="field-line"><label for="r-iftar">Remind me of iftar</label><select id="r-iftar" data-r-iftar><option value="0">at sunset</option><option value="10" selected>10 minutes before</option><option value="30">30 minutes before</option></select></div>
        <p><button type="button" class="btn btn-quiet" data-ram-ics>${icon('bell')}Add Ramadan to my calendar</button></p><p class="form-msg" data-ram-msg role="status"></p></section></div>
  </div>
  <details class="fold" data-ram-table-fold><summary>${icon('calendar')}Timetable for the whole month</summary><div><p data-ram-method></p><div class="table-scroll" tabindex="0" role="region" aria-label="Ramadan timetable"><table data-ram-table></table></div><p class="help">Eating is allowed until Fajr begins. ${cite('q:2:187')} Some timetables show an earlier time called imsak, as a precaution. Follow your mosque where its times differ.</p></div></details>
<!--en-->  <section class="section-tight" aria-labelledby="rl-h"><h2 id="rl-h" class="section-title">A lesson for each day</h2><p class="section-lead" data-lesson-lead>Thirty short lessons on fasting, the Quran, character and the life of the Prophet ﷺ. You can read them at any time of year.</p>${review([{}])}<ol class="learn-days">${lessons.map(lesson).join('')}</ol></section>
  <section class="section-tight ram-night" id="night-prayer" aria-labelledby="np-h"><h2 id="np-h" class="section-title">The nights of Ramadan</h2><div class="prose">${review(night)}${night.map((a) => section(a, { level: 3 })).join('')}</div></section><!--/en-->
  <section class="ramadan" id="prepare" aria-labelledby="ram-h"><h2 id="ram-h">Being ready</h2><div class="ram-cols">${ramadanNotes.map((n) => `<div><h3>${n.title}</h3><ul>${n.items.map((i) => `<li>${inline(i)}</li>`).join('')}</ul></div>`).join('')}</div><p><a class="text-link" href="/fiqh#fasting">What breaks the fast?${icon('right')}</a> <a class="text-link" href="/duas">Duas and adhkar${icon('right')}</a></p></section>
  <section class="section-tight" id="beyond" aria-labelledby="rb-h"><h2 id="rb-h" class="section-title">Fasting beyond Ramadan</h2><ul class="vol-list">${voluntary.map((v) => `<li data-vol="${v.id}"><div><h3>${esc(v.title)}</h3><p>${inline(v.text)} ${v.refs.map(cite).join(' ')}</p></div><p class="vol-next" data-vol-next></p></li>`).join('')}</ul>
    <p class="review-note">${icon('info')}<span>Dates follow the Umm al-Qura calendar and can differ by a day or two from a local moon sighting. If you are ill, pregnant or take medication, speak to your doctor before fasting.</span></p></section>
</div>`, scripts: ['ramadan'] };
}
