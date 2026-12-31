// What a page or an app reads without an account: the switches, notices, and everything written in the content
// system. The answers may be kept by browsers for a minute; a tag says whether anything changed since.
import { PublicError } from '../errors.js';
import { PLATFORMS } from '../rules.js';

export function publicRoutes({ api, accounts, rules, content, limiter, token }) {
  const often = limiter(60_000, 120, 'Please wait a moment.'); const lang = (req) => (req.query.lang === 'ar' ? 'ar' : 'en');
  /** 304 when the reader has this version already. The language is part of the address, so it needs no part in the tag. */
  const kept = (req, res, tag) => { res.set({ etag: `"${tag}"`, 'cache-control': 'public, max-age=60' }); if (req.get('if-none-match') !== `"${tag}"`) return false; res.status(304).end(); return true; };
  const open = () => { if (!content || rules.off('content')) throw new PublicError(404, 'off', 'This part is not switched on.'); };

  api.get('/config', often, async (req, res) => {
    const t = accounts && token(req); const s = t ? await accounts.session(t) : null; const p = PLATFORMS.includes(req.query.platform) ? req.query.platform : null;
    res.json({ ...rules.open(s?.id), content: content && !rules.off('content') ? await content.tag() : null, ...(p ? { app: rules.app(p) } : {}) });
  });
  api.get('/content', often, async (req, res) => { open(); const l = await content.index(lang(req)); if (!kept(req, res, l.tag)) res.json(l); });
  api.get('/content/:kind/:slug', often, async (req, res) => { open(); const r = await content.read(req.params.kind, req.params.slug, lang(req)); if (!kept(req, res, r.tag)) res.json(r); });
}
