// Password hashing with scrypt, which is slow and uses a lot of memory on purpose.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { PublicError, invalid } from './errors.js';

const COST = 15; const OPT = (n) => ({ N: 2 ** n, r: 8, p: 3, maxmem: 96 * 1024 * 1024 });
export const MIN = 10; const MAX = 200;
const COMMON = /^(?:(?:password|passw0rd|qwerty|qwertyuiop|azerty|iloveyou|letmein|welcome|admin|bismillah|allahuakbar|alhamdulillah|islam|muhammad|mohamed)[\d!@#$%^&*._-]*|(.)\1+|(?:0?1234567890?)+|1q2w3e4r5t.*|abcdefghij.*)$/i;

// Each hash needs 32 MB, so only a few run at once on a small server.
let running = 0; const waiting = [];
async function turn(work) {
  if (running >= 3) { if (waiting.length >= 40) throw new PublicError(503, 'busy', 'Many people are signing in. Please try again in a moment.'); await new Promise((ok) => waiting.push(ok)); }
  running++;
  try { return await work(); } finally { running--; waiting.shift()?.(); }
}
const derive = (password, salt, cost) => turn(() => new Promise((ok, no) => { scrypt(password.normalize('NFKC'), salt, 32, OPT(cost), (e, k) => (e ? no(e) : ok(k))); }));

export function checkNew(password, email = '') {
  if (typeof password !== 'string' || password.length < MIN) throw invalid(`Choose a password with at least ${MIN} characters.`);
  if (password.length > MAX) throw invalid(`That password is too long. The limit is ${MAX} characters.`);
  if (COMMON.test(password) || password.toLowerCase() === email || (email && password.toLowerCase() === email.split('@')[0])) throw invalid('That password is easy to guess. A few unrelated words make a good one.');
}
export async function hashPassword(password) { const salt = randomBytes(16); return `s1$${COST}$${salt.toString('base64url')}$${(await derive(password, salt, COST)).toString('base64url')}`; }
// Compared against when there is no account, so that the answer takes the same time.
const NOBODY = `s1$${COST}$${Buffer.alloc(16, 7).toString('base64url')}$${Buffer.alloc(32).toString('base64url')}`;
export async function verifyPassword(password, stored) {
  const [, cost, salt, key] = (stored ?? NOBODY).split('$'); const k = await derive(typeof password === 'string' ? password.slice(0, MAX) : '', Buffer.from(salt, 'base64url'), Number(cost));
  return timingSafeEqual(k, Buffer.from(key, 'base64url')) && !!stored;
}
