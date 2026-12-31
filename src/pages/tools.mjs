// The small daily tools: counting, the 99 Names, similar verses, and private help around the prayer. Each works without
// an account. A part inside [data-gate] can be switched off by the administration; the text in [data-off] then takes its place.
import { icon, esc, cite, inline } from '../html.mjs';
import { pageHead } from '../layout.mjs';
import * as R from '../content/resolve.mjs';
import { duas } from '../content/duas.mjs';
import { names } from '../content/names.mjs';
import { duaItem } from './library.mjs';

const unread = `<p class="review-note">${icon('info')}<span>Not yet reviewed by a qualified scholar.</span></p>`;

const PRAYERS = [['fajr', 'Fajr'], ['dhuhr', 'Dhuhr'], ['asr', 'Asr'], ['maghrib', 'Maghrib'], ['isha', 'Isha']];
const js = '<noscript><p class="empty">This page needs JavaScript.</p></noscript>';
const gated = (key, body) => `<p class="empty" data-off="${key}" hidden>This is switched off at the moment. What you saved is still on your device.</p>\n<div data-gate="${key}">${body}</div>`;
const chips = (name, list, type = 'radio') => list.map(([v, l, on]) => `<label class="choice"><input type="${type}" name="${name}" value="${v}"${on ? ' checked' : ''}><span>${l}</span></label>`).join('');
const isPrivate = (text) => `<p class="tool-private">${icon('lock')}<span>${text}</span></p>`;

// ── All tools on one page
/** A small set of the tools for the home page. */
const HOME_TOOLS = ['/between-prayers', '/tasbih', '/names', '/similar-verses', '/listen', '/evening'];
const TOOLS = [
  ['Around the prayer', [['/prayer', 'mosque', 'Prayer times and qibla', 'What is left of this prayer’s time, and when the next one begins'], ['/tasbih', 'refresh', 'Tasbih', 'A counter, and the adhkar after prayer'], ['/focus', 'bell', 'Focus for prayer', 'Put the screen away for a few minutes', 'focus'], ['/missed-prayers', 'calendar', 'Missed prayers', 'A calm plan to make them up', 'missed_prayers']]],
  ['With the Quran', [['/listen', 'play', 'Listen', 'Recitation for the road, with large buttons', 'listen'], ['/similar-verses', 'copy', 'Similar verses', 'Five questions for those who memorise', 'similar_verses'], ['/plan', 'target', 'My Quran plan', 'Finish in 30, 60, 90 days or your own time'], ['/memorise', 'book', 'Memorisation', 'What you know, and when to revise it']]],
  ['A quiet moment', [['/between-prayers', 'heart', 'Between prayers', 'Four short cards, then it is finished', 'between_prayers'], ['/evening', 'moon', 'Evening check', 'Three questions before sleep', 'evening_check'], ['/names', 'star', 'The 99 Names', 'With meanings and the verses they are in'], ['/duas', 'hand', 'Duas and adhkar', 'With Arabic, meaning and source']]],
];
const toolList = (list) => `<ul class="tool-list">${list.map(([u, i, t, d, key]) => `<li${key ? ` data-feature="${key}"` : ''}><a class="tool-card" href="${u}">${icon(i)}<span><strong>${t}</strong><span>${d}</span></span></a></li>`).join('')}</ul>`;
export const homeTools = () => { const all = TOOLS.flatMap(([, list]) => list); return toolList(HOME_TOOLS.map((u) => all.find(([x]) => x === u))); };
export function dailyPage() {
  return { path: '/daily', title: 'Daily tools', description: 'Small tools for the day: prayer times, tasbih, the 99 Names, similar verses, listening, focus for prayer and an evening check.',
    body: `${pageHead({ title: 'Daily tools', lead: 'Small things for the time between two prayers. They work without an account, and nobody is compared with anybody.' })}
<div class="wrap">${TOOLS.map(([h, list]) => `<section><h2 class="section-title">${h}</h2>${toolList(list)}</section>`).join('')}</div>` };
}

