import { esc, icon } from './html.mjs';
import { AR, arUrl } from './ar/list.mjs';

export const SITE = 'https://ali.dir.so';
/** Address of the server in server/. If yours is different, change it here, run `npm run build`, and publish. */
export const API = 'https://ali-dir-so.onrender.com';
export const CONTACT_EMAIL = 'admin@ali.dir.so';

/** Shows "Sign in" and "Get started" in the header. OPEN is false while the website has no server. Set it to true once
 *  the server runs, then `npm run build` and publish. The account tests build with ADS_ACCOUNTS=open, so they always see both. */
const OPEN = false;
export const ACCOUNTS_OPEN = OPEN || process.env.ADS_ACCOUNTS === 'open';

const NAV = [
  { label: 'Learn', items: [
    ['/paths', 'Learning paths', 'Find where to begin'],
    ['/new-muslim', 'New Muslim Journey', 'What to do first, and what can wait'],
    ['/learn', '30-day introduction', 'A short reading and a small step a day'],
    ['/foundations', 'Foundations', 'Belief, rulings, hadith, tafsir and history'],
    ['/aboutislam', 'About Islam', 'Belief, the prophets, life after death'],
    ['/thepillars', 'The Pillars', 'Five pillars and six articles of faith'],
    ['/fiqh', 'Fiqh basics', 'Wudu, prayer, fasting, step by step'],
    ['/seerah', 'The Seerah', 'The life of Prophet Muhammad ﷺ'],
    ['/theka3ba', 'The Ka’aba', 'Explore a model of the Sacred House'],
    ['/evidence', 'Evidence Explorer', 'The verses and hadiths behind each topic'],
    ['/quiz', 'Quiz', 'Check what you know, with explanations'],
  ] },
  { label: 'Quran', match: '/surahs', items: [
    ['/aboutquran', 'Read the Quran', 'All 114 surahs with translation and audio'],
    ['/listen', 'Listen', 'For the road, with large buttons'],
    ['/mushaf', 'Read by page', 'The 604 pages, also without a connection'],
    ['/plan', 'My Quran plan', 'Finish in 30, 60, 90 days or your own time'],
    ['/memorise', 'Memorisation', 'What you know, and when to revise it'],
    ['/similar-verses', 'Similar verses', 'Five questions a day for those who memorise'],
  ] },
  { label: 'Hadith', href: '/hadith' },
  { label: 'Daily', items: [
    ['/prayer', 'Prayer times and qibla', 'Calculated on your device'],
    ['/daily', 'Daily tools', 'Tasbih, focus, evening check and more'],
    ['/duas', 'Duas and adhkar', 'With Arabic, meaning and source'],
    ['/names', 'The 99 Names', 'With meanings and the verses they are in'],
    ['/calendar', 'Islamic calendar', 'Hijri dates and the days that matter'],
    ['/ramadan', 'Ramadan companion', 'Suhur, iftar, fasts and daily lessons'],
    ['/thirty-days', '30-Day Transformation', 'Small habits, chosen by you'],
    ['/journey', 'My journey', 'Your day, progress and intentions'],
    ['/life-map', 'My Life Map', 'Your aims for the years ahead'],
  ] },
];

const TABS = [['/', 'Home', 'home'], ['/aboutquran', 'Quran', 'book'], ['/guide', 'Guide', 'star'], ['/prayer', 'Prayer', 'mosque'], ['/journey', 'Journey', 'path']];

export const brand = (cls = '') => `<a class="brand ${cls}" href="/" aria-label="A.D.S Islam, home"><img src="/assets/img/emblem-96.webp" width="40" height="40" alt=""><span class="brand-name">A.D.S <span>ISLAM</span></span></a>`;

const current = (path, href) => (path === href ? ' aria-current="page"' : '');

/** To the same page in Arabic, or to the Arabic home page when there is none. localize() turns it round. */
const langLink = (path) => `<a class="lang-link" data-lang="ar" href="${arUrl(AR.includes(path) ? path : '/')}" lang="ar" hreflang="ar"><span class="long">العربية</span><span class="short" aria-hidden="true">ع</span></a>`;
const themeButton = () => `<button class="icon-btn" type="button" data-theme-toggle aria-pressed="false" aria-label="Night mode">${icon('moon', 'when-light')}${icon('sun', 'when-dark')}</button>`;

