import { $, $$, api, esc } from './ui.js';
import { t } from './i18n.js';

// This key is meant to be public: it only lets a form deliver mail to the site's own inbox.
const WEB3FORMS_KEY = '0f83027f-b956-409c-8e00-b9ec3c60ce1d';
const INBOX = 'admin@ali.dir.so';
const opened = Date.now();
const mailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

function fail(input, text) { const e = document.getElementById(input.getAttribute('aria-describedby').split(' ').at(-1)); e.textContent = text; if (text) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); return text ? input : null; }
const say = (form, html, kind = '') => { const m = $('.form-msg', form); m.className = `form-msg${kind ? ` is-${kind}` : ''}`; m.innerHTML = html; };
const mailto = (subject, body) => `mailto:${INBOX}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.slice(0, 1500))}`;
async function busy(form, run) { const b = $('button[type="submit"]', form); const was = b.textContent; b.disabled = true; b.textContent = t('Sending…'); try { await run(); } finally { b.disabled = false; b.textContent = was; } }

let ctx = null;
try { ctx = JSON.parse(sessionStorage.getItem('ads.context')); } catch { /* none */ }

// General message
const cf = $('[data-contact-form]');
const topic = new URLSearchParams(location.search).get('topic');
if (topic && [...cf.topic.options].some((o) => o.value === topic)) cf.topic.value = topic;
if (ctx?.kind === 'report') cf.message.value = `${t('Something is wrong with this answer:')}\n\n\n---\n${ctx.text}`.slice(0, 4000);
cf.addEventListener('submit', async (e) => {
  e.preventDefault();
  const bad = [fail(cf.email, mailOk(cf.email.value.trim()) ? '' : t('Enter an email address, for example name@example.com.')), fail(cf.message, cf.message.value.trim().length >= 5 ? '' : t('Write a short message first.'))].filter(Boolean);
  if (bad.length) { bad[0].focus(); return; }
  const body = { topic: cf.topic.value, name: cf.name.value.trim(), email: cf.email.value.trim(), message: cf.message.value.trim(), website: cf.website.value, elapsed: Date.now() - opened };
  await busy(cf, async () => {
    try { await api('/contact', { method: 'POST', body, timeout: 25000 }); } catch (err) {
      if (['invalid', 'rate_limited'].includes(err.code)) { say(cf, esc(err.message), 'bad'); return; }
      // The server is asleep or email is not set up there yet: use the form service instead.
      try {
        const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ access_key: WEB3FORMS_KEY, subject: `A.D.S Islam: ${body.topic}`, name: body.name || 'Website visitor', email: body.email, message: body.message, botcheck: body.website }), signal: AbortSignal.timeout(20000) });
        const j = await r.json(); if (!r.ok || j.success !== true) throw new Error('not accepted');
      } catch { say(cf, `${esc(t('Your message was not sent.'))} <a href="${esc(mailto(`Website: ${body.topic}`, body.message))}">${esc(t('Send it by email instead'))}</a>`, 'bad'); return; }
    }
    cf.message.value = ''; say(cf, esc(t('Thank you. Your message was sent.')), 'ok');
  });
});

// Private question
const pf = $('[data-private-form]'); const include = pf.includeContext; const box = $('[data-context]');
if (ctx?.kind === 'private') { box.hidden = false; $('[data-context-text]').textContent = ctx.text; pf.question.value = ctx.question ?? ''; }
function summary() { $('[data-summary]').innerHTML = [t('Your question'), include.checked ? t('The Guide conversation shown above') : '', pf.replyEmail.value.trim() ? esc(t('Your reply email: {email}', { email: pf.replyEmail.value.trim() })) : '', t('The date and time')].filter(Boolean).map((x) => `<li>${x}</li>`).join(''); }
$$('input', pf).forEach((i) => i.addEventListener('input', summary)); summary();
pf.addEventListener('submit', async (e) => {
  e.preventDefault();
  const mail = pf.replyEmail.value.trim();
  const bad = [fail(pf.question, pf.question.value.trim().length >= 10 ? '' : t('Write your question first, in a sentence or two.')), fail(pf.replyEmail, !mail || mailOk(mail) ? '' : t('Check the email address, or leave it empty.')), fail(pf.consent, pf.consent.checked ? '' : t('Please tick the box so we know you agree to send this.'))].filter(Boolean);
  if (bad.length) { bad[0].focus(); return; }
  const body = { question: pf.question.value.trim(), replyEmail: mail || undefined, includeContext: include.checked && !!ctx, context: include.checked && ctx ? ctx.text.slice(0, 8000) : undefined, consent: true, website: pf.website.value, elapsed: Date.now() - opened };
  await busy(pf, async () => {
    try {
      await api('/questions', { method: 'POST', body, timeout: 70000 });
      pf.reset(); box.hidden = true; try { sessionStorage.removeItem('ads.context'); } catch { /* ignore */ } ctx = null; summary();
      say(pf, esc(`${t('Your question was emailed to the A.D.S Islam administration.')}${mail ? ` ${t('If they are able to reply, it will come to the address you gave.')}` : ''}`), 'ok');
    } catch (err) {
      if (['invalid', 'rate_limited'].includes(err.code)) say(pf, esc(err.message), 'bad');
      else say(pf, `${esc(t('Your question was not sent, and nothing was shared. You can try again later.'))} <a href="${esc(mailto('Private question', body.question))}">${esc(t('Send it from your own email instead'))}</a>`, 'bad');
    }
  });
});
