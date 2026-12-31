// Lessons, articles, courses, paths and questions from the content system: the list, and one of them to read.
import * as store from './store.js';
import { $, esc, icon } from './ui.js';
import { count, locale, t, to } from './i18n.js';
import { card, piece, published, reviewed, where } from './remote.js';
import { visited } from './library-core.js';
import { paintSaves, saveButton } from './saves.js';

const out = $('[data-lessons]'); const NAMES = { path: t('Learning paths'), course: t('Courses'), lesson: t('Lessons'), article: t('Articles'), quran: t('About the Quran'), ramadan: t('Ramadan'), resource: t('Resources'), faq: t('Questions and answers') };
const done = (id) => store.get('parts', {})[id]; const want = /^([a-z]+):([a-z0-9-]+)$/.exec(new URLSearchParams(location.search).get('read') ?? '');

async function listAll() {
  const all = (await published()).filter((x) => NAMES[x.kind]); if (!all.length) { out.innerHTML = `<div class="lost"><p class="lead">${esc(t('Nothing has been published here yet.'))}</p><p class="btn-row"><a class="btn btn-primary" href="${to('/foundations')}">${esc(t('Foundations'))}</a><a class="btn btn-quiet" href="${to('/learn')}">${esc(t('30-day introduction'))}</a></p></div>`; return; }
  out.innerHTML = Object.entries(NAMES).map(([k, name]) => { const mine = all.filter((x) => x.kind === k); return mine.length ? `<section aria-labelledby="k-${k}"><h2 id="k-${k}" class="section-title">${esc(name)}</h2>${k === 'faq' ? mine.map((x) => `<details class="fold" id="faq-${esc(x.slug)}"><summary>${esc(x.title)}</summary><div class="prose">${x.html}</div></details>`).join('') : `<ul class="lesson-list">${mine.map(card).join('')}</ul>`}</section>` : ''; }).join('');
}
async function readOne(kind, slug) {
  let x; try { x = await piece(kind, slug); } catch (e) { out.innerHTML = `<div class="lost"><p class="lead">${esc(e.status === 404 ? t('This is not published any more.') : t('This could not be loaded. Please check your connection and try again.'))}</p><p><a class="btn btn-quiet" href="${to('/lessons')}">${esc(t('All lessons'))}</a></p></div>`; return; }
  const id = `${kind}:${slug}`; document.title = `${x.title} | A.D.S Islam`; $('.page-head h1').textContent = x.title; const lead = $('.page-head .lead'); lead.textContent = x.summary; lead.hidden = !x.summary; const other = x.lang !== document.documentElement.lang ? ` lang="${x.lang}" dir="${x.lang === 'ar' ? 'rtl' : 'ltr'}"` : '';
  const names = x.items?.length ? await published() : []; const parts = (x.items ?? []).map((u) => { if (u.startsWith('/') || u.startsWith('https:')) return { u: u.startsWith('/') ? to(u) : u, title: $(`#menu li a[href="${CSS.escape(to(u.split(/[?#]/)[0]))}"]`)?.textContent.trim() || u.replace(/^(https:\/)?\//, ''), id: null }; const i = names.find((y) => `${y.kind}:${y.slug}` === u); return i && { u: where(i), title: i.title, id: u }; }).filter(Boolean);
  const paint = () => { const ol = $('[data-parts]'); if (ol) ol.innerHTML = parts.map((p) => `<li${p.id && done(p.id) ? ' class="is-done"' : ''}><a href="${esc(p.u)}">${p.id && done(p.id) ? icon('check') : ''}<span>${esc(p.title)}</span></a></li>`).join(''); const b = $('[data-part-done]'); if (b) { b.setAttribute('aria-pressed', String(!!done(id))); $('span', b).textContent = done(id) ? t('Read') : t('Mark as read'); } };
  out.innerHTML = `<p class="crumb"><a href="${to('/lessons')}">${icon('left')}${esc(t('All lessons'))}</a></p><article class="prose"${other}>${reviewed(x)}${x.html}${parts.length ? `<h2>${esc(count(parts.length, 'part'))}</h2><ol class="part-list" data-parts></ol>` : ''}${x.link ? `<p><a class="btn btn-primary" href="${esc(x.link.startsWith('/') ? to(x.link) : x.link)}">${esc(t('Continue'))}</a></p>` : ''}</article>
    <p class="article-foot"><button type="button" class="btn btn-quiet" data-part-done aria-pressed="false">${icon('check')}<span></span></button>${saveButton(`article:${id}`, 'article', x.title, `/lessons?read=${id}`, x.summary)}</p><p class="help">${esc(t('Last changed {date}.', { date: new Date(x.updated).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) }))} ${x.kept ? esc(t('This is the copy kept on your device.')) : ''} <a href="${to('/contact')}?topic=correction">${esc(t('Report a mistake'))}</a></p>`;
  $('[data-part-done]').addEventListener('click', () => { store.update('parts', {}, (p) => { if (p[id]) delete p[id]; else p[id] = store.dayKey(); return p; }); }); store.onChange(paint); paint(); paintSaves(); visited(`/lessons?read=${id}`, x.title, 'article');
}
if (want) readOne(want[1], want[2]); else listAll();