// Both are in the page; theme.js decides which one shows before anything is painted.
const MINE = [['/journey', 'My journey', 'path'], ['/library', 'My library', 'bookmark'], ['/guide?history', 'Guide conversations', 'chat'], ['/account', 'Account and settings', 'settings'], ['/plans', 'Plans', 'star']];
const account = (path) => (ACCOUNTS_OPEN ? `<a class="nav-link when-out sign-link" href="/sign-in"${current(path, '/sign-in')}>${icon('user')}<span>Sign in</span></a><a class="btn btn-primary btn-small when-out start-link" href="/register"${current(path, '/register')}>Get started</a>
      <div class="nav-group mine when-in"><button type="button" class="avatar" aria-expanded="false" aria-controls="mine" aria-label="Your account"><span data-me-letter></span></button><div class="nav-panel" id="mine" hidden><p class="mine-who"><strong data-me-name></strong><span data-me-email dir="ltr"></span></p>${MINE.map(([h, l, i]) => `<a href="${h}"${current(path, h)}>${icon(i)}${l}</a>`).join('')}<button type="button" data-sign-out>${icon('leave')}Sign out</button></div></div>` : '');

function header(path) {
  const inGroup = (g) => g.items.some(([h]) => h === path) || (g.match && path.startsWith(g.match));
  return `<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap bar">
    ${brand()}
    <nav class="nav" aria-label="Main">
      ${NAV.map((n, i) => (n.items
    ? `<div class="nav-group"><button type="button" class="nav-link${inGroup(n) ? ' is-current' : ''}" aria-expanded="false" aria-controls="nav-${i}">${n.label}${icon('down')}</button><div class="nav-panel" id="nav-${i}" hidden>${n.items.map(([h, t, d]) => `<a href="${h}"${current(path, h)}><strong>${esc(t)}</strong><span>${esc(d)}</span></a>`).join('')}</div></div>`
    : `<a class="nav-link${path === n.href || (n.href === '/aboutquran' && path.startsWith('/surahs')) ? ' is-current' : ''}" href="${n.href}"${current(path, n.href)}>${n.label}</a>`)).join('\n      ')}
    </nav>
    <div class="bar-actions">
      <a class="icon-btn" href="/search" aria-label="Search">${icon('search')}</a>
      ${themeButton()}
      ${langLink(path)}
      ${account(path)}
      <a class="btn btn-gold btn-small guide-link" href="/guide"${current(path, '/guide')}>${icon('star')}A.D.S Guide</a>
      <button class="icon-btn menu-btn" type="button" aria-expanded="false" aria-controls="menu" aria-label="Menu">${icon('menu')}</button>
    </div>
  </div>
</header>
<dialog class="menu" id="menu" aria-label="Menu">
  <div class="menu-top">${brand()}${themeButton()}${langLink(path)}<button class="icon-btn" type="button" data-menu-close aria-label="Close menu">${icon('close')}</button></div>
  <nav aria-label="All pages">
    ${ACCOUNTS_OPEN ? `<p class="menu-join when-out"><a class="btn btn-primary" href="/register">Get started</a><a class="btn btn-quiet" href="/sign-in">Sign in</a></p>` : ''}
    <a class="menu-guide" href="/guide">${icon('star')}<span><strong>Ask A.D.S Guide</strong>Answers with sources you can check</span></a>
    <h2>Read</h2><ul><li><a href="/hadith"${current(path, '/hadith')}>Hadith</a></li><li><a href="/search"${current(path, '/search')}>Search</a></li></ul>
    ${NAV.filter((n) => n.items).map((n) => `<h2>${n.label}</h2><ul>${n.items.map(([h, t]) => `<li><a href="${h}"${current(path, h)}>${esc(t)}</a></li>`).join('')}</ul>`).join('')}
    <h2>A.D.S Islam</h2><ul><li><a href="/library"${current(path, '/library')}>My library</a></li><li><a href="/account"${current(path, '/account')}>Account and settings</a></li><li><a href="/plans"${current(path, '/plans')}>Plans</a></li><li><a href="/about">About us</a></li><li><a href="/contact">Contact</a></li></ul>
  </nav>
</dialog>`;
}

const miniFooter = () => `<footer class="site-footer mini"><div class="wrap narrow"><p class="founder">Founded by Ali Mohamed</p><p><a href="/about">About us</a> <a href="/privacy">Privacy Policy</a> <a href="/terms">Terms of Service</a></p></div></footer>`;

