import { icon, markdown, inline, cite, esc, strip } from '../html.mjs';
import { pageHead, SITE } from '../layout.mjs';
import { star } from '../pattern.mjs';
import { articles, seerah, kaabaParts } from '../content/articles.mjs';

const on = (page) => articles.filter((a) => a.page === page);
export const anchorOf = (a) => a.anchor ?? a.id;
const askLink = (q) => `<a class="text-link" href="/guide?q=${encodeURIComponent(q)}">${icon('star')}Ask A.D.S Guide about this</a>`;

const report = '<a href="/contact?topic=correction">Report a mistake</a>';
/** The page says it is reviewed only when every article on it carries a reviewer and a date. */
export const review = (list) => (list.every((a) => a.reviewedBy?.name && a.reviewedBy?.date)
  ? `<p class="review-note">${icon('check')}<span>Reviewed by ${[...new Map(list.map((a) => [a.reviewedBy.name, `${esc(a.reviewedBy.name)}${a.reviewedBy.role ? `, ${esc(a.reviewedBy.role)}` : ''} (${esc(a.reviewedBy.date)})`])).values()].join('; ')}. ${report}</span></p>`
  : `<p class="review-note">${icon('info')}<span>Written from the sources cited on this page. Not yet reviewed by a qualified scholar. ${report}</span></p>`);

export const section = (a, { level = 2, ask = true } = {}) => `<section class="article" id="${anchorOf(a)}" data-article="${a.id}">
  <h${level}>${inline(a.title)}</h${level}>
  <p class="summary">${inline(a.summary)}</p>
  ${markdown(a.body)}
  ${ask ? `<p class="article-foot">${askLink(a.title)}<button type="button" class="save-btn" data-save="article:${a.id}" data-k="article" aria-pressed="false">${icon('bookmark')}<span>Save</span></button></p>` : ''}
</section>`;

const toc = (list) => `<nav class="toc" aria-label="On this page"><h2>On this page</h2><ul>${list.map((a) => `<li><a href="#${anchorOf(a)}">${inline(a.title.replace(/: .*$/, ''))}</a></li>`).join('')}</ul></nav>`;
const longRead = (list, extra = '') => `<div class="wrap read-grid">${toc(list)}<div class="prose">${review(list)}${list.map((a) => section(a)).join('\n')}${extra}</div></div>`;
const crumbs = (name, path) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name, item: SITE + path }] });
const next = (items) => `<nav class="next-up" aria-label="Continue learning"><h2>Continue</h2><div>${items.map(([h, t, d]) => `<a href="${h}"><strong>${t}</strong><span>${d}</span>${icon('right')}</a>`).join('')}</div></nav>`;

export function aboutIslam() {
  const list = on('aboutislam');
  return { path: '/aboutislam', title: 'About Islam', description: 'What Islam teaches: who Allah is, the prophets, the Quran and Sunnah, and life after death, with verses and graded hadith.',
    body: pageHead({ title: 'About Islam', lead: 'The core beliefs of the faith, in plain language, with the verses and hadiths they rest on.' }) + longRead(list, next([['/thepillars', 'The Pillars', 'What Muslims do and believe'], ['/learn', '30-day introduction', 'One small step a day']])),
    scripts: ['article'], schema: crumbs('About Islam', '/aboutislam') };
}

export function pillars() {
  const list = on('thepillars');
  const block = (a) => `<details class="pillar" id="${a.id}" data-article="${a.id}"${a.id === 'pillar-shahadah' ? ' open' : ''}><summary><span class="pillar-ar" lang="ar" dir="rtl">${a.arabic}</span><span class="pillar-title"><strong>${inline(a.title)}</strong><span>${inline(a.summary)}</span></span>${icon('plus', 'when-closed')}${icon('minus', 'when-open')}</summary><div class="prose">${markdown(a.body)}<p class="article-foot">${askLink(a.title)}</p></div></details>`;
  return { path: '/thepillars', title: 'The Pillars of Islam and Articles of Faith', description: 'The five pillars of Islam and the six articles of faith explained simply, with verses and hadiths for each.',
    body: `${pageHead({ title: 'The Pillars', lead: 'Five pillars shape what a Muslim does. Six articles of faith shape what a Muslim believes.' })}
<div class="wrap narrow">${review(list)}
  <section aria-labelledby="five"><h2 id="five" class="section-title">The five pillars of Islam</h2><p class="section-lead">${inline('“Islam is built on five.” [[h:66512]]')}</p>${list.filter((a) => a.group === 'pillars').map(block).join('')}</section>
  <section aria-labelledby="six"><h2 id="six" class="section-title">The six articles of faith</h2><p class="section-lead">${inline('The Prophet ﷺ named them when he was asked about iman. [[h:4563]]')}</p>${list.filter((a) => a.group === 'faith').map(block).join('')}</section>
  ${next([['/fiqh', 'Fiqh basics', 'Learn wudu and the prayer'], ['/quiz', 'Quiz', 'Check what you remember']])}
</div>`, scripts: ['article'], schema: crumbs('The Pillars', '/thepillars') };
}

