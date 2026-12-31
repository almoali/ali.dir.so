// The plans page. Every price, benefit and number here comes from the server.
import { $, $$, api, esc, icon } from './ui.js';
import { session } from './sync.js';
import { PLAN, money, said, speaker } from './identity.js';
import { locale, num, t, to } from './i18n.js';
import { BENEFIT, offerTrial, runningTrial } from './trial.js';
import { published } from './remote.js';

const say = speaker($('[data-plan-msg]')); let every = 'month'; let offer; let mine = null;
const FOR = { free: t('For everyone, for good.'), plus: t('For regular study with the Guide.'), family: t('For a household, with a private account each.') };
const free = () => [t('The Quran, hadith, duas and every lesson'), t('Prayer times, qibla, calendar and Ramadan tools'), t('Plans, memorisation, your library and an account'), t('{n} questions to the Guide a day', { n: num(asks('free')) }), ...more('free')];
const has2 = (plan, key) => offer.plans.find((p) => p.plan === plan)?.benefits.includes(key); const more = (plan) => ['insights', 'similar_verses_all'].filter((k) => has2(plan, k)).map((k) => BENEFIT[k](offer)); const asks = (plan) => (has2(plan, 'guide_more_questions') ? offer.guide.member : offer.guide.free);
const extra = (plan) => ({ plus: [t('Everything in Free'), t('{n} questions to the Guide a day', { n: num(asks('plus')) }), ...more('plus')], family: [t('Everything in Free'), t('{n} questions a day for each person', { n: num(asks('family')) }), ...more('family'), t('Seats for you and {n} more adults', { n: num(offer.seats) }), t('Private accounts: nobody sees anyone else’s activity')] })[plan];
const live = () => mine?.subscription && mine.subscription.accessUntil && new Date(mine.subscription.accessUntil) > new Date() ? mine.subscription : null;
const day = (v) => new Date(v).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });

