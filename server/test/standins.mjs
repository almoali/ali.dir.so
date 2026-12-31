// Stand-ins for the companies we depend on, for tests only: an OpenID provider that signs real tokens (it
// plays Google and Apple), and Polar with its subscriptions and orders kept in memory. They test our side.
// They are not a test against Google, Apple or Polar themselves.
import { createHash, createHmac, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { SignJWT, exportJWK, exportPKCS8, generateKeyPair } from 'jose';

const sha = (v) => createHash('sha256').update(v).digest('base64url'); const DAY = 864e5; const iso = (ms) => new Date(ms).toISOString();

/** `provider` holds what it should say about the person. `back` is where /authorize sends a real browser. */
export async function openid({ back } = {}) {
  const codes = new Map(); const provider = {}; let issuer;
  const signing = await generateKeyPair('RS256', { extractable: true }); const other = await generateKeyPair('RS256', { extractable: true }); const jwk = { ...(await exportJWK(signing.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' }; const apple = await generateKeyPair('ES256', { extractable: true });
  const issue = (q) => { const code = randomUUID(); codes.set(code, { nonce: q.get('nonce'), client: q.get('client_id'), challenge: q.get('code_challenge') }); return code; };
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, issuer); const json = (o, status = 200) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (url.pathname === '/.well-known/openid-configuration') return json({ issuer, authorization_endpoint: `${issuer}/authorize`, token_endpoint: `${issuer}/token`, jwks_uri: `${issuer}/jwks`, response_types_supported: ['code'], id_token_signing_alg_values_supported: ['RS256'], subject_types_supported: ['public'], token_endpoint_auth_methods_supported: ['client_secret_post'] });
    if (url.pathname === '/jwks') return json({ keys: [jwk] });
    if (url.pathname === '/authorize') { const q = url.searchParams; const to = new URL(new URL(q.get('redirect_uri')).pathname, back()); to.search = new URLSearchParams({ state: q.get('state'), ...(provider.refuses ? { error: 'access_denied' } : { code: issue(q) }) }); res.writeHead(302, { location: to.href }); return res.end(); }
    let text = ''; for await (const part of req) text += part; const form = new URLSearchParams(text); const asked = codes.get(form.get('code')); codes.delete(form.get('code')); provider.form = form;
    if (!asked) return json({ error: 'invalid_grant' }, 400); if (asked.challenge && sha(form.get('code_verifier') ?? '') !== asked.challenge) return json({ error: 'invalid_grant' }, 400);
    const token = await new SignJWT({ nonce: provider.nonce ?? asked.nonce, email: provider.email, email_verified: provider.verified ?? true, ...(provider.name ? { name: provider.name } : {}), ...(provider.hd ? { hd: provider.hd } : {}) }).setProtectedHeader({ alg: 'RS256', kid: 'k1' }).setIssuer(issuer).setAudience(asked.client).setSubject(provider.sub).setIssuedAt().setExpirationTime('5m').sign(provider.forged ? other.privateKey : signing.privateKey);
    return json({ access_token: 'x', token_type: 'Bearer', expires_in: 300, id_token: token });
  });
  await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); }); issuer = `http://127.0.0.1:${server.address().port}`;
  return { provider, issue, issuer, apple, stop() { server.closeAllConnections(); server.close(); },
    extra: { insecureProvider: true, google: { clientId: 'google-client', clientSecret: 'google-secret', issuer }, apple: { clientId: 'so.dir.ali', teamId: 'TEAM', keyId: 'KEY', privateKey: await exportPKCS8(apple.privateKey), issuer } } };
}

const product = (name, amount, tax = 'inclusive') => ({ name, is_archived: false, recurring_interval: 'month', recurring_interval_count: 1, prices: [{ amount_type: 'fixed', price_amount: amount, price_currency: 'gbp', tax_behavior: tax }] });
export const POLAR_SECRET = 'polar_whs_test_secret';
/** `now` is a function that gives the time of the test. */
export function polarService(now) {
  const polar = { subs: new Map(), orders: new Map(), asked: [], down: false, checkout: (b) => `https://sandbox.polar.sh/checkout/${b.products[0]}` };
  const products = { prod_plus_month: product('Plus', 499), prod_family_month: product('Family', 999), prod_taxed: product('Taxed', 499, 'exclusive') };
  async function fetcher(href, { method, headers, body }) {
    const url = new URL(href); const b = body ? JSON.parse(body) : null; polar.asked.push({ method, path: url.pathname, b, headers }); if (polar.down) return new Response('{}', { status: 500 }); const json = (o, status = 200) => new Response(JSON.stringify(o), { status }); const [, , kind, id] = url.pathname.split('/'); const all = (m) => [...m.values()].filter((x) => x.customer.external_id === url.searchParams.get('external_customer_id'));
    if (kind === 'checkouts') return json({ url: polar.checkout(b) }); if (kind === 'customer-sessions') return json({ customer_portal_url: 'https://sandbox.polar.sh/portal' }); if (kind === 'products') return products[id] ? json(products[id]) : json({}, 404);
    if (kind === 'orders') return id ? url.pathname.endsWith('/receipt') ? json({ url: 'https://files.example.com/receipt.pdf' }) : json(polar.orders.get(id)) : json({ items: all(polar.orders) });
    if (!id) return json({ items: all(polar.subs) }); const s = polar.subs.get(id); if (!s) return json({}, 404);
    if (method === 'PATCH') { s.modified_at = iso(now()); if (b.revoke) Object.assign(s, { status: 'canceled', ended_at: iso(now()) }); if (b.cancel_at_period_end !== undefined) s.cancel_at_period_end = b.cancel_at_period_end; if (b.product_id) { if (b.proration_behavior === 'next_period') s.pending_update = { product_id: b.product_id }; else s.product_id = b.product_id; } } return json(s);
  }
  function subscribe(user, plan = 'plus', o = {}) { const id = `sub_${randomUUID()}`; const s = { id, created_at: iso(now()), modified_at: iso(now()), status: 'active', product_id: `prod_${plan}_month`, current_period_end: iso(now() + 30 * DAY), cancel_at_period_end: false, past_due_at: null, customer: { external_id: user }, ...o }; polar.subs.set(id, s); return s; }
  function order(s, o = {}) { const id = `ord_${randomUUID()}`; const v = { id, created_at: iso(now()), modified_at: iso(now()), status: 'paid', paid: true, total_amount: 499, tax_amount: 83, refunded_amount: 0, refunded_tax_amount: 0, currency: 'gbp', billing_reason: 'subscription_create', subscription_id: s.id, customer: s.customer, ...o }; polar.orders.set(id, v); return v; }
  /** One message as Polar would send it: the body and its signed headers. */
  function message(type, data, { id = randomUUID(), secret = POLAR_SECRET, at = now(), tamper = false } = {}) { const body = JSON.stringify({ type, data }); const time = String(Math.floor(at / 1000)); const sig = createHmac('sha256', Buffer.from(secret)).update(`${id}.${time}.${body}`).digest('base64'); return [tamper ? body.replace('active', 'trialing') : body, { 'webhook-id': id, 'webhook-timestamp': time, 'webhook-signature': `v1,wrong v1,${sig}` }]; }
  return { polar, products, fetcher, subscribe, order, message };
}
