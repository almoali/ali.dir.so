import * as store from './store.js';
import { keep, session, sync } from './sync.js';
import { $, $$, closeOnBackdrop, esc, icon, load, status, toast } from './ui.js';
import { NAMES, PRAYERS, clock, next, placeDate, remaining, settings, timesFor } from './prayer-core.js';
import { addDays, hijri, hijriText, long, short, nextOccurrence, shift } from './hijri.js';
import { all as allFasts, fasted, fastedIn, missed, nextVoluntary, openDay, toMakeUp } from './fasts.js';
import { cited, comma, count, lang, locale, num, surahName, t, to } from './i18n.js';
import { statusOf } from './plan-core.js';
import { due } from './hifz-core.js';
import { LENGTH, state, stepOf } from './change-core.js';
import { size } from './library-core.js';
import { PLAN } from './identity.js';

const week = () => Array.from({ length: 7 }, (_, i) => addDays(new Date(), i - 6));
const meter = (el, pct) => $('.meter i', el)?.style.setProperty('--w', `${pct}%`);
const link = (href, text) => `<a class="text-link" href="${to(href)}">${esc(text)}${icon('right')}</a>`;
const stat = (big, small) => `<p class="stat"><b>${esc(big)}</b>${esc(small)}</p>`;
const safe = (f) => { try { f(); } catch (e) { console.warn('One part of the journey page could not be shown.', e); } };

function today() {
  const place = settings(); const now = new Date(); const d = place ? placeDate(place, now) : now; const name = store.get('profile', {}).name; const key = store.dayKey(d); const log = store.get('prayers', {})[key] ?? {}; const x = place ? timesFor(place, d) : null;
  $('[data-jt-hello]').textContent = name ? t('Assalamu alaikum, {name}', { name }) : t('Assalamu alaikum'); $('[data-jt-date]').textContent = long(d); $('[data-jt-hijri]').textContent = hijriText(d) ?? '';
  const n = place ? next(place, now) : null; $('[data-jt-next]').innerHTML = n ? esc(`${t(NAMES[n.key])} ${clock(n.at, place)}`) : `<a class="btn btn-gold btn-small" href="${to('/prayer')}">${esc(t('Set your location'))}</a>`; $('[data-jt-in]').textContent = n ? t('in {time}, {place}', { time: remaining(n.at - now), place: place.name }) : '';
  $('[data-jt-prayers]').innerHTML = PRAYERS.map((p) => { const early = x && x[p] > now && !log[p]; // a tick made too early can still be taken back
    return `<button type="button" data-t="${p}" data-k="${key}" aria-pressed="${!!log[p]}"${early ? ' disabled' : ''}>${icon('check')}<span>${esc(t(NAMES[p]))}</span>${x ? `<small>${clock(x[p], place)}</small>` : ''}</button>`; }).join('');
}
$('[data-jt-prayers]').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (!b) return; const { t: p, k } = b.dataset; store.update('prayers', {}, (x) => { x[k] = { ...x[k], [p]: !x[k]?.[p] }; return x; }); paint(); const again = $(`[data-t="${p}"]`); (again.disabled ? $('[data-t]:not(:disabled)') : again)?.focus(); });

/** Where the Quran was left: [address, words], or null when nothing was read yet. */
function lastRead() {
  const r = store.get('reading', {}).last; const page = store.get('mushaf', {}).page;
  if (r && !(lang === 'ar' && page > 1)) return [`/surahs/${Number(r.s)}#v${Number(r.a)}`, t('Continue {name}, verse {n}', { name: surahName(r.s, r.name), n: num(Number(r.a)) })];
  return page ? [`/mushaf?p=${Number(page)}`, t('Continue at page {n}', { n: num(page) })] : null;
}
let chat = null; // the last Guide conversation, once it is known
function goOn(titles) {
  const learn = store.get('learn', {}); const n = Object.keys(learn).length; const day = titles.findIndex((_, i) => !learn[i + 1]) + 1; const revise = due(store.get('hifz', {}).items ?? [], store.dayKey()).length; const place = lastRead(); const ok = (u) => typeof u === 'string' && /^\/(?!\/)/.test(u);
  const list = [place && ['book', t('Quran'), ...place], ...store.get('recent', []).filter((x) => ok(x.u)).slice(0, 2).map((x) => [x.k === 'hadith' ? 'scroll' : 'list', x.k === 'hadith' ? t('Hadith') : t('Article'), x.u, x.t]), n > 0 && day > 0 && ['path', t('Learning'), `/learn#day-${day}`, t('Day {n}: {title}', { n: num(day), title: lang === 'ar' ? t('the introduction') : titles[day - 1] })], revise > 0 && ['target', t('Memorisation'), '/memorise', t('{n} to revise today', { n: count(revise, 'passage') })], chat && ['chat', t('A.D.S Guide'), `/guide?chat=${encodeURIComponent(chat.id)}`, chat.title || t('Conversation')]].filter(Boolean);
  $('[data-j-go]').hidden = !list.length; $('[data-j-go-list]').innerHTML = list.map(([i, kind, u, text]) => `<li><a href="${esc(to(u))}">${icon(i)}<span><small>${esc(kind)}</small><strong dir="auto">${esc(text)}</strong></span>${icon('right')}</a></li>`).join('');
}

