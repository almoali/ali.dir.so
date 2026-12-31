// The content system: what administrators write on the administration page, for the website and both apps.
// Verses and hadiths are put into a text by number, {{q:2:255}} or [[h:5490]], and the verified wording is
// filled in here. A number that does not exist cannot be saved, so scripture is never typed by hand.
import { createHash, randomUUID } from 'node:crypto';
import { inline, markdown, refsIn, strip } from '../../src/html.mjs';
import { localize } from '../../src/ar/localize.mjs';
import * as R from '../../src/content/resolve.mjs';
import { articles } from '../../src/content/articles.mjs';
import { tx } from './db.js';
import { PublicError, invalid } from './errors.js';

/** `text`: the longest text in characters. `items`: made of other things. `ends`: can disappear by itself. */
export const KINDS = {
  article: { label: 'Article', text: 60_000 }, lesson: { label: 'Lesson', text: 60_000 }, course: { label: 'Course', text: 6000, items: 'lesson' }, path: { label: 'Learning path', text: 6000, items: 'any' },
  faq: { label: 'Question and answer', text: 12_000 }, resource: { label: 'Resource', text: 12_000 }, quran: { label: 'About the Quran', text: 60_000 }, ramadan: { label: 'Ramadan', text: 60_000 },
  announcement: { label: 'Announcement', text: 1200, ends: true }, home: { label: 'Home page section', text: 2400, ends: true }, promo: { label: 'Plans page note', text: 2400, ends: true }, plan: { label: 'Plan description', text: 2400, slugs: ['free', 'plus', 'family'] },
};
const LANGS = ['en', 'ar']; const clean = (v) => String(v ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ''); const line = (v) => clean(v).replace(/\s+/g, ' ').trim();
/** Our own pages, or a secure address elsewhere. Anything else, such as javascript:, is refused. */
export const linkOk = (u) => /^\/(?!\/)[\w\-./?=&#:%]*$/.test(u) || /^https:\/\/[\w.-]+\.[a-z]{2,}(?:[/?#][^\s"'<>]*)?$/i.test(u);

function show(text, lang) { const html = markdown(text); return lang === 'ar' ? localize(`<div>${html}</div>`, '/').html.replace(/^<div>|<\/div>$/g, '') : html.replace(/<!--\/?en-->/g, ''); }

/** Checks what an editor wrote and returns it tidied. Problems are described so that the editor can put them right. */
export function check(kind, b) {
  const k = KINDS[kind]; if (!k) throw invalid('That kind of content does not exist.'); if (!b || typeof b !== 'object') throw invalid('The text could not be read.');
  const pair = (v, max, what) => Object.fromEntries(LANGS.map((l) => { const s = line(v?.[l]); if (s.length > max) throw invalid(`${what}: at most ${max} characters.`); return [l, s]; }));
  const out = { title: pair(b.title, 160, 'Title'), summary: pair(b.summary, 400, 'Summary'), text: {}, category: pair(b.category, 60, 'Category') };
  for (const l of LANGS) {
    const s = clean(b.text?.[l]).trim(); if (s.length > k.text) throw invalid(`Text: at most ${k.text.toLocaleString('en-GB')} characters.`);
    for (const m of s.matchAll(/\]\((\S+?)\)/g)) if (!linkOk(m[1])) throw invalid(`This address cannot be used: ${m[1].slice(0, 80)}. Use a page such as /prayer, or an address that begins with https://.`);
    for (const r of refsIn(s)) try { if (r[0] === 'q') R.versesIn(r.slice(2)); else R.hadith(r.slice(2)); } catch { throw invalid(`There is no ${r[0] === 'q' ? 'verse' : 'hadith'} with the number ${r.slice(2)} in our library.`); }
    if (/\{\{(?![qh]:[\d:-]+\}\})|\[\[(?![qh]:[\d:-]+\]\])/.test(s)) throw invalid('Write a verse as {{q:2:255}} and a hadith as {{h:5490}}, or with square brackets inside a sentence.');
    out.text[l] = s; if (s && !out.title[l]) throw invalid(`Add a title in ${l === 'en' ? 'English' : 'Arabic'} as well.`); if (s) show(s, l);
  }
  if (!out.title.en && !out.title.ar) throw invalid('Add a title.');
  if (b.link) { const u = line(b.link); if (!linkOk(u)) throw invalid('Use a page such as /prayer, or an address that begins with https://.'); out.link = u; }
  if (k.items) { if (b.items !== undefined && (!Array.isArray(b.items) || b.items.length > 100)) throw invalid('The list of parts could not be read.'); out.items = (b.items ?? []).map((x) => { const u = line(x); if (!/^[a-z]+:[a-z0-9-]{1,80}$/.test(u) && !(k.items === 'any' && linkOk(u))) throw invalid(`This part could not be read: ${u.slice(0, 80)}`); return u; }); }
  const r = b.review ?? {}; if (r.name || r.date) { const name = line(r.name).slice(0, 120); const what = line(r.what).slice(0, 160); if (!name || !what || !/^\d{4}-\d\d-\d\d$/.test(r.date ?? '')) throw invalid('For a review, write who read it, their qualification, and the date.'); out.review = { name, what, date: r.date }; }
  return out;
}

