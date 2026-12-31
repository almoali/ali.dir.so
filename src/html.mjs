// Small helpers shared by every template.
import * as R from './content/resolve.mjs';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const icon = (id, cls = '') => `<svg class="icon${cls ? ` ${cls}` : ''}" aria-hidden="true"><use href="/assets/img/icons.svg#${id}"/></svg>`;
export const strip = (s) => s.replace(/<[^>]+>/g, '');

/** Honorific as a readable, screen-reader friendly mark. */
const honorific = (html) => html.replace(/ﷺ/g, '<span class="saw" lang="ar" title="peace and blessings be upon him" aria-label="peace and blessings be upon him" role="img">ﷺ</span>');
// The site uses one spelling for quotes in running text.
const curly = (s) => s.replace(/(^|[\s(\[“])'/g, '$1‘').replace(/'/g, '’').replace(/(^|[\s(\[])"/g, '$1“').replace(/"/g, '”');

export function gradeBadge(h) {
  return `<span class="grade grade-${h.grade}">${esc(h.gradeLabel)}</span>`;
}

/** A complete Quran source: Arabic, translation, reference and an independent link. */
export function quranSource(ref, { heading = true, translation = true } = {}) {
  const vs = R.versesIn(ref);
  const [s] = ref.split(':');
  const ar = vs.map((v) => `${esc(v.ar)}${vs.length > 1 ? ` <span class="ayah-mark">${arNum(v.ayah)}</span>` : ''}`).join(' ');
  return `<figure class="source source-quran">
  <blockquote><p class="quran" lang="ar" dir="rtl">${ar}</p>${translation ? `<!--en--><p class="translation">${vs.map((v) => `${esc(v.en)}${vs.length > 1 ? ` <span class="v-no">(${v.ayah})</span>` : ''}`).join(' ')}</p><!--/en-->` : ''}</blockquote>
  ${heading ? `<figcaption>${icon('book')}<a class="ref" href="${R.quranUrl(ref)}">Quran ${esc(R.surahName(Number(s)))} ${ref}</a><!--en--><span class="by">Saheeh International</span><!--/en--><a class="verify" href="${R.quranComUrl(ref)}" rel="noopener external">Verify<span class="sr"> Quran ${ref} on quran.com</span>${icon('external')}</a></figcaption>` : ''}
</figure>`;
}

/** A complete hadith source: Arabic, translation, collection and number, grade and link. */
export function hadithSource(id) {
  const h = R.hadith(id);
  const link = h.refs[0]?.url ?? h.url;
  return `<figure class="source source-hadith">
  <blockquote><p class="arabic" lang="ar" dir="rtl">${esc(h.ar)}</p><!--en--><p class="translation">${esc(h.en)}</p><!--/en--></blockquote>
  <figcaption>${icon('scroll')}<a class="ref" href="/hadith?id=${h.id}">${esc(R.hadithLabel(id))}</a>${gradeBadge(h)}<a class="verify" href="${link}" rel="noopener external">Verify<span class="sr"> this hadith at its source</span>${icon('external')}</a></figcaption>
</figure>`;
}
export const source = (ref) => (ref[0] === 'q' ? quranSource(ref.slice(2)) : hadithSource(ref.slice(2)));

/** Short inline reference chip. */
export function cite(ref) {
  const id = ref.slice(2);
  if (ref[0] === 'q') { R.versesIn(id); return `<a class="cite" href="${R.quranUrl(id)}">Quran ${id}</a>`; }
  const h = R.hadith(id);
  const short = h.refs[0] ? `${h.refs[0].name.replace(/^(Sahih|Sunan|Jami') /, '')} ${h.refs[0].number}` : h.attribution.replace(/^Narrated by |: al-Bukhari and Muslim.*$/g, '');
  return `<a class="cite" href="/hadith?id=${h.id}" title="${esc(R.hadithLabel(id))}">${esc(short)}</a>`;
}

export const arNum = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

export function inline(text) {
  let s = curly(text.replace(/\[\[([qh]:[\d:-]+)\]\]/g, '\u0001$1\u0002'));
  s = esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\((\S+?)\)/g, (_, t, u) => `<a href="${u}"${/^https?:/.test(u) ? ' rel="noopener external"' : ''}>${t}</a>`)
    .replace(/\u0001(.+?)\u0002/g, (_, r) => cite(r));
  return honorific(s);
}

/** The small Markdown subset used by the articles. */
export function markdown(src) {
  const out = [];
  for (const block of src.trim().split(/\n{2,}/)) {
    const lines = block.split('\n');
    if (lines.every((l) => /^\{\{[qh]:/.test(l))) {
      const refs = lines.map((l) => /^\{\{(.+?)\}\}/.exec(l)[1]);
      // Consecutive verses of one surah read as one passage.
      const q = refs.map((r) => /^q:(\d+):(\d+)$/.exec(r));
      const run = refs.length > 1 && q.every((m, i) => m && m[1] === q[0][1] && Number(m[2]) === Number(q[0][2]) + i);
      out.push(run ? quranSource(`${q[0][1]}:${q[0][2]}-${q.at(-1)[2]}`) : refs.map(source).join('\n'));
    } else if (lines[0].startsWith('> differ:')) {
      const text = lines.map((l) => l.replace(/^> ?(differ: ?)?/, '')).join(' ');
      out.push(`<aside class="differ"><h3>${icon('scales')}Where scholars differ</h3><p>${inline(text)}</p></aside>`);
    } else if (lines.every((l) => /^- /.test(l))) {
      out.push(`<ul>${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`);
    } else if (lines.every((l) => /^\d+\. /.test(l))) {
      out.push(`<ol class="steps">${lines.map((l) => `<li>${inline(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`);
    } else {
      // A paragraph followed directly by a list.
      const i = lines.findIndex((l) => /^- /.test(l));
      if (i > 0) out.push(`<p>${inline(lines.slice(0, i).join(' '))}</p>`, `<ul>${lines.slice(i).map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`);
      else out.push(`<p>${inline(lines.join(' '))}</p>`);
    }
  }
  return out.join('\n');
}

/** Plain text of an article, used by the search index and by A.D.S Guide. */
export function plain(src) {
  return src.replace(/\{\{.+?\}\}/g, '').replace(/\[\[.+?\]\]/g, '').replace(/^> differ: ?/gm, 'Where scholars differ: ').replace(/\[([^\]]+)\]\(\S+?\)/g, '$1')
    .replace(/\*+/g, '').replace(/\n{2,}/g, '\n').replace(/ +/g, ' ').trim();
}
export const refsIn = (src) => [...new Set([...src.matchAll(/(?:\{\{|\[\[)([qh]:[\d:-]+)/g)].map((m) => m[1]))];
