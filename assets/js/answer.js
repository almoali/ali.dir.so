// How an answer from the Guide is shown, in the conversation and in the library.
// Every quotation comes from the source cards the server builds from its database.
import { badge, esc, icon } from './ui.js';
import { cited, lang, t, to } from './i18n.js';

/** Renders the small Markdown subset the server allows. Everything is escaped first. */
export function render(text, n) {
  const inline = (x) => esc(x).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*]+?)\*/g, '$1<em>$2</em>').replace(/\s?\[\[(\d+)\]\]/g, (_, i) => { const s = n.sources[i - 1]; return s ? ` <a class="cite" href="#s-${esc(n.id)}-${i}" data-src="${i}">${esc(s.short)}</a>` : ''; });
  return text.trim().split(/\n{2,}/).map((b) => {
    const lines = b.split('\n').filter((l) => l.trim());
    if (/^#{1,4} /.test(lines[0])) { const head = `<h3>${inline(lines[0].replace(/^#+ /, ''))}</h3>`; return lines.length > 1 ? head + render(lines.slice(1).join('\n'), n) : head; }
    const li = (re, tag) => { const i = lines.findIndex((l) => re.test(l)); if (i < 0 || !lines.slice(i).every((l) => re.test(l) || /^\s+\S/.test(l))) return ''; const items = []; lines.slice(i).forEach((l) => { if (re.test(l)) items.push(l.replace(re, '')); else items[items.length - 1] += ` ${l.trim()}`; }); return `${i ? `<p>${inline(lines.slice(0, i).join(' '))}</p>` : ''}<${tag}>${items.map((x) => `<li>${inline(x)}</li>`).join('')}</${tag}>`; };
    return li(/^[-*•] /, 'ul') || li(/^\d+[.)] /, 'ol') || `<p>${inline(lines.join(' '))}</p>`;
  }).join('');
}
export const srcCard = (s, i, id) => `<details class="src" id="s-${esc(id)}-${i + 1}"><summary>${icon(s.kind === 'quran' ? 'book' : s.kind === 'hadith' ? 'scroll' : 'text')}<strong>${esc(cited(s.label))}</strong>${s.grade ? badge(s.grade) : ''}<span class="src-prev" dir="auto">${esc((lang === 'ar' && s.ar ? s.ar : s.en).slice(0, 220))}</span></summary><div class="src-body">${s.ar ? `<p class="${s.kind === 'quran' ? 'quran' : 'arabic'}" lang="ar" dir="rtl">${esc(s.ar)}</p>` : ''}${lang === 'ar' && s.ar ? '' : `<p class="translation" lang="en" dir="ltr">${esc(s.en)}</p>`}${s.gradeText && s.grade === 'mixed' ? `<p class="help">${esc(t('Grading note: {x}', { x: s.gradeText }))}</p>` : ''}<p class="help">${esc(s.credit)}</p><p class="src-links"><a href="${esc(to(s.url))}">${esc(t('Open here'))}${icon('right')}</a>${s.verify ? `<a href="${esc(s.verify)}" target="_blank" rel="noopener external">${esc(t('Verify at {site}', { site: s.verifyName }))}${icon('external')}</a>` : ''}</p></div></details>`;

/** The part of an answer that the library keeps: its words, and where they come from. */
export const forLibrary = (a) => ({ lang: a.lang, text: (a.text || a.notice || '').slice(0, 4000), src: a.sources.slice(0, 8).map(({ label, short, url, verify, verifyName }) => ({ label, short, url, ...(verify ? { verify, verifyName } : {}) })) });
/** Shows it again. The addresses are checked, because a library can be restored from a file. */
export function fromLibrary(id, a) {
  const ok = (u) => typeof u === 'string' && /^(?:\/(?!\/)|https:\/\/)/.test(u); const src = (Array.isArray(a?.src) ? a.src : []).filter((s) => ok(s?.url)); const text = render(String(a?.text ?? '').replace(/\[\[(\d+)\]\]/g, '[$1]'), { id, sources: [] });
  return `<div class="lib-answer"${a?.lang === 'ar' ? ' dir="rtl" lang="ar"' : ' dir="ltr" lang="en"'}>${text}</div>${src.length ? `<h4>${esc(t('Sources'))}</h4><ol class="lib-src">${src.map((s) => `<li><a href="${esc(to(s.url))}">${esc(cited(String(s.label)))}</a>${ok(s.verify) ? ` <a href="${esc(s.verify)}" target="_blank" rel="noopener external">${esc(t('Verify at {site}', { site: s.verifyName }))}</a>` : ''}</li>`).join('')}</ol>` : ''}<p class="help">${esc(t('From A.D.S Guide, an AI assistant. Check the sources.'))}</p>`;
}
