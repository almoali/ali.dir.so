// Sign in with Google and Apple: the official OpenID Connect code flow, through a certified library.
//
//   1. The website makes a secret, keeps it in the tab, and opens /api/auth/google/start with its hash.
//   2. The provider sends the person back here. The library checks the state, the nonce and the signature.
//   3. The person returns to the website with a code that works once, and only together with the secret
//      from step 1. A link made by someone else is therefore useless: nobody can be signed in to an
//      account that is not theirs, or have a stranger's Google account connected to theirs.
import { createHash, randomBytes } from 'node:crypto';
import * as oidc from 'openid-client';
import { SignJWT, importPKCS8 } from 'jose';
import { PublicError } from './errors.js';

const MINUTE = 60_000;
export const PROVIDERS = { google: { label: 'Google', issuer: 'https://accounts.google.com' }, apple: { label: 'Apple', issuer: 'https://appleid.apple.com' } };
const sha = (v) => createHash('sha256').update(v).digest('base64url'); const random = () => randomBytes(32).toString('base64url');
const expired = () => new PublicError(400, 'expired', 'That sign-in took too long or was already used. Please try again.');

/** `settings.google` and `settings.apple` come from config.js. A provider without all its settings is off. */
/** The apps are opened again through an address of their own. Another app that claimed the same address would get a code that is worthless without the secret kept in ours. */
export const APP_LINK = 'so.dir.ali.app://open';
export function createOidc({ settings, accounts, base, sites, apps = [], now = () => Date.now(), insecure = false }) {
  const { db } = accounts; const at = (ms) => new Date(ms).toISOString(); const ready = new Map();
  const on = (p) => !!(base && settings[p]?.clientId && (p === 'google' ? settings.google.clientSecret : settings.apple.teamId && settings.apple.keyId && settings.apple.privateKey));

  /** Apple's client secret is a short-lived token signed with the key from the developer account. */
  const appleSecret = async ({ clientId, teamId, keyId, privateKey, issuer = PROVIDERS.apple.issuer }) => new SignJWT({}).setProtectedHeader({ alg: 'ES256', kid: keyId }).setIssuer(teamId).setSubject(clientId).setAudience(issuer).setIssuedAt().setExpirationTime('1d').sign(await importPKCS8(privateKey.replace(/\\n/g, '\n'), 'ES256'));
  async function client(p) {
    const kept = ready.get(p); if (kept && kept.until > now()) return kept.config;
    const s = settings[p]; const secret = p === 'apple' ? await appleSecret(s) : s.clientSecret;
    const config = await oidc.discovery(new URL(s.issuer ?? PROVIDERS[p].issuer), s.clientId, undefined, oidc.ClientSecretPost(secret), { execute: [oidc.enableNonRepudiationChecks, ...(insecure ? [oidc.allowInsecureRequests] : [])], timeout: 10 });
    ready.set(p, { config, until: now() + 12 * 3_600_000 }); return config;
  }
  const known = (site) => (sites.includes(site) || apps.includes(site) ? site : sites[0]); const home = (site) => (apps.includes(site) ? APP_LINK : site ?? sites[0]);
  const redirect = (p) => `${base}/api/auth/${p}/callback`;
  const row = async (sql, v) => (await db.query(sql, v)).rows[0];
  async function hand(kind, { challenge, user = null, profile = null, minutes }) {
    const code = random(); await db.query('INSERT INTO handoffs (code_hash, challenge, kind, user_id, profile, expires_at) VALUES ($1,$2,$3,$4,$5,$6)', [sha(code), challenge, kind, user, profile && JSON.stringify(profile), at(now() + minutes * MINUTE)]); return code;
  }

  return {
    on, providers: () => Object.keys(PROVIDERS).filter(on),
    /** Back to the website with a word about what happened. */
    away: (why, { site, lang }) => `${home(known(site))}${lang === 'ar' ? '/ar' : ''}/sign-in#auth=${why}`,
    /** The address at the provider to send the person to. `user` is set when connecting to an account that is signed in. */
    async start(p, { challenge, site, lang, user = null }) {
      if (!on(p)) throw new PublicError(404, 'off', 'This way to sign in is not switched on.');
      if (!/^[\w-]{43}$/.test(challenge ?? '')) throw new PublicError(400, 'invalid', 'The request could not be read.');
      const t = now(); await db.query('DELETE FROM oauth_flows WHERE expires_at < $1', [at(t)]); await db.query('DELETE FROM handoffs WHERE expires_at < $1', [at(t)]);
      const state = random(); const nonce = random(); const verifier = oidc.randomPKCECodeVerifier();
      await db.query('INSERT INTO oauth_flows (state_hash, provider, nonce, verifier, challenge, site, lang, user_id, expires_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)', [sha(state), p, nonce, verifier, challenge, known(site), lang === 'ar' ? 'ar' : 'en', user, at(t + 10 * MINUTE)]);
      return oidc.buildAuthorizationUrl(await client(p), { redirect_uri: redirect(p), state, nonce, ...(p === 'google' ? { scope: 'openid email profile', prompt: 'select_account', code_challenge: await oidc.calculatePKCECodeChallenge(verifier), code_challenge_method: 'S256' } : { scope: 'name email', response_mode: 'form_post' }) }).href;
    },
    /** What the provider sent back. Returns the address on the website to continue at. */
    async finish(p, params) {
      const flow = await row('DELETE FROM oauth_flows WHERE state_hash = $1 AND provider = $2 AND expires_at > $3 RETURNING *', [sha(String(params.get('state') ?? '')), p, at(now())]);
      const back = (hash) => `${home(flow?.site)}${flow?.lang === 'ar' ? '/ar' : ''}${flow?.user_id ? '/account' : '/sign-in'}#${hash}`;
      if (!flow) return { to: back('auth=expired'), failed: 'expired' };
      if (params.get('error')) return { to: back('auth=cancelled') };
      let c;
      try {
        const url = new URL(redirect(p)); const request = p === 'apple' ? new Request(url, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: params.toString() }) : Object.assign(url, { search: params.toString() });
        const tokens = await oidc.authorizationCodeGrant(await client(p), request, { expectedState: params.get('state'), expectedNonce: flow.nonce, idTokenExpected: true, ...(p === 'google' ? { pkceCodeVerifier: flow.verifier } : {}) });
        c = tokens.claims();
      } catch (e) { return { to: back('auth=failed'), failed: e?.code ?? e?.name ?? 'failed' }; }
      const verified = c.email_verified === true || c.email_verified === 'true'; if (!c.email || !verified) return { to: back('auth=email'), failed: 'email not verified' };
      let name = c.name ?? ''; if (p === 'apple') { try { const n = JSON.parse(params.get('user') ?? '{}').name; name = [n?.firstName, n?.lastName].filter(Boolean).join(' '); } catch { /* Apple sends the name only once, and it may be missing */ } }
      // Google itself runs gmail.com addresses and those of organisations with a hosted domain. For any other
      // address Google only says that it was checked once, so the person also proves it with an emailed code.
      const email = c.email.toLowerCase(); const sure = p === 'apple' || /@gmail\.com$/.test(email) || !!c.hd; const profile = { provider: p, subject: c.sub, email, sure, label: PROVIDERS[p].label };
      if (flow.user_id) return { to: back(`link=${await hand('link', { challenge: flow.challenge, user: flow.user_id, profile, minutes: 2 })}`) };
      const found = await accounts.byIdentity(profile); if (found.taken) return { to: back('auth=taken') };
      return found.user ? { to: back(`in=${await hand('in', { challenge: flow.challenge, user: found.user, minutes: 2 })}`) } : { to: back(`new=${await hand('new', { challenge: flow.challenge, profile: { ...profile, name: String(name).slice(0, 80) }, minutes: 15 })}`) };
    },
    /** The website exchanges its code here. `take` uses it up. */
    async collect(code, verifier, kind, take = true) {
      const p = [sha(String(code)), sha(String(verifier)), kind, at(now())]; const where = 'code_hash = $1 AND challenge = $2 AND kind = $3 AND expires_at > $4';
      const r = await row(take ? `DELETE FROM handoffs WHERE ${where} RETURNING user_id, profile` : `SELECT user_id, profile FROM handoffs WHERE ${where}`, p); if (!r) throw expired(); return { user: r.user_id, profile: r.profile };
    },
  };
}
