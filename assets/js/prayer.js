import * as store from './store.js';
import { $, $$, catchUp, esc, icon, load, toast } from './ui.js';
import { comma, digits, lang, num, t as say_, to } from './i18n.js';
import { saveCalendar } from './ics.js';
import { hijriText, long, short, addDays } from './hijri.js';
import { NAMES, PRAYERS, METHODS, clampMinutes, methodFor, settings, placeDate, timesFor, next, current, travelled, clock, qibla, remaining } from './prayer-core.js';
import { foldLatin } from './lib/text.js';
import { app, whereabouts } from './native.js';

const card = $('[data-loc-card]'); const times = $('[data-times]'); const msg = $('[data-loc-msg]');
const say = (t, bad) => { msg.textContent = say_(t); msg.classList.toggle('is-bad', !!bad); };

function choose(place) {
  const old = settings();
  store.set('place', { ...place, method: old?.method && old.cc === place.cc ? old.method : methodFor(place.cc), madhab: old?.madhab ?? 'shafi', ...(old?.adj && old.cc === place.cc ? { adj: old.adj } : {}) });
  say(''); card.hidden = true; paint();
  $('[data-change-loc]').focus();
}

// Location: device first, or a city from the list. Neither leaves the browser.
$('[data-geo]').addEventListener('click', () => {
  if (!app && !navigator.geolocation) { say('This browser cannot share a location. Search for your city instead.', true); return; }
  say('Finding your location…');
  const got = async (p) => {
    const lat = Math.round(p.coords.latitude * 1000) / 1000; const lng = Math.round(p.coords.longitude * 1000) / 1000;
    const near = await nearest(lat, lng).catch(() => null);
    choose({ name: (near && local(near)) ?? say_('Your location'), cc: near?.cc ?? '', lat, lng, tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
  }; const not = () => say('We could not get your location. Search for your city instead.', true);
  if (app) whereabouts().then(got, not); else navigator.geolocation.getCurrentPosition(got, not, { timeout: 12000, maximumAge: 6e5 });
});
const cities = () => load('cities').then(({ zones, rows }) => rows.map(([name, cc, lat, lng, z]) => ({ name, cc, lat, lng, tz: zones[z] })));
const inArabic = () => import('./cities-ar.js'); const local = lang === 'ar' ? await inArabic().then((x) => x.arabic) : (c) => c.name;
async function nearest(lat, lng) {
  let best = null; let d = Infinity;
  for (const c of await cities()) { const x = (c.lat - lat) ** 2 + ((c.lng - lng) * Math.cos((lat * Math.PI) / 180)) ** 2; if (x < d) { d = x; best = c; } }
  return d < 0.6 ? best : null;
}
const country = (cc) => { try { return new Intl.DisplayNames(lang, { type: 'region' }).of(cc); } catch { return cc; } };
const input = $('#city'); const list = $('#city-list'); let found = []; let at = -1;
const pick = (c) => choose({ ...c, name: local(c) });
const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); at = -1; };
input.addEventListener('input', async () => {
  const typed = input.value.trim(); const q = foldLatin(typed).trim();
  if (typed.length < 2) { close(); return; }
  try {
    const all = await cities();
    const score = (c) => { const n = foldLatin(c.name); return n === q ? 0 : n.startsWith(q) ? 1 : n.includes(q) ? 2 : 9; };
    const byArabic = /[\u0621-\u064A]/.test(typed) ? (await inArabic()).matches(typed) : null;
    found = byArabic ? all.filter(byArabic).slice(0, 8) : all.map((c) => [score(c), c]).filter(([x]) => x < 9).sort((a, b) => a[0] - b[0]).slice(0, 8).map(([, c]) => c);
    list.innerHTML = found.length ? found.map((c, i) => `<li role="option" id="ct-${i}" aria-selected="false" data-i="${i}">${esc(local(c))}${comma}${esc(country(c.cc))}</li>`).join('') : `<li role="option" aria-disabled="true" aria-selected="false">${say_('No city found. Try the nearest large one.')}</li>`;
    list.hidden = false; input.setAttribute('aria-expanded', 'true'); at = -1;
  } catch { say('The city list could not be loaded. Check your connection.', true); }
});
catchUp(input);
input.addEventListener('keydown', (e) => {
  if (list.hidden) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!found.length) return; at = (at + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; $$('li', list).forEach((l, i) => l.setAttribute('aria-selected', String(i === at))); input.setAttribute('aria-activedescendant', `ct-${at}`); } else if (e.key === 'Enter') { e.preventDefault(); if (found.length) { pick(found[Math.max(0, at)]); close(); input.value = ''; } } else if (e.key === 'Escape') close();
});
list.addEventListener('mousedown', (e) => { const li = e.target.closest('[data-i]'); e.preventDefault(); if (li) { pick(found[li.dataset.i]); close(); input.value = ''; } });
input.addEventListener('blur', close);
$('[data-change-loc]').addEventListener('click', () => { card.hidden = false; input.focus(); });

