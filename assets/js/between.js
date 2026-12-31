// Four cards for this part of the day, and then an end. The same for everyone on the same day: nothing is ranked.
import * as store from './store.js';
import { $, $$, badge, esc, icon, load } from './ui.js';
import { cited, lang, num, t, to } from './i18n.js';
import { gate } from './remote.js';
import { saveButton, paintSaves } from './saves.js';
import { cards, KINDS } from './tools-core.js';
import { current, NAMES, next, placeDate, settings } from './prayer-core.js';
import { addDays } from './hijri.js';

const box = $('[data-moments]'); const PART = { fajr: 0, dhuhr: 2, asr: 3, maghrib: 4, isha: 5 };
const LABEL = { hadith: t('Hadith'), verse: t('A verse'), dhikr: t('Words of remembrance'), name: t('One of the 99 Names') };
/** Which part of the day it is, by the prayers when a place is set, and by the clock when it is not. */
function now() {
  const place = settings(); const d = new Date(); const early = (x) => store.dayKey(x);
  if (!place) { const h = d.getHours(); return { day: early(h < 4 ? addDays(d, -1) : d), part: h < 4 ? 5 : [8, 12, 15, 18, 21, 24].findIndex((x) => h < x) }; }
  const c = current(place, d); const n = next(place, d); const day = placeDate(place, d); const night = n.key === 'fajr' && !n.tomorrow && c?.key !== 'fajr'; // after midnight, still the evening before
  return { day: store.dayKey(night ? addDays(day, -1) : day), part: c ? PART[c.key] : 1, after: NAMES[n.key] };
}
const src = (label, url, grade) => `<p class="moment-src"><a class="cite" href="${esc(to(url))}">${esc(cited(label))}</a>${grade ? badge(grade) : ''}</p>`;
const ar = (x, quran) => `<p class="${quran ? 'quran' : 'arabic'}" lang="ar" dir="rtl">${esc(x)}</p>`; const en = (x) => (lang === 'ar' ? '' : `<p class="moment-en">${esc(x)}</p>`);
const BODY = {
  hadith: (c) => `${ar(c.ar)}${en(c.en)}${src(c.label, `/hadith?id=${c.id}`, c.grade)}`,
  verse: (c) => `${ar(c.ar, true)}${en(c.en)}${src(`Quran ${c.name} ${c.ref}`, c.url)}<p><a class="text-link" href="https://quran.com/${c.ref.split('-')[0]}/tafsirs/${lang === 'ar' ? 'ar-tafsir-ibn-kathir' : 'en-tafisr-ibn-kathir'}" rel="noopener external">${esc(t('Read the tafsir of Ibn Kathir on Quran.com'))}${icon('external')}</a></p>`,
  dhikr: (c) => `${ar(c.ar)}${en(c.en)}<p class="help">${esc(t(c.set))}</p>${src(c.label, `/hadith?id=${c.h}`, c.grade)}<p><a class="text-link" href="${to('/tasbih')}">${esc(t('Open the counter'))}</a></p>`,
  name: (c) => `<p class="name-ar" lang="ar" dir="rtl">${esc(c.ar)}</p>${lang === 'ar' ? '' : `<p class="name-tr">${esc(c.name)}</p>`}<p>${esc(lang === 'ar' ? c.meaning : c.en)}</p>${ar(c.verse, true)}${en(c.verseEn)}${src(`Quran ${c.surah} ${c.ref}`, c.url)}<p class="help">${esc(t('The short meaning is ours and has not been reviewed by a scholar yet.'))}</p>`,
};
const SAVE = { hadith: (c) => saveButton(`hadith:${c.id}`, 'hadith', lang === 'ar' ? c.titleAr : c.title, `/hadith?id=${c.id}`), verse: (c) => (/-/.test(c.ref) ? '' : saveButton(`verse:${c.ref}`, 'verse', `${c.name} ${c.ref}`, c.url)), dhikr: () => '', name: (c) => saveButton(`verse:${c.ref}`, 'verse', `${c.surah} ${c.ref}`, c.url) };
let data; let at = 0; const prefs = () => store.get('feed', {});
function paint() {
  const { day, part, after } = now(); const list = cards(data, prefs(), day, part); const end = after ? t('New cards come at {prayer}.', { prayer: after }) : t('New cards come later today.');
  box.innerHTML = list.map((c, i) => `<article class="moment" data-card="${c.kind}" aria-label="${esc(t('Card {a} of {b}', { a: num(i + 1), b: num(list.length) }))}"><h2>${esc(LABEL[c.kind])}</h2><div class="moment-body">${BODY[c.kind](c)}</div><div class="moment-foot">${SAVE[c.kind](c)}<button type="button" class="text-link" data-less="${c.kind}">${esc(t('Show me less of this'))}</button></div></article>`).join('') + `<article class="moment moment-end"><h2>${esc(list.length ? t('That is all for now') : t('You turned every kind of card off'))}</h2><p>${esc(list.length ? end : t('You can turn them on again below.'))}</p></article>`;
  for (const k of KINDS) $(`[name="k-${k}"][value="${prefs()[k] ?? 'all'}"]`).checked = true; paintSaves(box); go(0, false);
}
const all = () => $$('.moment', box);
function mark() { const n = all().length; $('[data-where]').textContent = at < n - 1 ? t('Card {a} of {b}', { a: num(at + 1), b: num(n - 1) }) : t('Finished'); $('[data-prev]').disabled = at === 0; $('[data-next]').disabled = at === n - 1; all().forEach((x, i) => { x.inert = i !== at; }); }
function go(i, smooth = true) { at = Math.max(0, Math.min(all().length - 1, i)); const el = all()[at]; box.scrollTo({ left: el.offsetLeft - box.offsetLeft, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' }); mark(); }
$('[data-prev]').addEventListener('click', () => go(at - 1)); $('[data-next]').addEventListener('click', () => go(at + 1));
box.addEventListener('keydown', (e) => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); go(at + (lang === 'ar' ? -by : by)); } });
let still; box.addEventListener('scroll', () => { clearTimeout(still); still = setTimeout(() => { const w = box.getBoundingClientRect(); const i = all().findIndex((x) => { const r = x.getBoundingClientRect(); const mid = (r.left + r.right) / 2; return mid > w.left && mid < w.right; }); if (i >= 0 && i !== at) { at = i; mark(); } }, 90); }, { passive: true });
box.addEventListener('click', (e) => { const b = e.target.closest('[data-less]'); if (!b) return; const k = b.dataset.less; const v = prefs()[k] === 'less' ? 'off' : 'less'; store.set('feed', { ...prefs(), [k]: v }); $(`[name="k-${k}"][value="${v}"]`).checked = true; b.replaceWith(Object.assign(document.createElement('span'), { className: 'help', textContent: v === 'less' ? t('You will see these less often.') : t('You will not see these any more.') })); });
$('[data-moment-settings]').addEventListener('change', () => { store.set('feed', Object.fromEntries(KINDS.map((k) => [k, $(`[name="k-${k}"]:checked`).value]).filter(([, v]) => v !== 'all'))); paint(); });
if (await gate('between_prayers', $('[data-gate]'))) { try { data = await load('moments'); paint(); } catch { box.innerHTML = `<p class="empty">${esc(t('The cards could not be loaded. Check your connection.'))}</p>`; } }
