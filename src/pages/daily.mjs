import { icon, esc, inline, cite, source } from '../html.mjs';
import { pageHead } from '../layout.mjs';
import { days, weeks } from '../content/learn.mjs';
import { events, hijriMonths } from '../content/calendar.mjs';
import { hijriShift } from './ramadan.mjs';
import { star, rosette } from '../pattern.mjs';

const ADJ = [['fajr', 'Fajr'], ['sunrise', 'Sunrise'], ['dhuhr', 'Dhuhr'], ['asr', 'Asr'], ['maghrib', 'Maghrib'], ['isha', 'Isha']];
const DAY = [['quran', 'Quran reading', '20:00'], ['morning', 'Morning adhkar', '07:00'], ['evening', 'Evening adhkar', '17:30']];
export function prayerPage() {
  return { path: '/prayer', title: 'Prayer times and qibla', description: 'Accurate prayer times for your location, a monthly timetable with calendar reminders, a prayer tracker and the qibla direction. Your location stays on your device.',
    body: `${pageHead({ title: 'Prayer times', lead: 'Calculated on your device for wherever you are. Your location is never sent to us.' })}
<div class="wrap" data-prayer>
  <section class="loc-card" data-loc-card aria-labelledby="loc-h"><h2 id="loc-h">Where are you?</h2>
    <div class="loc-row"><button type="button" class="btn btn-primary" data-geo>${icon('pin')}Use my location</button><span>or</span>
      <div class="combo"><label class="sr" for="city">Search for a city</label><input id="city" type="text" placeholder="Search for a city" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="city-list" aria-autocomplete="list"><ul id="city-list" role="listbox" aria-label="Cities" hidden></ul></div></div>
    <p class="form-msg" data-loc-msg role="status"></p></section>
  <div data-times hidden>
    <section class="day-card" aria-labelledby="day-h">
      <div class="day-top"><div><p class="day-place"><button type="button" data-change-loc>${icon('pin')}<span data-place></span></button></p><h2 id="day-h" data-day-title>Today</h2><p data-day-hijri></p></div><div class="countdown"><p data-next-label>Next</p><strong data-next-name></strong><span data-count role="timer" aria-live="off"></span></div></div>
      <div class="time-left" data-left hidden><p><strong data-left-text></strong></p><div class="left-bar" data-left-bar aria-hidden="true"><i></i></div><p class="left-note" data-left-note></p></div>
      <p class="away-note" data-away hidden>${icon('alert')}<span></span> <button type="button" class="text-link" data-away-change>Change my place</button></p>
      <svg class="sun-arc" viewBox="0 0 640 210" role="img" aria-label="The sun's path today with the prayer times marked" data-arc></svg>
      <ol class="times-list" data-times-list></ol>
      <p class="day-foot" data-tracked role="status"></p>
      <p class="day-method"><span data-day-method></span> <button type="button" class="text-link" data-open-settings>Change</button></p>
    </section>
    <p class="btn-row prayer-links"><a class="btn btn-quiet" href="/tasbih">${icon('refresh')}After the prayer</a><a class="btn btn-quiet" href="/focus" data-feature="focus">${icon('bell')}Focus for prayer</a><a class="btn btn-quiet" data-mosques href="https://www.google.com/maps/search/mosque" target="_blank" rel="noopener noreferrer external">${icon('mosque')}Mosques near me<span class="sr"> (opens Google Maps)</span></a></p>
    <details class="fold"><summary>${icon('clock')}When each prayer ends</summary><div><p>The time left follows one hadith: Dhuhr lasts until Asr begins, Asr until the sun turns yellow, Maghrib until the twilight has gone, Isha until the middle of the night, and Fajr until sunrise. ${cite('h:10596')} Whoever catches one rak’ah of Asr before sunset has caught it, so for Asr we count to sunset. ${cite('h:10602')}</p><p>Scholars differ on some of these limits, for example on how long Maghrib and Isha last. The middle of the night is halfway between sunset and Fajr. Your method and your changes in the settings below move these limits too.</p><p class="review-note">${icon('info')}<span>Not yet reviewed by a qualified scholar.</span></p><p>“Mosques near me” opens Google Maps around the place you chose, to about a kilometre. We do not keep a list of mosques, and we have not checked the ones you will see there.</p></div></details>
    <details class="fold" data-settings-fold><summary>${icon('settings')}Calculation settings</summary><div><div class="settings-grid">
      <div class="field"><label for="method">Method</label><select id="method" data-method></select><p class="help">Choose the one your local mosque uses. Fajr and Isha can differ by many minutes.</p></div>
      <div class="field"><label for="madhab">Asr</label><select id="madhab" data-madhab><option value="shafi">Shadow equals length (Shafi’i, Maliki, Hanbali)</option><option value="hanafi">Shadow is twice the length (Hanafi)</option></select></div>
    </div><fieldset class="adjust"><legend>Match your mosque</legend><p class="help">Add or take away minutes if your mosque’s timetable is a little different. Use a minus sign for earlier.</p><div class="adjust-row">${ADJ.map(([k, n]) => `<div class="field"><label for="adj-${k}">${n}</label><input id="adj-${k}" type="number" min="-60" max="60" step="1" value="0" inputmode="numeric" data-adj="${k}"></div>`).join('')}</div><button type="button" class="btn btn-quiet" data-adj-reset hidden>${icon('refresh')}Remove my changes</button></fieldset></div></details>
    <details class="fold" id="reminders" data-remind-fold><summary>${icon('bell')}Reminders</summary><div class="remind app-only">
      <h3>Prayer alerts from this phone</h3><p>The phone gives them, even when the app is closed and without a connection. Silent mode, Focus and battery saving can hold them back.</p>
      <form data-alerts novalidate><label class="check"><input type="checkbox" data-alerts-on><span>Send me alerts on this phone</span></label>
      <div data-alerts-more hidden><ul class="alert-rows">${ADJ.filter(([k]) => k !== 'sunrise').map(([k, n]) => `<li><label class="check"><input type="checkbox" name="on-${k}"><span>${n}</span></label><label class="sr" for="as-${k}">Sound for ${n}</label><select id="as-${k}" name="sound-${k}"><option value="tone">Soft tone</option><option value="phone">The phone’s sound</option><option value="vibrate" data-android>Vibrate only</option><option value="silent">Silent</option></select><label class="sr" for="ab-${k}">Early reminder for ${n}</label><select id="ab-${k}" name="before-${k}"><option value="0">No early reminder</option>${[5, 10, 15, 20, 30, 45].map((m) => `<option value="${m}">Also ${m} minutes before</option>`).join('')}</select><button type="button" class="btn btn-quiet btn-small" data-alerts-try="${k}">Try it<span class="sr"> for ${n}</span></button></li>`).join('')}</ul>
        <label class="check"><input type="checkbox" name="focus"><span>Open the focus page when I tap a prayer alert</span></label>
        <fieldset class="choices"><legend>Every day</legend>${DAY.map(([k, n, at]) => `<div class="remind-row"><label class="check"><input type="checkbox" name="day-${k}"><span>${n}</span></label><label class="sr" for="ad-${k}">Time for ${n}</label><input type="time" id="ad-${k}" name="at-${k}" value="${at}"></div>`).join('')}
          <div class="remind-row"><label class="check"><input type="checkbox" name="day-own"><span class="sr">My own reminder</span></label><label class="sr" for="a-own">Text of my own reminder</label><input type="text" id="a-own" name="own" maxlength="80" placeholder="My own reminder"><label class="sr" for="ad-own">Time for my own reminder</label><input type="time" id="ad-own" name="at-own" value="21:00"></div></fieldset></div></form>
      <p class="form-msg" data-alerts-msg role="status"></p>
      <div class="alert-late" data-alerts-late hidden><p>Android may give these alerts a few minutes late. Allow exact alarms for this app if you want them on the minute.</p><button type="button" class="btn btn-quiet" data-alerts-late-go>Allow exact alarms</button></div>
      <p class="help">The soft tone is two quiet notes, not an adhan. We do not have a licence for a recording of the adhan, and no phone can promise to play a long one every time.</p></div>
    <div class="remind web-only"><form data-remind novalidate>
      <h3>In your own calendar</h3><p>The most dependable choice. Your phone or computer gives the alert, even when this website is closed. Prayer times are added for the next 30 days, so add the file again each month.</p>
      <fieldset class="choices"><legend>Prayers</legend><div class="choice-row">${ADJ.filter(([k]) => k !== 'sunrise').map(([k, n]) => `<label class="choice"><input type="checkbox" name="rp" value="${k}"><span>${n}</span></label>`).join('')}</div></fieldset>
      <div class="field-line"><label for="r-before">Alert me</label><select id="r-before" data-r-before><option value="0">at the time</option>${[5, 10, 15, 20, 30].map((n) => `<option value="${n}">${n} minutes before</option>`).join('')}</select></div>
      <fieldset class="choices"><legend>Every day</legend>${DAY.map(([k, n, at]) => `<div class="remind-row"><label class="check"><input type="checkbox" data-rd="${k}"><span>${n}</span></label><label class="sr" for="rt-${k}">Time for ${n}</label><input type="time" id="rt-${k}" value="${at}" data-rt="${k}"></div>`).join('')}
        <div class="remind-row"><label class="check"><input type="checkbox" data-rd="own"><span class="sr">My own reminder</span></label><label class="sr" for="r-own">Text of my own reminder</label><input type="text" id="r-own" maxlength="80" placeholder="My own reminder" data-r-own><label class="sr" for="rt-own">Time for my own reminder</label><input type="time" id="rt-own" value="21:00" data-rt="own"></div></fieldset>
      <p><button class="btn btn-primary" data-ics>${icon('calendar')}Add to my calendar</button></p><p class="form-msg" data-remind-msg role="status"></p></form>
      <h3>While this page is open</h3><label class="check"><input type="checkbox" data-tab-alert><span>Show an alert at each prayer I chose above</span></label><label class="check"><input type="checkbox" data-tab-tone><span>Play a soft tone with it</span></label><p class="form-msg" data-tab-msg role="status"></p>
      <p class="help">A website cannot wake your device. These alerts stop when you close this page, and may be late when the screen is off. Rely on your calendar, or on your mosque.</p></div></details>
    <details class="fold" data-month-fold><summary>${icon('calendar')}Monthly timetable</summary><div>
      <div class="table-scroll" tabindex="0" role="region" aria-label="Monthly timetable"><table data-month></table></div></div></details>
    <p class="data-credit">Times are calculated with the open-source Adhan library and may differ by a few minutes from your mosque. Follow your mosque’s timetable where there is one. City list: <a href="https://www.geonames.org" rel="noopener external">GeoNames</a>, CC BY 4.0. ${icon('info')} <a href="/fiqh#prayer-times">How each time is defined</a></p>
  </div>
  <section class="qibla" id="qibla" aria-labelledby="qibla-h"><div class="qibla-dial" data-dial><svg viewBox="-150 -150 300 300" aria-hidden="true"><g data-rose><circle r="140"/><circle r="104"/><path class="q-ros" d="${rosette(70)}"/>${Array.from({ length: 72 }, (_, i) => `<path class="q-tick" transform="rotate(${i * 5})" d="M0 -140V${i % 18 === 0 ? -122 : i % 6 === 0 ? -128 : -134}"/>`).join('')}<text y="-108" class="q-n">N</text><text x="112" y="5">E</text><text y="118">S</text><text x="-112" y="5">W</text><g data-needle class="q-needle"><path d="M0 -136L11 -98H-11Z"/><path d="M0 -98V-76"/></g></g></svg></div>
    <div><h2 id="qibla-h">Qibla direction</h2><p data-qibla-text>Set your location to see the direction of the Ka’aba.</p><p><button type="button" class="btn btn-quiet" data-compass hidden>${icon('compass')}Turn on the compass</button></p><p class="help" data-compass-msg role="status">Phone compasses can be wrong near metal or magnets. Check against a landmark or your mosque.</p>
      <details class="fold"><summary>${icon('info')}Getting a good reading</summary><div><ul><li>Hold the phone flat, away from metal, magnets, cars and magnetic cases.</li><li>If the arrow drifts, move the phone slowly in a figure of eight a few times.</li><li>A compass points to magnetic north. In most places this is within a few degrees of true north, but the gap can be larger.</li><li>No compass? Find the direction in degrees on a map, or look at which way your local mosque faces.</li></ul></div></details></div></section>
</div>`, scripts: ['prayer'] };
}