export function fiqh() {
  const list = on('fiqh');
  return { path: '/fiqh', title: 'Fiqh basics', description: 'Practical Islamic guidance: wudu, ghusl, how to pray step by step, what invalidates salah, and what breaks the fast, with differences between the schools.',
    body: pageHead({ title: 'Fiqh basics', lead: 'How to purify, pray and fast, step by step. Where the four schools of law differ, we name the difference.' })
      + longRead(list, `<aside class="callout"><h3>${icon('hand')}Your situation may be different</h3><p>These pages cover general guidance. For marriage, divorce, inheritance, illness or anything personal, please speak to a qualified scholar. You can also <a href="/contact#private">send us a private question</a>.</p></aside>${next([['/prayer', 'Prayer times', 'For where you are now'], ['/duas', 'Duas and adhkar', 'What to say after prayer']])}`),
    scripts: ['article'], schema: crumbs('Fiqh basics', '/fiqh') };
}

export function seerahPage() {
  return { path: '/seerah', title: 'The Seerah: life of Prophet Muhammad', description: 'A timeline of the life of Prophet Muhammad, from his birth in Makkah to the Farewell Pilgrimage, with verses and hadiths.',
    body: `${pageHead({ title: 'The Seerah', lead: inline('The life of Prophet Muhammad ﷺ, from his birth in Makkah to the Farewell Pilgrimage.') })}
<div class="wrap narrow">${review(seerah)}<p class="review-note">${icon('clock')}<span>Early biographers differ on several dates. Those marked “approximate” are estimates.</span></p>
<ol class="timeline">${seerah.map((e) => `<li id="${e.id}"><svg class="tl-star" viewBox="-12 -12 24 24" aria-hidden="true"><path d="${star(11)}"/></svg><p class="tl-year">${esc(e.year)}${e.certainty ? `<span>${e.certainty}</span>` : ''}</p><h2>${inline(e.title)}</h2><p>${inline(e.body)}</p><p class="tl-refs">${e.refs.map(cite).join(' ')}</p></li>`).join('')}</ol>
${next([['/aboutislam#quran-and-sunnah', 'The Quran and the Sunnah', 'How his teaching reached us'], ['/hadith', 'Hadith library', 'Read his words']])}</div>`,
    scripts: ['article'], schema: crumbs('The Seerah', '/seerah') };
}

export function kaaba() {
  const [a] = on('theka3ba');
  const face = (cls, inner = '') => `<div class="k-face ${cls}">${inner}</div>`;
  return { path: '/theka3ba', title: 'The Ka’aba', description: 'Explore a labelled model of the Ka’aba in Makkah: the Black Stone, the door, the Hijr and Maqam Ibrahim, with verses and hadith.',
    body: `${pageHead({ title: 'The Ka’aba', lead: 'The sacred House in Makkah, and the direction Muslims face in prayer.' })}
<section class="kaaba" data-kaaba aria-labelledby="model-title"><div class="wrap kaaba-grid">
  <div class="k-view" data-view>
    <div class="k-scene" data-scene>
      <div class="k-floor"><svg viewBox="-300 -300 600 600" aria-hidden="true"><g fill="none" stroke="currentColor"><circle r="150"/><circle r="205"/><circle r="260"/><path class="k-tawaf" d="M-126 126A178 178 0 1 0 -178 0"/><path class="k-tawaf" d="M-187 -14L-178 2L-168 -14"/></g></svg><div class="k-hijr"></div><div class="k-maqam"></div></div>
      <div class="k-box">${face('k-ne', '<i class="k-belt"></i><i class="k-door"></i>')}${face('k-se', '<i class="k-belt"></i>')}${face('k-sw', '<i class="k-belt"></i>')}${face('k-nw', '<i class="k-belt"></i>')}${face('k-top', '<i class="k-spout"></i>')}<i class="k-stone"></i></div>
    </div>
    <p class="k-hint">${icon('rotate')}Drag to turn, or use the buttons</p>
    <div class="k-controls"><button class="icon-btn" type="button" data-turn="-30" aria-label="Turn left">${icon('left')}</button><button class="icon-btn" type="button" data-turn="30" aria-label="Turn right">${icon('right')}</button></div>
  </div>
  <div class="k-parts"><h2 id="model-title">Parts of the Ka’aba</h2><p>Choose a part to turn the model towards it. It is a simplified teaching model and is not to scale.</p>
    <div class="k-list">${kaabaParts.map((p, i) => `<button type="button" data-part="${p.id}" aria-expanded="${i === 0}" aria-controls="kp-${p.id}"><strong>${inline(p.name)}</strong><span lang="ar" dir="rtl">${p.ar}</span></button><div id="kp-${p.id}"${i === 0 ? '' : ' hidden'}><p>${inline(p.text)}${p.cite ? ` ${cite(p.cite)}` : ''}</p></div>`).join('')}</div>
  </div>
</div></section>
<div class="wrap narrow prose">${review([a])}${section(a)}${next([['/prayer#qibla', 'Find the qibla', 'From where you are'], ['/thepillars#pillar-hajj', 'Hajj', 'The pilgrimage']])}</div>`,
    scripts: ['kaaba', 'article'], schema: crumbs('The Ka’aba', '/theka3ba') };
}
export const articleSummaries = () => articles.map((a) => ({ id: a.id, url: `/${a.page}#${anchorOf(a)}`, title: a.title, summary: strip(inline(a.summary)) }));
