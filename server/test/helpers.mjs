import { createApp } from '../src/app.js';
import { createGuide } from '../src/guide/guide.js';
import { createLibrary } from '../src/guide/library.js';
import { readConfig } from '../src/config.js';

export const library = createLibrary();
export const plan = (o = {}) => ({ scope: 'islam', language: 'en', standalone_question: '', search_en: [], search_ar: [], quran_refs: [], sensitivity: 'none', needs_scholar: false, ...o });
export const draft = (o = {}) => ({ answer: '', standing: 'agreed', views: [], unsupported: [], enough_sources: true, needs_scholar: false, follow_ups: [], ...o });
/** Stands in for Gemini. Each argument is a value, a function of the request, or an Error to throw. */
export function fakeGemini(p, a) {
  const calls = { plan: [], answer: [] }; const run = (kind, v) => async (o) => { calls[kind].push(o); const r = typeof v === 'function' ? await v(o) : v; if (r instanceof Error) throw r; return { data: r, usage: {} }; };
  return { calls, plan: run('plan', p), answer: run('answer', a) };
}
export const guideWith = (p, a) => { const gemini = fakeGemini(p, a); return { gemini, guide: createGuide({ gemini, library }) }; };
const open = new Set();
export const closeAll = () => Promise.all([...open].map((c) => c()));
export async function start({ env = {}, guide = createGuide({ gemini: null, library }), mailer = null, accounts = null, usage = null, payments = null, extra = {}, log, port = 0 } = {}) {
  const app = await createApp({ config: { ...readConfig(env), ...extra }, guide, mailer, accounts, usage, payments, log });
  const server = await new Promise((ok) => { const s = app.listen(port, '127.0.0.1', () => ok(s)); });
  const url = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, path, body, headers = {}) => { const r = await fetch(url + path, { method, redirect: 'manual', headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) }); const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch { /* not JSON */ } return { status: r.status, headers: r.headers, text, json }; };
  const form = (path, params, headers) => call('POST', path, params.toString(), { ...headers, 'content-type': 'application/x-www-form-urlencoded' });
  const close = () => { open.delete(close); return new Promise((ok) => { server.closeAllConnections(); server.close(ok); }); };
  open.add(close);
  return { url, app, call, form, close };
}
export const events = (text) => text.trim().split('\n').map((l) => JSON.parse(l));