// ── Tasbih
/** Our own reading aid; the Arabic is what counts. */
export const PHRASES = [['subhan', 'سُبْحَانَ اللهِ', 'Subhan Allah', 'Glory be to Allah', 33], ['hamd', 'الْحَمْدُ لِلهِ', 'Alhamdulillah', 'Praise be to Allah', 33], ['akbar', 'اللهُ أَكْبَرُ', 'Allahu akbar', 'Allah is the greatest', 33], ['tahlil', 'لَا إِلَهَ إِلَّا اللهُ', 'La ilaha illa Allah', 'There is no god but Allah', 0], ['istighfar', 'أَسْتَغْفِرُ اللهَ', 'Astaghfirullah', 'I ask Allah for forgiveness', 0], ['bihamdih', 'سُبْحَانَ اللهِ وَبِحَمْدِهِ', 'Subhan Allahi wa bihamdih', 'Glory be to Allah, and praise be to Him', 100], ['hawqala', 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ', 'La hawla wa la quwwata illa billah', 'There is no power and no strength except with Allah', 0]];
export function tasbihPage() {
  const after = ['after-salah-salam', 'la-mani', 'tasbih', 'ayat-al-kursi', 'ainni'].map((id) => duas.find((d) => d.id === id));
  return { path: '/tasbih', title: 'Tasbih and adhkar after prayer', description: 'A simple tasbih counter that works without an account or a connection, and the adhkar after prayer with their sources.',
    body: `${pageHead({ title: 'Tasbih', lead: 'Tap anywhere on the large button to count. It works without an account and without a connection.' })}
<div class="wrap narrow" data-tasbih>${js}
  <section class="card bead-card" aria-label="Counter">
    <div class="choices bead-words"><div class="choice-row" role="radiogroup" aria-label="Words">${chips('phrase', [...PHRASES.map(([id, , t], i) => [id, t, !i]), ['own', 'My own words']])}</div></div>
    <div class="field" data-own hidden><label for="own-words">My own words</label><input id="own-words" maxlength="80" autocomplete="off" dir="auto"></div>
    <button type="button" class="bead" data-bead><span class="bead-ar" lang="ar" dir="rtl" data-bead-ar></span><b data-bead-n>0</b><span data-bead-of></span><span class="sr">Tap to count</span></button>
    <p class="bead-means" data-bead-means></p><p class="sr" role="status" data-bead-say></p>
    <div class="btn-row bead-row"><button type="button" class="btn btn-quiet" data-back>${icon('minus')}One back</button><button type="button" class="btn btn-quiet" data-zero>${icon('refresh')}Start again</button></div>
    <details class="fold"><summary>${icon('settings')}Settings</summary><div><div class="field"><label for="bead-target">Stop at</label><select id="bead-target" data-target><option value="0">No number</option><option value="33">33</option><option value="34">34</option><option value="100">100</option><option value="own">My own number</option></select></div><div class="field" data-target-own hidden><label for="bead-own">My own number</label><input id="bead-own" type="number" min="1" max="10000" inputmode="numeric"></div>
      <label class="check"><input type="checkbox" data-buzz><span>Vibrate at the end of a round, where the phone allows it</span></label><label class="check"><input type="checkbox" data-keep><span>Keep my daily totals, for me only</span></label><div data-totals></div></div></details></section>
  <section class="after-prayer" aria-labelledby="after-h"><h2 id="after-h">After the prayer</h2><p class="section-lead">Each with the hadith it comes from. The order here is ours; the hadiths do not set one.</p>${after.map(duaItem).join('')}
  <p class="data-credit">There are other authentic wordings and numbers. Some hadiths have 34 for “Allahu akbar”. ${cite('h:6259')} <a href="/duas">All duas and adhkar</a></p>${unread}</section>
</div><script type="application/json" data-phrases>${JSON.stringify(PHRASES.map(([id, ar, , en, n]) => ({ id, ar, en, n })))}</script>`, scripts: ['tasbih', 'duas'], preload: ['/assets/fonts/amiri-arabic.woff2'] };
}

// ── The 99 Names
const plainText = names.map((n) => n.ref).filter(Boolean).length;
export function namesPage() {
  const card = (n, i) => `<li class="name-card" id="name-${i + 1}" data-name="${i + 1}"><p class="name-top"><span class="name-n">${i + 1}</span>${n.ref ? `<a class="cite" href="${R.quranUrl(n.ref)}">Quran ${n.ref}</a>` : ''}</p><h3 class="name-ar" lang="ar" dir="rtl">${n.ar}</h3><!--en--><p class="name-tr">${esc(n.name)}</p><!--/en--><p class="name-en">${esc(n.en)}</p>${n.kind === 'name' ? '' : `<p class="name-note">${n.kind === 'meaning' ? 'The verse says this in other words' : 'In the list only'}</p>`}<button type="button" class="name-know" data-know="${i + 1}" aria-pressed="false" aria-label="I know this one: ${i + 1}">${icon('check')}<span>I know this one</span></button></li>`;
  return { path: '/names', title: 'The 99 Names of Allah', description: 'The beautiful names of Allah in Arabic with their meanings and the verses they are found in, and an honest note about the list.',
    body: `${pageHead({ title: 'The 99 Names', lead: '“And to Allah belong the best names, so invoke Him by them.”', extra: `<p class="head-cites">${cite('q:7:180')}</p>` })}
<div class="wrap" data-names>
  <aside class="differ names-note"><h2>${icon('info')}About this list</h2><p>${inline('The Prophet ﷺ said that Allah has ninety-nine names, and that whoever memorises them will enter Paradise. [[h:10416]] [[h:64673]] Those two hadiths do not list the names. The list that most people know comes with a weaker narration in [Jami’ at-Tirmidhi 3507](https://sunnah.com/tirmidhi:3507), and hadith scholars have said that the list itself was [added by a narrator](https://sunnah.com/bulugh:1382) and is not the words of the Prophet ﷺ. Scholars have made other lists from the Quran and Sunnah.')}</p><p>${inline(`So each name here shows where its word is in the Quran. ${plainText} of the 99 have a verse, and we say so when the verse uses a verb or another word instead of the name itself.`)}</p><p class="review-note">${icon('info')}<span>The short meanings are ours. They have not been reviewed by a qualified scholar yet.</span></p></aside>
  <div class="names-bar"><label class="sr" for="name-find">Search the names</label><span class="field-search">${icon('search')}<input id="name-find" type="search" placeholder="Search a name or a meaning" autocomplete="off"></span><div class="segmented" role="group" aria-label="Which names to show"><button type="button" data-show="all" aria-pressed="true">All</button><button type="button" data-show="new" aria-pressed="false">Still learning</button><button type="button" data-show="known" aria-pressed="false">I know these</button></div><label class="check"><input type="checkbox" data-hide><span>Hide the meanings, to test myself</span></label></div>
  <p class="help" data-names-count role="status"></p><ol class="name-grid" data-name-list>${names.map(card).join('')}</ol><p class="empty" data-names-none hidden>No name matches that.</p></div>`, scripts: ['names'], preload: ['/assets/fonts/amiri-arabic.woff2'] };
}

// ── Similar verses
export function similarPage() {
  return { path: '/similar-verses', title: 'Similar verses', description: 'A daily minute for those who memorise the Quran: five questions on verses that are easy to confuse, with both verses shown side by side.',
    body: `${pageHead({ title: 'Similar verses', lead: 'About a minute a day for those who memorise. Two verses begin alike. Which ending belongs to this surah?' })}
<div class="wrap narrow">${js}${gated('similar_verses', `<div data-alike><section class="card alike-run" data-run aria-live="polite"><p class="empty">Loading…</p></section>
  <section class="alike-saved" aria-labelledby="as-h"><h2 id="as-h">Pairs to look at again</h2><p class="help" data-saved-none>Pairs you keep, and pairs you got wrong last time, wait here.</p><ul class="alike-list" data-saved></ul></section>
  <details class="fold"><summary>${icon('info')}About these pairs</summary><div><p data-about></p><p>The pairs were found by a program that compares the exact text of the Quran, letter by letter. It shows where two verses part, and does not explain why. For that, ask your teacher or read a tafsir.</p><p>This helps you to revise. It says nothing about your worth as a Muslim.</p></div></details>
  <p class="data-credit" data-more></p>${unread}</div>`)}</div>`, scripts: ['similar'], preload: ['/assets/fonts/amiri-quran.woff2'] };
}

// ── Between prayers
export function betweenPage() {
  return { path: '/between-prayers', title: 'Between prayers', description: 'Four short cards for a quiet moment: a hadith, a verse, words of remembrance and one of the names of Allah, each with its source.',
    body: `${pageHead({ title: 'Between prayers', lead: 'Four short cards, about a minute each. Then it is finished until after the next prayer.' })}
<div class="wrap narrow">${js}${gated('between_prayers', `<div data-between><section class="moment-box" aria-label="Cards" aria-roledescription="carousel"><div class="moments" data-moments tabindex="0" role="group" aria-label="Cards"></div><div class="moment-nav"><button type="button" class="icon-btn" data-prev aria-label="Previous card">${icon('left')}</button><p data-where role="status"></p><button type="button" class="icon-btn" data-next aria-label="Next card">${icon('right')}</button></div></section>
  <details class="fold" data-moment-settings><summary>${icon('settings')}What to show</summary><div>${[['hadith', 'Hadith'], ['verse', 'A verse, and where to read its tafsir'], ['dhikr', 'Words of remembrance'], ['name', 'One of the 99 Names']].map(([k, l]) => `<fieldset class="choices"><legend>${l}</legend><div class="choice-row">${chips(`k-${k}`, [['all', 'Every time', true], ['less', 'Less often'], ['off', 'Never']])}</div></fieldset>`).join('')}<p class="help">There are no streaks and no endless scrolling here. The next cards depend only on the date and the time of day, never on what you do.</p></div></details>
  ${unread}</div>`)}</div>`, scripts: ['between'], preload: ['/assets/fonts/amiri-arabic.woff2', '/assets/fonts/amiri-quran.woff2'] };
}

// ── Evening check
export function eveningPage() {
  return { path: '/evening', title: 'Evening check', noindex: true, description: 'Three private questions before sleep, in about half a minute. Skip any night, change or delete any answer.',
    body: `${pageHead({ title: 'Evening check', lead: 'Three questions, about half a minute. You can skip any of them, and any night.' })}
<div class="wrap narrow">${js}${gated('evening_check', `<div data-evening>${isPrivate('Your answers stay on this device. They go to your account only if you choose that in your account settings.')}
  <form class="card night" data-night novalidate><h2 data-night-title>Tonight</h2>
    <fieldset class="choices"><legend>Did I pray my prayers today?</legend><div class="choice-row">${chips('prayed', [['yes', 'Yes'], ['some', 'Some of them'], ['unsure', 'I am not sure'], ['', 'Rather not say', true]])}</div></fieldset>
    <fieldset class="choices"><legend>Did I read any Quran today?</legend><div class="choice-row">${chips('quran', [['yes', 'Yes'], ['no', 'Not today'], ['', 'Rather not say', true]])}</div><p class="help" data-quran-hint></p></fieldset>
    <div class="field"><label for="thanks">What is one thing I am grateful to Allah for today? <span>(optional)</span></label><textarea id="thanks" rows="3" maxlength="500"></textarea></div>
    <div class="btn-row"><button class="btn btn-primary">Keep</button><button type="button" class="btn btn-quiet" data-skip>Not tonight</button></div><p class="form-msg" data-night-msg role="status"></p></form>
  <section class="night-next" data-night-next hidden aria-labelledby="nn-h"><h2 id="nn-h">Before sleep</h2><p data-fajr></p><p class="btn-row"><a class="btn btn-quiet" href="/duas#g-sleep">${icon('moon')}Duas before sleep</a><a class="btn btn-quiet" href="/missed-prayers" data-feature="missed_prayers">${icon('calendar')}Missed prayers</a></p></section>
  <details class="fold" data-night-settings><summary>${icon('settings')}Reminder and a dimmer page</summary><div><div class="field"><label for="night-at">A time that suits you</label><input id="night-at" type="time" value="22:00"></div><p class="btn-row"><button type="button" class="btn btn-quiet" data-night-ics>${icon('calendar')}Add a daily reminder to my calendar</button></p><p class="help">The reminder comes from your own calendar, so “do not disturb” on your phone applies to it. Delete it there when you no longer want it. No reminder can promise that you will wake for Fajr.</p><label class="check"><input type="checkbox" data-dim><span>Dim this page in the evening</span></label></div></details>
  <section aria-labelledby="nl-h"><h2 id="nl-h">Earlier evenings</h2><p class="help" data-nights-none>Nothing kept yet.</p><ul class="night-list" data-nights></ul><p class="btn-row"><button type="button" class="btn btn-danger" data-nights-clear hidden>${icon('trash')}Delete all of them</button></p></section></div>`)}</div>`, scripts: ['evening'] };
}

// ── Missed prayers
export function missedPage() {
  return { path: '/missed-prayers', title: 'Missed prayers', noindex: true, description: 'A private, calm plan to make up missed prayers at your own pace, from your own estimate.',
    body: `${pageHead({ title: 'Missed prayers', lead: 'Write down your own estimate, choose a pace you can keep, and take it a prayer at a time.' })}
<div class="wrap narrow">${js}${gated('missed_prayers', `<div data-missed>${isPrivate('This stays on your device. It goes to your account only if you choose that in your account settings, and never to a family group.')}
  <section class="card plan-now" data-now hidden aria-labelledby="mn-h"><h2 id="mn-h">Made up today</h2><div class="made-row" data-made></div><p class="made-say" role="status" data-made-say></p><p class="help" data-end></p><p class="btn-row"><button type="button" class="btn btn-quiet" data-pause></button></p></section>
  <form class="card owed" data-owed novalidate><h2>My estimate</h2><p>Nobody can work this out for you. If you are not sure, write the lowest and the highest number you think it could be.</p>
    <div class="owed-grid" role="group" aria-label="My estimate"><span></span><span class="owed-head" aria-hidden="true">At least</span><span class="owed-head" aria-hidden="true">At most</span>${PRAYERS.map(([k, n]) => `<span class="owed-name">${n}</span><input type="number" min="0" max="99999" inputmode="numeric" data-min="${k}" aria-label="${n}, at least"><input type="number" min="0" max="99999" inputmode="numeric" data-max="${k}" aria-label="${n}, at most">`).join('')}</div>
    <details class="fold"><summary>${icon('calendar')}Fill it in from a length of time</summary><div><p>If you missed all five for a time, enter the shortest and the longest it could have been. A year is counted as 354 days, as in the Hijri calendar, and a month as 30.</p><div class="span-grid">${[['a', 'At least'], ['b', 'At most']].map(([x, l]) => `<fieldset><legend>${l}</legend>${[['years', 'Years', 90], ['months', 'Months', 11], ['days', 'Days', 30]].map(([k, n, m]) => `<div class="field"><label for="${x}-${k}">${n}</label><input id="${x}-${k}" type="number" min="0" max="${m}" inputmode="numeric" data-span="${x}-${k}"></div>`).join('')}</fieldset>`).join('')}</div><button type="button" class="btn btn-quiet" data-fill>Fill in all five</button></div></details>
    <h3>My pace</h3><div class="field"><label for="pace-mode">How I want to do it</label><select id="pace-mode" data-mode><option value="each">With each prayer, more of the same prayer</option><option value="any">A number a day, whichever I like</option></select></div><div class="field"><label for="pace-n" data-n-label>How many with each prayer</label><input id="pace-n" type="number" min="1" max="50" value="1" inputmode="numeric" data-n></div>
    <fieldset class="choices"><legend>On these days</legend><div class="choice-row">${chips('md', [['1', 'Monday', true], ['2', 'Tuesday', true], ['3', 'Wednesday', true], ['4', 'Thursday', true], ['5', 'Friday', true], ['6', 'Saturday', true], ['0', 'Sunday', true]], 'checkbox')}</div></fieldset>
    <div class="btn-row"><button class="btn btn-primary">Save my plan</button></div><p class="form-msg" data-owed-msg role="status"></p></form>
  <aside class="differ"><h2>${icon('scales')}Before you begin</h2><p>${inline('The Prophet ﷺ said that whoever forgets a prayer should pray it when they remember. [[h:65088]] Most scholars say that prayers left out on purpose are made up too. Some say that they cannot be made up, and that such a person repents and prays many voluntary prayers instead.')}</p><p>Scholars also differ on the order of made-up prayers and on how quickly they must be done. This page only helps you to count. It cannot know how many prayers you owe, and it does not say that a plan settles the duty. For your own case, ask a scholar you trust.</p><p>Women do not make up the prayers of their menstruation, so leave those days out of your estimate. ${cite('h:3449')}</p>${unread}</aside>
  <section data-log-box hidden aria-labelledby="ml-h"><h2 id="ml-h">What I have made up</h2><ul class="made-log" data-made-log></ul><p class="btn-row"><button type="button" class="btn btn-quiet" data-restart>${icon('refresh')}Start the count again</button><button type="button" class="btn btn-danger" data-erase>${icon('trash')}Delete everything here</button></p></section></div>`)}</div>`, scripts: ['missed'] };
}

// ── Focus
export function focusPage() {
  return { path: '/focus', title: 'Focus for prayer', noindex: true, description: 'Put the screen away for a few minutes around the prayer. You can stop at any moment, and nothing is locked.',
    body: `${pageHead({ title: 'Focus for prayer', lead: 'A quiet screen for the minutes around your prayer. You can stop it at any moment.' })}
<div class="wrap narrow">${js}${gated('focus', `<div data-focus><section class="card" data-focus-set aria-labelledby="fs-h"><h2 id="fs-h" data-focus-title>Ready when you are</h2><p data-focus-now></p>
    <fieldset class="choices"><legend>For how long</legend><div class="choice-row">${chips('minutes', [['5', '5 minutes'], ['10', '10 minutes', true], ['15', '15 minutes'], ['20', '20 minutes'], ['30', '30 minutes']])}</div></fieldset>
    <label class="check"><input type="checkbox" data-ask checked><span>Ask me afterwards, if I want to answer</span></label><label class="check"><input type="checkbox" data-plain><span>No warning colours when a prayer time is ending</span></label>
    <p class="btn-row"><button type="button" class="btn btn-gold" data-start>Begin</button></p><p class="help">This page cannot close or block other apps, and it does not try to. Calls, alarms, maps and everything else keep working.</p></section>
  <section class="card" data-check hidden aria-labelledby="fc-h"><h2 id="fc-h" tabindex="-1">How did it go?</h2><p>Only if you want to answer. It is for you, and nobody checks it.</p><div class="check-row" data-answers>${[['prayed', 'I have prayed', 'check'], ['soon', 'I will pray shortly', 'clock'], ['later', 'I need to make this up', 'calendar'], ['skip', 'Skip', 'close']].map(([k, l, i]) => `<button type="button" class="btn btn-quiet" data-say="${k}">${icon(i)}${l}</button>`).join('')}</div>
    <form class="inline-form" data-typed><label class="sr" for="typed">Or write it in your own words</label><input id="typed" maxlength="120" placeholder="Or write it in your own words" autocomplete="off"><button class="btn btn-quiet">Send</button></form><p class="help">To speak instead, use the microphone on your keyboard.</p><p class="form-msg" data-check-msg role="status"></p></section>
  <section data-said-box hidden aria-labelledby="sd-h"><h2 id="sd-h">What I said lately</h2><ul class="said-list" data-said></ul></section>
  <details class="fold"><summary>${icon('settings')}Pausing other apps on your own device</summary><div><p>Your phone or computer can do this for you, and there you decide which calls and apps still come through.</p><ul><li><strong>iPhone, iPad and Mac</strong>: Settings, then Focus. Make one for prayer, choose who and what may reach you, and add a schedule.</li><li><strong>Android</strong>: Settings, then Digital Wellbeing, then Focus mode. Choose the apps to pause. The names can differ between phones.</li><li><strong>Windows</strong>: Settings, then System, then Focus.</li></ul><p>Leave out what you may need in an emergency: calls, maps, medical apps and accessibility tools.</p></div></details>
  <dialog class="hush" data-hush aria-labelledby="hush-h"><h2 id="hush-h" data-hush-title></h2><p class="hush-left" data-hush-left role="timer" aria-live="off"></p><p>You can turn your screen off or put the phone away.</p><p class="btn-row"><button type="button" class="btn btn-gold" data-stop>Stop now</button></p></dialog></div>`)}</div>`, scripts: ['focus'] };
}

// ── Listening
export const SETS = [['short', 'The short surahs', Array.from({ length: 22 }, (_, i) => 93 + i)], ['kahf', 'Al-Kahf', [18]], ['yasin', 'Ya-Sin', [36]], ['rahman', 'Ar-Rahman', [55]], ['mulk', 'Al-Mulk', [67]], ['own', 'My own list', []]];
export function listenPage() {
  return { path: '/listen', title: 'Listen', description: 'Quran recitation for a walk or a journey, with large buttons, a list you prepare first and a place that is remembered.',
    body: `${pageHead({ title: 'Listen', lead: 'Choose what to hear, start it, and put the phone away. Your place is remembered to the verse.' })}
<div class="wrap narrow">${js}${gated('listen', `<div data-listen><p class="tool-private">${icon('alert')}<span>Driving? Start before you set off, and leave the phone alone on the road. The buttons in your car or on your headphones work where your phone supports them.</span></p>
  <section class="card listen-now" aria-labelledby="ln-h"><h2 id="ln-h" data-title>Choose something to hear</h2><p data-sub></p><div class="listen-keys"><button type="button" data-prev aria-label="Previous surah">${icon('left')}</button><button type="button" class="is-main" data-play aria-label="Play">${icon('play')}</button><button type="button" data-next aria-label="Next surah">${icon('right')}</button></div><p class="form-msg" data-listen-msg role="status"></p>
    <div class="listen-opts"><label class="check"><input type="checkbox" data-loop><span>Begin again at the end</span></label><div class="field"><label for="sleep">Stop by itself</label><select id="sleep" data-sleep><option value="0">Never</option><option value="15">After 15 minutes</option><option value="30">After 30 minutes</option><option value="60">After an hour</option></select></div></div></section>
  <section aria-labelledby="ls-h"><h2 id="ls-h">What to hear</h2><div class="choice-row" role="radiogroup" aria-label="What to hear">${chips('set', SETS.map(([k, l], i) => [k, l, !i]))}</div>
    <div data-own-list hidden><p>Put the surahs in the order you want to hear them.</p><form class="inline-form" data-add><label class="sr" for="add-surah">Surah</label><select id="add-surah" data-surahs></select><button class="btn btn-quiet">${icon('plus')}Add</button></form></div><ol class="play-list" data-list></ol></section>
  <p class="data-credit">Recitation by Mishary Rashid Alafasy, streamed from <a href="https://islamic.network" rel="noopener external">Islamic Network</a>, the same as in the Quran reader. It needs a connection. We do not offer it as a download, because we have no permission to pass it on. Islamic Network sees your internet address when you play it.</p></div>`)}</div><script type="application/json" data-sets>${JSON.stringify(SETS.map(([id, , list]) => ({ id, list })))}</script>`, scripts: ['listen'] };
}

// ── Progress report
export function progressPage() {
  return { path: '/progress', title: 'Progress report', noindex: true, description: 'Twelve weeks of your own reading, memorising and learning, for A.D.S Plus. Private, without scores.',
    body: `${pageHead({ title: 'Progress report', lead: 'Your own record, seen over twelve weeks. It is private, it has no score, and it compares you with nobody.' })}
<div class="wrap" data-progress aria-live="polite">${js}<p class="empty">Loading…</p></div>`, scripts: ['progress'] };
}
