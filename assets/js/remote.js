// What the administration publishes: switches, a notice for everyone, and texts. The last copy stays on the device,
// so pages work without a connection and before the server answers. Nothing about the person is sent.
import { $, $$, api, esc, icon } from './ui.js';
import { lang, locale, t, to } from './i18n.js';
import { session } from './sync.js';
import { app } from './native.js';

const KEY = 'ads.config'; const FRESH = 60_000; const REST = 20 * 60_000;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } }; const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage blocked */ } };
let asked = null;
/** The current settings, asked for at most once a minute, and rarely while there is no server. */
export function config() {
  const was = read(); if (Date.now() - (was.at ?? 0) < (was.failed ? REST : FRESH)) return Promise.resolve(was);
  return (asked ??= api(`/config${app ? `?platform=${app}` : ''}`, { token: session()?.token, timeout: 15_000 }).then((c) => { const v = { ...c, at: Date.now() }; write(v); return v; }, () => { const v = { ...read(), at: Date.now(), failed: true }; write(v); return v; }).finally(() => { asked = null; }));
}
/** Whether a feature is switched on for this person. While a feature is released step by step, each device keeps its place in the queue. */
export function isOn(key) {
  const c = read(); if (c.off?.includes(key)) return false; const share = c.share?.[key]; if (share === undefined) return true;
  let seed = Number(localStorage.getItem('ads.seed')); if (!seed) { seed = 1 + Math.floor(Math.random() * 1e6); try { localStorage.setItem('ads.seed', seed); } catch { /* storage blocked */ } } let h = seed; for (const x of key) h = (h * 31 + x.charCodeAt(0)) % 1_000_003; return h % 100 < share;
}
/** For a page or a part of it that belongs to one feature. */
export async function gate(key, el) { const show = () => { const on = isOn(key); el.hidden = !on; const off = $(`[data-off="${key}"]`); if (off) off.hidden = on; return on; }; show(); await config(); return show(); }

// Texts that were read once stay on the device, in the browser's own database. The store for web addresses (Cache) does not work in the
// iPhone app, whose pages have no web address.
let shelf = null;
const kept = (mode, f) => (shelf ??= new Promise((ok, no) => { const r = indexedDB.open('ads-texts', 1); r.onupgradeneeded = () => r.result.createObjectStore('texts'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }))
  .then((db) => new Promise((ok, no) => { const tx = db.transaction('texts', mode); const r = f(tx.objectStore('texts')); tx.oncomplete = () => ok(r.result); tx.onabort = () => no(tx.error); })).catch(() => undefined); // no room, or storage blocked
/** From the server, or the last copy when it cannot be reached. */
async function fetched(path) {
  try { const r = await api(path, { timeout: 20_000 }); kept('readwrite', (s) => s.put(r, path)); return r; } catch (e) { if (e.status === 404) { kept('readwrite', (s) => s.delete(path)); throw e; } const copy = await kept('readonly', (s) => s.get(path)); if (copy) return { ...copy, kept: true }; throw e; }
}
const TITLE = { quran: t('About the Quran'), ramadan: t('For this Ramadan'), path: t('New lessons') };
let list = null;
export async function published() { const c = await config(); if (isOn('content') === false || (!c.content && !c.failed)) return []; list ??= fetched(`/content?lang=${lang}`).then((r) => r.items, () => { list = null; return []; }); return list; }
export const piece = (kind, slug) => fetched(`/content/${encodeURIComponent(kind)}/${encodeURIComponent(slug)}?lang=${lang}`);
export const where = (x) => to(`/lessons?read=${x.kind}:${x.slug}`);
export const reviewed = (x) => (x.review ? `<p class="review-note">${icon('check')}<span>${esc(t('Read by {name}, {what}, on {date}.', { name: x.review.name, what: x.review.what, date: new Date(`${x.review.date}T12:00`).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) }))}</span></p>` : `<p class="review-note">${icon('info')}<span>${esc(t('Not yet reviewed by a qualified scholar.'))}</span></p>`);
const only = (x) => (x.lang !== lang ? ` lang="${x.lang}" dir="${x.lang === 'ar' ? 'rtl' : 'ltr'}"` : '');
export const card = (x) => `<li><a class="lesson-card" href="${esc(where(x))}"${only(x)}><strong>${esc(x.title)}</strong>${x.summary ? `<span>${esc(x.summary)}</span>` : ''}</a></li>`;
const go = (x) => (x.link ? `<p><a class="btn btn-quiet" href="${esc(x.link.startsWith('/') ? to(x.link) : x.link)}"${x.link.startsWith('/') ? '' : ' rel="noopener external"'}>${esc(t('Read more'))}</a></p>` : '');

function notice(c) {
  const text = c.notice?.[lang]; const main = $('#main'); let seen; try { seen = sessionStorage.getItem('ads.notice'); } catch { /* storage blocked */ } $('.site-notice:not(.update)')?.remove(); if (!text || seen === text || !main) return;
  const p = document.createElement('div'); p.className = 'site-notice'; p.setAttribute('role', 'status'); p.innerHTML = `${icon('info')}<p>${esc(text)}</p><button type="button" class="icon-btn" aria-label="${esc(t('Close'))}">${icon('close')}</button>`; $('button', p).addEventListener('click', () => { try { sessionStorage.setItem('ads.notice', text); } catch { /* storage blocked */ } p.remove(); }); main.before(p);
}
/** Texts that belong on this page: in the places kept for them, and in front of an article that was corrected. */
async function place() {
  const slots = $$('[data-content]'); const own = $$('.article[data-article]'); if (!slots.length && !own.length) return; const all = await published();
  for (const s of slots) {
    const kinds = s.dataset.content.split(' '); const mine = all.filter((x) => kinds.includes(x.kind)); s.hidden = !mine.length; if (!mine.length) continue;
    const [open, links] = [mine.filter((x) => x.html !== undefined), mine.filter((x) => x.html === undefined)];
    s.innerHTML = `${open.map((x) => `<section class="card published"${only(x)}><h2>${esc(x.title)}</h2>${x.summary ? `<p class="summary">${esc(x.summary)}</p>` : ''}${x.html}${go(x)}</section>`).join('')}${links.length ? `<h2 class="section-title">${esc(TITLE[kinds[0]] ?? t('New here'))}</h2><ul class="lesson-list">${links.map(card).join('')}</ul>` : ''}`;
  }
  for (const el of own) { const x = all.find((i) => i.kind === 'article' && i.slug === el.dataset.article && i.lang === lang); if (!x) continue; try { const p = await piece('article', x.slug); const foot = $('.article-foot', el); const head = el.firstElementChild; head.textContent = p.title; while (head.nextSibling) head.nextSibling.remove(); head.insertAdjacentHTML('afterend', `${p.summary ? `<p class="summary">${esc(p.summary)}</p>` : ''}${reviewed(p)}${p.html}`); if (foot) el.append(foot); } catch { /* the article that came with the page stays */ } }
}
/** Links to a tool that is switched off are not shown. */
const links = () => { for (const el of $$('[data-feature]')) el.hidden = !isOn(el.dataset.feature); };
export async function start() { links(); notice(read()); const c = await config(); links(); notice(c); dispatchEvent(new CustomEvent('ads:config')); await place(); }