async function paint() {
  safe(today);
  const days = week(); const log = store.get('prayers', {});
  $('[data-ptable]').innerHTML = `<thead><tr><td></td>${days.map((d, i) => `<th scope="col"${i === 6 ? ' class="is-today"' : ''}>${i === 6 ? esc(t('Today')) : d.toLocaleDateString(locale, { weekday: 'short' })}</th>`).join('')}</tr></thead><tbody>${PRAYERS.map((p) => `<tr><th scope="row">${esc(t(NAMES[p]))}</th>${days.map((d) => { const k = store.dayKey(d); const on = !!log[k]?.[p]; return `<td><button type="button" data-k="${k}" data-p="${p}" aria-pressed="${on}" aria-label="${esc(t(NAMES[p]))}${comma}${d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}">${icon('star')}</button></td>`; }).join('')}</tr>`).join('')}</tbody>`;

  safe(() => {
    const plan = store.get('plan'); const r = store.get('reading', {}); const marks = store.get('bookmarks', []).length; const box = $('[data-j-quran]'); const place = lastRead(); const last = place ? link(...place) : link('/aboutquran', t('Begin reading'));
    if (plan) { const s = statusOf(plan, store.dayKey()); box.innerHTML = `${stat(s.finished ? t('Finished') : s.todayLeft ? t('Pages {a} to {b}', { a: num(s.first), b: num(s.last) }) : t('Done for today'), t('{p} of {q} pages read', { p: num(s.read), q: num(s.total) }))}<div class="meter"><i></i></div>${link('/plan', t('Open my plan'))}<br>${last}`; meter(box, s.percent); } else { const surahs = Object.keys(r.read ?? {}).length; box.innerHTML = `${stat(num(surahs), t('surahs opened and read from'))}<p class="help">${esc(count(marks, 'bookmark'))}</p>${last}<br>${link('/plan', t('Make a reading plan'))}`; }
  });

  const titles = await load('learn').catch(() => []); safe(() => goOn(titles));
  safe(() => {
    const learn = store.get('learn', {}); const found = store.get('found', {}); const p = store.get('profile', {}); const n = Object.keys(learn).length; const f = Object.keys(found).length; const box = $('[data-j-learn]'); const nextDay = titles.findIndex((_, i) => !learn[i + 1]) + 1; const keys = new Set(week().map((d) => store.dayKey(d)));
    const active = new Set([...Object.values(learn), ...Object.values(found), ...Object.values(store.get('lessons', {}))].filter((k) => keys.has(k))).size; const second = f && (!n || n === 30 || f > n);
    const aim = p.days ? `<p class="help">${esc(t('Your aim: {n} minutes, {d} days a week. This week: {a}.', { n: num(p.minutes), d: num(p.days), a: count(active, 'day') }))}</p>` : '';
    box.innerHTML = second ? `${stat(`${num(f)} / ${num(20)}`, t('Foundations lessons'))}<div class="meter"><i></i></div>${aim}${link('/foundations', t('Open Foundations'))}` : `${stat(`${num(n)} / ${num(30)}`, t('days of the introduction done'))}<div class="meter"><i></i></div>${aim}${link(`/learn${nextDay ? `#day-${nextDay}` : ''}`, !n ? t('Begin day 1') : nextDay ? t('Day {n}: {title}', { n: num(nextDay), title: lang === 'ar' ? t('the introduction') : titles[nextDay - 1] }) : t('Look back over it'))}`;
    box.insertAdjacentHTML('beforeend', `<br>${link('/paths', p.level ? t('Change my path') : t('Find my path'))}`); meter(box, second ? (f / 20) * 100 : (n / 30) * 100);
  });

  const goals = await load('change').catch(() => []);
  safe(() => {
    const c = store.get('change'); const box = $('[data-j-change]'); if (!c?.start) { box.innerHTML = `<p>${esc(t('Choose a few goals and take one small step a day.'))}</p>${link('/thirty-days', t('Choose my goals'))}`; return; }
    const key = store.dayKey(); const s = state(c, key); const done = c.done?.[key] ?? [];
    box.innerHTML = `<p class="help">${esc(t('Day {a} of {b}', { a: num(s.day), b: num(LENGTH) }))}</p><ul class="j-tasks">${c.goals.map((g) => { const x = goals.find((y) => y.id === g.id); const text = x ? t(x.steps[stepOf(x, s.week, g.level)]) : g.text; return `<li><button type="button" class="int-do" data-goal="${esc(g.id)}" aria-pressed="${done.includes(g.id)}" aria-label="${esc(t('Done today: {x}', { x: text }))}">${icon('check')}</button><span>${esc(text)}</span></li>`; }).join('')}</ul>${link('/thirty-days', s.reviewDue ? t('Your weekly review is ready') : t('Open my 30 days'))}`;
  });
  safe(() => {
    const items = store.get('hifz', {}).items ?? []; const n = due(items, store.dayKey()).length; const box = $('[data-j-hifz]');
    box.innerHTML = items.length ? `${stat(num(n), n ? t('to revise today') : t('Nothing to revise today'))}${link('/memorise', t('Open memorisation'))}` : `<p>${esc(t('Keep track of what you memorise, and when to revise it.'))}</p>${link('/memorise', t('Add a first passage'))}`;
  });
  safe(() => {
    const f = allFasts(); const key = store.dayKey(); const v = f[key]; const y = hijri(new Date())?.y; const inYear = fastedIn((h) => h?.y === y).length; const up = toMakeUp(); const n = nextVoluntary(); const names = { monthu: t('Monday or Thursday'), white: t('White days'), shawwal: t('Six of Shawwal'), arafah: t('Arafah'), ashura: t('Ashura') };
    const soon = Object.entries(n).filter(([, x]) => x && x.days > 0).sort((a, b) => a[1].days - b[1].days)[0];
    $('[data-j-fast]').innerHTML = `${stat(num(inYear), t('logged this Hijri year'))}${up ? `<p class="help">${esc(t('To make up: {n}', { n: count(up, 'day') }))}</p>` : ''}<p><button type="button" class="btn btn-quiet btn-small" data-fast-today>${esc(fasted(v) ? t('Fasting today') : missed(v) ? t('Today is recorded') : t('Record today'))}</button></p>${soon ? `<p class="help">${esc(t('Next voluntary fast: {name}, {date}', { name: names[soon[0]], date: short(soon[1].date) }))}</p>` : ''}${link('/ramadan', t('Ramadan and fasting'))}`;
  });
  safe(() => {
    const best = store.get('quiz', {}).best ?? {}; const levels = Object.entries(best);
    $('[data-j-quiz]').innerHTML = `${levels.length ? levels.map(([k, v]) => `<p>${esc(t('{level}: best {n} of 10', { level: t(k[0].toUpperCase() + k.slice(1)), n: num(Number(v)) }))}</p>`).join('') : `<p class="help">${esc(t('No rounds yet.'))}</p>`}${link('/quiz', t('Open the quiz'))}`;
  });
  const events = await load('events').catch(() => []);
  safe(() => {
    if (!hijri(new Date())) return; const list = events.map((e) => ({ ...e, ...nextOccurrence(e.m, e.d) })).filter((e) => e.date).sort((a, b) => a.date - b.date).slice(0, 3);
    $('[data-j-dates]').innerHTML = list.map((e) => `<li><strong>${esc(t(e.title))}</strong><span>${short(e.date)}${comma}${esc(e.days === 0 ? t('today') : t('in {n}', { n: count(e.days, 'day') }))}</span></li>`).join('') + (shift() ? '' : `<li class="help">${esc(t('Dates can move by a day or two with the moon.'))}</li>`);
  });
  const duas = await load('duas').catch(() => []);
  safe(() => {
    const h = new Date().getHours(); const g = h >= 21 || h < 4 ? 'sleep' : 'morning-evening'; const list = duas.filter((d) => d.group === g && !(h >= 12 && d.id === 'morning')); const d = list[Math.floor(Date.now() / 864e5) % list.length]; if (!d) return;
    $('[data-j-dua]').innerHTML = `<p class="help">${esc(g === 'sleep' ? t('Before sleep') : h < 12 ? t('This morning') : t('This evening'))}</p><p class="dua-ar" lang="ar" dir="rtl">${esc(d.ar)}</p>${lang === 'ar' ? '' : `<p>${esc(d.en)}</p>`}<p class="help">${esc(cited(d.src))}</p>${link(`/duas#${d.id}`, t('More duas'))}`;
  });

  const now = store.dayKey(); const keys = days.map((d) => store.dayKey(d)); const list = store.get('intentions', []);
  $('[data-intentions]').innerHTML = list.map((i) => `<li><button type="button" class="int-do" data-int="${esc(i.id)}" aria-pressed="${!!i.done?.[now]}" aria-label="${esc(t('Done today: {x}', { x: i.text }))}">${icon('check')}</button><span class="int-text">${esc(i.text)}<br><span class="int-week">${esc(t('{n} in the last week', { n: count(keys.filter((k) => i.done?.[k]).length, 'day') }))}</span></span><button type="button" class="icon-btn" data-int-del="${esc(i.id)}" aria-label="${esc(t('Remove: {x}', { x: i.text }))}">${icon('close')}</button></li>`).join('');
}
$('[data-j-change]').addEventListener('click', (e) => { const b = e.target.closest('[data-goal]'); if (!b) return; const id = b.dataset.goal; const key = store.dayKey(); store.update('change', {}, (c) => { const x = new Set(c.done?.[key] ?? []); if (x.has(id)) x.delete(id); else x.add(id); const done = { ...c.done, [key]: [...x] }; if (!x.size) delete done[key]; return { ...c, done }; }); paint().then(() => $(`[data-goal="${CSS.escape(id)}"]`)?.focus()); });
$('[data-j-fast]').addEventListener('click', (e) => { if (e.target.closest('[data-fast-today]')) openDay(store.dayKey(), paint); });