// Settings
const method = $('[data-method]'); method.innerHTML = Object.entries(METHODS).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('');
const madhab = $('[data-madhab]');
method.addEventListener('change', () => { store.update('place', {}, (p) => ({ ...p, method: method.value })); paint(); });
madhab.addEventListener('change', () => { store.update('place', {}, (p) => ({ ...p, madhab: madhab.value })); paint(); });

const adj = $$('[data-adj]');
adj.forEach((x) => x.addEventListener('change', () => { store.update('place', {}, (p) => { const a = { ...p.adj, [x.dataset.adj]: clampMinutes(x.value) }; for (const k of Object.keys(a)) if (!a[k]) delete a[k]; const { adj: _, ...rest } = p; return Object.keys(a).length ? { ...rest, adj: a } : rest; }); paint(); }));
$('[data-adj-reset]').addEventListener('click', () => { store.update('place', {}, ({ adj: _, ...p }) => p); paint(); $('#adj-fajr').focus(); });
$('[data-open-settings]').addEventListener('click', () => { const f = $('[data-settings-fold]'); f.open = true; f.scrollIntoView({ block: 'center' }); method.focus({ preventScroll: true }); });
/** Which method these times come from, always in view. */
function explain(place) {
  const a = Object.entries(place.adj ?? {}).map(([k, n]) => `${say_(NAMES[k])} ${n > 0 ? '+' : '−'}${num(Math.abs(n))}`);
  $('[data-day-method]').textContent = [say_('Method: {method}.', { method: say_(METHODS[place.method] ?? METHODS.MuslimWorldLeague) }), place.madhab === 'hanafi' ? say_('Asr: Hanafi.') : '', a.length ? say_('Your changes in minutes: {list}.', { list: a.join(comma) }) : ''].filter(Boolean).join(' ');
  adj.forEach((x) => { x.value = place.adj?.[x.dataset.adj] ?? 0; }); $('[data-adj-reset]').hidden = !a.length;
}

