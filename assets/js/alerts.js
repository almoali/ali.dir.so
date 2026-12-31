// Prayer alerts in the Android and iPhone app. The phone itself gives them, also when the app is closed.
// They are set again when the app is opened, when it comes back, and after every change of place or settings.
import * as store from './store.js';
import { $, $$, toast } from './ui.js';
import { lang, num, t, to } from './i18n.js';
import { NAMES, PRAYERS, settings } from './prayer-core.js';
import { app, call } from './native.js';
import { DAILY, ROOM, TEST, numbers, ours, plan, tidy } from './alert-plan.js';

const LN = 'LocalNotifications'; const ON = 'ads.alerts'; const SET = 'ads.alerts.set';
/** On or off is about this phone. Which prayers, and how, is the same on every device of the account. */
const wanted = () => localStorage.getItem(ON) === 'on'; const read = () => tidy(store.get('alerts'));
const allowed = async () => (await call(LN, 'checkPermissions')).display === 'granted';
const exact = async () => app !== 'android' || (await call(LN, 'checkExactNotificationSetting')).exact_alarm === 'granted';

/** On Android the sound belongs to a channel, which the person can change in the phone's settings, so each prayer and sound has its own. */
const channelOf = (x) => `${x.prayer ?? 'daily'}-${x.sound}`;
async function channels(list) {
  if (app !== 'android') return; const names = new Map(list.map((x) => [channelOf(x), x]));
  for (const [id, x] of names) await call(LN, 'createChannel', { id, name: x.prayer ? t(NAMES[x.prayer]) : t('Reminders'), description: x.prayer ? t('Alerts for this prayer') : '', importance: x.sound === 'silent' ? 2 : 4, visibility: 1, vibration: x.sound !== 'silent', ...({ tone: { sound: 'soft_tone.wav' }, vibrate: { sound: 'silence.wav' } })[x.sound] });
  const { channels: all } = await call(LN, 'listChannels'); for (const c of all) if (/^(fajr|dhuhr|asr|maghrib|isha|daily)-/.test(c.id) && !names.has(c.id)) await call(LN, 'deleteChannel', { id: c.id });
}
const when = (x) => (x.daily ? { on: { hour: Number(x.daily.slice(0, 2)), minute: Number(x.daily.slice(3)) }, allowWhileIdle: true } : { at: x.at, allowWhileIdle: true }); // a real date: an iPhone does not read a time written as text, and would give every alert at once
const sounds = { tone: 'soft_tone.wav', phone: 'default' };
const shaped = (x, sharp) => ({ id: x.id, title: x.title, body: x.body, schedule: when(x), extra: { url: to(x.url) }, isExactNotification: sharp && !x.daily, smallIcon: 'ic_stat_ads', iconColor: '#047857', ...(app === 'android' ? { channelId: channelOf(x) } : { threadIdentifier: 'prayer', ...(sounds[x.sound] ? { sound: sounds[x.sound] } : { interruptionLevel: 'passive' }) }) });

let busy = Promise.resolve();
/** Brings what the phone holds in line with the settings. Says 'off', 'blocked', 'place' or 'set'. */
export function arm(force = false) { busy = busy.catch(() => {}).then(() => run(force)); return busy; }
async function run(force) {
  const place = settings(); const a = read(); const on = wanted(); const may = on && (await allowed()); const sharp = may && (await exact()); const list = may ? plan({ place, alerts: a, room: ROOM[app] }) : [];
  const mark = JSON.stringify([on, may, sharp, lang, place, a, list.find((x) => x.at)?.id, Intl.DateTimeFormat().resolvedOptions().timeZone]);
  // The mark lasts as long as the app runs. After a restart everything is set again, because Android forgets alarms when an app is stopped by force.
  if (force || sessionStorage.getItem(SET) !== mark) {
    const ids = new Set(list.map((x) => x.id)); const known = (await call(LN, 'getPending')).notifications.map((x) => Number(x.id));
    // When Android closes the app while alerts are being set, the phone holds some that the app has no note of. So every number is taken back, not only the noted ones.
    const old = [...new Set([...known, ...(app === 'android' && (force || !sessionStorage.getItem(SET)) ? numbers() : [])])].filter((id) => ours(id) && id !== TEST && !ids.has(id));
    if (old.length) await call(LN, 'cancel', { notifications: old.map((id) => ({ id })) });
    if (list.length) { await channels(list); for (let i = 0; i < list.length; i += 60) await call(LN, 'schedule', { notifications: list.slice(i, i + 60).map((x) => shaped(x, sharp)) }); }
    sessionStorage.setItem(SET, mark);
  }
  return { state: !on ? 'off' : !may ? 'blocked' : !place ? 'place' : 'set', sharp, n: list.length, until: list.filter((x) => x.at).at(-2)?.at };
}

