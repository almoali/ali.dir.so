// Prayer time and qibla calculations, all on the device.
import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PrayerTimes, Qibla } from '../vendor/adhan.js';
import * as store from './store.js';
import { locale, num, t } from './i18n.js';

const named = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, t(v)]));
export const NAMES = named({ fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' });
export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const METHODS = named({
  MuslimWorldLeague: 'Muslim World League', MoonsightingCommittee: 'Moonsighting Committee', NorthAmerica: 'North America (ISNA)', Egyptian: 'Egyptian General Authority', UmmAlQura: 'Umm al-Qura, Makkah',
  Karachi: 'University of Islamic Sciences, Karachi', Turkey: 'Diyanet, Turkey', Dubai: 'Dubai', Kuwait: 'Kuwait', Qatar: 'Qatar', Singapore: 'Singapore, Malaysia, Indonesia', Tehran: 'Institute of Geophysics, Tehran',
});
const BY_COUNTRY = { GB: 'MoonsightingCommittee', IE: 'MoonsightingCommittee', US: 'NorthAmerica', CA: 'NorthAmerica', EG: 'Egyptian', SD: 'Egyptian', LY: 'Egyptian', SA: 'UmmAlQura', YE: 'UmmAlQura', PK: 'Karachi', IN: 'Karachi', BD: 'Karachi', AF: 'Karachi', LK: 'Karachi', TR: 'Turkey', AE: 'Dubai', KW: 'Kuwait', QA: 'Qatar', BH: 'Qatar', SG: 'Singapore', MY: 'Singapore', ID: 'Singapore', IR: 'Tehran' };
export const methodFor = (cc) => BY_COUNTRY[cc] ?? 'MuslimWorldLeague';
export const settings = () => store.get('place', null);

/** Calendar date in the chosen place, which may differ from the device's date. */
export function placeDate(place, now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: place.tz, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now).map((x) => [x.type, Number(x.value)]));
  return new Date(p.year, p.month - 1, p.day, 12);
}
export const clampMinutes = (n) => Math.min(60, Math.max(-60, Math.round(Number(n)) || 0));
export function timesFor(place, date) {
  const params = CalculationMethod[METHODS[place.method] ? place.method : 'MuslimWorldLeague']();
  const coords = new Coordinates(place.lat, place.lng);
  params.madhab = place.madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  params.highLatitudeRule = HighLatitudeRule.recommended(coords);
  // Minutes the person added or took away to match their mosque.
  for (const k of Object.keys(NAMES)) params.adjustments[k] = clampMinutes(place.adj?.[k]);
  const x = new PrayerTimes(coords, date, params);
  return Object.fromEntries(Object.keys(NAMES).map((k) => [k, x[k]]));
}
export function next(place, now = new Date()) {
  const today = placeDate(place, now);
  const t = timesFor(place, today);
  for (const k of PRAYERS) if (t[k] > now) return { key: k, at: t[k], today: t };
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1, 12);
  return { key: 'fajr', at: timesFor(place, tomorrow).fajr, today: t, tomorrow: true };
}
export const clock = (date, place) => (Number.isNaN(+date) ? '–' : date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', timeZone: place.tz }));
export const qibla = (place) => Qibla(new Coordinates(place.lat, place.lng));
export function remaining(ms) { const m = Math.max(0, Math.ceil(ms / 60000)); return m >= 60 ? t('{h} h {m} min', { h: num(Math.floor(m / 60)), m: num(m % 60) }) : t('{m} min', { m: num(m) }); }
