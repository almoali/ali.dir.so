import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import { PublicError, invalid, unavailable } from './errors.js';
import { emailOk } from './accounts.js';
import { createAdmin } from './admin.js';
import { createUsage } from './usage.js';
import { extrasOf } from './plans.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
// The website's own files. Anything not matched here is never served, whatever is in the folder.
const PUBLIC = /^\/(?:$|ar\/$|ar\/[\w-]+(?:\.html)?$|(?:assets|surahs)\/[\w./-]+$|[\w-]+(?:\.html)?$|sitemap\.xml$|robots\.txt$|manifest\.webmanifest$|sw\.js$|favicon\.ico$)/;
const HOUR = 3_600_000;

const str = (v, name, { min = 0, max }) => {
  if (v === undefined || v === null || v === '') { if (min) throw invalid(`Please fill in the ${name}.`); return ''; }
  if (typeof v !== 'string') throw invalid(`The ${name} could not be read.`);
  const s = v.replace(/\u0000/g, '').trim();
  if (s.length < min) throw invalid(min > 1 ? `The ${name} is too short.` : `Please fill in the ${name}.`);
  if (s.length > max) throw new PublicError(400, 'too_long', `The ${name} is too long. The limit is ${max.toLocaleString('en-GB')} characters.`);
  return s;
};

