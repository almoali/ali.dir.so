// Polar (https://polar.sh) as the payment provider. It is the seller of record: it takes the payment on
// its own page, handles VAT, and pays out. Card details never touch this server.
// Another provider can take its place by offering the same methods. See docs/ACCOUNTS.md.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { PublicError, unavailable } from '../errors.js';

const VERSION = '2026-10'; const TOLERANCE = 300; // seconds
const refused = () => new PublicError(403, 'signature', 'The signature is not right.');

export function createPolar({ token, webhookSecret, sandbox = true }, { fetcher = fetch, now = () => Date.now() } = {}) {
  if (!token || !webhookSecret) return null;
  const base = sandbox ? 'https://sandbox-api.polar.sh' : 'https://api.polar.sh';
  async function call(method, path, body, query) {
    const url = new URL(base + path); for (const [k, v] of Object.entries(query ?? {})) url.searchParams.set(k, v);
    const res = await fetcher(url.href, { method, headers: { authorization: `Bearer ${token}`, 'polar-version': VERSION, accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw Object.assign(unavailable('The payment service could not complete that. Nothing was changed. Please try again in a moment.'), { provider: res.status });
    return res.status === 204 ? null : res.json();
  }
  const id = (v) => encodeURIComponent(v);
  /** Only Polar's own pages are ever opened for a payment. */
  const page = (v) => { const u = new URL(v); if (u.protocol !== 'https:' || !/(^|\.)polar\.sh$/.test(u.hostname)) throw unavailable('The payment page could not be opened.'); return u.href; };
  const subscription = (s) => ({ id: s.id, user: s.customer?.external_id ?? null, product: s.product_id, status: s.status, periodEnd: s.current_period_end ?? s.ends_at, cancelAtEnd: s.cancel_at_period_end === true, pastDueAt: s.past_due_at ?? null, nextProduct: s.pending_update?.product_id ?? null, changedAt: s.modified_at ?? s.created_at });
  const payment = (o) => ({ id: o.id, user: o.customer?.external_id ?? null, subscription: o.subscription_id, status: o.status, paid: o.paid === true, amount: o.total_amount, tax: o.tax_amount, refunded: (o.refunded_amount ?? 0) + (o.refunded_tax_amount ?? 0), currency: o.currency, reason: o.billing_reason, at: o.created_at, changedAt: o.modified_at ?? o.created_at });

  return {
    name: 'polar', label: 'Polar', test: sandbox,
    async checkout({ user, email, name, product, currency, back, cancelled }) {
      const c = await call('POST', '/v1/checkouts/', { products: [product], external_customer_id: user, customer_email: email, ...(name ? { customer_name: name } : {}), currency, success_url: back, return_url: cancelled, allow_discount_codes: false });
      return page(c.url);
    },
    async subscription(x) { return subscription(await call('GET', `/v1/subscriptions/${id(x)}`)); },
    async payment(x) { return payment(await call('GET', `/v1/orders/${id(x)}`)); },
    async subscriptionsOf(user) { return (await call('GET', '/v1/subscriptions/', null, { external_customer_id: user, limit: 50 })).items.map(subscription); },
    async paymentsOf(user) { return (await call('GET', '/v1/orders/', null, { external_customer_id: user, limit: 50 })).items.map(payment); },
    /** A larger plan starts now and the difference is charged. A smaller one starts with the next period. */
    async change(x, product, larger) { return subscription(await call('PATCH', `/v1/subscriptions/${id(x)}`, { product_id: product, proration_behavior: larger ? 'invoice' : 'next_period' })); },
    async cancel(x) { return subscription(await call('PATCH', `/v1/subscriptions/${id(x)}`, { cancel_at_period_end: true })); },
    async resume(x) { return subscription(await call('PATCH', `/v1/subscriptions/${id(x)}`, { cancel_at_period_end: false })); },
    /** Ends it at once, so that nothing more is charged. */
    async end(x) { return subscription(await call('PATCH', `/v1/subscriptions/${id(x)}`, { revoke: true })); },
    /** Polar's own page to change the card. */
    async portal(user, back) { return page((await call('POST', '/v1/customer-sessions/', { external_customer_id: user, return_url: back })).customer_portal_url); },
    async receipt(x) { const u = new URL((await call('GET', `/v1/orders/${id(x)}/receipt`)).url); if (u.protocol !== 'https:') throw unavailable('The receipt could not be opened.'); return u.href; },
    /** What a product really costs, so the website can never show another price. */
    async product(x) { const p = await call('GET', `/v1/products/${id(x)}`); return { name: p.name, archived: p.is_archived, period: p.recurring_interval, every: p.recurring_interval_count ?? 1, prices: p.prices.filter((v) => v.amount_type === 'fixed' && !v.is_archived).map((v) => ({ amount: v.price_amount, currency: v.price_currency, taxExtra: v.tax_behavior === 'exclusive' })) }; },
    /** Checks the signature over the exact bytes received (https://www.standardwebhooks.com), and its age. */
    verify(raw, headers) {
      const [mid, time, sent] = ['webhook-id', 'webhook-timestamp', 'webhook-signature'].map((h) => headers[h]); if (!mid || !/^\d+$/.test(time ?? '') || !sent) throw refused();
      if (Math.abs(now() / 1000 - Number(time)) > TOLERANCE) throw refused();
      const keys = [Buffer.from(webhookSecret, 'utf8'), Buffer.from(webhookSecret.replace(/^whsec_/, ''), 'base64')].filter((k) => k.length);
      const good = keys.map((k) => createHmac('sha256', k).update(`${mid}.${time}.`).update(raw).digest());
      if (!sent.split(' ').some((s) => { const [v, sig] = s.split(','); const b = Buffer.from(sig ?? '', 'base64'); return v === 'v1' && good.some((g) => g.length === b.length && timingSafeEqual(g, b)); })) throw refused();
      let e; try { e = JSON.parse(raw.toString('utf8')); } catch { throw new PublicError(400, 'invalid', 'The request could not be read.'); }
      const d = e.data ?? {}; const kind = String(e.type).split('.')[0];
      return { id: mid, type: String(e.type), subscription: kind === 'subscription' ? d.id : null, payment: kind === 'order' ? d.id : kind === 'refund' ? d.order_id : null, dispute: kind === 'refund' && !!d.dispute };
    },
  };
}
