// What an administrator can change while the server runs: which plan has which extra, the limits, the trial,
// switches for single features, a notice about maintenance, and which app versions are too old.
// Every other service asks here, so a change counts everywhere at once.
import { createHash } from 'node:crypto';
import { invalid } from './errors.js';
import { ESSENTIAL, EXTRA, FAMILY_SEATS, PLANS, allowed } from './plans.js';

/** Features that can be switched off or released step by step. Prayer times, qibla and the Quran are not among them. */
export const SWITCHES = {
  trial: 'Free trial', insights: 'Progress reports', similar_verses: 'Similar verses', between_prayers: 'Between prayers', evening_check: 'Evening check',
  missed_prayers: 'Missed prayers planner', focus: 'Focus session', listen: 'Listening mode', content: 'Lessons and articles from the content system',
};
export const PLATFORMS = ['android', 'ios'];
const whole = (v, lo, hi, what) => { if (!Number.isInteger(v) || v < lo || v > hi) throw invalid(`${what}: choose a whole number from ${lo} to ${hi}.`); return v; };
const text = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').trim().slice(0, max);
const VERSION = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/;
/** Always the same number from 0 to 99 for one person and one feature, so nobody sees a feature come and go. */
export const bucket = (who, key) => createHash('sha256').update(`${key}:${who}`).digest().readUInt32BE(0) % 100;
/** 1.10.0 is newer than 1.9.3. */
export const older = (a, b) => { const [x, y] = [a, b].map((v) => v.split('.').map(Number)); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i]; return false; };