export async function createApp({ config, guide, mailer, accounts = null, usage = null, log = () => {} }) {
  usage ??= await createUsage({ prices: config.prices, log });
  // What an administrator can change while the server runs. It can only lower the limits set on the server.
  let chosen = accounts ? (await accounts.settings()).guide ?? {} : {};
  const controls = { now: () => ({ paused: chosen.paused === true, dailyTotal: Math.min(chosen.dailyTotal ?? config.limits.totalDay, config.limits.totalDay) }), async set(o) { chosen = { ...chosen, ...o }; await accounts.set('guide', chosen); } };
  const features = () => ({ guide: guide.enabled && !controls.now().paused, questions: !!mailer, contact: !!mailer, accounts: !!accounts });
  const app = express();
  app.disable('x-powered-by'); app.set('trust proxy', config.onRender ? 1 : false);
  // Render sits behind Cloudflare, which sets this header itself, so a visitor cannot forge it there.
  const ip = (req) => ipKeyGenerator((config.onRender && req.get('cf-connecting-ip')) || req.ip || '0.0.0.0');

  app.use(helmet({
    contentSecurityPolicy: { useDefaults: false, directives: { defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'"], imgSrc: ["'self'", 'data:'], fontSrc: ["'self'"], connectSrc: ["'self'", 'https://api.web3forms.com'], mediaSrc: ['blob:', 'https://cdn.islamic.network'], objectSrc: ["'none'"], baseUri: ["'self'"], formAction: ["'self'"], frameAncestors: ["'none'"] } },
    crossOriginResourcePolicy: { policy: 'cross-origin' }, crossOriginEmbedderPolicy: false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }));

  const api = express.Router();
  api.use((req, res, next) => {
    const origin = req.get('origin'); res.vary('Origin'); res.set('cache-control', 'no-store');
    const own = origin && origin === `${req.protocol}://${req.get('host')}`;
    if (origin && !own && !config.origins.includes(origin)) return next(new PublicError(403, 'origin', 'This website is not allowed to use this service.'));
    if (origin) res.set({ 'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type, authorization', 'access-control-allow-methods': 'GET, POST, PUT, DELETE', 'access-control-max-age': '86400' });
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    return next();
  });
  const limited = (message) => (req, res, next) => next(new PublicError(429, 'rate_limited', message));
  const limiter = (windowMs, limit, message, extra = {}) => rateLimit({ windowMs, limit, standardHeaders: 'draft-8', legacyHeaders: false, keyGenerator: ip, handler: limited(message), ...extra });
  const body = express.json({ limit: '40kb' });
  const notABot = (b) => { if (b.website || !(Number(b.elapsed) >= 2000)) throw invalid('We could not accept that. Please reload the page and try again.'); };

  api.get('/health', (_, res) => res.json({ ok: true }));
  api.get('/status', (_, res) => res.json({ features: features() }));

  // ---- A.D.S Guide
  let running = 0;
  const perDay = limiter(24 * HOUR, config.limits.perVisitorDay, 'You have reached today’s limit for the Guide. Please come back tomorrow. The library and search are still open.');
  api.post('/guide',
    limiter(60_000, config.limits.perMinute, 'That is a lot of questions at once. Please wait a minute and try again.'),
    body,
    (req, _, next) => {
      const b = req.body ?? {};
      if (b.adult !== true) throw new PublicError(400, 'adult_required', 'Please confirm that you are 18 or over before using the Guide.');
      req.question = str(b.question, 'question', { min: 2, max: 1000 });
      if (b.history !== undefined && !Array.isArray(b.history)) throw invalid('The conversation could not be read.');
      req.history = (b.history ?? []).slice(-6).map((m) => { if (!m || !['user', 'guide'].includes(m.role) || typeof m.text !== 'string') throw invalid('The conversation could not be read.'); return { role: m.role, text: m.text.slice(0, 1500) }; });
      if (!guide.enabled) throw unavailable('The Guide is not switched on yet.');
      if (controls.now().paused) throw unavailable('The Guide is resting for now. The library and search are still open.');
      next();
    },
    perDay,
    async (req, res) => {
      if (usage.today('guide_questions') >= controls.now().dailyTotal) throw new PublicError(429, 'daily_limit', 'The Guide has reached its limit for today. Please try again tomorrow. The library and search are still open.');
      if (running >= config.limits.concurrent) throw new PublicError(503, 'busy', 'The Guide is busy. Please try again in a moment.');
      usage.add('guide_questions'); running++;
      const gone = new AbortController(); res.on('close', () => { if (!res.writableFinished) gone.abort(); });
      res.set({ 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' });
      const send = (o) => { if (!res.writableEnded && !gone.signal.aborted) res.write(`${JSON.stringify(o)}\n`); };
      try {
        const answer = await guide.ask({ question: req.question, history: req.history }, { stage: (stage, detail) => send({ type: 'stage', stage, ...(detail ? { detail } : {}) }), signal: gone.signal, spent: (u) => { usage.add('tokens_in', u?.total_input_tokens ?? 0); usage.add('tokens_out', (u?.total_output_tokens ?? 0) + (u?.total_thought_tokens ?? 0)); } });
        usage.add('guide_answers'); send({ type: 'answer', answer, remaining: req.rateLimit?.remaining });
      } catch (e) {
        if (!gone.signal.aborted) { usage.add('guide_failures'); if (!(e instanceof PublicError)) log({ error: 'guide', name: e?.name, status: e?.status }); send({ type: 'error', error: e instanceof PublicError ? { code: e.code, message: e.message } : { code: 'server', message: 'The Guide could not answer just now.' } }); }
      } finally { running--; res.end(); }
    });

  // ---- Mail to the administration
  const TOPICS = ['general', 'correction', 'technical', 'partnership'];
  const mailLimit = () => limiter(HOUR, 5, 'You have sent several messages in a short time. Please try again in an hour.', { skipFailedRequests: true });
  const deliver = async (message, res, kind) => { try { await mailer.send(message); usage.add(kind); } catch (e) { usage.add('mail_failures'); log({ error: 'mail', status: e?.status }); throw unavailable('The message could not be sent just now.'); } res.json({ ok: true }); };

  api.post('/questions', mailLimit(), body, async (req, res) => {
    const b = req.body ?? {};
    const question = str(b.question, 'question', { min: 10, max: 4000 });
    if (b.consent !== true) throw invalid('Please tick the box so we know you agree to send this.');
    const reply = str(b.replyEmail, 'email address', { max: 200 }); if (reply && !emailOk(reply)) throw invalid('Check the email address, or leave it empty.');
    notABot(b);
    const context = b.includeContext === true ? str(b.context, 'conversation', { max: 8000 }) : '';
    if (!mailer) throw unavailable('Private questions are not switched on yet.');
    await deliver({ subject: 'Private question from A.D.S Islam', replyTo: reply || undefined, text: [`Submitted: ${new Date().toUTCString()}`, `Reply to: ${reply || 'no email given'}`, '', 'QUESTION', question, ...(context ? ['', 'GUIDE CONVERSATION (the visitor chose to include this)', context] : []), '', '--', 'Sent with the visitor’s consent from the private question form on ali.dir.so.', 'The website does not keep a copy. Please treat it as confidential.'].join('\n') }, res, 'private_questions');
  });
  api.post('/contact', mailLimit(), body, async (req, res) => {
    const b = req.body ?? {};
    const message = str(b.message, 'message', { min: 5, max: 5000 }); const name = str(b.name, 'name', { max: 100 });
    const email = str(b.email, 'email address', { min: 3, max: 200 }); if (!emailOk(email)) throw invalid('Enter an email address, for example name@example.com.');
    const topic = TOPICS.includes(b.topic) ? b.topic : 'general'; notABot(b);
    if (!mailer) throw unavailable('The contact form is not switched on yet.');
    await deliver({ subject: `A.D.S Islam website: ${topic}`, replyTo: email, text: [`Submitted: ${new Date().toUTCString()}`, `From: ${name || 'no name given'} <${email}>`, `Topic: ${topic}`, '', message].join('\n') }, res, 'contact_messages');
  });

  // ---- Optional accounts
  if (accounts) {
    const token = (req) => /^Bearer ([\w-]{20,80})$/.exec(req.get('authorization') ?? '')?.[1];
    const signedIn = async (req, _, next) => { req.session = await accounts.session(token(req)); if (!req.session) throw new PublicError(401, 'signed_out', 'Please sign in again.'); req.user = req.session.id; next(); };
    api.post('/account/code', limiter(HOUR, 6, 'Too many codes were requested. Please try again in an hour.'), body, async (req, res) => { try { await accounts.sendCode(req.body?.email); } catch (e) { if (e instanceof PublicError) throw e; log({ error: 'code', status: e?.status }); throw unavailable('The code could not be sent just now. Please try again later.'); } res.json({ ok: true }); });
    // With a code: sign in, open an account, or set a new password. Without one: a password sign-in.
    api.post('/account/session', limiter(15 * 60_000, 15, 'Too many attempts. Please wait a few minutes.'), body, async (req, res) => {
      const b = req.body ?? {};
      if (b.code === undefined) { const t = await accounts.signInWithPassword(b.email, b.password); usage.add('sign_ins'); res.json({ token: t }); return; }
      const create = b.create === true; if (create && b.adult !== true) throw new PublicError(400, 'adult_required', 'Please confirm that you are 18 or over.');
      const { token: t, made } = await accounts.signIn(b.email, b.code, { create, ...(b.password !== undefined ? { password: b.password } : {}) }); usage.add('sign_ins'); if (made) usage.add('accounts_created'); res.json({ token: t, created: made });
    });
    api.delete('/account/session', signedIn, async (req, res) => { await accounts.signOut(token(req)); res.json({ ok: true }); });
    const sync = limiter(60_000, 30, 'Please wait a moment before syncing again.');
    api.get('/account', sync, signedIn, async (req, res) => { const { email, role, created, hasPassword, plan } = req.session; res.json({ email, role, created, hasPassword, plan, extras: extrasOf(plan), devices: await accounts.devices(req.user) }); });
    api.delete('/account/others', sync, signedIn, async (req, res) => { await accounts.signOutOthers(req.user, token(req)); res.json({ ok: true }); });
    api.get('/account/export', limiter(HOUR, 10, 'Please wait before asking for another copy.'), signedIn, async (req, res) => res.json(await accounts.everything(req.user)));
    api.get('/account/progress', sync, signedIn, async (req, res) => res.json(await accounts.synced(req.user)));
    api.put('/account/progress', sync, signedIn, express.json({ limit: '300kb' }), async (req, res) => { const rev = await accounts.saveProgress(req.user, req.body?.data, req.body?.base); res.json({ ok: true, rev }); });
    api.delete('/account', signedIn, async (req, res) => { await accounts.remove(req.user); usage.add('accounts_deleted'); res.json({ ok: true }); });
    api.use('/admin', createAdmin({ accounts, usage, config, features, signedIn, controls, limiter: limiter(60_000, 60, 'Please wait a moment.') }));
  }
  api.use((_, __, next) => next(new PublicError(404, 'not_found', 'There is nothing at this address.')));
  app.use('/api', api);

  // ---- The website, for local work and for the Render address
  app.get('/ar', (req, res, next) => (req.path === '/ar' ? res.redirect(301, '/ar/') : next()));
  app.use((req, res, next) => { let p; try { p = decodeURIComponent(req.path); } catch { p = ''; } if (!PUBLIC.test(p) || p.includes('..') || p.includes('/.')) return res.status(404).sendFile(join(ROOT, '404.html')); return next(); });
  app.use(express.static(ROOT, { extensions: ['html'], dotfiles: 'ignore', index: 'index.html', redirect: false }));
  app.use((_, res) => { if (existsSync(join(ROOT, '404.html'))) res.status(404).sendFile(join(ROOT, '404.html')); else res.sendStatus(404); });

  app.use((e, req, res, _next) => {
    const known = e instanceof PublicError; const status = known ? e.status : e?.type === 'entity.too.large' ? 413 : e?.status >= 400 && e?.status < 500 ? 400 : 500;
    if (status === 500) log({ error: 'unhandled', name: e?.name, path: req.path });
    if (res.headersSent) { res.end(); return; }
    res.status(status).json({ error: known ? { code: e.code, message: e.message } : status === 413 ? { code: 'too_long', message: 'That is too long to send.' } : status === 400 ? { code: 'invalid', message: 'The request could not be read.' } : { code: 'server', message: 'Something went wrong on our side. Please try again.' } });
  });
  return app;
}