function arc(place, t, now) {
  const start = +t.fajr - 30 * 6e4; const end = +t.isha + 30 * 6e4;
  const px = (ms) => { const x = 20 + (600 * (ms - start)) / (end - start); return lang === 'ar' ? 640 - x : x; }; // the day runs with the text
  const py = (ms) => { const f = (ms - t.sunrise) / (t.maghrib - t.sunrise); const s = Math.sin(Math.PI * f); return 150 - (s > 0 ? 122 : 60) * s; };
  const line = (a, b) => { let d = ''; for (let i = 0; i <= 60; i++) { const ms = a + ((b - a) * i) / 60; d += `${i ? 'L' : 'M'}${px(ms).toFixed(1)} ${py(ms).toFixed(1)}`; } return d; };
  const cur = Math.min(end, Math.max(start, +now));
  $('[data-arc]').innerHTML = `<path class="horizon" d="M0 150H640"/><path class="arc" d="${line(start, end)}"/><path class="arc-done" d="${line(start, cur)}"/>${Object.keys(NAMES).map((k) => `<circle class="dot" cx="${px(+t[k])}" cy="${py(+t[k])}" r="4.500"/><text x="${px(+t[k]) + ({ sunrise: -12, maghrib: 12 }[k] ?? 0) * (lang === 'ar' ? -1 : 1)}" y="${py(+t[k]) + ({ fajr: 22, isha: 22 }[k] ?? -14)}" class="is-${k}">${NAMES[k]}</text>`).join('')}<circle class="halo" cx="${px(cur)}" cy="${py(cur)}" r="17"/><circle class="sun" cx="${px(cur)}" cy="${py(cur)}" r="8.500"/>`;
}
/** How much is left of the time of the prayer it is now. The colour warns gently near the end, unless that is switched off. */
function window_(place) {
  const c = current(place); const box = $('[data-left]'); box.hidden = !c; if (!c) return; const now = Date.now(); const left = c.to - now; const part = Math.min(1, Math.max(0, (now - c.from) / (c.to - c.from)));
  $('[data-left-text]').textContent = c.late ? say_('{time} until Fajr', { time: remaining(left) }) : say_('{time} left for {prayer}', { time: remaining(left), prayer: NAMES[c.key] }); $('[data-left-bar]').style.setProperty('--part', part.toFixed(4)); box.classList.toggle('is-soon', !c.late && left < 20 * 6e4 && !store.get('focus', {}).plain);
  $('[data-left-note]').textContent = c.late ? say_('The middle of the night has passed. Many scholars still allow Isha until Fajr for someone who had a reason to wait.') : c.key === 'isha' && c.last ? say_('Counted to the middle of the night, at {time}. Many scholars allow until Fajr when there is a reason.', { time: clock(c.to, place) }) : c.key === 'asr' ? say_('Better before the sun turns yellow, which is some time before sunset.') : '';
}
/** After a journey the device keeps another time than the chosen place. Then the times shown are for somewhere else. */
function away(place) { const p = $('[data-away]'); p.hidden = !travelled(place); if (!p.hidden) $('span', p).textContent = say_('Your device is on another time than {place}. If you have travelled, choose where you are now.', { place: place.name }); }
$('[data-away-change]').addEventListener('click', () => { card.hidden = false; card.scrollIntoView({ block: 'center' }); $('#city').focus({ preventScroll: true }); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) paint(); }); // a phone that was asleep, or carried to another time zone
let tick;
function paint() {
  const place = settings();
  times.hidden = !place; card.hidden = !!place;
  clearInterval(tick);
  if (!place) return;
  method.value = METHODS[place.method] ? place.method : 'MuslimWorldLeague'; madhab.value = place.madhab ?? 'shafi';
  const now = new Date(); const day = placeDate(place, now); const t = timesFor(place, day); const n = next(place, now);
  $('[data-place]').textContent = place.name; $('[data-day-title]').textContent = long(day); $('[data-day-hijri]').textContent = hijriText(day) ?? '';
  const key = store.dayKey(day); const done = store.get('prayers', {})[key] ?? {};
  $('[data-times-list]').innerHTML = Object.keys(NAMES).map((k) => `<li class="${n.key === k && !n.tomorrow ? 'is-next' : ''}"><span class="t-name">${NAMES[k]}</span><time>${clock(t[k], place)}</time>${k === 'sunrise' ? '' : `<button type="button" data-p="${k}" aria-pressed="${!!done[k]}" aria-label="${say_(done[k] ? 'Prayed' : 'Log')} ${NAMES[k]}"${t[k] > now ? ' disabled hidden' : ''}>${icon('check')}<span>${say_(done[k] ? 'Prayed' : 'Log')}</span></button>`}</li>`).join('');
  const c = Object.values(done).filter(Boolean).length;
  $('[data-tracked]').textContent = c ? say_('{n} of 5 logged today. Kept on this device, and in your account if you have one.', { n: num(c) }) : '';
  arc(place, t, now); explain(place); away(place); $('[data-mosques]').href = `https://www.google.com/maps/search/mosque/@${place.lat.toFixed(2)},${place.lng.toFixed(2)},14z`;
  const count = () => { const left = n.at - new Date(); if (left <= 0) { paint(); return; } $('[data-next-label]').textContent = n.tomorrow ? say_('Next, tomorrow') : say_('Next prayer'); $('[data-next-name]').textContent = `${NAMES[n.key]} ${clock(n.at, place)}`; $('[data-count]').textContent = say_('in {time}', { time: remaining(left) }); window_(place); };
  count(); tick = setInterval(count, 15000);
  if ($('[data-month-fold]').open) month(place, day);
  direction(place);
}
$('[data-times-list]').addEventListener('click', (e) => {
  const b = e.target.closest('[data-p]'); if (!b) return;
  const key = store.dayKey(placeDate(settings()));
  store.update('prayers', {}, (p) => { p[key] = { ...p[key], [b.dataset.p]: !p[key]?.[b.dataset.p] }; return p; });
  paint(); $(`[data-p="${b.dataset.p}"]`).focus();
});