function button(plan, price) {
  const s = live(); const seat = mine?.access.via === 'family'; const has = seat ? 'family' : mine?.access.plan ?? null;
  if (plan === 'free') return !session() ? `<a class="btn btn-quiet btn-wide" href="${to('/register')}">${esc(t('Create a free account'))}</a>` : has === 'free' ? `<p class="plan-here">${icon('check')}${esc(t('Your plan'))}</p>` : '';
  if (s && s.plan === plan && s.period === every) return `<p class="plan-here">${icon('check')}${esc(t('Your plan'))}</p>`;
  if (has === plan && !s) return `<p class="plan-here">${icon('check')}${esc(t('Your plan'))}</p>`;
  if (seat || !price?.ready || !(offer.open || s)) return '';
  if (s) return s.endsAtRenewal ? `<a class="btn btn-quiet btn-wide" href="${to('/account')}#plan">${esc(t('Manage my plan'))}</a>` : `<button type="button" class="btn btn-quiet btn-wide" data-change="${plan}">${esc(t('Change to this plan'))}</button>`;
  return session() ? `<button type="button" class="btn btn-primary btn-wide" data-buy="${plan}">${esc(t('Choose {plan}', { plan: PLAN[plan] }))}</button>` : `<a class="btn btn-primary btn-wide" href="${to('/register')}?next=/plans">${esc(t('Create an account to begin'))}</a>`;
}
async function get() { const token = session()?.token; [offer, mine] = await Promise.all([api('/plans', { token }), token ? api('/account/membership', { token }).catch(() => null) : null]); }
const again = async (_, text) => { await get(); paint(); if (text) say(text); };
function paint() {
  const cards = $('[data-plan-cards]'); $('[data-period]').hidden = !offer.plans.some((p) => p.prices.some((x) => x.period === 'year')); for (const b of $$('[data-every]')) b.setAttribute('aria-pressed', String(b.dataset.every === every));
  cards.innerHTML = offer.plans.map(({ plan, prices }) => { const p = prices.find((x) => x.period === every) ?? prices[0]; return `<section class="plan-card plan-${plan}" aria-labelledby="pl-${plan}"><h2 id="pl-${plan}">${esc(PLAN[plan])}</h2><p class="plan-for">${esc(FOR[plan])}</p><p class="plan-price">${plan === 'free' ? `<b>${esc(money(0).replace(/[.٫][0٠]+/, ''))}</b>` : `<b>${esc(money(p.amount, p.currency))}</b> <span>${esc(p.period === 'year' ? t('a year') : t('a month'))}</span>`}</p><ul class="plain-list">${(plan === 'free' ? free() : extra(plan)).map((x) => `<li>${icon('check')}<span>${esc(x)}</span></li>`).join('')}</ul>${button(plan, p)}</section>`; }).join('');
  const yes = `${icon('check')}<span class="sr">${esc(t('Included'))}</span>`; const no = `<span aria-hidden="true">–</span><span class="sr">${esc(t('Not included'))}</span>`;
  const rows = [[t('Quran, hadith, duas, lessons'), yes, yes, yes], [t('Prayer, calendar and Ramadan tools'), yes, yes, yes], [t('Tasbih, 99 Names, evening check and other daily tools'), yes, yes, yes], [t('Account, plans and library'), yes, yes, yes], [t('Saved Guide conversations'), yes, yes, yes], [t('Questions to the Guide a day'), num(asks('free')), num(asks('plus')), t('{n} each', { n: num(asks('family')) })], ...[['insights', t('Private progress report')], ['similar_verses_all', t('Every pair of similar verses')]].map(([k, l]) => [l, ...['free', 'plus', 'family'].map((p) => (has2(p, k) ? yes : no))]), [t('People'), num(1), num(1), t('Up to {n}', { n: num(offer.seats + 1) })], [t('Seats with private accounts'), no, no, yes]];
  const box = $('[data-trial-box]'); if (mine?.trial?.active) { box.hidden = false; runningTrial(box, mine.trial, again); box.insertAdjacentHTML('afterbegin', `<h2 id="tr-h">${esc(t('Your free trial'))}</h2>`); } else offerTrial(box, offer, async () => { await again(true, t('Your trial has started. Enjoy it.')); });
  $('[data-cmp]').innerHTML = rows.map(([h, ...c]) => `<tr><th scope="row">${esc(h)}</th>${c.map((x) => `<td>${x}</td>`).join('')}</tr>`).join(''); $('[data-compare]').hidden = false;
}
const run = async (b, work) => { b.disabled = true; say(t('One moment…')); try { await work(); } catch (e) { say(said(e), true); b.disabled = false; } };
$('[data-plan-cards]').addEventListener('click', (e) => {
  const b = e.target.closest('[data-buy], [data-change]'); if (!b) return; const token = session()?.token;
  if (b.dataset.buy) { run(b, async () => location.assign((await api('/account/membership/checkout', { method: 'POST', token, body: { plan: b.dataset.buy, period: every } })).url)); return; }
  const s = live(); const order = offer.plans.map((p) => p.plan); const price = (p, q) => offer.plans.find((x) => x.plan === p)?.prices.find((x) => x.period === q); const up = order.indexOf(b.dataset.change) * 10 + (every === 'year') > order.indexOf(s.plan) * 10 + (s.period === 'year'); const p = price(b.dataset.change, every);
  if (!confirm(up ? t('Change to {plan} for {price}? It starts now, and the difference for the rest of this period is charged today.', { plan: PLAN[b.dataset.change], price: money(p.amount, p.currency) }) : t('Change to {plan} for {price}? It starts on {date}. Until then you keep what you have.', { plan: PLAN[b.dataset.change], price: money(p.amount, p.currency), date: day(s.renews) }))) return;
  run(b, async () => { mine = { ...mine, ...(await api('/account/membership', { method: 'PUT', token, body: { plan: b.dataset.change, period: every } })) }; paint(); say(up ? t('Your plan was changed.') : t('Your plan changes on {date}.', { date: day(s.renews) })); });
});
$('[data-period]').addEventListener('click', (e) => { const b = e.target.closest('[data-every]'); if (b) { every = b.dataset.every; paint(); } });

try {
  await get();
  published().then((all) => { const own = all.filter((x) => x.kind === 'plan'); for (const x of own) if (FOR[x.slug]) FOR[x.slug] = x.summary || x.title; if (own.length) paint(); }).catch(() => { /* the usual words stay */ }); addEventListener('ads:account', () => again());
  if (mine?.subscription?.period === 'year') every = 'year'; paint(); say(offer.test ? t('Test mode: you see the buttons because you are an administrator. No real money is taken.') : offer.open ? t('Prices include VAT. You can cancel at any time.') : t('Paid plans are not open yet, so nothing can be bought. Everything in Free is available now.'));
} catch { say(t('Paid plans are not open at the moment, and nothing is charged. Everything on this website is free to use.')); }
