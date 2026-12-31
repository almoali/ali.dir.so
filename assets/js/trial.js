// The free trial of A.D.S Plus: what it is, before anyone starts it. Every number and date comes from the server.
import { $, api, esc, icon } from './ui.js';
import { session } from './sync.js';
import { money, said } from './identity.js';
import { count, locale, num, t, to } from './i18n.js';

export const BENEFIT = { guide_more_questions: (o) => t('{n} questions to the Guide a day', { n: num(o.guide.member) }), insights: () => t('A private progress report made from your own records'), similar_verses_all: () => t('Every pair of similar verses, to practise with') };
const full = (v) => new Date(v).toLocaleString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' });
/** "3 days and 1 day before it ends, and when it has ended", from the reminders that are really set. */
const reminders = (list) => { const before = list.filter((d) => d > 0).map((d) => count(d, 'day')); const words = new Intl.ListFormat(locale).format(before); return before.length ? list.includes(0) ? t('Email me {days} before it ends, and when it has ended', { days: words }) : t('Email me {days} before it ends', { days: words }) : t('Email me when it has ended'); };

/** Shows the offer in `box`, or nothing when this person cannot have it. `started` runs once the server has started it. */
export function offerTrial(box, o, started) {
  const x = o.trial; box.hidden = !x?.open || x.eligible === false; if (box.hidden) { box.innerHTML = ''; return; }
  const facts = [[t('Begins'), t('At once, when you press the button')], [t('Ends'), session() ? full(x.ends) : t('{days} after you start', { days: count(x.days, 'day') })], [t('Price'), t('{price}. We do not ask for a card.', { price: money(x.charge) })], [t('At the end'), t('You go back to Free by yourself. Nothing renews, nothing is charged, and nothing you saved is deleted.')], [t('To keep it'), x.after ? t('A.D.S Plus costs {price} a month. You would have to choose it and pay for it yourself.', { price: money(x.after.amount, x.after.currency) }) : t('A.D.S Plus cannot be bought yet.')], [t('How often'), t('Once for each person')]];
  box.innerHTML = `<h2 id="tr-h">${esc(t('Try A.D.S Plus free for {days}', { days: count(x.days, 'day') }))}</h2><ul class="plain-list">${x.benefits.filter((b) => BENEFIT[b]).map((b) => `<li>${icon('check')}<span>${esc(BENEFIT[b](o))}</span></li>`).join('')}</ul><dl class="trial-facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${session() ? `<form data-trial novalidate><label class="check"><input type="checkbox" name="agree"><span>${esc(t('I have read this, and I want to start the trial now.'))}</span></label>${x.remind.length ? `<label class="check"><input type="checkbox" name="remind"><span>${esc(reminders(x.remind))}</span></label>` : ''}<p class="btn-row"><button class="btn btn-primary" type="submit">${esc(t('Start the free trial'))}</button></p><p class="form-msg" data-trial-msg role="status"></p></form>` : `<p class="btn-row"><a class="btn btn-primary" href="${to('/register')}?next=/plans">${esc(t('Create a free account to try it'))}</a></p>`}`;
  $('[data-trial]', box)?.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target; const say = (m) => { const p = $('[data-trial-msg]', f); p.textContent = m; p.className = 'form-msg is-bad'; }; if (!f.agree.checked) { say(t('Please confirm that you have read how the trial works.')); f.agree.focus(); return; }
    const b = $('[type=submit]', f); b.disabled = true; try { await started(await api('/account/trial', { method: 'POST', token: session().token, body: { agree: true, remind: !!f.remind?.checked } })); } catch (err) { say(said(err)); b.disabled = false; }
  });
}
/** While it runs: when it ends, the reminders, and a button to end it now. */
export function runningTrial(box, x, changed) {
  box.innerHTML = `<p>${esc(t('Your free trial ends on {date}. Then you go back to Free by yourself, and nothing is charged.', { date: full(x.ends) }))}</p><label class="check"><input type="checkbox" data-trial-remind${x.remind ? ' checked' : ''}><span>${esc(t('Remind me by email before it ends'))}</span></label><p class="btn-row"><button type="button" class="btn btn-quiet" data-trial-stop>${esc(t('End the trial now'))}</button></p>`;
  const call = async (method, body, text) => { try { await changed(await api('/account/trial', { method, token: session().token, body }), text); } catch (e) { await changed(null, said(e)); } };
  $('[data-trial-remind]', box).addEventListener('change', (e) => call('PUT', { remind: e.target.checked }, t('Saved.'))); $('[data-trial-stop]', box).addEventListener('click', () => { if (confirm(t('End the trial now? It cannot be started again. Nothing you saved is deleted.'))) call('DELETE', undefined, t('Your trial has ended. You have the free plan.')); });
}
