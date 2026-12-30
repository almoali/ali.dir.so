export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const icon = (id) => `<svg class="icon" aria-hidden="true"><use href="/assets/img/icons.svg#${id}"/></svg>`;
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let timer;
export function toast(text) {
  let t = $('.toast');
  if (!t) { t = document.createElement('p'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.hidden = false; t.textContent = text;
  clearTimeout(timer); timer = setTimeout(() => { t.hidden = true; }, 2800);
}
export async function copy(text, done = 'Copied') {
  try { await navigator.clipboard.writeText(text); toast(done); } catch { toast('Your browser did not allow copying'); }
}
const cache = new Map();
export function load(path) {
  if (!cache.has(path)) cache.set(path, fetch(`/assets/data/${path}.json`).then((r) => { if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); }).catch((e) => { cache.delete(path); throw e; }));
  return cache.get(path);
}
// The live website calls the API on Render. Anywhere else (local, preview) the API shares the page's origin.
// The live website talks to the server named in src/layout.mjs. Anywhere else, the server that sent the page.
export const API = /(^|\.)ali\.dir\.so$|\.github\.io$/.test(location.hostname) ? document.querySelector('meta[name="ads-api"]').content : '';
export async function api(path, { method = 'GET', body, token, timeout = 60000 } = {}) {
  const res = await fetch(`${API}/api${path}`, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(timeout) });
  let json = null;
  try { json = await res.json(); } catch { /* not JSON */ }
  if (!res.ok) throw Object.assign(new Error(json?.error?.message ?? 'The server could not complete that.'), { code: json?.error?.code ?? 'server', status: res.status });
  return json;
}
export const status = () => (cache.has('status') ? cache.get('status') : cache.set('status', api('/status').catch(() => null)).get('status'));
export function closeOnBackdrop(dialog) { dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); }); }
export const gradeLabel = { sahih: 'Sahih (authentic)', hasan: 'Hasan (sound)', mixed: 'See grading note' };
export const badge = (g) => `<span class="grade grade-${esc(g)}">${gradeLabel[g] ?? 'See grading note'}</span>`;
