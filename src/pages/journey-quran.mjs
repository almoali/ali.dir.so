// A.D.S Quran Journey: the completion plan, reading by page, and memorisation.
import { icon, esc } from '../html.mjs';
import { pageHead } from '../layout.mjs';
import { quran } from '../content/resolve.mjs';
import { star } from '../pattern.mjs';
import { pages, juz } from './quran.mjs';

export const juzPages = juz.map((j) => { let p = 0; while (p + 1 < pages.length && (pages[p + 1][0] < j.s || (pages[p + 1][0] === j.s && pages[p + 1][1] <= j.a))) p++; return p + 1; });
const DAYS = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']];
export const dayPicker = (name) => `<div class="day-pick">${DAYS.map(([v, l]) => `<label><input type="checkbox" name="${name}" value="${v}" checked><span>${l}</span></label>`).join('')}</div>`;

export function planPage() {
  return { path: '/plan', title: 'Quran completion plan', description: 'Plan to finish the Quran in 30, 60 or 90 days, in Ramadan, or by your own date. Daily pages, juz progress, and a schedule that adjusts itself when you miss a day.',
    body: `${pageHead({ title: 'Your Quran plan', lead: 'Choose when you would like to finish. If you miss a day, the rest is shared out again, so you never have to start over.' })}
<div class="wrap" data-plan>
  <section data-plan-now hidden aria-labelledby="pn-h">
    <div class="plan-now"><div class="plan-main"><p data-pn-label>Today</p><h2 id="pn-h" data-pn-title></h2><p data-pn-sub></p>
        <p class="btn-row"><a class="btn btn-gold" data-pn-read href="/mushaf">${icon('book')}<span>Read now</span></a><button type="button" class="btn btn-onDark" data-pn-done>${icon('check')}<span>Mark today as read</span></button></p></div>
      <form class="plan-upto" data-pn-form><label for="upto">I have read up to page</label><div><input id="upto" type="number" inputmode="numeric" min="0" max="604" required><button class="btn btn-onDark" type="submit">Save</button></div></form></div>
    <dl class="figures"><div><dt>Pages read</dt><dd data-f-read></dd></div><div><dt>Pages left</dt><dd data-f-left></dd></div><div><dt>Juz finished</dt><dd data-f-juz></dd></div><div><dt>Expected finish</dt><dd data-f-end></dd></div></dl>
    <div class="notice" data-plan-over hidden><p data-over-text></p><p class="btn-row"><button type="button" class="btn btn-primary" data-move-end>Choose a new date for me</button></p></div>
    <h3 class="juz-h">The thirty parts</h3>
    <ol class="juz-stars" data-juz-stars>${juz.map((j, i) => `<li><a href="/mushaf?p=${juzPages[i]}"><svg viewBox="-13 -13 26 26" aria-hidden="true"><path d="${star(12)}"/></svg><b>${j.n}</b><span class="sr" data-juz-state></span></a></li>`).join('')}</ol>
    <p class="btn-row plan-tools"><button type="button" class="btn btn-quiet" data-plan-edit>${icon('settings')}Change the plan</button><button type="button" class="btn btn-quiet" data-plan-ics>${icon('bell')}Add reminders to my calendar</button><button type="button" class="btn btn-danger" data-plan-stop>${icon('trash')}Remove the plan</button></p>
  </section>
  <form class="plan-form card" data-plan-form novalidate><h2 data-form-title>Make a plan</h2>
    <fieldset><legend>When would you like to finish?</legend><div class="choice-row">${[['30', '30 days'], ['60', '60 days'], ['90', '90 days'], ['ramadan', 'During Ramadan'], ['custom', 'My own date']].map(([v, l], i) => `<label class="choice"><input type="radio" name="length" value="${v}"${i ? '' : ' checked'}><span>${l}</span></label>`).join('')}</div></fieldset>
    <div class="form-grid"><div class="field"><label for="p-start">Start</label><input id="p-start" type="date" required></div><div class="field"><label for="p-end">Finish</label><input id="p-end" type="date" required></div><div class="field"><label for="p-from">Start from page</label><input id="p-from" type="number" inputmode="numeric" min="1" max="604" value="1" required><p class="help">Use another page if you are already part of the way through.</p></div></div>
    <fieldset><legend>Days you will read</legend>${dayPicker('rd')}</fieldset>
    <p class="plan-preview" data-preview role="status"></p>
    <p class="btn-row"><button class="btn btn-primary" type="submit" data-form-go>Start this plan</button><button type="button" class="btn btn-quiet" data-form-cancel hidden>Cancel</button></p><p class="form-msg" data-form-msg role="alert"></p></form>
  <section class="section-tight" data-plan-history hidden aria-labelledby="ph-h"><h2 id="ph-h" class="section-title">Completed before</h2><ul class="plain-rows" data-history></ul></section>
  <p class="data-credit">Pages follow the 604-page Madani Mushaf, using page data from the <a href="https://tanzil.net" rel="noopener external">Tanzil Project</a>. Your plan is saved on this device.</p>
</div>`, scripts: ['plan'] };
}

