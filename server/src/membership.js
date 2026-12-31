// Which plan someone has right now. This is the only place that decides it, and every service asks here.
// It comes from what the payment provider confirmed, from a seat in someone's family plan, from a
// trial, or from an administrator. Nothing the browser says is used.
import { PLANS } from './plans.js';

const DAY = 864e5;
/** A renewal may be confirmed a little late, and a failed card gets a week to be put right. */
export const GRACE = { renewal: 3 * DAY, pastDue: 7 * DAY };
const ms = (v) => (v ? new Date(v).getTime() : 0);

/** Until when a subscription gives access, or 0 when it gives none. */
export function until(s) {
  if (['active', 'trialing'].includes(s.status)) return s.cancel_at_end ? ms(s.period_end) : ms(s.period_end) + GRACE.renewal;
  if (s.status === 'past_due') return ms(s.past_due_at ?? s.period_end) + GRACE.pastDue;
  return 0;
}
const SOURCES = `
SELECT 'granted' AS via, plan, expires_at, NULL AS status, NULL::timestamptz AS period_end, false AS cancel_at_end, NULL::timestamptz AS past_due_at FROM entitlements WHERE user_id = $1
UNION ALL SELECT 'trial', plan, coalesce(ended_at, ends_at), NULL, NULL, false, NULL FROM trials WHERE user_id = $1
UNION ALL SELECT 'subscription', plan, NULL, status, period_end, cancel_at_end, past_due_at FROM subscriptions WHERE user_id = $1`;

export function createMembership({ db, now = () => Date.now() }) {
  async function own(user) {
    let best = { plan: 'free', via: null, until: null };
    for (const r of (await db.query(SOURCES, [user])).rows) {
      const end = r.via !== 'subscription' ? (r.expires_at ? ms(r.expires_at) : Infinity) : until(r); if (!PLANS.includes(r.plan) || end <= now()) continue;
      if (PLANS.indexOf(r.plan) > PLANS.indexOf(best.plan) || (r.plan === best.plan && end > (best.until ?? Infinity))) best = { plan: r.plan, via: r.via, until: Number.isFinite(end) ? end : null };
    }
    return best;
  }
  return {
    own,
    /** A seat gives the benefits of the owner's family plan, for as long as the owner has one. */
    async of(user) {
      const mine = await own(user); if (mine.plan !== 'free') return mine;
      const seat = (await db.query('SELECT owner_id FROM family_seats WHERE member_id = $1', [user])).rows[0]; if (!seat) return mine;
      const theirs = await own(seat.owner_id); return theirs.plan === 'family' ? { plan: 'plus', via: 'family', until: theirs.until } : mine;
    },
  };
}
