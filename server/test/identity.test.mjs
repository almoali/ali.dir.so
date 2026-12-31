// Registering, signing in, recovering, moving to another address, devices, and Google and Apple.
// Google and Apple are played by a small OpenID provider in this file, which signs real tokens.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { SignJWT, decodeJwt, exportJWK, exportPKCS8, generateKeyPair, jwtVerify } from 'jose';
import { closeAll } from './helpers.mjs';
import { SITE, world } from './world.mjs';
import { letter } from '../src/emails.js';
import { createSeal } from '../src/seal.js';
import { deviceName } from '../src/accounts.js';

let w; let idp; let issuer; let apple;
const codes = new Map(); const provider = {}; // what the stand-in provider should say about the person
const sha = (v) => createHash('sha256').update(v).digest('base64url');
before(async () => {
  const signing = await generateKeyPair('RS256', { extractable: true }); const other = await generateKeyPair('RS256', { extractable: true }); const jwk = { ...(await exportJWK(signing.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
  idp = createServer(async (req, res) => {
    const url = new URL(req.url, issuer); const json = (o, status = 200) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (url.pathname === '/.well-known/openid-configuration') return json({ issuer, authorization_endpoint: `${issuer}/authorize`, token_endpoint: `${issuer}/token`, jwks_uri: `${issuer}/jwks`, response_types_supported: ['code'], id_token_signing_alg_values_supported: ['RS256'], subject_types_supported: ['public'], token_endpoint_auth_methods_supported: ['client_secret_post'] });
    if (url.pathname === '/jwks') return json({ keys: [jwk] });
    let text = ''; for await (const part of req) text += part; const form = new URLSearchParams(text); const asked = codes.get(form.get('code')); codes.delete(form.get('code')); provider.form = form;
    if (!asked) return json({ error: 'invalid_grant' }, 400); if (asked.challenge && sha(form.get('code_verifier') ?? '') !== asked.challenge) return json({ error: 'invalid_grant' }, 400);
    const token = await new SignJWT({ nonce: provider.nonce ?? asked.nonce, email: provider.email, email_verified: provider.verified ?? true, ...(provider.name ? { name: provider.name } : {}), ...(provider.hd ? { hd: provider.hd } : {}) }).setProtectedHeader({ alg: 'RS256', kid: 'k1' }).setIssuer(issuer).setAudience(asked.client).setSubject(provider.sub).setIssuedAt().setExpirationTime('5m').sign(provider.forged ? other.privateKey : signing.privateKey);
    return json({ access_token: 'x', token_type: 'Bearer', expires_in: 300, id_token: token });
  });
  await new Promise((ok) => { idp.listen(0, '127.0.0.1', ok); }); issuer = `http://127.0.0.1:${idp.address().port}`;
  apple = await generateKeyPair('ES256', { extractable: true });
  w = await world({ env: { PUBLIC_URL: 'https://api.example.com' }, extra: { insecureProvider: true, google: { clientId: 'google-client', clientSecret: 'google-secret', issuer }, apple: { clientId: 'so.dir.ali', teamId: 'TEAM', keyId: 'KEY', privateKey: await exportPKCS8(apple.privateKey), issuer } } });
});
after(async () => { await closeAll(); await w.db.close(); idp.closeAllConnections(); idp.close(); });

const secret = () => { const verifier = randomBytes(32).toString('base64url'); return { verifier, challenge: sha(verifier) }; };
/** The person's trip to the provider and back, as a browser would make it. Returns what follows # on the website. */
async function trip(p, person, { mine = secret(), startAt, lang = 'en', change = (v) => v, extra = {} } = {}) {
  Object.assign(provider, { verified: undefined, forged: false, nonce: undefined, name: undefined, hd: undefined, sub: randomUUID(), ...person });
  const to = startAt ?? (await w.call('GET', `/api/auth/${p}/start?challenge=${mine.challenge}&site=https://ali.dir.so&lang=${lang}`)).headers.get('location'); const url = new URL(to); assert.equal(url.origin, issuer);
  const code = randomUUID(); codes.set(code, { nonce: url.searchParams.get('nonce'), client: url.searchParams.get('client_id'), challenge: url.searchParams.get('code_challenge') });
  const answer = change(new URLSearchParams({ code, state: url.searchParams.get('state'), ...extra })); const back = p === 'google' ? await w.call('GET', `/api/auth/google/callback?${answer}`) : await w.server.form('/api/auth/apple/callback', answer, { origin: 'https://appleid.apple.com' });
  assert.equal(back.status, 303, back.text); const at = new URL(back.headers.get('location')); return { at, url, mine, hash: Object.fromEntries(new URLSearchParams(at.hash.slice(1))) };
}
const collect = (kind, code, mine, h = SITE) => w.call('POST', '/api/auth/collect', { kind, code, verifier: mine.verifier }, h);
const me = async (token) => (await w.call('GET', '/api/account', undefined, w.sign(token))).json;

test('registering: the address is proved first, and an existing account is never changed by it', async () => {
  const ask = (b) => w.call('POST', '/api/account/code', b, SITE); const open = (b) => w.call('POST', '/api/account/session', { create: true, adult: true, terms: true, ...b }, SITE);
  assert.equal((await ask({ email: 'amina@example.com', why: 'create' })).status, 200); const c = w.code('amina@example.com');
  assert.equal((await open({ email: 'amina@example.com', code: c, name: 'Amina', password: 'seven quiet lanterns', terms: false })).json.error.code, 'terms_required');
  assert.equal((await open({ email: 'amina@example.com', code: c, name: 'Amina', password: 'short' })).status, 400);
  const r = await open({ email: 'amina@example.com', code: c, name: '  Amina <b>\u0000 Y  ', password: 'seven quiet lanterns', lang: 'ar' }); assert.equal(r.status, 200, r.text); assert.equal(r.json.created, true);
  const a = await me(r.json.token); assert.equal(a.name, 'Amina b Y'); assert.equal(a.lang, 'ar'); assert.equal(a.hasPassword, true); assert.equal(a.plan, 'free');
  assert.ok((await w.db.query("SELECT terms_at FROM users WHERE email = 'amina@example.com'")).rows[0].terms_at);
  w.time.now += 61_000; const same = await ask({ email: 'amina@example.com', why: 'create' }); const nobody = await ask({ email: 'nobody@example.com', why: 'create' }); assert.deepEqual(same.json, nobody.json, 'the page cannot tell whether an account exists');
  const again = await open({ email: 'amina@example.com', code: w.code('amina@example.com'), name: 'Someone', password: 'other quiet lanterns' }); assert.equal(again.json.created, false); assert.equal((await me(again.json.token)).name, 'Amina b Y');
  assert.equal((await w.call('POST', '/api/account/session', { email: 'amina@example.com', password: 'seven quiet lanterns' }, SITE)).status, 200); assert.equal((await w.call('POST', '/api/account/session', { email: 'amina@example.com', password: 'other quiet lanterns' }, SITE)).status, 400);
});
test('a forgotten password: a link that works once, and no hint about who has an account', async () => {
  const a = await w.enter('reset@example.com', { password: 'seven quiet lanterns' }); w.time.now += 61_000;
  const [yes, no] = [await w.call('POST', '/api/account/code', { email: 'reset@example.com', why: 'reset' }, SITE), await w.call('POST', '/api/account/code', { email: 'unknown@example.com', why: 'reset' }, SITE)]; assert.deepEqual([yes.status, yes.json], [no.status, no.json]);
  assert.ok(!/reset=/.test(w.sent.at(-1).text), 'an unknown address gets no link'); const mail = w.sent.filter((m) => m.to === 'reset@example.com').at(-1); const link = /https:\/\/ali\.dir\.so\/sign-in#reset=([\w-]{43})/.exec(mail.text)[1]; assert.ok(!JSON.stringify((await w.db.query('SELECT * FROM email_links')).rows).includes(link));
  const use = (password) => w.call('POST', '/api/account/session', { link, password }, SITE); assert.equal((await use('short')).status, 400, 'a weak password does not use up the link'); const r = await use('nine green orchards'); assert.equal(r.status, 200, r.text);
  assert.equal((await use('ten green orchards')).json.error.code, 'link'); assert.equal((await a.call('GET', '/api/account')).status, 401, 'every other device is signed out'); assert.equal((await me(r.json.token)).email, 'reset@example.com');
  w.time.now += 61_000; await w.accounts.sendCode('reset@example.com', { why: 'reset' }); const late = /#reset=([\w-]{43})/.exec(w.sent.at(-1).text)[1]; w.time.now += 31 * 60_000; assert.equal((await w.call('POST', '/api/account/session', { link: late, password: 'nine green orchards' }, SITE)).json.error.code, 'link');
});
test('an address receives at most ten emails a day, whoever asks', async () => { const n = () => w.sent.filter((m) => m.to === 'flood@example.com').length; for (let i = 0; i < 14; i++) { w.time.now += 61_000; assert.equal((await w.call('POST', '/api/account/code', { email: 'flood@example.com' }, SITE)).status, 200); } assert.equal(n(), 10); assert.ok(!JSON.stringify((await w.db.query('SELECT * FROM mail_counts')).rows).includes('flood')); });
test('moving to another address', async () => {
  const a = await w.enter('old@example.com', { password: 'seven quiet lanterns' }); const second = await w.enter('old@example.com'); const b = await w.enter('other@example.com'); w.time.now += 20 * 60_000; const ask = (who, b2) => who.call('POST', '/api/account/email', b2);
  assert.equal((await ask(a, { email: 'fresh@example.com' })).json.error.code, 'prove'); assert.equal((await ask(a, { email: 'fresh@example.com', password: 'wrong' })).status, 400);
  assert.equal((await ask(a, { email: 'fresh@example.com', password: 'seven quiet lanterns' })).status, 200); const link = /#move=([\w-]{43})/.exec(w.sent.at(-1).text)[1]; assert.equal(w.sent.at(-1).to, 'fresh@example.com');
  assert.equal((await b.call('PUT', '/api/account/email', { link })).status, 400, 'the link means nothing in another account'); assert.equal((await me(a.token)).email, 'old@example.com', 'nothing changes before the proof');
  assert.equal((await a.call('PUT', '/api/account/email', { link })).json.email, 'fresh@example.com'); await w.settled(); assert.equal(w.sent.at(-1).to, 'old@example.com', 'the old address is told'); assert.ok(!w.sent.at(-1).text.includes('fresh@')); assert.equal((await me(a.token)).email, 'fresh@example.com'); assert.equal((await second.call('GET', '/api/account')).status, 401);
  w.time.now += 61_000; const taken = await ask(a, { email: 'other@example.com', password: 'seven quiet lanterns' }); assert.deepEqual([taken.status, taken.json], [200, { ok: true }], 'the same answer for an address that has an account'); assert.ok(!/#move=/.test(w.sent.at(-1).text)); const c = await a.call('PUT', '/api/account/email', { code: '123456' }); assert.equal(c.status, 400);
  await a.call('PUT', '/api/account', { name: 'Yusuf', lang: 'ar' }); assert.deepEqual((({ name, lang }) => [name, lang])(await me(a.token)), ['Yusuf', 'ar']); assert.equal((await a.call('PUT', '/api/account', { lang: 'xx' })).status, 400);
});
test('devices are listed and can be signed out one by one, but only one’s own', async () => {
  const a = await w.enter('dev@example.com'); const b = await w.enter('dev@example.com'); const x = await w.enter('stranger@example.com'); const list = (await a.call('GET', '/api/account')).json.devices; assert.equal(list.length, 2); const other = list.find((d) => !d.current);
  await x.call('DELETE', `/api/account/devices/${other.id}`); assert.equal((await b.call('GET', '/api/account')).status, 200, 'a stranger’s request changes nothing'); await a.call('DELETE', `/api/account/devices/${other.id}`); assert.equal((await b.call('GET', '/api/account')).status, 401); assert.equal((await a.call('GET', '/api/account')).status, 200);
  assert.equal(deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'), 'Safari, iPhone'); assert.equal(deviceName('Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36 Edg/140'), 'Edge, Windows'); assert.equal(deviceName(''), '');
  w.time.now += 91 * 864e5; assert.equal((await a.call('GET', '/api/account')).status, 401, 'a sign-in ends after ninety days');
});
test('progress is encrypted in the database', async () => { const a = await w.enter('seal@example.com'); await a.call('PUT', '/api/account/progress', { data: { fasts: { '2027-02-08': 'missed' } } }); const raw = JSON.stringify((await w.db.query('SELECT * FROM progress WHERE user_id = $1', [a.id])).rows); assert.ok(!raw.includes('fasts') && !raw.includes('missed') && raw.includes('sealed')); assert.deepEqual((await a.call('GET', '/api/account/progress')).json.data, { fasts: { '2027-02-08': 'missed' } });
  const [k1, k2] = ['a'.repeat(40), 'b'.repeat(40)]; const old = createSeal([k1]).seal({ x: 1 }, 'me'); assert.deepEqual(createSeal([k2, k1]).open(old, 'me'), { x: 1 }, 'a new key still opens what the old one closed'); assert.throws(() => createSeal([k2]).open(old, 'me')); assert.throws(() => createSeal([k1]).open(old, 'you'), 'text moved to another person does not open'); });

test('Google: the first time asks for agreement, the second time signs in', async () => {
  const who = { sub: 'g-1', email: 'Maryam@gmail.com', name: 'Maryam' }; const t = await trip('google', who, { lang: 'ar' }); assert.equal(t.at.origin + t.at.pathname, 'https://ali.dir.so/ar/sign-in'); assert.equal(t.url.searchParams.get('code_challenge_method'), 'S256'); assert.equal(t.url.searchParams.get('redirect_uri'), 'https://api.example.com/api/auth/google/callback');
  const look = await collect('new', t.hash.new, t.mine); assert.deepEqual(look.json.finish, { email: 'maryam@gmail.com', name: 'Maryam', prove: false }); assert.equal((await w.db.query("SELECT count(*)::int n FROM users WHERE email = 'maryam@gmail.com'")).rows[0].n, 0, 'no account before the person agrees');
  const finish = (b) => w.call('POST', '/api/auth/finish', { code: t.hash.new, verifier: t.mine.verifier, name: 'Maryam', ...b }, SITE); assert.equal((await finish({ adult: true })).json.error.code, 'terms_required'); const r = await finish({ adult: true, terms: true, lang: 'ar' }); assert.equal(r.status, 200, r.text); assert.equal((await finish({ adult: true, terms: true })).status, 400, 'works once');
  const a = await me(r.json.token); assert.equal(a.email, 'maryam@gmail.com'); assert.equal(a.hasPassword, false); assert.deepEqual(a.identities.map((i) => i.provider), ['google']); assert.deepEqual(a.providers, ['google', 'apple']);
  const again = await trip('google', who); assert.equal((await me((await collect('in', again.hash.in, again.mine)).json.token)).email, 'maryam@gmail.com'); assert.equal((await collect('in', again.hash.in, again.mine)).status, 400);
});
test('Google: a stolen link, a forged token, a replayed answer and an unverified address all fail', async () => {
  const who = { sub: 'g-2', email: 'safe@gmail.com' }; const t = await trip('google', who); assert.equal((await collect('new', t.hash.new, secret())).status, 400, 'without the secret of the tab that began it, the code is worth nothing');
  assert.equal((await trip('google', { ...who, forged: true })).hash.auth, 'failed'); assert.equal((await trip('google', { ...who, nonce: 'other' })).hash.auth, 'failed'); assert.equal((await trip('google', { ...who, verified: false })).hash.auth, 'email');
  assert.equal((await trip('google', who, { change: (p) => { p.set('state', 'invented'); return p; } })).hash.auth, 'expired'); assert.equal((await trip('google', who, { change: (p) => { p.delete('code'); p.set('error', 'access_denied'); return p; } })).hash.auth, 'cancelled');
  const start = (await w.call('GET', `/api/auth/google/start?challenge=${secret().challenge}&site=https://evil.example`)).headers.get('location'); const s = new URL(start).searchParams.get('state'); const back = await w.call('GET', `/api/auth/google/callback?state=${s}&error=x`); assert.ok(back.headers.get('location').startsWith('https://ali.dir.so/'), 'nobody is sent to another website');
  assert.equal((await w.call('GET', '/api/auth/facebook/start?challenge=x')).status, 404);
});
test('Google joins an existing account only when Google runs the address; otherwise a code proves it', async () => {
  const a = await w.enter('sara@gmail.com'); const t = await trip('google', { sub: 'g-3', email: 'sara@gmail.com' }); const r = await collect('in', t.hash.in, t.mine); assert.equal((await me(r.json.token)).email, a.email); await w.settled(); assert.match(w.sent.at(-1).subject, /Google/);
  await w.enter('omar@company.example'); const u = await trip('google', { sub: 'g-4', email: 'omar@company.example', name: 'Omar' }); assert.ok(u.hash.new); assert.equal((await collect('new', u.hash.new, u.mine)).json.finish.prove, true);
  const finish = (emailCode) => w.call('POST', '/api/auth/finish', { code: u.hash.new, verifier: u.mine.verifier, adult: true, terms: true, emailCode }, SITE); assert.equal((await finish('000000')).status, 400); w.time.now += 61_000; await w.accounts.sendCode('omar@company.example'); const ok = await finish(w.code('omar@company.example')); assert.equal(ok.status, 200, ok.text); assert.equal(ok.json.created, false); assert.deepEqual((await me(ok.json.token)).identities.map((i) => i.provider), ['google']);
  const other = await trip('google', { sub: 'g-5', email: 'sara@gmail.com' }); assert.equal(other.hash.auth, 'taken', 'a second Google account cannot take over');
});
test('connecting and disconnecting in the settings', async () => {
  const a = await w.enter('link@example.com'); const b = await w.enter('link2@example.com'); const mine = secret(); const begin = (who, m) => who.call('POST', '/api/account/identities/google', { challenge: m.challenge }); const t = await trip('google', { sub: 'g-6', email: 'private@gmail.com' }, { startAt: (await begin(a, mine)).json.url, mine }); assert.equal(t.at.pathname, '/account');
  assert.equal((await collect('link', t.hash.link, mine, SITE)).status, 401); const two = secret(); const t2 = await trip('google', { sub: 'g-6', email: 'private@gmail.com' }, { startAt: (await begin(a, two)).json.url, mine: two }); assert.equal((await collect('link', t2.hash.link, two, b.h)).status, 400, 'only the account that asked');
  assert.equal((await collect('link', t.hash.link, mine, a.h)).json.linked, 'google'); assert.equal((await me(a.token)).identities.length, 1); const three = secret(); const t3 = await trip('google', { sub: 'g-6', email: 'private@gmail.com' }, { startAt: (await begin(b, three)).json.url, mine: three }); assert.equal((await collect('link', t3.hash.link, three, b.h)).json.error.code, 'linked');
  await a.call('DELETE', '/api/account/identities/google'); assert.equal((await me(a.token)).identities.length, 0);
});
test('Apple: a signed client secret, an answer by form, and the name that comes only once', async () => {
  const t = await trip('apple', { sub: 'a-1', email: 'relay@privaterelay.appleid.com' }, { extra: { user: JSON.stringify({ name: { firstName: 'Layla', lastName: 'H' } }) } }); assert.equal(t.url.searchParams.get('response_mode'), 'form_post');
  const s = provider.form.get('client_secret'); const { payload } = await jwtVerify(s, apple.publicKey, { issuer: 'TEAM', subject: 'so.dir.ali' }); assert.equal(payload.aud, issuer); assert.ok(decodeJwt(s).exp);
  assert.deepEqual((await collect('new', t.hash.new, t.mine)).json.finish, { email: 'relay@privaterelay.appleid.com', name: 'Layla H', prove: false }); const r = await w.call('POST', '/api/auth/finish', { code: t.hash.new, verifier: t.mine.verifier, name: 'Layla H', adult: true, terms: true }, SITE); assert.equal((await me(r.json.token)).name, 'Layla H');
  assert.deepEqual((await w.call('GET', '/api/status')).json.providers, ['google', 'apple']);
});
test('new accounts can be switched off, and an unsent email is said plainly', async () => {
  const chief = await w.enter('chief@example.com'); assert.equal((await chief.call('PUT', '/api/admin/switches', { registration: false })).status, 200); w.time.now += 61_000; await w.accounts.sendCode('late@example.com'); assert.equal((await w.call('POST', '/api/account/session', { email: 'late@example.com', code: w.code('late@example.com'), create: true, adult: true, terms: true }, SITE)).status, 503); assert.ok(await w.enter('dev@example.com').catch((e) => /cannot be opened/.test(e.message))); await chief.call('PUT', '/api/admin/switches', { registration: true });
  w.mailer.broken = true; w.time.now += 61_000; const r = await w.call('POST', '/api/account/code', { email: 'late@example.com' }, SITE); assert.equal(r.status, 503); w.mailer.broken = false; await w.settled(); const seen = (await chief.call('GET', '/api/admin/problems')).json; assert.ok(seen.system.some((e) => e.kind === 'mail')); assert.ok(seen.signIn.some((e) => e.kind === 'provider')); assert.ok(!JSON.stringify(seen).includes('@'));
});
test('every email exists in both languages and escapes what people typed', () => { for (const kind of ['code', 'reset', 'noAccount', 'changed', 'move', 'moveTaken', 'moved', 'linked', 'invite']) for (const lang of ['en', 'ar']) { const m = letter(kind, lang, { code: '123456', link: 'https://ali.dir.so/x', masked: 'a***@x.y', provider: 'Google', from: '<script>x' }); assert.ok(m.subject && m.text && m.html, `${kind} ${lang}`); assert.ok(!m.html.includes('<script>')); assert.ok(!/undefined|null/.test(m.subject + m.text + m.html), `${kind} ${lang}`); assert.equal(/dir="rtl"/.test(m.html), lang === 'ar'); assert.equal(/[\u0600-\u06ff]{4}/.test(m.text), lang === 'ar'); } });