// What to show, and in which order
const grid = $('[data-j-cards]'); const sheet = $('[data-custom-sheet]'); const csl = $('[data-cs-list]'); const ids = $$('[data-card]').map((c) => c.dataset.card);
function arrange() {
  const d = store.get('dash', {}); const order = [...(d.order ?? []).filter((x) => ids.includes(x)), ...ids.filter((x) => !(d.order ?? []).includes(x))]; const hide = new Set(d.hide ?? []);
  order.forEach((id) => { const c = $(`[data-card="${id}"]`); c.hidden = hide.has(id); grid.append(c); const li = $(`[data-cs="${id}"]`); $('input', li).checked = !hide.has(id); csl.append(li); });
  $$('li', csl).forEach((li, i, l) => { $('[data-up]', li).disabled = i === 0; $('[data-down]', li).disabled = i === l.length - 1; });
}
const keepDash = () => { store.set('dash', { order: $$('[data-cs]').map((l) => l.dataset.cs), hide: $$('[data-cs]').filter((l) => !$('input', l).checked).map((l) => l.dataset.cs) }); arrange(); };
$('[data-custom]').addEventListener('click', () => { $('#cs-name').value = store.get('profile', {}).name ?? ''; sheet.showModal(); }); closeOnBackdrop(sheet); $('[data-x]', sheet).addEventListener('click', () => sheet.close()); $('[data-cs-done]').addEventListener('click', () => sheet.close());
$('#cs-name').addEventListener('input', (e) => { store.update('profile', {}, (p) => { const { name: _, ...rest } = p; const v = e.target.value.trim().slice(0, 40); return v ? { ...rest, name: v } : rest; }); today(); });
csl.addEventListener('change', keepDash);
csl.addEventListener('click', (e) => { const b = e.target.closest('[data-up], [data-down]'); if (!b) return; const li = b.closest('li'); if ('up' in b.dataset) li.previousElementSibling?.before(li); else li.nextElementSibling?.after(li); keepDash(); (b.disabled ? $('[data-up]:enabled, [data-down]:enabled', li) : b).focus(); });
arrange(); setInterval(() => safe(today), 20000);

