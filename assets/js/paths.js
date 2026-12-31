import * as store from './store.js';
import { $, $$, esc } from './ui.js';
import { num, t, to } from './i18n.js';

/** What to suggest. Pure, so it can be tested. */
export function suggest({ level, subjects = [], minutes }) {
  const extra = []; const has = (s) => subjects.includes(s);
  const path = level === 'new' ? 'learn' : level === 'return' ? 'change' : level === 'more' || has('rulings') || has('history') || has('belief') ? 'foundations' : 'learn';
  if (level === 'new') extra.push('nm');
  if (has('quran')) extra.push(minutes >= 20 ? 'plan' : 'mushaf');
  if (has('prayer')) extra.push('fiqh');
  if (has('prophet')) extra.push('seerah');
  if (path !== 'change' && extra.length < 3) extra.push('change');
  const subject = path === 'foundations' ? (has('rulings') ? 'fiqh' : has('history') ? 'history' : has('quran') ? 'tafsir' : 'aqeedah') : null;
  return { path, subject, extra: extra.slice(0, 3) };
}
const PATHS = { learn: ['/learn', '30-day introduction', 'One short reading and one small step each day. Nothing resets if you miss a day.'], foundations: ['/foundations', 'Foundations', 'Twenty lessons on belief, rulings, hadith, tafsir and history, with a question after each.'], change: ['/thirty-days', '30-Day Muslim Transformation', 'Choose a few goals and take small daily steps, with a review each week.'] };
const EXTRA = { nm: ['/new-muslim', 'New Muslim Journey: what to do first'], plan: ['/plan', 'Make a plan to finish the Quran'], mushaf: ['/mushaf', 'Read a page of the Quran a day'], fiqh: ['/fiqh', 'Wudu and prayer, step by step'], seerah: ['/seerah', 'The life of the Prophet ﷺ'], change: ['/thirty-days', 'Build habits over thirty days'] };

function show(p) {
  const s = suggest(p); const [href, title, text] = PATHS[s.path];
  $('[data-pr-title]').textContent = t(title); $('[data-pr-text]').textContent = `${t(text)} ${t('Your aim: {n} minutes, {d} days a week.', { n: num(p.minutes), d: num(p.days) })}`;
  const go = $('[data-pr-go]'); go.hidden = false; $('a', go).href = to(href) + (s.subject ? `#${s.subject}` : '');
  $('[data-pr-extra]').innerHTML = s.extra.map((k) => `<li><a class="text-link" href="${to(EXTRA[k][0])}">${esc(t(EXTRA[k][1]))}</a></li>`).join('');
}
function states() {
  const n = { learn: [Object.keys(store.get('learn', {})).length, 30], foundations: [Object.keys(store.get('found', {})).length, 20] }; const ch = store.get('change');
  for (const [k, [a, b]] of Object.entries(n)) if (a) $(`[data-path="${k}"] [data-path-state]`).textContent = t('{a} of {b} finished', { a: num(a), b: num(b) });
  if (ch?.start) $('[data-path="change"] [data-path-state]').textContent = t('In progress');
}
if (globalThis.document) {
  const form = $('[data-assess]'); const saved = store.get('profile');
  if (saved?.level) { $$('input', form).forEach((i) => { i.checked = i.name === 'subjects' ? (saved.subjects ?? []).includes(i.value) : i.value === String({ level: saved.level, minutes: saved.minutes, goal: saved.days }[i.name]); }); show(saved); }
  form.addEventListener('submit', (e) => {
    e.preventDefault(); const f = new FormData(form); const p = { level: f.get('level'), subjects: f.getAll('subjects'), minutes: Number(f.get('minutes')), days: Number(f.get('goal')) };
    if (!p.level || !p.minutes || !p.days) { $('[data-assess-msg]').textContent = t('Please answer the first, third and fourth questions.'); return; }
    $('[data-assess-msg]').textContent = ''; store.update('profile', {}, (x) => ({ ...x, ...p })); show(p); $('[data-path-result]').focus({ preventScroll: true }); $('[data-path-result]').scrollIntoView({ block: 'nearest' });
  });
  states();
}