export function calendarPage() {
  return { path: '/calendar', title: 'Islamic calendar', description: 'Today’s Hijri date, a month view, important days in Islam with sources, and a private fasting tracker.',
    body: `${pageHead({ title: 'Islamic calendar', lead: 'Hijri dates, the days that matter, and a quiet place to keep track of your fasts.' })}
<div class="wrap" data-calendar>
  <div class="cal-grid"><section class="cal-card" aria-labelledby="cal-title"><div class="cal-top"><button class="icon-btn" type="button" data-cal-prev aria-label="Previous month">${icon('left')}</button><div><h2 id="cal-title" data-cal-title aria-live="polite">This month</h2><p data-cal-sub></p></div><button class="icon-btn" type="button" data-cal-next aria-label="Next month">${icon('right')}</button></div>
    <table class="cal" data-cal><caption class="sr">Hijri month</caption></table>
    <p class="cal-key"><span class="key-fast"></span>Fast you logged<span class="key-event"></span>Notable day</p></section>
  <section class="fast-card" aria-labelledby="fast-h"><h2 id="fast-h">Fasting tracker</h2><p>Choose a day in the calendar to log a fast. It is saved on this device only.</p>${hijriShift}<div class="fast-stats" data-fast-stats></div><p class="form-msg" data-fast-msg role="status"></p>
    <h3>Upcoming</h3><ul class="upcoming" data-upcoming></ul></section></div>
  <p class="review-note">${icon('info')}<span>Dates follow the Umm al-Qura calendar. Local moon sighting can move them by a day or two, so follow your community for Ramadan and Eid.</span></p>
  <section class="section-tight" aria-labelledby="days-h"><h2 id="days-h" class="section-title">Days to know</h2><ul class="event-list">${events.map((e) => `<li><p class="ev-date"><b>${e.d}</b>${esc(hijriMonths[e.m - 1][0])}</p><div><h3>${esc(e.title)}</h3><p>${inline(e.text)}${e.ref ? ` ${cite(e.ref)}` : ''}</p></div></li>`).join('')}</ul></section>
  <section class="ramadan" id="ramadan" aria-labelledby="ram-h"><h2 id="ram-h">Ramadan companion</h2><p data-ramadan-count>Ramadan is the ninth month of the Hijri year.</p><p>Suhur and iftar times, a private record of your fasts, a Quran plan and a lesson for each day.</p><p><a class="btn btn-gold" href="/ramadan">Open the Ramadan companion${icon('right')}</a></p></section>
  <script type="application/json" data-events>${JSON.stringify(events.map(({ m, d, title, fast }) => ({ m, d, title, fast: !!fast })))}</script>
</div>`, scripts: ['calendar'] };
}