function month(place, day) {
  let rows = '';
  for (let i = 0; i < 30; i++) { const d = addDays(day, i); const t = timesFor(place, d); rows += `<tr${i ? '' : ' class="is-today"'}><td>${short(d)}</td>${Object.keys(NAMES).map((k) => `<td>${clock(t[k], place)}</td>`).join('')}</tr>`; }
  $('[data-month]').innerHTML = `<thead><tr><th scope="col">${say_('Date')}</th>${Object.values(NAMES).map((n) => `<th scope="col">${n}</th>`).join('')}</tr></thead><tbody>${rows}</tbody>`;
}
$('[data-month-fold]').addEventListener('toggle', (e) => { const p = settings(); if (e.target.open && p) month(p, placeDate(p)); });

// Reminders. The calendar file is the dependable way; alerts from the page work only while it is open.
const remind = { ps: PRAYERS, before: 0, days: {}, own: '', tab: false, tone: false, ...store.get('remind', {}) };
const keep = () => store.set('remind', remind);
$$('[name="rp"]').forEach((x) => { x.checked = remind.ps.includes(x.value); });
$('[data-r-before]').value = String(remind.before); $('[data-r-own]').value = remind.own; $('[data-tab-tone]').checked = remind.tone;
$$('[data-rd]').forEach((x) => { x.checked = !!remind.days[x.dataset.rd]; }); $$('[data-rt]').forEach((x) => { if (remind.days[x.dataset.rt]) x.value = remind.days[x.dataset.rt]; });
$('[data-remind]').addEventListener('change', () => {
  remind.ps = $$('[name="rp"]').filter((x) => x.checked).map((x) => x.value); remind.before = Number($('[data-r-before]').value); remind.own = $('[data-r-own]').value.trim();
  remind.days = Object.fromEntries($$('[data-rd]').filter((x) => x.checked).map((x) => [x.dataset.rd, $(`[data-rt="${x.dataset.rd}"]`).value || '20:00'])); keep();
});
$('[data-r-own]').addEventListener('input', (e) => { $('[data-rd="own"]').checked = !!e.target.value.trim(); });
$('[data-remind]').addEventListener('submit', (e) => {
  e.preventDefault(); const place = settings(); const day = placeDate(place); const out = $('[data-remind-msg]'); const ev = [];
  for (let i = 0; i < 30; i++) { const d = addDays(day, i); const x = timesFor(place, d); for (const k of remind.ps) if (!Number.isNaN(+x[k])) ev.push({ id: `${k}-${store.dayKey(d)}`, at: x[k], before: remind.before, title: say_(NAMES[k]) }); }
  const daily = { quran: ['Quran reading', '/mushaf'], morning: ['Morning adhkar', '/duas#g-morning-evening'], evening: ['Evening adhkar', '/duas#g-morning-evening'] };
  for (const [k, at] of Object.entries(remind.days)) { if (k !== 'own') ev.push({ id: `daily-${k}`, daily: at, title: say_(daily[k][0]), note: `https://ali.dir.so${to(daily[k][1])}` }); else if (remind.own) ev.push({ id: 'daily-own', daily: at, title: remind.own }); }
  if (!ev.length) { out.textContent = say_('Choose at least one reminder.'); return; }
  out.textContent = ''; saveCalendar(say_('A.D.S Islam reminders'), 'reminders.ics', ev);
});
const tab = $('[data-tab-alert]'); const tabMsg = $('[data-tab-msg]'); const canNotify = 'Notification' in window;
const tabState = () => { tab.checked = remind.tab; tabMsg.textContent = !remind.tab ? '' : canNotify && Notification.permission === 'granted' ? say_('On, for as long as this page stays open.') : say_('On, as a message on this page. Your browser has not allowed notifications.'); };
tab.addEventListener('change', async () => { remind.tab = tab.checked; keep(); if (tab.checked && canNotify && Notification.permission === 'default') await Notification.requestPermission().catch(() => {}); tabState(); });
/** Two quiet notes made by the browser. It is not an adhan. */
let audio;
function tone() { try { audio ??= new AudioContext(); audio.resume(); [[523.25, 0], [659.25, 0.45]].forEach(([f, at]) => { const o = audio.createOscillator(); const g = audio.createGain(); const s = audio.currentTime + at; o.frequency.value = f; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.16, s + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, s + 1.4); o.connect(g).connect(audio.destination); o.start(s); o.stop(s + 1.5); }); } catch { /* no sound on this device */ } }
$('[data-tab-tone]').addEventListener('change', (e) => { remind.tone = e.target.checked; keep(); if (e.target.checked) tone(); });
let checked = Date.now();
async function alerts() {
  const place = settings(); const now = Date.now(); const from = checked; checked = now; if (!remind.tab || !place) return;
  const x = timesFor(place, placeDate(place)); const k = remind.ps.find((p) => { const at = +x[p] - remind.before * 6e4; return at > from && at <= now; }); if (!k) return;
  const words = remind.before ? say_('{prayer} is at {time}', { prayer: say_(NAMES[k]), time: clock(x[k], place) }) : say_('It is time for {prayer}', { prayer: say_(NAMES[k]) });
  if (remind.tone) tone(); toast(words);
  if (canNotify && Notification.permission === 'granted') { const o = { body: place.name, icon: '/assets/img/icon-192.png', tag: `prayer-${k}`, lang }; const reg = await navigator.serviceWorker?.getRegistration().catch(() => null); if (reg) reg.showNotification(words, o); else try { new Notification(words, o); } catch { /* phones allow this only through a service worker */ } } // eslint-disable-line no-new
}
if (app) import('./alerts.js').then((x) => x.form(tone)); else setInterval(alerts, 5000);
tabState();
if (location.hash === '#reminders') $('[data-remind-fold]').open = true;