$('[data-ptable]').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; const { k, p } = b.dataset; store.update('prayers', {}, (x) => { x[k] = { ...x[k], [p]: !x[k]?.[p] }; return x; }); b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); });
$('[data-add-intention]').addEventListener('submit', (e) => { e.preventDefault(); const i = $('#intention'); const text = i.value.trim(); if (!text) return; if (store.get('intentions', []).length >= 8) { toast(t('Eight is plenty. Remove one first.')); return; } store.update('intentions', [], (l) => [...l, { id: crypto.randomUUID().slice(0, 8), text: text.slice(0, 80), done: {} }]); i.value = ''; paint(); });
$('[data-intentions]').addEventListener('click', (e) => {
  const d = e.target.closest('[data-int]'); const x = e.target.closest('[data-int-del]'); const today = store.dayKey();
  if (d) { store.update('intentions', [], (l) => l.map((i) => (i.id === d.dataset.int ? { ...i, done: { ...i.done, [today]: !i.done?.[today] } } : i))); paint().then(() => $(`[data-int="${CSS.escape(d.dataset.int)}"]`)?.focus()); }
  if (x) { store.update('intentions', [], (l) => l.filter((i) => i.id !== x.dataset.intDel)); paint(); }
});

const msg = $('[data-data-msg]'); const say = (text, bad) => { msg.textContent = text; msg.className = `form-msg ${bad ? 'is-bad' : 'is-ok'}`; };
$('[data-export]').addEventListener('click', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ site: 'ali.dir.so', saved: new Date().toISOString(), data: store.copyable() }, null, 2)], { type: 'application/json' })); a.download = `ads-islam-${store.dayKey()}.json`; a.click(); say(t('A copy was saved to your downloads.')); });
$('[data-import]').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; try { if (f.size > 2e6) throw new Error('too big'); const j = JSON.parse(await f.text()); store.restore(j.data ?? j); await paint(); say(t('Your copy was restored.')); } catch { say(t('That file is not a copy from this page.'), true); } e.target.value = ''; });
$('[data-wipe]').addEventListener('click', () => { if (!confirm(t('Delete your progress, prayers, bookmarks, settings and Guide conversations from this browser? This cannot be undone.'))) return; const was = session(); keep(null); store.wipe(); paint(); arrange(); say(was ? t('Everything on this device was deleted, and you were signed out here. Your account keeps its copy.') : t('Everything on this device was deleted.')); account(); });

