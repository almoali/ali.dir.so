// Everything under /api/account. Each route that touches someone's data begins with `signedIn`, and uses
// only the number found there. No route takes a person's number from the request.
import { readFileSync } from 'node:fs';
import express from 'express';
import { deviceName } from '../accounts.js';
import { PublicError, invalid, unavailable } from '../errors.js';
import { TOPICS } from '../support.js';
import { insights } from '../insights.js';

const HOUR = 3_600_000;
export function accountRoutes({ api, accounts, conversations, billing, family, support, oidc, usage, rules, trial, live, limiter, body, str, signedIn, token, siteOf, open, note, mailer, log }) {
  const device = (req) => deviceName(req.get('user-agent')); const lang = (b) => (b?.lang === 'ar' ? 'ar' : 'en');
  // Counted for each account, because a family or a school often shares one address. The wider limit is for the address.
  const wait = 'Please wait a moment before syncing again.'; const sync = [limiter(60_000, 600, wait), signedIn, limiter(60_000, 60, wait, { keyGenerator: (req) => `account:${req.user}` })]; const act = limiter(HOUR, 40, 'Too many attempts. Please wait a few minutes.');
  const adult = (b) => { if (b.adult !== true) throw new PublicError(400, 'adult_required', 'Please confirm that you are 18 or over.'); if (b.terms !== true) throw new PublicError(400, 'terms_required', 'Please agree to the Terms of Service and the Privacy Policy.'); if (!open().registration) throw unavailable('New accounts cannot be opened at the moment. You can still sign in.'); };
  const began = (made) => { usage.add('sign_ins'); if (made) usage.add('accounts_created'); };

  // ---- Signing in
  // Each email address gets one code a minute and ten a day (accounts.js). This is for the internet address, which a family, a school or a mosque often shares.
  api.post('/account/code', limiter(HOUR, 20, 'Too many codes were requested. Please try again in an hour.'), body, async (req, res) => {
    const b = req.body ?? {}; try { await accounts.sendCode(b.email, { why: ['create', 'reset'].includes(b.why) ? b.why : 'in', lang: lang(b) }); } catch (e) { if (e instanceof PublicError) throw e; log({ error: 'code', status: e?.status }); note('mail', 'a code could not be sent'); throw unavailable('The code could not be sent just now. Please try again later.'); }
    res.json({ ok: true });
  });
  // With a code: sign in, open an account, or set a new password. With a link: set a new password. Otherwise a password.
  api.post('/account/session', limiter(15 * 60_000, 30, 'Too many attempts. Please wait a few minutes.'), body, async (req, res) => {
    const b = req.body ?? {};
    try {
      if (b.link !== undefined) { const t = await accounts.resetWithLink(b.link, b.password, { device: device(req) }); began(false); res.json({ token: t }); return; }
      if (b.code === undefined) { const t = await accounts.signInWithPassword(b.email, b.password, { device: device(req) }); began(false); res.json({ token: t }); return; }
      const create = b.create === true; if (create) adult(b);
      const { token: t, made } = await accounts.signIn(b.email, b.code, { create, name: str(b.name, 'name', { max: 80 }), lang: lang(b), device: device(req), ...(b.password !== undefined ? { password: b.password } : {}) }); began(made); res.json({ token: t, created: made });
    } catch (e) { if (e instanceof PublicError && ['invalid', 'use_code', 'link'].includes(e.code)) { usage.add('sign_in_failures'); note(e.code === 'use_code' ? 'locked' : 'sign_in', await accounts.numberOf(b.email)); } throw e; }
  });
  api.delete('/account/session', signedIn, async (req, res) => { await accounts.signOut(token(req)); res.json({ ok: true }); });

  // ---- Google and Apple. The browser arrives here itself, not a script; see oidc.js for the three steps.
  const ways = limiter(15 * 60_000, 30, 'Too many attempts. Please wait a few minutes.'); const provider = (req) => { if (!oidc?.on(req.params.provider)) throw new PublicError(404, 'off', 'This way to sign in is not switched on.'); return req.params.provider; };
  api.get('/auth/:provider/start', ways, async (req, res) => {
    const p = provider(req); let to; try { to = await oidc.start(p, { challenge: req.query.challenge, site: String(req.query.site ?? ''), lang: req.query.lang }); } catch (e) { if (e instanceof PublicError) throw e; log({ error: p, name: e?.name, code: e?.code }); note('provider', `${p}: could not be reached`); to = oidc.away('failed', { site: String(req.query.site ?? ''), lang: req.query.lang }); }
    res.redirect(303, to);
  });
  api.post('/account/identities/:provider', ways, signedIn, body, async (req, res) => res.json({ url: await oidc.start(provider(req), { challenge: req.body?.challenge, site: String(req.get('origin') ?? ''), lang: req.session.lang, user: req.user }) }));
  api.delete('/account/identities/:provider', act, signedIn, async (req, res) => { await accounts.unlink(req.user, req.params.provider); res.json({ ok: true }); });
  api.post('/auth/collect', ways, body, async (req, res) => {
    const b = req.body ?? {};
    if (b.kind === 'new') { const { profile: p } = await oidc.collect(b.code, b.verifier, 'new', false); res.json({ finish: { email: p.email, name: p.name, prove: !p.sure } }); return; }
    if (b.kind === 'link') { const s = await accounts.session(token(req)); if (!s) throw new PublicError(401, 'signed_out', 'Please sign in again.'); const h = await oidc.collect(b.code, b.verifier, 'link'); if (h.user !== s.id) throw new PublicError(400, 'expired', 'That sign-in took too long or was already used. Please try again.'); await accounts.link(s.id, h.profile); res.json({ linked: h.profile.provider }); return; }
    const { user } = await oidc.collect(b.code, b.verifier, 'in'); began(false); res.json({ token: await accounts.begin(user, 'provider', device(req)) });
  });
  /** The first time: the person sees the name and address, agrees, and only then is there an account. */
  api.post('/auth/finish', ways, body, async (req, res) => {
    const b = req.body ?? {}; adult(b); const name = str(b.name, 'name', { max: 80 }); const { profile } = await oidc.collect(b.code, b.verifier, 'new', false);
    if (profile.sure) { const user = await accounts.createWithIdentity(profile, { name, lang: lang(b) }); await oidc.collect(b.code, b.verifier, 'new'); began(true); res.json({ token: await accounts.begin(user, 'provider', device(req)), created: true }); return; }
    const { token: t, made, user } = await accounts.signIn(profile.email, b.emailCode, { create: true, name, lang: lang(b), device: device(req) }); await oidc.collect(b.code, b.verifier, 'new'); await accounts.link(user, profile); began(made); res.json({ token: t, created: made });
  });

  // ---- The account
  api.get('/account', sync, async (req, res) => { const { sid, email, name, role, created, hasPassword, plan, via, until } = req.session; res.json({ id: req.user, email, name, lang: req.session.lang, role, created, hasPassword, plan, via, until, extras: rules.extrasOf(plan), guidePerDay: rules.guideLimit(plan), trial: await trial.of(req.user), identities: await accounts.identities(req.user), providers: oidc?.providers() ?? [], devices: await accounts.devices(req.user, sid) }); });
  api.put('/account', act, signedIn, body, async (req, res) => { const b = req.body ?? {}; await accounts.update(req.user, { ...(b.name !== undefined ? { name: str(b.name, 'name', { max: 80 }) } : {}), ...(b.lang !== undefined ? { lang: b.lang } : {}) }); live.tell(req.user, 'account', req.session.sid); res.json({ ok: true }); });
  api.post('/account/email', act, signedIn, body, async (req, res) => { try { await accounts.startMove(req.session, req.body?.email, req.body?.password); } catch (e) { if (e instanceof PublicError) throw e; note('mail', 'an address change could not be sent'); throw unavailable('The code could not be sent just now. Please try again later.'); } res.json({ ok: true }); });
  api.put('/account/email', act, signedIn, body, async (req, res) => res.json({ email: await accounts.finishMove(req.session, req.body ?? {}) }));
  api.delete('/account/others', act, signedIn, async (req, res) => { await accounts.signOutOthers(req.user, token(req)); live.end(req.user, req.session.sid); res.json({ ok: true }); });
  api.delete('/account/devices/:id', act, signedIn, async (req, res) => { if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) throw invalid('That device was not found.'); await accounts.signOutOne(req.user, req.params.id); live.end(req.user, req.session.sid); res.json({ ok: true }); });
  api.get('/account/progress', sync, async (req, res) => res.json(await accounts.synced(req.user)));
  api.put('/account/progress', sync, express.json({ limit: '900kb' }), async (req, res) => { const rev = await accounts.saveProgress(req.user, req.body?.data, req.body?.base); live.tell(req.user, 'progress', req.session.sid); res.json({ ok: true, rev }); });
  /** One line stays open while a page is in view, so that a change on another device arrives by itself. */
  api.get('/account/live', limiter(60_000, 300, 'Please wait a moment.'), signedIn, limiter(60_000, 20, 'Please wait a moment.', { keyGenerator: (req) => `live:${req.user}` }), async (req, res) => { if (!live.join(req.user, req.session.sid, res)) throw new PublicError(503, 'busy', 'Please wait a moment.'); live.greet(res, await accounts.rev(req.user).catch(() => undefined)); });

  // ---- What A.D.S Plus adds. The plan is checked here, whatever a page shows.
  const extra = (feature, key) => (req, _, next) => next(!rules.on(key, req.user) ? new PublicError(404, 'off', 'This part is not switched on.') : rules.allowed(req.session.plan, feature) ? undefined : new PublicError(403, 'plan', 'This is part of A.D.S Plus.'));
  api.get('/account/insights', sync, extra('insights', 'insights'), async (req, res) => { const today = String(req.query.today ?? ''); if (!/^\d{4}-\d\d-\d\d$/.test(today) || Math.abs(Date.parse(today) - accounts.now()) > 3 * 864e5) throw invalid('That date could not be read.'); res.json(insights(await accounts.progress(req.user), today)); });
  let similar; api.get('/account/similar-verses', sync, extra('similar_verses_all', 'similar_verses'), (_, res) => { similar ??= readFileSync(new URL('../../data/similar.json', import.meta.url), 'utf8'); res.type('json').send(similar); });
  api.get('/account/export', limiter(HOUR, 10, 'Please wait before asking for another copy.'), signedIn, async (req, res) => { const { subscription, payments } = await billing.mine(req.user); res.json({ ...(await accounts.everything(req.user)), subscription, payments, trial: await trial.of(req.user), family: await family.of(req.user), conversations: await conversations.all(req.user), helpRequests: await support.of(req.user) }); });
  api.delete('/account', act, signedIn, async (req, res) => {
    try { await billing.endFor(req.user); } catch { throw new PublicError(503, 'subscription', 'Your membership could not be ended just now, so your account was not deleted. Please try again in a few minutes.'); }
    await accounts.remove(req.user); live.end(req.user); usage.add('accounts_deleted'); res.json({ ok: true });
  });
  api.post('/account/support', limiter(HOUR, 5, 'You have sent several messages in a short time. Please try again in an hour.'), signedIn, body, async (req, res) => {
    const text = str(req.body?.message, 'message', { min: 10, max: 3000 }); const topic = req.body?.topic; if (!TOPICS.includes(topic)) throw invalid('Please choose a topic.');
    await support.ask(req.user, topic, text); mailer?.send({ subject: 'A.D.S Islam: someone asked for help with an account', text: 'A new help request is waiting on the administration page, under Help requests.' }).catch(() => note('mail', 'the notice about a help request could not be sent')); res.json({ ok: true });
  });

  // ---- Guide conversations
  const talk = limiter(60_000, 60, 'Please wait a moment.'); const big = express.json({ limit: '2mb' });
  api.get('/account/conversations', talk, signedIn, async (req, res) => res.json({ rows: await conversations.list(req.user, typeof req.query.q === 'string' ? req.query.q : '') }));
  api.post('/account/conversations', limiter(HOUR, 10, 'Please wait a moment.'), signedIn, big, async (req, res) => res.json({ added: await conversations.bring(req.user, req.body?.conversations) }));
  api.delete('/account/conversations', talk, signedIn, async (req, res) => { await conversations.clear(req.user); live.tell(req.user, 'conversations', req.session.sid); res.json({ ok: true }); });
  api.get('/account/conversations/:id', talk, signedIn, async (req, res) => res.json(await conversations.get(req.user, req.params.id)));
  api.put('/account/conversations/:id', talk, signedIn, body, async (req, res) => { await conversations.change(req.user, req.params.id, req.body ?? {}); live.tell(req.user, 'conversations', req.session.sid); res.json({ ok: true }); });
  api.delete('/account/conversations/:id', talk, signedIn, async (req, res) => { await conversations.remove(req.user, req.params.id); live.tell(req.user, 'conversations', req.session.sid); res.json({ ok: true }); });

  // ---- Membership
  const pay = limiter(HOUR, 30, 'Too many attempts. Please wait a few minutes.');
  api.get('/plans', limiter(60_000, 60, 'Please wait a moment.'), async (req, res) => { const t = token(req); const s = t ? await accounts.session(t) : null; res.json({ ...(await billing.offer(s)), trial: await trial.offer(s) }); });
  const changed = async (req, res, state) => { live.tell(req.user, 'account', req.session.sid); res.json({ trial: state, plan: (await accounts.membership.of(req.user)).plan }); };
  api.post('/account/trial', pay, signedIn, body, async (req, res) => { const state = await trial.start(req.session, { agree: req.body?.agree, remind: req.body?.remind }); usage.add('trials_started'); await changed(req, res, state); });
  api.put('/account/trial', pay, signedIn, body, async (req, res) => { if (typeof req.body?.remind !== 'boolean') throw invalid('That setting could not be read.'); await changed(req, res, await trial.remind(req.user, req.body.remind)); });
  api.delete('/account/trial', pay, signedIn, async (req, res) => changed(req, res, await trial.stop(req.session)));
  api.get('/account/membership', talk, signedIn, async (req, res) => { if (req.query.fresh === '1') await billing.refresh(req.user).catch(() => { /* the last known state is shown */ }); res.json({ ...(await billing.mine(req.user)), trial: await trial.of(req.user), family: await family.of(req.user) }); });
  api.post('/account/membership/checkout', pay, signedIn, body, async (req, res) => res.json({ url: await billing.checkout(req.session, req.body?.plan, req.body?.period, siteOf(req)) }));
  api.put('/account/membership', pay, signedIn, body, async (req, res) => { const b = req.body ?? {}; res.json(b.action === 'cancel' ? await billing.cancel(req.user) : b.action === 'keep' ? await billing.resume(req.user) : await billing.change(req.user, b.plan, b.period)); });
  api.post('/account/membership/card', pay, signedIn, async (req, res) => res.json({ url: await billing.portal(req.session, siteOf(req)) }));
  api.get('/account/payments/:id/receipt', pay, signedIn, async (req, res) => res.json({ url: await billing.receipt(req.user, req.params.id) }));
  api.post('/account/family', pay, signedIn, body, async (req, res) => { try { await family.invite(req.session, req.body?.email); } catch (e) { if (e instanceof PublicError) throw e; note('mail', 'an invitation could not be sent'); throw unavailable('The invitation could not be sent just now. Please try again later.'); } res.json(await family.of(req.user)); });
  api.post('/account/family/look', pay, signedIn, body, async (req, res) => res.json(await family.look(req.session, req.body?.invitation)));
  api.post('/account/family/accept', pay, signedIn, body, async (req, res) => { await family.accept(req.session, req.body?.invitation); res.json({ ok: true }); });
  api.delete('/account/family/me', pay, signedIn, async (req, res) => { await family.leave(req.user); res.json({ ok: true }); });
  api.delete('/account/family/:id', pay, signedIn, async (req, res) => { await family.remove(req.user, req.params.id); res.json(await family.of(req.user)); });
}

