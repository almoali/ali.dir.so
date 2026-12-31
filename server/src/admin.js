// The administration's API. Every request is checked on the server: who it is, how they signed in,
// how long ago, and whether their role covers it. Nothing here returns a member's religious activity.
import { readFileSync } from 'node:fs';
import express from 'express';
import { PublicError, invalid } from './errors.js';

const CONTENT = new URL('../data/content.json', import.meta.url);
const MAY = { overview: ['support', 'editor', 'admin'], members: ['support', 'admin'], content: ['editor', 'admin'], usage: ['admin'], settings: ['admin'], roles: ['admin'], audit: ['admin'] };
const FRESH = 12 * 3_600_000; // an admin sign-in lasts half a day

export function createAdmin({ accounts, usage, config, features, signedIn, limiter, controls, now = () => Date.now() }) {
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
    res.json({ role: req.session.role, may: Object.keys(MAY).filter((k) => MAY[k].includes(req.session.role)), members: await accounts.counts(), week: { questions: sum('guide_questions'), answers: sum('guide_answers'), failures: sum('guide_failures'), private: sum('private_questions'), contact: sum('contact_messages'), mailFailures: sum('mail_failures'), cost: sum('cost') }, features: features(), payments: false });
  });
  api.get('/members', may('members'), async (req, res) => res.json(await accounts.members({ q: req.query.q ?? '', page: req.query.page })));
  api.put('/members/:id/role', may('roles'), body, async (req, res) => { const role = req.body?.role; await accounts.setRole(notSelf(req), role); await accounts.record(req.session.email, 'role', `member ${req.params.id} is now ${role}`); res.json({ ok: true }); });
  api.put('/members/:id/plan', may('roles'), body, async (req, res) => { const plan = req.body?.plan; await accounts.grant(notSelf(req), plan, req.body?.days); await accounts.record(req.session.email, 'plan', `member ${req.params.id} was given ${plan}`); res.json({ ok: true }); });
  api.get('/content', may('content'), (_, res) => res.json(JSON.parse(readFileSync(CONTENT, 'utf8'))));
  api.get('/usage', may('usage'), async (req, res) => { const n = Math.min(90, Math.max(1, Number(req.query.days) || 30)); res.json({ days: await usage.days(n), kept: usage.kept, prices: config.prices }); });
  api.get('/settings', may('settings'), (_, res) => res.json({ guide: { ...controls.now(), ceiling: config.limits.totalDay, perVisitorDay: config.limits.perVisitorDay, models: { answer: config.gemini.answerModel, planner: config.gemini.plannerModel, fallback: config.gemini.fallbackModel }, keySet: !!config.gemini.key } }));
  api.put('/settings', may('settings'), body, async (req, res) => {
    const b = req.body ?? {}; const next = {};
    if (b.paused !== undefined) { if (typeof b.paused !== 'boolean') throw invalid('That setting could not be read.'); next.paused = b.paused; }
    if (b.dailyTotal !== undefined) { const n = Number(b.dailyTotal); if (!Number.isInteger(n) || n < 0 || n > config.limits.totalDay) throw invalid(`Choose a whole number from 0 to ${config.limits.totalDay}. The upper limit is set on the server.`); next.dailyTotal = n; }
    if (!Object.keys(next).length) throw invalid('Nothing was changed.');
    await controls.set(next); await accounts.record(req.session.email, 'guide settings', Object.entries(next).map(([k, v]) => `${k}: ${v}`).join(', ')); res.json({ ok: true, guide: controls.now() });
  });
  api.get('/audit', may('audit'), async (_, res) => res.json({ rows: await accounts.audit() }));
  return api;
}
