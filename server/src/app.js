import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import { PublicError, invalid, unavailable } from './errors.js';
import { emailOk } from './accounts.js';
import { createAdmin } from './admin.js';
import { createBilling } from './billing/billing.js';
import { createConversations } from './conversations.js';
import { createFamily } from './family.js';
import { createOidc } from './oidc.js';
import { createLive } from './live.js';
import { createRules } from './rules.js';
import { accountRoutes, outsideRoutes } from './routes/account.js';
import { publicRoutes } from './routes/public.js';
import { createSupport } from './support.js';
import { createTrial } from './trial.js';
import { createUsage } from './usage.js';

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

export async function createApp({ config, guide, mailer, accounts = null, usage = null, payments = null, log = () => {} }) {
  usage ??= await createUsage({ prices: config.prices, log });
  // What an administrator can change while the server runs. It can only lower the limits set on the server.
  let chosen = accounts ? (await accounts.settings()).guide ?? {} : {};
  const controls = { now: () => ({ paused: chosen.paused === true, dailyTotal: Math.min(chosen.dailyTotal ?? config.limits.totalDay, config.limits.totalDay) }), async set(o) { chosen = { ...chosen, ...o }; await accounts.set('guide', chosen); } };
  // Switches for the owner: new accounts, and new purchases. Turning one off never affects what people already have.
  let switches = accounts ? (await accounts.settings()).switches ?? {} : {};
  const open = () => ({ registration: switches.registration !== false, selling: config.payments.open && switches.selling !== false, sellingSwitch: switches.selling !== false });
  const flip = async (o) => { switches = { ...switches, ...o }; await accounts.set('switches', switches); };
  const rules = createRules({ saved: accounts ? (await accounts.settings()).rules : {}, limits: config.limits, save: (v) => { if (!accounts) throw unavailable('There is no database to keep this in.'); return accounts.set('rules', v); } });
  const note = (kind, detail) => { accounts?.note(kind, detail).catch((e) => log({ error: 'events', name: e?.name })); };
  const now = accounts?.now ?? Date.now; const parts = { accounts, mailer, rules, site: config.site, contact: config.mail.to, now };
  const conversations = accounts && createConversations(parts); const family = accounts && createFamily(parts); const support = accounts && createSupport(parts); const trial = accounts && createTrial(parts); const live = createLive();
  // Loaded only with a database: it holds the whole library, so that verses in a text can be filled in.
  const content = accounts && (await import('./content.js')).createContent({ db: accounts.db, now });
  const billing = accounts && createBilling({ accounts, provider: payments, allowedToSell: () => open().selling, rules, changed: (user) => live.tell(user, 'account'), now });
  const oidc = accounts && createOidc({ settings: config, accounts, base: config.base, sites: [...config.origins, ...(config.base ? [config.base] : [])], apps: config.appOrigins ?? [], insecure: config.insecureProvider === true, now });
  const features = () => ({ guide: guide.enabled && !controls.now().paused, questions: !!mailer, contact: !!mailer, accounts: !!accounts });
  const app = express();
  app.disable('x-powered-by'); app.locals.live = live; app.locals.jobs = { reminders: () => trial?.tell() ?? 0 }; app.set('trust proxy', config.onRender ? 1 : false);
  // Render sits behind Cloudflare, which sets this header itself, so a visitor cannot forge it there.
  const ip = (req) => ipKeyGenerator((config.onRender && req.get('cf-connecting-ip')) || req.ip || '0.0.0.0');

  app.use(helmet({
    contentSecurityPolicy: { useDefaults: false, directives: { defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'"], imgSrc: ["'self'", 'data:'], fontSrc: ["'self'"], connectSrc: ["'self'", 'https://api.web3forms.com'], mediaSrc: ['blob:', 'https://cdn.islamic.network'], objectSrc: ["'none'"], baseUri: ["'self'"], formAction: ["'self'"], frameAncestors: ["'none'"] } },
    crossOriginResourcePolicy: { policy: 'cross-origin' }, crossOriginEmbedderPolicy: false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }));

  const api = express.Router();
  const limited = (message) => (req, res, next) => next(new PublicError(429, 'rate_limited', message));
  const limiter = (windowMs, limit, message, extra = {}) => rateLimit({ windowMs, limit, standardHeaders: 'draft-8', legacyHeaders: false, keyGenerator: ip, handler: limited(message), ...extra });
  const body = express.json({ limit: '40kb' });
  if (accounts) outsideRoutes({ api, billing, oidc, usage, note, limiter });
  api.use((req, res, next) => {
    const origin = req.get('origin'); res.vary('Origin'); res.set('cache-control', 'no-store');
    const own = origin && origin === `${req.protocol}://${req.get('host')}`;
    if (origin && !own && ![...config.origins, ...config.appOrigins].includes(origin)) return next(new PublicError(403, 'origin', 'This website is not allowed to use this service.'));
    if (origin) res.set({ 'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type, authorization', 'access-control-allow-methods': 'GET, POST, PUT, DELETE', 'access-control-max-age': '86400' });
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    return next();
  });
  const token = (req) => /^Bearer ([\w-]{20,80})$/.exec(req.get('authorization') ?? '')?.[1];
  const signedIn = async (req, _, next) => { req.session = await accounts.session(token(req)); if (!req.session) throw new PublicError(401, 'signed_out', 'Please sign in again.'); req.user = req.session.id; next(); };
  /** The website a request came from, among the allowed ones, for links that lead back to it. */
  const siteOf = (req) => { const origin = req.get('origin'); return config.origins.includes(origin) || (origin && origin === config.base) ? origin : config.site; };
  const notABot = (b) => { if (b.website || !(Number(b.elapsed) >= 2000)) throw invalid('We could not accept that. Please reload the page and try again.'); };

  api.get('/health', (_, res) => res.json({ ok: true, ...(config.version ? { version: config.version } : {}) }));
  api.get('/status', (_, res) => res.json({ features: features(), ...(accounts ? { registration: open().registration, providers: oidc.providers() } : {}) }));

  // ---- A.D.S Guide
  let running = 0;
  const member = (req) => rules.allowed(req.session?.plan, 'guide_more_questions');
  // A visitor is counted by address. Someone whose plan includes more questions is counted by account.
  const perDay = limiter(24 * HOUR, (req) => rules.guideLimit(req.session?.plan ?? 'free'), 'You have reached today’s limit for the Guide. Please come back tomorrow. The library and search are still open.', { keyGenerator: (req) => (member(req) ? `member:${req.session.id}` : ip(req)) });
  api.post('/guide',
    limiter(60_000, config.limits.perMinute, 'That is a lot of questions at once. Please wait a minute and try again.'),
    body,
    async (req, _, next) => {
      const b = req.body ?? {};
      if (b.adult !== true) throw new PublicError(400, 'adult_required', 'Please confirm that you are 18 or over before using the Guide.');
      req.question = str(b.question, 'question', { min: 2, max: 1000 });
      if (b.history !== undefined && !Array.isArray(b.history)) throw invalid('The conversation could not be read.');
      req.history = (b.history ?? []).slice(-6).map((m) => { if (!m || !['user', 'guide'].includes(m.role) || typeof m.text !== 'string') throw invalid('The conversation could not be read.'); return { role: m.role, text: m.text.slice(0, 1500) }; });
      if (!guide.enabled) throw unavailable('The Guide is not switched on yet.');
      if (controls.now().paused) throw unavailable('The Guide is resting for now. The library and search are still open.');
      const t = accounts && token(req); req.session = t ? await accounts.session(t) : null;
      // Nothing is kept unless the person asked for it with this question. The conversation is then read from their account.
      req.save = b.save === true && !!accounts; if (req.save && !req.session) throw new PublicError(401, 'signed_out', 'Please sign in again.');
      if (req.save && b.conversation) { req.conversation = String(b.conversation); req.history = await conversations.context(req.session.id, req.conversation); }
      next();
    },
    perDay,
    async (req, res) => {
      const paid = member(req); const counted = paid ? 'guide_questions_members' : 'guide_questions';
      if (paid ? controls.now().dailyTotal === 0 || usage.today(counted) >= config.limits.membersDay : usage.today(counted) >= controls.now().dailyTotal) throw new PublicError(429, 'daily_limit', 'The Guide has reached its limit for today. Please try again tomorrow. The library and search are still open.');
      if (running >= config.limits.concurrent) throw new PublicError(503, 'busy', 'The Guide is busy. Please try again in a moment.');
      usage.add(counted); running++;
      const gone = new AbortController(); res.on('close', () => { if (!res.writableFinished) gone.abort(); });
      res.set({ 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' });
      const send = (o) => { if (!res.writableEnded && !gone.signal.aborted) res.write(`${JSON.stringify(o)}\n`); };
      try {
        const answer = await guide.ask({ question: req.question, history: req.history }, { stage: (stage, detail) => send({ type: 'stage', stage, ...(detail ? { detail } : {}) }), signal: gone.signal, spent: (u) => { usage.add('tokens_in', u?.total_input_tokens ?? 0); usage.add('tokens_out', (u?.total_output_tokens ?? 0) + (u?.total_thought_tokens ?? 0)); } });
        // If saving fails the answer still arrives, and the page says that it was not saved.
        let saved; if (req.save && !gone.signal.aborted) saved = await conversations.add(req.session.id, req.conversation, req.question, answer).catch((e) => { if (!(e instanceof PublicError)) { log({ error: 'saving a conversation', name: e?.name }); note('server', 'a conversation could not be saved'); } return { failed: e instanceof PublicError ? e.message : 'This answer could not be saved in your account.' }; });
        usage.add('guide_answers'); if (saved && !saved.failed) live.tell(req.session.id, 'conversations', req.session.sid); send({ type: 'answer', answer, remaining: req.rateLimit?.remaining, ...(saved?.failed ? { notSaved: saved.failed } : saved ? { conversation: saved.conversation, id: saved.messages[1].id } : {}) });
      } catch (e) {
        if (!gone.signal.aborted) { usage.add('guide_failures'); if (!(e instanceof PublicError)) { log({ error: 'guide', name: e?.name, status: e?.status }); note('guide', `${e?.name ?? 'Error'} ${e?.status ?? ''}`.trim()); } send({ type: 'error', error: e instanceof PublicError ? { code: e.code, message: e.message } : { code: 'server', message: 'The Guide could not answer just now.' } }); }
      } finally { running--; res.end(); }
    });

  // ---- Mail to the administration
  const TOPICS = ['general', 'correction', 'technical', 'partnership'];
  const mailLimit = () => limiter(HOUR, 5, 'You have sent several messages in a short time. Please try again in an hour.', { skipFailedRequests: true });
  const deliver = async (message, res, kind) => { try { await mailer.send(message); usage.add(kind); } catch (e) { usage.add('mail_failures'); log({ error: 'mail', status: e?.status }); note('mail', 'a message from a form could not be sent'); throw unavailable('The message could not be sent just now.'); } res.json({ ok: true }); };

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

  // ---- Switches, notices and content
  publicRoutes({ api, accounts, rules, content, limiter, token });

  // ---- Optional accounts
  if (accounts) {
    accountRoutes({ api, accounts, conversations, billing, family, support, oidc, usage, rules, trial, live, limiter, body, str, signedIn, token, siteOf, open, note, mailer, log });
    api.use('/admin', createAdmin({ accounts, billing, family, support, oidc, usage, config, rules, trial, content, features, open, flip, signedIn, controls, now, limiter: limiter(60_000, 60, 'Please wait a moment.') }));
  }
  api.use((_, __, next) => next(new PublicError(404, 'not_found', 'There is nothing at this address.')));
  app.use('/api', api);

  // ---- The website, for local work and for the Render address
  app.get('/ar', (req, res, next) => (req.path === '/ar' ? res.redirect(301, '/ar/') : next()));
  app.use((req, res, next) => { let p; try { p = decodeURIComponent(req.path); } catch { p = ''; } if (!PUBLIC.test(p) || p.includes('..') || p.includes('/.')) return res.status(404).sendFile(join(ROOT, '404.html')); return next(); });
  const known = new URL(config.site).hostname; app.use((req, res, next) => { if (req.hostname !== known) res.set('X-Robots-Tag', 'noindex'); next(); }); // search engines should find the website itself, not this copy or a test server
  app.use(express.static(ROOT, { extensions: ['html'], dotfiles: 'ignore', index: 'index.html', redirect: false }));
  app.use((_, res) => { if (existsSync(join(ROOT, '404.html'))) res.status(404).sendFile(join(ROOT, '404.html')); else res.sendStatus(404); });

  app.use((e, req, res, _next) => {
    const known = e instanceof PublicError; const status = known ? e.status : e?.type === 'entity.too.large' ? 413 : e?.status >= 400 && e?.status < 500 ? 400 : 500;
    if (status === 500) { const path = req.path.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, ':id').slice(0, 80); log({ error: 'unhandled', name: e?.name, path }); note('server', `${e?.name ?? 'Error'} ${path}`); }
    if (res.headersSent) { res.end(); return; }
    res.status(status).json({ error: known ? { code: e.code, message: e.message } : status === 413 ? { code: 'too_long', message: 'That is too long to send.' } : status === 400 ? { code: 'invalid', message: 'The request could not be read.' } : { code: 'server', message: 'Something went wrong on our side. Please try again.' } });
  });
  return app;
}