/** Called by other servers, or by a page of Apple's. These come before the check that a request is from our own website. */
export function outsideRoutes({ api, billing, oidc, usage, note, limiter }) {
  const back = async (req, res, params) => { if (!oidc?.on(req.params.provider)) throw new PublicError(404, 'off', 'This way to sign in is not switched on.'); const { to, failed } = await oidc.finish(req.params.provider, params); if (failed) { usage.add('sign_in_failures'); note('provider', `${req.params.provider}: ${failed}`); } res.set('cache-control', 'no-store').redirect(303, to); };
  const ways = limiter(15 * 60_000, 60, 'Too many attempts. Please wait a few minutes.');
  api.get('/auth/google/callback', ways, (req, res) => { req.params.provider = 'google'; return back(req, res, new URL(req.originalUrl, 'http://x').searchParams); });
  api.post('/auth/apple/callback', ways, express.text({ type: 'application/x-www-form-urlencoded', limit: '20kb' }), (req, res) => { req.params.provider = 'apple'; return back(req, res, new URLSearchParams(typeof req.body === 'string' ? req.body : '')); });
  api.post('/webhooks/payments', limiter(60_000, 600, 'Please wait a moment.'), express.raw({ type: () => true, limit: '1mb' }), async (req, res) => {
    try { const result = await billing.receive(Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0), req.headers); if (/unknown|no such|dispute|refund/.test(result)) note('payment', result); res.json({ ok: true }); } catch (e) { note('payment', e.code === 'signature' ? 'a message with a wrong signature was refused' : 'a message could not be handled and will be sent again'); throw e; }
  });
}
