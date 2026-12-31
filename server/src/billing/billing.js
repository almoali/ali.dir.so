// Memberships that are paid for. The rule for everything here: a plan is given only after the payment
// provider itself confirmed it. A signed message from the provider says that something changed; this
// server then asks the provider what is true now, and stores the answer. What a browser says never counts.
import { tx } from '../db.js';
import { PublicError, invalid, unavailable } from '../errors.js';
import { until } from '../membership.js';
import { PERIODS, PLANS } from '../plans.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIVE = ['active', 'trialing', 'past_due'];
const iso = (v) => (v ? new Date(v).toISOString() : null);

/** `allowedToSell` is the owner's switch in the server's settings. In the provider's test mode only administrators can buy. */
export function createBilling({ accounts, provider = null, allowedToSell = false, rules, changed = () => {}, now = () => Date.now() }) {
  const { db } = accounts; const at = (ms) => new Date(ms).toISOString(); const one = async (sql, p) => (await db.query(sql, p)).rows[0];
  const prices = async () => (await db.query('SELECT plan, period, amount, currency, product, active FROM prices ORDER BY amount', [])).rows.filter((p) => PLANS.includes(p.plan) && PERIODS.includes(p.period));
  const need = () => { if (!provider) throw unavailable('Memberships cannot be bought yet.'); return provider; };
  const selling = typeof allowedToSell === 'function' ? allowedToSell : () => allowedToSell;
  const canBuy = (s) => !!provider && selling() && (!provider.test || s?.role === 'admin');

  const userOf = async (c, x) => (UUID.test(x ?? '') ? (await c.query('SELECT id FROM users WHERE id = $1', [x])).rows[0]?.id ?? null : null);
  const planOf = async (c, product) => (product ? (await c.query('SELECT plan, period FROM products WHERE id = $1', [product])).rows[0] : null);
  /** Older news never replaces newer news, whatever order it arrives in. */
  async function keepSubscription(c, s) {
    const p = await planOf(c, s.product); if (!p) return 'unknown product'; const next = await planOf(c, s.nextProduct);
    await c.query(`INSERT INTO subscriptions (id, provider, user_id, plan, period, status, period_end, cancel_at_end, past_due_at, next_plan, changed_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      ON CONFLICT (id) DO UPDATE SET plan = $4, period = $5, status = $6, period_end = $7, cancel_at_end = $8, past_due_at = $9, next_plan = $10, changed_at = $11 WHERE subscriptions.changed_at <= $11`, [s.id, provider.name, await userOf(c, s.user), p.plan, p.period, s.status, s.periodEnd, s.cancelAtEnd, s.pastDueAt, next?.plan ?? null, s.changedAt]);
    return 'done';
  }
  const keepPayment = async (c, o) => { if (o.status === 'draft') return; await c.query(`INSERT INTO payments (id, provider, user_id, subscription_id, status, amount, tax, refunded, currency, reason, paid_at, changed_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      ON CONFLICT (id) DO UPDATE SET status = $5, amount = $6, tax = $7, refunded = $8, changed_at = $12 WHERE payments.changed_at <= $12`, [o.id, provider.name, await userOf(c, o.user), o.subscription, o.status, o.amount, o.tax, o.refunded, o.currency, o.reason ?? '', o.at, o.changedAt]); };
  const live = async (user) => (await db.query('SELECT * FROM subscriptions WHERE user_id = $1 AND status = ANY($2) ORDER BY changed_at DESC', [user, LIVE])).rows.find((s) => until(s) > now());
  const mustHave = async (user) => { const s = await live(user); if (!s) throw new PublicError(404, 'no_membership', 'You have no membership to change.'); return s; };
  const store = async (s) => { await tx(db, (c) => keepSubscription(c, s)); };
  const shown = (s) => s && { plan: s.plan, period: s.period, status: s.status, renews: iso(s.period_end), endsAtRenewal: s.cancel_at_end, accessUntil: until(s) ? at(until(s)) : null, next: s.next_plan };

  const self = {
    provider,
    /** Everything the plans page shows. Prices and benefits come from here, never from the page. */
    async offer(session) {
      const list = (await prices()).filter((p) => p.active);
      return { open: canBuy(session) && list.some((p) => p.product), test: !!provider?.test && canBuy(session), seller: provider?.label ?? null, seats: rules.seats(), guide: rules.guide(),
        plans: PLANS.map((plan) => ({ plan, benefits: rules.extrasOf(plan), prices: list.filter((p) => p.plan === plan).map((p) => ({ period: p.period, amount: p.amount, currency: p.currency, ready: !!p.product })) })) };
    },
    async mine(user) {
      const all = (await db.query('SELECT * FROM subscriptions WHERE user_id = $1 ORDER BY changed_at DESC LIMIT 5', [user])).rows; const s = all.find((x) => until(x) > now()) ?? all[0] ?? null;
      const payments = (await db.query('SELECT id, status, amount, tax, refunded, currency, reason, paid_at FROM payments WHERE user_id = $1 ORDER BY paid_at DESC LIMIT 50', [user])).rows.map((p) => ({ ...p, paid_at: iso(p.paid_at) }));
      return { subscription: shown(s), payments, access: await accounts.membership.of(user), manage: !!provider };
    },
    async checkout(session, plan, period, site) {
      need(); if (!canBuy(session)) throw unavailable('Memberships cannot be bought yet.');
      const p = (await prices()).find((x) => x.plan === plan && x.period === period && x.active && x.product); if (!p) throw invalid('That plan is not available.');
      await self.refresh(session.id); if (await live(session.id)) throw new PublicError(409, 'have_one', 'You already have a membership. You can change it in your account.');
      const back = `${site}${session.lang === 'ar' ? '/ar' : ''}`;
      return provider.checkout({ user: session.id, email: session.email, name: session.name, product: p.product, currency: p.currency, back: `${back}/account?paid=1`, cancelled: `${back}/plans` });
    },
    async change(user, plan, period) {
      need(); const s = await mustHave(user); const p = (await prices()).find((x) => x.plan === plan && x.period === period && x.active && x.product); if (!p) throw invalid('That plan is not available.');
      if (s.plan === plan && s.period === period) throw invalid('You already have this plan.'); if (s.cancel_at_end) throw invalid('Your membership is set to end. Keep it first, and then change the plan.');
      const rank = (x, y) => PLANS.indexOf(x) * 10 + PERIODS.indexOf(y); await store(await provider.change(s.id, p.product, rank(plan, period) > rank(s.plan, s.period))); return self.mine(user);
    },
    async cancel(user) { need(); const s = await mustHave(user); await store(await provider.cancel(s.id)); return self.mine(user); },
    async resume(user) { need(); const s = await mustHave(user); if (!s.cancel_at_end) return self.mine(user); await store(await provider.resume(s.id)); return self.mine(user); },
    async portal(session, site) { return need().portal(session.id, `${site}${session.lang === 'ar' ? '/ar' : ''}/account`); },
    async receipt(user, id) { if (!(await one('SELECT 1 FROM payments WHERE id = $1 AND user_id = $2', [id, user]))) throw new PublicError(404, 'not_found', 'That payment was not found.'); return need().receipt(id); },
    /** Before an account is deleted. If this fails the account stays, so nobody pays for an account that is gone. */
    async endFor(user) { for (const s of (await db.query('SELECT id FROM subscriptions WHERE user_id = $1 AND status = ANY($2)', [user, [...LIVE, 'unpaid', 'paused', 'incomplete']])).rows) await store(await need().end(s.id)); },
    /** Asks the provider for everything about one person: after a payment, or when a message seems to be late. */
    async refresh(user) { if (!provider) return; const [subs, pays] = await Promise.all([provider.subscriptionsOf(user), provider.paymentsOf(user)]); await tx(db, async (c) => { for (const s of subs) await keepSubscription(c, s); for (const p of pays) await keepPayment(c, p); }); },

    /** A message from the provider. Throws when it could not be handled, so that the provider sends it again. */
    async receive(raw, headers) {
      const e = need().verify(raw, headers); if (await one('SELECT 1 FROM webhook_events WHERE id = $1', [e.id])) return 'duplicate';
      let pay = e.payment ? await provider.payment(e.payment) : null; const sid = e.subscription ?? pay?.subscription; let sub = sid ? await provider.subscription(sid) : null; let result = 'nothing to do';
      // Money returned in full, or taken back through the bank, ends the membership it paid for.
      if (pay && sub && LIVE.includes(sub.status) && pay.status === 'refunded') { const newest = (await provider.paymentsOf(sub.user ?? pay.user)).filter((p) => p.subscription === sub.id && p.paid).sort((a, b) => (a.at < b.at ? 1 : -1))[0]; if (!newest || newest.id === pay.id) { sub = await provider.end(sub.id); result = 'ended after a refund'; } }
      // Someone deleted their account while a payment was on its way.
      if (sub && LIVE.includes(sub.status) && UUID.test(sub.user ?? '') && !(await userOf(db, sub.user))) { sub = await provider.end(sub.id); result = 'ended: no such account'; }
      return tx(db, async (c) => {
        if (!(await c.query('INSERT INTO webhook_events (id, provider, type, received_at, result) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING id', [e.id, provider.name, e.type, at(now()), ''])).rows.length) return 'duplicate';
        const kept = sub ? await keepSubscription(c, sub) : null; if (pay) await keepPayment(c, pay);
        const text = `${kept === 'unknown product' ? kept : result === 'nothing to do' && (kept || pay) ? 'done' : result}${e.dispute ? ' (dispute)' : ''}`; await c.query('UPDATE webhook_events SET result = $2 WHERE id = $1', [e.id, text]); return text;
      }).then((text) => { const who = sub?.user ?? pay?.user; if (who) changed(who); return text; });
    },

    // ---- For administrators
    async priceList() { return { provider: provider?.label ?? null, test: provider?.test ?? null, allowed: selling(), rows: await prices() }; },
    /** A price is saved only when the provider's product costs exactly that, and nothing is added at the till. */
    async setPrice({ plan, period, amount, product, active }) {
      if (!PLANS.includes(plan) || plan === 'free' || !PERIODS.includes(period)) throw invalid('That is not a plan.'); if (!Number.isInteger(amount) || amount < 50 || amount > 100000) throw invalid('Type a price between £0.50 and £1,000.'); const id = String(product ?? '').trim() || null;
      if (id) {
        if (!/^[\w-]{8,64}$/.test(id)) throw invalid('That product number is not right.'); const p = await need().product(id).catch((e) => { throw e.provider === 404 ? invalid('The payment provider does not know that product.') : e; });
        const fits = p.prices.find((x) => x.currency === 'gbp'); if (p.archived || p.period !== period || p.every !== 1 || fits?.amount !== amount) throw invalid(`The product “${p.name}” does not cost this amount in pounds for this period. Correct it at the payment provider first.`);
        if (fits.taxExtra) throw invalid('At the payment provider, set the price to include tax. Otherwise people would pay more than the website says.');
        const other = await one('SELECT plan, period FROM products WHERE id = $1', [id]); if (other && (other.plan !== plan || other.period !== period)) throw invalid('That product already belongs to another plan.');
      }
      await tx(db, async (c) => { if (id) await c.query('INSERT INTO products (id, plan, period) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [id, plan, period]); await c.query('INSERT INTO prices (plan, period, amount, currency, product, active) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (plan, period) DO UPDATE SET amount = $3, currency = $4, product = $5, active = $6', [plan, period, amount, 'gbp', id, active !== false]); });
    },
    async report() {
      const count = (await db.query("SELECT plan, status, count(*) AS n FROM subscriptions GROUP BY plan, status ORDER BY plan, status", [])).rows.map((r) => ({ ...r, n: Number(r.n) }));
      const month = await one("SELECT coalesce(sum(amount - refunded), 0) AS n FROM payments WHERE paid_at > $1 AND status IN ('paid', 'partially_refunded', 'refunded')", [at(now() - 30 * 864e5)]);
      const events = (await db.query('SELECT id, type, received_at, result FROM webhook_events ORDER BY received_at DESC LIMIT 50', [])).rows;
      const payments = (await db.query('SELECT user_id, status, amount, refunded, currency, paid_at FROM payments ORDER BY paid_at DESC LIMIT 50', [])).rows;
      return { subscriptions: count, month: Number(month.n), events, payments };
    },
  };
  return self;
}