// Qibla
const compassBtn = $('[data-compass]'); const cmsg = $('[data-compass-msg]'); const rose = $('[data-rose]');
const WINDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
function direction(place) {
  const deg = qibla(place);
  $('[data-needle]').setAttribute('transform', `rotate(${deg})`);
  $('[data-qibla-text]').textContent = say_('From {place}, the Ka’aba is at {deg}° from true north, towards the {wind}.', { place: place.name, deg: digits(Math.round(deg)), wind: say_(WINDS[Math.round(deg / 45) % 8]) });
  compassBtn.hidden = !('DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches);
}
compassBtn.addEventListener('click', async () => {
  try { if (typeof DeviceOrientationEvent.requestPermission === 'function' && (await DeviceOrientationEvent.requestPermission()) !== 'granted') throw new Error('denied'); } catch { cmsg.textContent = say_('The compass was not allowed. Use the direction in degrees instead.'); return; }
  let live = false; const quality = (e) => { const a = e.webkitCompassAccuracy; if (a === undefined) return ''; return a < 0 || a > 25 ? ` ${say_('The reading is not reliable right now. Move the phone in a figure of eight, away from metal.')}` : ` ${say_('Accurate to about {n}°.', { n: num(Math.max(1, Math.round(a))) })}`; };
  const on = (e) => { const h = e.webkitCompassHeading ?? (e.absolute && e.alpha !== null ? 360 - e.alpha : null); if (h === null || h === undefined) return; if (!live) { live = true; compassBtn.hidden = true; } const words = say_('Hold your phone flat and turn until the arrow points straight up.') + quality(e); if (cmsg.textContent !== words) cmsg.textContent = words; rose.style.transform = `rotate(${-h}deg)`; };
  addEventListener('deviceorientationabsolute', on); addEventListener('deviceorientation', on);
  setTimeout(() => { if (!live) cmsg.textContent = say_('This device does not provide a compass reading. Use the direction in degrees instead.'); }, 2500);
});
paint();