export function learnPage() {
  const day = (d, i) => `<li class="lday" id="day-${i + 1}" data-day="${i + 1}"><details><summary><span class="num"><svg viewBox="-13 -13 26 26" aria-hidden="true"><path d="${star(12)}"/></svg><b>${i + 1}</b></span><span class="lday-title"><strong>${inline(d.title)}</strong><span>${d.minutes} min</span></span></summary>
    <div class="lday-body"><p><a class="btn btn-primary" href="${d.read}">Read: ${inline(d.label)}</a></p><div class="small-step"><h3>${icon('path')}One small step</h3><p>${inline(d.action)}</p></div>${source(d.reflect)}<p><button type="button" class="btn btn-quiet" data-done="${i + 1}" aria-pressed="false">${icon('check')}<span>Mark day ${i + 1} as done</span></button><button type="button" class="save-btn" data-save="lesson:day-${i + 1}" data-k="lesson" aria-pressed="false">${icon('bookmark')}<span>Save</span></button></p></div></details></li>`;
  return { path: '/learn', title: '30-day introduction to Islam', description: 'A free, gentle 30-day introduction to Islam: one short reading, one verse or hadith, and one small step each day.',
    body: `${pageHead({ title: 'Thirty days, one step at a time', lead: 'Each day has one short reading, one verse or hadith, and one small thing to do. Go at your own pace. Nothing resets if you miss a day.' })}
<div class="wrap narrow" data-learn>
  <div class="learn-status"><div><p data-learn-label>Ready when you are</p><strong data-learn-next>Day 1: What Islam means</strong></div><a class="btn btn-gold" data-learn-go href="#day-1">Open day 1</a><div class="learn-dots" data-learn-dots aria-hidden="true">${days.map((_, i) => `<i data-dot="${i + 1}"></i>`).join('')}</div></div>
  ${weeks.map((w) => `<section><h2 class="section-title">${w.title}</h2><ol class="learn-days" start="${w.days[0]}">${days.slice(w.days[0] - 1, w.days[1]).map((d, k) => day(d, w.days[0] - 1 + k)).join('')}</ol></section>`).join('')}
</div>`, scripts: ['learn'] };
}

