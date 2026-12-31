// The administration's API. Every request is checked on the server: who it is, how they signed in,
// how long ago, and whether their role covers it. Nothing here returns a member's religious activity, and there is
// no route to anyone's Guide conversations. Opening one member's page is written to the list of changes.
import { readFileSync } from 'node:fs';
import express from 'express';
import { PublicError, invalid } from './errors.js';

const CONTENT = new URL('../data/content.json', import.meta.url);
const MAY = { overview: ['support', 'editor', 'membership', 'admin'], members: ['support', 'membership', 'admin'], help: ['support', 'admin'], content: ['editor', 'admin'], usage: ['admin'], settings: ['admin'], billing: ['membership', 'admin'], plans: ['membership', 'admin'], problems: ['admin'], roles: ['admin'], audit: ['admin'] };
const FRESH = 12 * 3_600_000; // an admin sign-in lasts half a day

export function createAdmin({ accounts, billing, family, support, oidc, usage, config, rules, trial, content, features, open, flip, signedIn, limiter, controls, now = () => Date.now() }) {
  const api = express.Router(); const body = express.json({ limit: '4kb' });
  const may = (what) => (req, _, next) => {
    const s = req.session;
    // The same answer for every refusal of role, so the page does not reveal more than it must.
    if (!MAY[what].includes(s.role)) return next(new PublicError(403, 'forbidden', 'This part is for the administration.'));
    if (s.method !== 'code' || now() - s.started > FRESH) return next(new PublicError(403, 'fresh_code', 'For the administration pages, please sign in again with an emailed code.'));
    return next();
  };
  const id = (req) => { if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) throw invalid('That member was not found.'); return req.params.id; };
  const notSelf = (req) => { if (id(req) === req.session.id) throw invalid('You cannot change your own role or plan.'); return id(req); };

  api.use(limiter, signedIn);
  api.get('/overview', may('overview'), async (req, res) => {
    const days = await usage.days(7); const sum = (k) => days.reduce((n, d) => n + (d[k] ?? 0), 0);
    res.json({ role: req.session.role, may: Object.keys(MAY).filter((k) => MAY[k].includes(req.session.role)), members: await accounts.counts(), week: { questions: sum('guide_questions'), answers: sum('guide_answers'), failures: sum('guide_failures'), private: sum('private_questions'), contact: sum('contact_messages'), mailFailures: sum('mail_failures'), cost: sum('cost') }, features: features(), registration: open().registration, providers: oidc.providers(), payments: billing.provider && open().selling ? (billing.provider.test ? 'test' : 'on') : 'off', help: (await support.list('open')).length });
  });
  api.get('/members', may('members'), async (req, res) => res.json(await accounts.members({ q: req.query.q ?? '', page: req.query.page })));
  /** What is needed to help one person with their account: no name of a city, no progress, no conversation. */
  api.get('/members/:id', may('members'), async (req, res) => {
    const m = await accounts.member(id(req)); if (!m) throw new PublicError(404, 'not_found', 'That member was not found.'); const paid = await billing.mine(m.id); const f = await family.of(m.id);
    await accounts.record(req.session.email, 'member opened', `member ${m.id}`);
    res.json({ ...m, membership: paid.access, subscription: paid.subscription, payments: MAY.billing.includes(req.session.role) ? paid.payments.slice(0, 12) : [], ways: (await accounts.identities(m.id)).map((i) => i.provider), devices: (await accounts.devices(m.id)).length, seats: f.seats.length, trial: await trial.of(m.id) });
  });
  api.post('/members/:id/refresh', may('billing'), async (req, res) => { await billing.refresh(id(req)); await accounts.record(req.session.email, 'membership checked', `member ${req.params.id}`); res.json({ ok: true }); });
  api.put('/members/:id/role', may('roles'), body, async (req, res) => { const role = req.body?.role; await accounts.setRole(notSelf(req), role); await accounts.record(req.session.email, 'role', `member ${req.params.id} is now ${role}`); res.json({ ok: true }); });
  api.put('/members/:id/plan', may('plans'), body, async (req, res) => { const plan = req.body?.plan; await accounts.grant(notSelf(req), plan, req.body?.days); await accounts.record(req.session.email, 'plan', `member ${req.params.id} was given ${plan}`); res.json({ ok: true }); });
  api.get('/content', may('content'), (_, res) => res.json(JSON.parse(readFileSync(CONTENT, 'utf8'))));
  api.get('/usage', may('usage'), async (req, res) => { const n = Math.min(90, Math.max(1, Number(req.query.days) || 30)); res.json({ days: await usage.days(n), kept: usage.kept, prices: config.prices }); });
  api.get('/settings', may('settings'), (_, res) => res.json({ switches: { registration: open().registration, selling: open().sellingSwitch }, guide: { ...controls.now(), ceiling: config.limits.totalDay, perVisitorDay: config.limits.perVisitorDay, models: { answer: config.gemini.answerModel, planner: config.gemini.plannerModel, fallback: config.gemini.fallbackModel }, keySet: !!config.gemini.key } }));
  api.put('/settings', may('settings'), body, async (req, res) => {
    const b = req.body ?? {}; const next = {};
    if (b.paused !== undefined) { if (typeof b.paused !== 'boolean') throw invalid('That setting could not be read.'); next.paused = b.paused; }
    if (b.dailyTotal !== undefined) { const n = Number(b.dailyTotal); if (!Number.isInteger(n) || n < 0 || n > config.limits.totalDay) throw invalid(`Choose a whole number from 0 to ${config.limits.totalDay}. The upper limit is set on the server.`); next.dailyTotal = n; }
    if (!Object.keys(next).length) throw invalid('Nothing was changed.');
    await controls.set(next); await accounts.record(req.session.email, 'guide settings', Object.entries(next).map(([k, v]) => `${k}: ${v}`).join(', ')); res.json({ ok: true, guide: controls.now() });
  });
  api.put('/switches', may('settings'), body, async (req, res) => { const next = {}; for (const k of ['registration', 'selling']) if (req.body?.[k] !== undefined) { if (typeof req.body[k] !== 'boolean') throw invalid('That setting could not be read.'); next[k] = req.body[k]; } if (!Object.keys(next).length) throw invalid('Nothing was changed.'); await flip(next); await accounts.record(req.session.email, 'switches', Object.entries(next).map(([k, v]) => `${k}: ${v}`).join(', ')); res.json({ ok: true, open: open() }); });

  // ---- Plans, the trial, switches, notices and app versions
  const PLANS_ONLY = ['plans', 'guide', 'seats', 'trial'];
  api.get('/rules', may('plans'), (req, res) => { const v = rules.view(); res.json(req.session.role === 'admin' ? v : Object.fromEntries(['essential', 'extras', ...PLANS_ONLY].map((k) => [k, v[k]]))); });
  api.put('/rules', may('plans'), body, async (req, res) => { const b = req.body ?? {}; if (req.session.role !== 'admin' && Object.keys(b).some((k) => !PLANS_ONLY.includes(k))) throw new PublicError(403, 'forbidden', 'This part is for the administration.'); const said = await rules.change(b); await accounts.record(req.session.email, 'rules', said.slice(0, 500)); res.json({ ok: true, rules: rules.view() }); });

  // ---- The content system. `text` takes a whole article in two languages.
  const text = express.json({ limit: '400kb' }); const log = (req, what, c, more = '') => accounts.record(req.session.email, `content ${what}`, `${c.kind} ${c.slug}${more}`);
  api.get('/cms', may('content'), async (_, res) => res.json({ kinds: Object.entries(content.kinds).map(([key, k]) => ({ key, label: k.label, items: !!k.items, ends: !!k.ends, slugs: k.slugs ?? null })), rows: await content.list(), originals: content.originals() }));
  api.get('/cms/original/:slug', may('content'), (req, res) => res.json(content.original(req.params.slug)));
  api.post('/cms/preview', may('content'), text, (req, res) => res.json(content.preview(req.body?.kind, req.body?.body)));
  api.post('/cms', may('content'), text, async (req, res) => { const { kind, slug, position, body: b } = req.body ?? {}; const c = await content.save({ kind, slug, position, body: b }, req.session.email); await log(req, 'created', c); res.json(c); });
  api.get('/cms/:id', may('content'), async (req, res) => res.json(await content.get(id(req))));
  api.put('/cms/:id', may('content'), text, async (req, res) => { const { position, version, body: b } = req.body ?? {}; const c = await content.save({ id: id(req), position, version, body: b }, req.session.email); await log(req, 'saved', c, `, version ${c.version}`); res.json(c); });
  api.put('/cms/:id/publish', may('content'), body, async (req, res) => { const c = await content.publish(id(req), { when: req.body?.when, until: req.body?.until }); await log(req, c.state === 'scheduled' ? 'scheduled' : 'published', c, `, version ${c.version}`); res.json(c); });
  api.put('/cms/:id/unpublish', may('content'), async (req, res) => { const c = await content.unpublish(id(req)); await log(req, 'taken off', c); res.json(c); });
  api.put('/cms/:id/restore', may('content'), body, async (req, res) => { const c = await content.restore(id(req), Number(req.body?.version), req.session.email); await log(req, 'restored', c, `, from version ${Number(req.body?.version)}`); res.json(c); });
  api.delete('/cms/:id', may('content'), async (req, res) => { const c = await content.remove(id(req)); await log(req, 'deleted', c); res.json({ ok: true }); });

  api.get('/billing', may('billing'), async (_, res) => res.json({ prices: await billing.priceList(), report: await billing.report(), open: open() }));
  api.put('/billing/price', may('billing'), body, async (req, res) => { const b = req.body ?? {}; await billing.setPrice({ plan: b.plan, period: b.period, amount: b.amount, product: b.product, active: b.active }); await accounts.record(req.session.email, 'price', `${b.plan} each ${b.period}: ${b.amount / 100} GBP, ${b.active === false ? 'not offered' : 'offered'}`); res.json({ ok: true }); });
  api.get('/problems', may('problems'), async (_, res) => res.json({ signIn: await accounts.events(['sign_in', 'locked', 'provider']), system: await accounts.events(['server', 'guide', 'mail']), payment: await accounts.events(['payment']) }));

  api.get('/help', may('help'), async (req, res) => { const status = req.query.status === 'closed' ? 'closed' : 'open'; const rows = await support.list(status); if (rows.length) await accounts.record(req.session.email, 'help requests opened', `${rows.length} ${status}`); res.json({ rows }); });
  api.put('/help/:id', may('help'), body, async (req, res) => { await support.close(id(req), req.body?.closed === true); await accounts.record(req.session.email, 'help request', `${req.params.id} ${req.body?.closed === true ? 'closed' : 'opened again'}`); res.json({ ok: true }); });
  api.get('/audit', may('audit'), async (_, res) => res.json({ rows: await accounts.audit() }));
  return api;
}