/** `saved` is what was stored before. `save` keeps a change. `limits` are the ceilings from the server's settings. */
export function createRules({ saved = {}, limits, save = async () => {} }) {
  let now = saved ?? {};
  const rules = {
    allowed: (plan, feature) => allowed(plan, feature, now.plans),
    extrasOf: (plan) => Object.keys(EXTRA).filter((f) => rules.allowed(plan, f)),
    guide: () => ({ free: Math.min(now.guide?.free ?? limits.perVisitorDay, limits.perVisitorDay), member: Math.min(now.guide?.member ?? limits.perMemberDay, limits.perMemberDay) }),
    guideLimit: (plan) => rules.guide()[rules.allowed(plan, 'guide_more_questions') ? 'member' : 'free'],
    seats: () => now.seats ?? FAMILY_SEATS,
    trial: () => ({ on: true, days: 7, who: 'never_paid', remind: [3, 1, 0], ...now.trial }),
    /** `who` is an account's number. Without one, a feature that is not released to everyone counts as off. */
    on: (key, who) => { const s = now.switches?.[key]; return !!SWITCHES[key] && s?.on !== false && ((s?.percent ?? 100) >= 100 || (!!who && bucket(who, key) < s.percent)); },
    /** Switched off for everyone, whoever asks. */
    off: (key) => now.switches?.[key]?.on === false,
    notice: () => (now.notice?.on ? { en: now.notice.en, ar: now.notice.ar } : null),
    app: (platform) => now.apps?.[platform] ?? null,
    /** What a page or an app may know. `share` is for visitors without an account, who are placed by their own device. */
    open: (who) => ({ off: Object.keys(SWITCHES).filter((k) => (who ? !rules.on(k, who) : now.switches?.[k]?.on === false)), share: who ? {} : Object.fromEntries(Object.keys(SWITCHES).filter((k) => (now.switches?.[k]?.percent ?? 100) < 100).map((k) => [k, now.switches[k].percent])), notice: rules.notice() }),
    view: () => ({
      essential: ESSENTIAL, extras: Object.entries(EXTRA).map(([key, e]) => ({ key, may: e.may, plans: e.may.filter((p) => rules.allowed(p, key)) })), plans: PLANS,
      guide: { ...rules.guide(), ceiling: { free: limits.perVisitorDay, member: limits.perMemberDay } }, seats: rules.seats(), trial: rules.trial(),
      switches: Object.entries(SWITCHES).map(([key, label]) => ({ key, label, on: now.switches?.[key]?.on !== false, percent: now.switches?.[key]?.percent ?? 100 })),
      notice: { on: false, en: '', ar: '', ...now.notice }, apps: Object.fromEntries(PLATFORMS.map((p) => [p, { min: '', latest: '', url: '', ...now.apps?.[p] }])),
    }),
    /** Checks a change, keeps it, and says in a line what it was. Nothing is kept when any part of it is wrong. */
    async change(b) {
      const next = structuredClone(now); const said = [];
      if (b.plans !== undefined) for (const [key, plans] of Object.entries(b.plans ?? {})) {
        if (ESSENTIAL.includes(key)) throw invalid('This is part of the free basics and always stays free.');
        const e = EXTRA[key]; if (!e) throw invalid('That feature does not exist.'); if (!Array.isArray(plans) || plans.some((p) => !e.may.includes(p))) throw invalid('That feature cannot be given to that plan.');
        (next.plans ??= {})[key] = PLANS.filter((p) => plans.includes(p)); said.push(`${key}: ${next.plans[key].join(' and ') || 'nobody'}`);
      }
      if (b.guide !== undefined) { const cap = { free: limits.perVisitorDay, member: limits.perMemberDay }; next.guide = { ...next.guide }; for (const k of ['free', 'member']) if (b.guide?.[k] !== undefined) { next.guide[k] = whole(b.guide[k], 1, cap[k], 'Guide questions a day'); said.push(`Guide questions a day, ${k}: ${next.guide[k]}`); } const g = { free: next.guide.free ?? cap.free, member: next.guide.member ?? cap.member }; if (g.member < g.free) throw invalid('Members cannot have fewer questions than visitors.'); }
      if (b.seats !== undefined) { next.seats = whole(b.seats, 1, 9, 'Family seats'); said.push(`family seats: ${next.seats}`); }
      if (b.trial !== undefined) {
        const t = { ...next.trial }; const v = b.trial ?? {};
        if (v.on !== undefined) { if (typeof v.on !== 'boolean') throw invalid('That setting could not be read.'); t.on = v.on; said.push(`trial ${v.on ? 'on' : 'off'}`); }
        if (v.days !== undefined) { t.days = whole(v.days, 1, 60, 'Days of the trial'); said.push(`trial days: ${t.days}`); }
        if (v.who !== undefined) { if (!['never_paid', 'no_trial_yet'].includes(v.who)) throw invalid('That setting could not be read.'); t.who = v.who; said.push(`trial for: ${v.who}`); }
        if (v.remind !== undefined) { if (!Array.isArray(v.remind) || v.remind.length > 5) throw invalid('Choose up to five reminders.'); t.remind = [...new Set(v.remind.map((d) => whole(d, 0, 30, 'Days before the end')))].sort((x, y) => y - x); said.push(`trial reminders: ${t.remind.join(', ') || 'none'}`); }
        next.trial = t;
      }
      if (b.switches !== undefined) for (const [key, v] of Object.entries(b.switches ?? {})) {
        if (!SWITCHES[key]) throw invalid('That feature does not exist.'); if (typeof v !== 'object' || v === null) throw invalid('That setting could not be read.'); const s = { ...next.switches?.[key] };
        if (v?.on !== undefined) { if (typeof v.on !== 'boolean') throw invalid('That setting could not be read.'); s.on = v.on; } if (v?.percent !== undefined) s.percent = whole(v.percent, 0, 100, 'Share of people');
        (next.switches ??= {})[key] = s; said.push(`${key}: ${s.on === false ? 'off' : `on for ${s.percent ?? 100}%`}`);
      }
      if (b.notice !== undefined) { const v = b.notice ?? {}; const n = { on: v.on === true, en: text(v.en, 300), ar: text(v.ar, 300) }; if (n.on && (!n.en || !n.ar)) throw invalid('Write the notice in English and in Arabic.'); next.notice = n; said.push(`notice ${n.on ? 'shown' : 'hidden'}`); }
      if (b.apps !== undefined) for (const [p, v] of Object.entries(b.apps ?? {})) {
        if (!PLATFORMS.includes(p)) throw invalid('That is not an app of ours.'); const a = { min: text(v?.min, 20), latest: text(v?.latest, 20), url: text(v?.url, 200) };
        for (const k of ['min', 'latest']) if (a[k] && !VERSION.test(a[k])) throw invalid('Write a version as three numbers, such as 1.2.0.'); if (a.min && a.latest && older(a.latest, a.min)) throw invalid('The oldest allowed version cannot be newer than the latest one.');
        if (a.url && !/^https:\/\/(play\.google\.com|apps\.apple\.com)\//.test(a.url)) throw invalid('The address has to be the app’s page in Google Play or the App Store.'); if (a.min && !a.url) throw invalid('Add the address of the app first, so that people can update.');
        (next.apps ??= {})[p] = a; said.push(`${p}: oldest ${a.min || 'any'}, latest ${a.latest || 'not set'}`);
      }
      if (!said.length) throw invalid('Nothing was changed.'); await save(next); now = next; return said.join('; ');
    },
  };
  return rules;
}