export function createContent({ db, now = () => Date.now() }) {
  const at = (t) => new Date(t).toISOString(); const one = async (sql, p, c = db) => (await c.query(sql, p)).rows[0]; let cache = null;
  const missing = () => new PublicError(404, 'not_found', 'That page is not published.');
  const row = async (id, c = db, lock = '') => { const r = await one(`SELECT * FROM content WHERE id = $1 ${lock}`, [id], c); if (!r) throw missing(); return r; };
  const state = (r) => (r.next_at ? 'scheduled' : r.live ? (r.until && new Date(r.until).getTime() <= now() ? 'ended' : r.live_version === r.version ? 'published' : 'published, with unpublished changes') : 'draft');
  const listed = (r) => ({ id: r.id, kind: r.kind, slug: r.slug, position: r.position, title: r.body.title, state: state(r), version: r.version, live: r.live_version, publishAt: r.next_at, until: r.until, updated: r.updated_at, reviewed: !!r.body.review, langs: LANGS.filter((l) => r.body.title[l]) });
  /** Puts what was waiting for its time in place. Asked on every read, so nothing depends on a timer. */
  async function promote() { await db.query('UPDATE content SET live = next, live_version = next_version, published_at = next_at, next = NULL, next_version = NULL, next_at = NULL WHERE next_at <= $1', [at(now())]); }
  async function all() {
    if (cache && now() < cache.until) return cache; await promote();
    const rows = (await db.query('SELECT * FROM content WHERE live IS NOT NULL AND (until IS NULL OR until > $1) ORDER BY kind, position, published_at DESC', [at(now())])).rows; const next = await one('SELECT least(min(next_at) FILTER (WHERE next_at > $1), min(until) FILTER (WHERE until > $1)) AS t FROM content', [at(now())]);
    cache = { rows, tag: createHash('sha256').update(rows.map((r) => `${r.id}:${r.live_version}:${r.position}:${r.until ?? ''}:${r.published_at}`).join('|')).digest('base64url').slice(0, 16), until: Math.min(now() + 60_000, next?.t ? new Date(next.t).getTime() : Infinity), lists: {} }; return cache;
  }
  const said = (r, l) => { const b = r.live; const lang = b.title[l] ? l : l === 'ar' ? 'en' : 'ar'; return { kind: r.kind, slug: r.slug, lang, title: b.title[lang], summary: b.summary[lang], category: b.category[lang], updated: new Date(r.published_at).toISOString(), review: b.review ?? null, ...(b.link ? { link: b.link } : {}), ...(b.items ? { items: b.items } : {}) }; };
  const forget = () => { cache = null; };

  return {
    kinds: KINDS,
    // ---- For everyone
    async tag() { const c = await all(); return c.rows.length ? c.tag : ''; },
    /** The list of what is published. Announcements and page sections come with their text, because they are shown at once. */
    async index(lang = 'en') { const c = await all(); return (c.lists[lang] ??= { tag: c.tag, items: c.rows.map((r) => { const s = said(r, lang); return KINDS[r.kind].ends || r.kind === 'faq' || r.kind === 'plan' ? { ...s, html: show(r.live.text[s.lang] ?? '', s.lang) } : s; }) }); },
    async read(kind, slug, lang = 'en') { const c = await all(); const r = c.rows.find((x) => x.kind === kind && x.slug === slug); if (!r) throw missing(); const s = said(r, lang); return { tag: c.tag, ...s, html: show(r.live.text[s.lang] ?? '', s.lang) }; },

    // ---- For editors
    async list() { await promote(); return (await db.query('SELECT * FROM content ORDER BY kind, position, updated_at DESC', [])).rows.map(listed); },
    async get(id) { await promote(); const r = await row(id); return { ...listed(r), body: r.body, versions: (await db.query('SELECT version, saved_at, saved_by FROM content_versions WHERE content_id = $1 ORDER BY version DESC LIMIT 50', [id])).rows }; },
    preview(kind, body) { const b = check(kind, body); return Object.fromEntries(LANGS.map((l) => [l, b.text[l] ? show(b.text[l], l) : ''])); },
    /** `version` is the one the editor started from. If someone else saved since then, nothing is overwritten. */
    async save({ id, kind, slug, position, version, body }, actor) {
      if (id) kind = (await row(id)).kind; const b = check(kind, body); const place = Number.isInteger(position) && position >= 0 && position < 10_000 ? position : 0;
      return tx(db, async (c) => {
        let r;
        if (id) {
          const was = await row(id, c, 'FOR UPDATE'); if (was.version !== version) throw new PublicError(409, 'changed', 'Someone else saved this text in the meantime. Open it again to see their version.');
          r = await one('UPDATE content SET body = $2, position = $3, version = version + 1, updated_at = $4 WHERE id = $1 RETURNING *', [id, JSON.stringify(b), place, at(now())], c);
        } else {
          const s = line(slug).toLowerCase(); if (!/^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/.test(s)) throw invalid('The short name may have small letters, numbers and hyphens, such as first-prayer.'); if (KINDS[kind].slugs && !KINDS[kind].slugs.includes(s)) throw invalid(`The short name has to be one of: ${KINDS[kind].slugs.join(', ')}.`);
          r = await one('INSERT INTO content (id, kind, slug, position, body, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$6) ON CONFLICT (kind, slug) DO NOTHING RETURNING *', [randomUUID(), kind, s, place, JSON.stringify(b), at(now())], c); if (!r) throw invalid('There is already something of this kind with that short name.');
        }
        await c.query('INSERT INTO content_versions (content_id, version, body, saved_at, saved_by) VALUES ($1,$2,$3,$4,$5)', [r.id, r.version, JSON.stringify(b), at(now()), actor]);
        await c.query('DELETE FROM content_versions WHERE content_id = $1 AND version <= $2', [r.id, r.version - 100]); return listed(r);
      });
    },
    /** Now, or at a time to come. What is public stays until then. */
    async publish(id, { when, until } = {}) {
      const r = await row(id); const t = when ? new Date(when).getTime() : now(); const e = until ? new Date(until).getTime() : null; if (Number.isNaN(t) || (e !== null && Number.isNaN(e))) throw invalid('That date could not be read.'); if (e !== null && e <= Math.max(t, now())) throw invalid('It has to end after it begins.');
      const later = t > now() + 30_000;
      if (later) await db.query('UPDATE content SET next = body, next_version = version, next_at = $2, until = $3 WHERE id = $1', [id, at(t), e && at(e)]); else await db.query('UPDATE content SET live = body, live_version = version, published_at = $2, next = NULL, next_version = NULL, next_at = NULL, until = $3 WHERE id = $1', [id, at(now()), e && at(e)]);
      forget(); return { ...listed(await row(id)), kind: r.kind };
    },
    async unpublish(id) { await row(id); await db.query('UPDATE content SET live = NULL, live_version = NULL, published_at = NULL, next = NULL, next_version = NULL, next_at = NULL, until = NULL WHERE id = $1', [id]); forget(); return listed(await row(id)); },
    /** An older version comes back as a new one, so nothing in between is lost. */
    async restore(id, version, actor) { const v = await one('SELECT body FROM content_versions WHERE content_id = $1 AND version = $2', [id, version]); if (!v) throw missing(); const r = await row(id); return this.save({ id, version: r.version, position: r.position, body: v.body }, actor); },
    async remove(id) { const r = await row(id); if (r.live || r.next_at) throw invalid('Take it off the website first.'); await db.query('DELETE FROM content WHERE id = $1', [id]); forget(); return r; },
    /** The articles that are part of the website's own code, as a starting point for a corrected version. */
    originals: () => articles.map((a) => ({ slug: a.id, title: strip(inline(a.title)), page: a.page })),
    original(slug) { const a = articles.find((x) => x.id === slug); if (!a) throw missing(); return { title: { en: strip(inline(a.title)), ar: '' }, summary: { en: strip(inline(a.summary)), ar: '' }, text: { en: a.body.trim(), ar: '' }, category: { en: '', ar: '' } }; },
  };
}
