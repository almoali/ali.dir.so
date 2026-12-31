// The progress report of A.D.S Plus. The server works it out from the record the person syncs, and keeps nothing of it.
import * as store from './store.js';
import { $, $$, api, esc, load } from './ui.js';
import { count, num, surahName, t, to } from './i18n.js';
import { gate } from './remote.js';
import { app } from './native.js';
import { session, sync } from './sync.js';

const root = $('[data-progress]'); const date = (k, o = { day: 'numeric', month: 'short' }) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12).toLocaleDateString(document.documentElement.lang === 'ar' ? 'ar-EG' : 'en-GB', o); };
const note = (h, p, links) => { root.innerHTML = `<section class="card"><h2>${esc(h)}</h2><p>${esc(p)}</p><p class="btn-row">${links.map(([u, l], i) => `<a class="btn ${i ? 'btn-quiet' : 'btn-primary'}" href="${to(u)}">${esc(l)}</a>`).join('')}</p></section>`; };
/** Bars for one series: each can be pointed at or reached with the keyboard, and the same numbers are in a table. */
function bars(title, rows, unit, heads) {
  const top = Math.max(...rows.map((r) => r.n), 1); const most = rows.findLastIndex((r) => r.n === top);
  return `<figure class="chart"><figcaption>${esc(title)}</figcaption><div class="chart-plot" data-n="${rows.length}">${rows.map((r, i) => `<div class="chart-col" tabindex="0" role="img" aria-label="${esc(`${r.label}: ${r.say ?? count(r.n, unit)}`)}"><span class="chart-tip" aria-hidden="true"><b>${esc(r.say ?? count(r.n, unit))}</b>${esc(r.label)}</span>${i === most && r.n ? `<span class="chart-top" aria-hidden="true">${num(r.n)}</span>` : ''}<i data-v="${(r.n / top).toFixed(3)}"></i></div>`).join('')}</div><div class="chart-axis" aria-hidden="true"><span>${esc(rows[0].label)}</span><span>${esc(rows.at(-1).label)}</span></div>
    <details class="chart-table"><summary>${esc(t('As a table'))}</summary><table><thead><tr><th scope="col">${esc(heads[0])}</th><th scope="col">${esc(heads[1])}</th></tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r.label)}</th><td>${num(r.n)}</td></tr>`).join('')}</tbody></table></details></figure>`;
}
const facts = (list) => `<dl class="facts">${list.filter(([, v]) => v !== null && v !== undefined && v !== '').map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
const weekday = (n) => new Date(2024, 0, 7 + n, 12).toLocaleDateString(document.documentElement.lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long' });
function draw(r, names) {
  const { reading, memorising: m, learning: l, prayers } = r; const weeks = (list) => list.map((w) => ({ label: t('Week of {date}', { date: date(w.week) }), n: w.n })); const passage = (x) => `${surahName(x.s, names[x.s - 1]?.[0])} ${num(x.a)}–${num(x.b)}`;
  root.innerHTML = `<div class="progress-grid">
  <section class="card"><h2>${esc(t('Reading'))}</h2>${reading.total ? bars(t('Pages read each week'), weeks(reading.weeks), 'page', [t('Week'), t('Pages')]) : `<p>${esc(t('Pages you log in a Quran plan appear here.'))} <a href="${to('/plan')}">${esc(t('Make a plan'))}</a></p>`}${facts([[t('Pages logged altogether'), reading.total ? num(reading.total) : null], [t('Times finished'), reading.khatms ? num(reading.khatms) : null], [t('Your pace over the last four weeks'), reading.perDay ? t('{n} pages a day', { n: num(reading.perDay) }) : null], [t('At that pace the plan ends'), reading.finish ? date(reading.finish, { day: 'numeric', month: 'long', year: 'numeric' }) : null], [t('The day you read most'), reading.bestDay === null ? null : weekday(reading.bestDay)]])}</section>
  <section class="card"><h2>${esc(t('Memorising'))}</h2>${m.passages ? bars(t('Verses to revise in the next two weeks'), m.load.map((d) => ({ label: date(d.day, { weekday: 'short', day: 'numeric', month: 'short' }), n: d.verses })), 'verse', [t('Day'), t('Verses')]) : `<p>${esc(t('Passages you memorise appear here.'))} <a href="${to('/memorise')}">${esc(t('Add a passage'))}</a></p>`}${facts([[t('Passages you know'), m.passages ? num(m.passages) : null], [t('Verses in them'), m.verses ? num(m.verses) : null], [t('Revisions in the last four weeks'), m.passages ? num(m.reviews) : null], [t('Went well'), m.easy === null ? null : `${num(m.easy)}%`]])}${m.hard?.length ? `<h3>${esc(t('Worth another look'))}</h3><ul class="plain-list">${m.hard.map((x) => `<li><span>${esc(passage(x))}</span><b>${esc(t('repeated {n}', { n: num(x.again) }))}</b></li>`).join('')}</ul>` : ''}</section>
  <section class="card"><h2>${esc(t('Prayers you logged'))}</h2>${prayers ? `${bars(t('Prayers logged each week'), weeks(prayers), 'prayer', [t('Week'), t('Prayers')])}<p class="help">${esc(t('This counts only what you marked. An empty week can simply mean that you did not use the tracker.'))}</p>` : `<p>${esc(t('Prayers you mark appear here, if you sync them.'))}</p>`}</section>
  <section class="card"><h2>${esc(t('Learning'))}</h2>${facts([[t('30-day introduction'), l.introduction ? count(l.introduction, 'day') : null], [t('Foundations'), l.foundations ? count(l.foundations, 'lesson') : null], [t('Ramadan lessons'), l.ramadan ? count(l.ramadan, 'lesson') : null], [t('New Muslim Journey'), l.newMuslim ? num(l.newMuslim) : null]])}${l.introduction || l.foundations || l.ramadan || l.newMuslim ? '' : `<p>${esc(t('Lessons you finish appear here.'))}</p>`}</section></div>
  <p class="data-credit">${esc(t('Worked out from what you sync, when you opened this page. It is not kept, and nobody else can see it. If you stop A.D.S Plus, your records stay.'))}</p>`;
}
/** The security policy allows no styles written into the page, so sizes are set from here. */
const size = () => { for (const el of $$('[data-n]', root)) el.style.setProperty('--n', el.dataset.n); for (const el of $$('[data-v]', root)) el.style.setProperty('--v', el.dataset.v); };
async function open() {
  if (!(await gate('insights', root))) { root.hidden = false; note(t('Switched off at the moment'), t('The report is not available just now. Your records are not affected.'), [['/journey', t('My journey')]]); return; }
  const s = session(); if (!s) { note(t('Part of A.D.S Plus'), t('The report is made from the record in your account, so it needs one. Everything on your journey page stays free.'), [['/sign-in?next=/progress', t('Sign in')], ['/plans', t('See the plans')]]); return; }
  try { await sync().catch(() => { /* the copy on the server is used */ }); draw(...(await Promise.all([api(`/account/insights?today=${store.dayKey()}`, { token: session()?.token ?? s.token }), load('surahs')]))); size(); } catch (e) {
    if (e.status === 403) note(t('Part of A.D.S Plus'), app ? t('A.D.S Plus cannot be bought in the app. Your own record, tracker and plans stay free.') : t('Your own record, tracker and plans stay free, with or without it.'), [['/plans', t('See the plans')], ['/journey', t('My journey')]]); else if (e.status === 401) note(t('Please sign in again'), t('This device was signed out.'), [['/sign-in?next=/progress', t('Sign in')]]); else note(t('The report could not be made'), e.status ? e.message : t('The server could not be reached. Please try again in a minute.'), [['/journey', t('My journey')]]);
  }
}
open();
