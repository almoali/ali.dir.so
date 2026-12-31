import { lang, t } from './i18n.js';
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** Arrows point along the text, so they turn round in Arabic. */
const FLIP = lang === 'ar' ? { right: 'left', left: 'right' } : {};
export const icon = (id) => `<svg class="icon" aria-hidden="true"><use href="/assets/img/icons.svg#${FLIP[id] ?? id}"/></svg>`;
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let timer;
export function toast(text) {
  let p = $('.toast');
  if (!p) { p = document.createElement('p'); p.className = 'toast'; p.setAttribute('role', 'status'); document.body.append(p); }
  p.hidden = false; p.textContent = text;
  clearTimeout(timer); timer = setTimeout(() => { p.hidden = true; }, 2800);
}
export async function copy(text, done = t('Copied')) {
  try { await navigator.clipboard.writeText(text); toast(done); } catch { toast(t('Your browser did not allow copying')); }
}
const cache = new Map();
export function load(path) {
  if (!cache.has(path)) cache.set(path, fetch(`/assets/data/${path}.json`).then((r) => { if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); }).catch((e) => { cache.delete(path); throw e; }));
  return cache.get(path);
}
// The live website talks to the server named in src/layout.mjs. Anywhere else, the server that sent the page.
export const API = /(^|\.)ali\.dir\.so$|\.github\.io$/.test(globalThis.location?.hostname ?? '') ? document.querySelector('meta[name="ads-api"]').content : '';
export async function api(path, { method = 'GET', body, token, timeout = 60000 } = {}) {
  const res = await fetch(`${API}/api${path}`, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(timeout) });
  let json = null;
  try { json = await res.json(); } catch { /* not JSON */ }
  if (!res.ok) throw Object.assign(new Error(t(json?.error?.message ?? 'The server could not complete that.')), { code: json?.error?.code ?? 'server', status: res.status });
  return json;
}
export const status = () => (cache.has('status') ? cache.get('status') : cache.set('status', api('/status').catch(() => null)).get('status'));
export function closeOnBackdrop(dialog) { dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); }); }
export const gradeLabel = { sahih: t('Sahih (authentic)'), hasan: t('Hasan (sound)'), mixed: t('See grading note') };
export const badge = (g) => `<span class="grade grade-${esc(g)}">${gradeLabel[g] ?? gradeLabel.mixed}</span>`;
/** On a slow phone someone can type before the page's script is ready. The search then catches up with what is already in the box. */
export const catchUp = (input) => { if (input.value && document.activeElement === input) input.dispatchEvent(new Event('input', { bubbles: true })); };