const CARDS = [['quran', 'Quran'], ['learn', 'Learning'], ['change', '30-day goals'], ['week', 'Prayers this week'], ['dua', 'A dua for now'], ['int', 'My intentions'], ['hifz', 'Memorisation'], ['fast', 'Fasts'], ['dates', 'Coming up'], ['quiz', 'Quiz']];
export function journeyPage() {
  const card = (id, body, wide) => `<section class="j-card${wide ? ' j-wide' : ''}" data-card="${id}" aria-labelledby="j-${id}"><h2 id="j-${id}">${CARDS.find(([k]) => k === id)[1]}</h2>${body}</section>`;
  return { path: '/journey', title: 'My journey', noindex: true, description: 'Your private dashboard: today’s prayers, Quran reading, learning, fasts and intentions, kept on your device.',
    body: `${pageHead({ title: 'My journey', lead: 'A private record to help you keep going. It is between you and Allah: nothing here is shared, scored or ranked.' })}
<div class="wrap" data-journey>
  <noscript><p class="empty">Your journey is stored in your browser and needs JavaScript.</p></noscript>
  <section class="j-today" aria-labelledby="jt-h"><div><p data-jt-hello>Today</p><h2 id="jt-h" data-jt-date></h2><p data-jt-hijri></p></div><div class="jt-next"><p data-jt-label>Next prayer</p><strong data-jt-next></strong><span data-jt-in></span></div>
    <div class="jt-prayers" role="group" aria-label="Today’s prayers" data-jt-prayers></div></section>
  <section class="j-go" aria-labelledby="jg-h" data-j-go hidden><h2 id="jg-h">Continue where you left off</h2><ul data-j-go-list></ul></section>
  <p class="j-bar"><a class="btn btn-quiet" href="/library">${icon('bookmark')}My library</a><a class="btn btn-quiet" href="/guide?history">${icon('chat')}Guide conversations</a><a class="btn btn-quiet" href="/life-map">${icon('compass')}My Life Map</a><a class="btn btn-quiet" href="/daily">${icon('sun')}Daily tools</a><a class="btn btn-quiet" href="/progress" data-feature="insights">${icon('target')}Progress report</a><button type="button" class="btn btn-quiet" data-custom>${icon('settings')}Customise</button></p>
  <div class="j-grid" data-j-cards>
    ${card('quran', '<div data-j-quran></div>')}
    ${card('learn', '<div data-j-learn></div>')}
    ${card('change', '<div data-j-change></div>')}
    ${card('week', `<div class="table-scroll" tabindex="0" role="region" aria-label="Prayer tracker"><table class="ptable" data-ptable></table></div><p class="help">Tap to mark a prayer. Missed one? Pray it when you remember. ${cite('h:65088')}</p>`, true)}
    ${card('dua', '<div data-j-dua></div>')}
    ${card('int', `<p class="help">Small things done regularly are the most beloved. Keep it to one or two.</p><ul class="intentions" data-intentions></ul>
      <form class="inline-form" data-add-intention><label class="sr" for="intention">New intention</label><input id="intention" maxlength="80" placeholder="For example: read one page after Fajr" autocomplete="off"><button class="btn btn-primary" type="submit">Add</button></form>`, true)}
    ${card('hifz', '<div data-j-hifz></div>')}
    ${card('fast', '<div data-j-fast></div>')}
    ${card('dates', '<ul class="upcoming" data-j-dates></ul>')}
    ${card('quiz', '<div data-j-quiz></div>')}
  </div>
  <dialog class="sheet custom-sheet" data-custom-sheet aria-labelledby="cs-h"><div class="sheet-top"><h2 id="cs-h">Customise</h2><button type="button" class="icon-btn" data-x aria-label="Close">${icon('close')}</button></div>
    <div class="field"><label for="cs-name">What should we call you? <span>(optional)</span></label><input id="cs-name" maxlength="40" autocomplete="given-name"></div><p class="help">Choose what to show, and put it in the order you like.</p><ol class="cs-list" data-cs-list>${CARDS.map(([k, n]) => `<li data-cs="${k}"><label class="check"><input type="checkbox" checked><span>${n}</span></label><button type="button" class="icon-btn" data-up aria-label="Move up: ${n}">${icon('down')}</button><button type="button" class="icon-btn" data-down aria-label="Move down: ${n}">${icon('down')}</button></li>`).join('')}</ol><p class="btn-row"><button type="button" class="btn btn-primary" data-cs-done>Done</button></p></dialog>
  <section class="j-data" id="j-data" aria-labelledby="j-data-h"><h2 id="j-data-h">Your data</h2><p data-j-kept>Everything on this page is stored in this browser. If you clear your browser data it will be lost, so keep a copy if it matters to you.</p><div data-j-account></div>
    <p class="btn-row"><button type="button" class="btn btn-quiet" data-export>${icon('download')}Save a copy</button><label class="btn btn-quiet file-btn">${icon('upload')}Restore a copy<input type="file" accept="application/json,.json" data-import></label><button type="button" class="btn btn-danger" data-wipe>${icon('trash')}Delete everything</button></p><p class="form-msg" data-data-msg role="status"></p></section>
</div>`, scripts: ['journey'] };
}