/** The settings on the prayer page. `tone` plays the soft tone. */
export function form(tone) {
  const f = $('[data-alerts]'); const main = $('[data-alerts-on]', f); const out = $('[data-alerts-msg]'); const late = $('[data-alerts-late]');
  // An iPhone cannot only vibrate. What was chosen on an Android phone shows as silent here, and stays as it is there.
  const only = (x) => app === 'ios' && x === 'vibrate';
  const show = () => { const a = read(); main.checked = wanted(); for (const k of PRAYERS) { f[`on-${k}`].checked = a.p[k].on; f[`sound-${k}`].value = only(a.p[k].sound) ? 'silent' : a.p[k].sound; f[`before-${k}`].value = String(a.p[k].before); } for (const k of Object.keys(DAILY)) { f[`day-${k}`].checked = !!a.days[k]; f[`at-${k}`].value = a.days[k] ?? DAILY[k].at; } f.own.value = a.own; f.focus.checked = a.focus; $('[data-alerts-more]').hidden = !main.checked; };
  const save = () => { const was = read(); const sound = (k) => (f[`sound-${k}`].value === 'silent' && only(was.p[k].sound) ? 'vibrate' : f[`sound-${k}`].value); store.set('alerts', { p: Object.fromEntries(PRAYERS.map((k) => [k, { on: f[`on-${k}`].checked, sound: sound(k), before: Number(f[`before-${k}`].value) }])), days: Object.fromEntries(Object.keys(DAILY).filter((k) => f[`day-${k}`].checked && f[`at-${k}`].value).map((k) => [k, f[`at-${k}`].value])), own: f.own.value.trim(), focus: f.focus.checked }); };
  async function tell(force) {
    try {
      const r = await arm(force); late.hidden = r.state !== 'set' || r.sharp; out.className = `form-msg${r.state === 'blocked' ? ' is-bad' : ''}`;
      out.textContent = { off: '', blocked: t('Your phone does not allow this app to send notifications. Open the phone’s settings, choose A.D.S Islam, and allow notifications.'), place: t('Set your location first. Then the alerts can be set.'), set: r.until ? t('{n} alerts are set, up to {date}. Open the app before then and it sets the next ones.', { n: num(r.n), date: r.until.toLocaleDateString(lang === 'ar' ? 'ar' : 'en-GB', { day: 'numeric', month: 'long' }) }) : t('Your alerts are set.') }[r.state];
    } catch { out.className = 'form-msg is-bad'; out.textContent = t('The alerts could not be set. Please try again.'); }
  }
  main.addEventListener('change', async () => { localStorage.setItem(ON, main.checked ? 'on' : 'off'); if (main.checked) { if (!store.get('alerts')) save(); await call(LN, 'requestPermissions').catch(() => {}); } show(); tell(true); });
  f.addEventListener('change', (e) => { if (e.target === main) return; if (e.target === f.own) f['day-own'].checked = !!f.own.value.trim(); save(); if (/^sound-/.test(e.target.name) && e.target.value === 'tone') tone(); tell(); });
  f.addEventListener('submit', (e) => e.preventDefault());
  $('[data-alerts-late-go]').addEventListener('click', async () => { await call(LN, 'changeExactNotificationSetting').catch(() => {}); tell(true); });
  for (const b of $$('[data-alerts-try]')) b.addEventListener('click', async () => {
    const k = b.dataset.alertsTry; const x = { id: TEST, at: new Date(Date.now() + 5000), title: t('This is a test'), body: t(NAMES[k]), url: '/prayer', prayer: k, sound: f[`sound-${k}`].value };
    try { if (!(await allowed()) && (await call(LN, 'requestPermissions')).display !== 'granted') { tell(); return; } if (app === 'android' && !(await call(LN, 'listChannels')).channels.some((c) => c.id === channelOf(x))) await channels([...plan({ place: settings(), alerts: read(), room: ROOM[app] }), x]); await call(LN, 'schedule', { notifications: [shaped(x, false)] }); toast(t('A test alert comes in a few seconds. You can close the app to see it.')); } catch { toast(t('The alerts could not be set. Please try again.')); }
  });
  show(); tell(); store.onChange(() => { show(); tell(); });
}