// The account itself lives on its own page. Here is only whether this record is synced.
const acc = $('[data-j-account]');
function account() {
  const x = session(); $('[data-j-kept]').textContent = x ? t('Your progress is saved in your account, and a copy stays in this browser. What you marked as private stays here only.') : t('Everything on this page is stored in this browser. If you clear your browser data it will be lost, so keep a copy if it matters to you.');
  acc.innerHTML = x ? `<p>${esc(x.plan ? t('Signed in as {email}. Your plan: {plan}.', { email: x.email, plan: PLAN[x.plan] ?? x.plan }) : t('Signed in as {email}.', { email: x.email }))} ${esc(t('In your library: {n}.', { n: count(size(), 'item') }))}</p><p class="btn-row"><button type="button" class="btn btn-quiet" data-sync>${icon('refresh')}${esc(t('Sync now'))}</button><a class="btn btn-quiet" href="${to('/account')}">${icon('user')}${esc(t('Account and settings'))}</a></p>` : `<p>${esc(t('An account keeps your progress on more than one device. You do not need one.'))}</p><p class="btn-row"><a class="btn btn-quiet" href="${to('/register')}">${icon('user')}${esc(t('Create an account'))}</a><a class="btn btn-quiet" href="${to('/sign-in')}">${esc(t('Sign in'))}</a></p>`;
}
async function syncNow() { try { if (await sync()) { await paint(); arrange(); say(t('Synced just now.')); } } catch (e) { account(); say(e.status === 401 ? t('Please sign in again.') : t('Could not sync. Your progress is still safe on this device.'), true); } }
acc.addEventListener('click', (e) => { if (e.target.closest('[data-sync]')) syncNow(); });
await paint();
import('./guide-store.js').then(async (g) => { chat = (await g.list()).find((c) => !c.archived) ?? null; if (chat) { const titles = await load('learn').catch(() => []); safe(() => goOn(titles)); } }).catch(() => { /* the rest of the page does not need it */ });
if (session()) { account(); syncNow(); } else status().then((x) => { if (x?.features?.accounts) account(); });