export function mushafPage() {
  return { path: '/mushaf', title: 'Read the Quran by page', description: 'Read the Quran page by page, following the 604 pages of the Madani Mushaf, with or without translation. Works offline.',
    body: `<div class="wrap narrow mushaf" data-mushaf>
  <h1 class="mushaf-title"><span data-m-surah>The Quran by page</span></h1>
  <div class="mushaf-bar"><label>Page <input type="number" min="1" max="604" inputmode="numeric" data-m-page></label><label>Juz <select data-m-juz aria-label="Go to a juz">${juz.map((j, i) => `<option value="${juzPages[i]}">${j.n}</option>`).join('')}</select></label><button type="button" class="chip" data-m-tr aria-pressed="false">Translation</button></div>
  <p class="mushaf-plan" data-m-plan hidden></p>
  <article class="mushaf-page" data-m-body aria-live="off"><p class="empty">Opening the page.</p></article>
  <nav class="mushaf-nav" aria-label="Pages"><button type="button" class="btn btn-quiet" data-m-prev>${icon('left')}<span>Previous page</span></button><button type="button" class="btn btn-primary" data-m-read>${icon('check')}<span>I have read this page</span></button><button type="button" class="btn btn-quiet" data-m-next><span>Next page</span>${icon('right')}</button></nav>
  <details class="fold"><summary>${icon('download')}Keep the whole Quran on this device</summary><div><p>Save all 604 pages, in Arabic and English, so you can read them without a connection. It takes about 3 MB.</p><p class="btn-row"><button type="button" class="btn btn-primary" data-m-save>${icon('download')}Save for offline reading</button></p><p class="form-msg" data-m-msg role="status"></p></div></details>
  <p class="data-credit">Page breaks follow the Madani Mushaf. Line breaks depend on your screen, so they differ from a printed copy. Arabic: <a href="https://tanzil.net" rel="noopener external">Tanzil Project</a>. English: Saheeh International.</p>
</div>`, scripts: ['mushaf'], preload: ['/assets/fonts/amiri-quran.woff2'] };
}

export function memorisePage() {
  return { path: '/memorise', title: 'Memorise the Quran', description: 'Keep track of the verses you have memorised, practise with hidden words, and see what is ready to revise today. Private to your device.',
    body: `${pageHead({ title: 'Memorise and revise', lead: 'Keep a record of what you know by heart, and see each day what is ready to be revised.' })}
<div class="wrap" data-hifz>
  <div class="hifz-grid">
    <section class="card" aria-labelledby="hz-due"><h2 id="hz-due">Revise today</h2><p class="help" data-hz-due-sub></p><ul class="hifz-list" data-hz-due></ul>
      <h2 class="hz-know">What I know</h2><div data-hz-surahs></div></section>
    <div class="hifz-side">
      <form class="card" data-hz-add novalidate><h2>Add what you memorised</h2><div class="field"><label for="hz-s">Surah</label><select id="hz-s">${quran.surahs.map((s) => `<option value="${s.n}" data-v="${s.verses}">${s.n}. ${esc(s.name)}</option>`).join('')}</select></div>
        <div class="form-grid two"><div class="field"><label for="hz-a">From verse</label><input id="hz-a" type="number" inputmode="numeric" min="1" value="1" required></div><div class="field"><label for="hz-b">To verse</label><input id="hz-b" type="number" inputmode="numeric" min="1" value="7" required></div></div>
        <p><button class="btn btn-primary" type="submit">${icon('plus')}Add</button></p><p class="form-msg" data-hz-msg role="status"></p></form>
      <section class="card" aria-labelledby="hz-aim"><h2 id="hz-aim">My aim</h2><p data-hz-aim></p><div class="field-line"><label for="hz-target">New verses a day</label><input id="hz-target" type="number" inputmode="numeric" min="0" max="100" value="3"></div>
        <div class="field-line"><label for="hz-time">Remind me at</label><input id="hz-time" type="time" value="06:30"></div><p><button type="button" class="btn btn-quiet" data-hz-ics>${icon('bell')}Add a daily reminder to my calendar</button></p></section>
    </div>
  </div>
  <dialog class="sheet practise" data-practise aria-labelledby="pr-h"><div class="sheet-top"><h2 id="pr-h" data-pr-title></h2><button type="button" class="icon-btn" data-pr-close aria-label="Close">${icon('close')}</button></div>
    <div class="segmented" role="group" aria-label="How much to show"><button type="button" data-pr-mode="show" aria-pressed="false">Show</button><button type="button" data-pr-mode="first" aria-pressed="true">First word</button><button type="button" data-pr-mode="hide" aria-pressed="false">Hide</button></div>
    <p class="help">Tap a verse to see it.</p><ol class="practise-text" data-pr-text></ol>
    <div class="rec" data-rec><button type="button" class="btn btn-quiet" data-rec-go>${icon('play')}<span>Record myself</span></button><audio controls data-rec-play hidden></audio><p class="help" data-rec-msg role="status">Your recording stays in this tab and is gone when you close it. It is never uploaded or checked by a computer: listen back, or recite to a teacher.</p></div>
    <div class="field"><label for="pr-note">My note</label><textarea id="pr-note" rows="2" maxlength="300"></textarea></div>
    <p class="btn-row"><button type="button" class="btn btn-primary" data-pr-good>I knew it well</button><button type="button" class="btn btn-quiet" data-pr-again>I need more practice</button></p><details class="fold"><summary>${icon('clock')}Revision history</summary><ul class="plain-rows" data-pr-log></ul></details></dialog>
  <p class="review-note">${icon('info')}<span>Passages you know well come back after 3 days, then 7, 14, 30, 60 and 120. This is a simple schedule of our own. If you have a teacher, follow theirs.</span></p>
</div>`, scripts: ['memorise'], preload: ['/assets/fonts/amiri-quran.woff2'] };
}