function footer() {
  const col = (t, links) => `<div><h2>${t}</h2><ul>${links.map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></div>`;
  return `<footer class="site-footer">
  <div class="wrap">
    <div class="foot-top">
      <div class="foot-brand">${brand()}<p>Learn Islam from the Quran and graded hadith, with every source one tap away.</p></div>
      ${col('Learn', [['/paths', 'Learning paths'], ['/new-muslim', 'New Muslim Journey'], ['/learn', '30-day introduction'], ['/foundations', 'Foundations'], ['/aboutislam', 'About Islam'], ['/thepillars', 'The Pillars'], ['/fiqh', 'Fiqh basics'], ['/seerah', 'The Seerah'], ['/theka3ba', 'The Ka’aba'], ['/evidence', 'Evidence Explorer'], ['/quiz', 'Quiz']])}
      ${col('Read and practise', [['/aboutquran', 'Quran'], ['/hadith', 'Hadith'], ['/duas', 'Duas and adhkar'], ['/prayer', 'Prayer times and qibla'], ['/calendar', 'Islamic calendar'], ['/ramadan', 'Ramadan companion'], ['/thirty-days', '30-Day Transformation'], ['/journey', 'My journey'], ['/library', 'My library']])}
      ${col('A.D.S Islam', [['/about', 'About us'], ['/guide', 'A.D.S Guide'], ['/account', 'Account and settings'], ['/plans', 'Plans'], ['/contact', 'Contact'], ['/privacy', 'Privacy Policy'], ['/terms', 'Terms of Service']])}
    </div>
    <div class="foot-base">
      <p class="founder">Founded by Ali Mohamed</p>
      <p>© 2023 A.D.S Islam</p>
    </div>
  </div>
</footer>`;
}

const tabbar = (path) => `<nav class="tabbar" aria-label="Quick links">${TABS.map(([h, l, i]) => `<a href="${h}"${path === h || (h === '/aboutquran' && path.startsWith('/surahs')) ? ' aria-current="page"' : ''}>${icon(i)}${l}</a>`).join('')}</nav>`;

const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self'", "img-src 'self' data:", "font-src 'self'", "manifest-src 'self'", "worker-src 'self'",
  `connect-src 'self' ${API} https://api.web3forms.com`, 'media-src blob: https://cdn.islamic.network', "object-src 'none'", "base-uri 'none'", "form-action 'self'",
].join('; ');

/** A full HTML document. */
export function page({ path, title, description, body, scripts = [], schema, bodyClass = '', noindex = false, plainFooter = false, preload = [], mainAttrs = '' }) {
  const full = path === '/' ? title : `${title} | A.D.S Islam`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="ads-api" content="${API}">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}${path === '/' ? '/' : path}">`}
${AR.includes(path) ? `<link rel="alternate" hreflang="en" href="${SITE}${path}"><link rel="alternate" hreflang="ar" href="${SITE}${arUrl(path)}"><link rel="alternate" hreflang="x-default" href="${SITE}${path}">` : ''}
<meta property="og:type" content="website">
<meta property="og:site_name" content="A.D.S Islam">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${path === '/' ? '/' : path}">
<meta property="og:image" content="${SITE}/assets/img/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#022c22">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="icon" href="/assets/img/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="preload" href="/assets/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/playfair-latin.woff2" as="font" type="font/woff2" crossorigin>
${preload.map((p) => `<link rel="preload" href="${p}" as="font" type="font/woff2" crossorigin>`).join('\n')}
<script src="/assets/js/theme.js"></script>
<link rel="stylesheet" href="/assets/css/site.css">
${schema ? `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>` : ''}
<script type="module" src="/assets/js/site.js"></script>
${scripts.map((s) => `<script type="module" src="/assets/js/${s}.js"></script>`).join('\n')}
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
${header(path)}
<main id="main" tabindex="-1"${mainAttrs}>
${body}
</main>
${plainFooter ? miniFooter() : footer()}
${tabbar(path)}
</body>
</html>
`.replace(/\n{2,}/g, '\n');
}

/** Heading block used at the top of inner pages. */
export const pageHead = ({ title, lead, crumb, extra = '' }) => `<div class="page-head"><div class="wrap">
  ${crumb ? `<nav class="crumb" aria-label="Breadcrumb"><a href="${crumb[0]}">${icon('left')}${esc(crumb[1])}</a></nav>` : ''}
  <h1>${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}${extra}
</div></div>`;
