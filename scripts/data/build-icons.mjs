// Builds assets/img/icons.svg from lucide-static (ISC licence) plus the site's own symbols.
// Usage: node scripts/data/build-icons.mjs <path to lucide-static/icons>
import { readFileSync, writeFileSync } from 'node:fs';
const dir = process.argv[2];
const LUCIDE = {
  search: 'search', menu: 'menu', close: 'x', sun: 'sun', moon: 'moon', book: 'book-open', compass: 'compass', clock: 'clock', heart: 'heart', people: 'users',
  mosque: 'mosque', play: 'play', pause: 'pause', bookmark: 'bookmark', share: 'share-2', copy: 'copy', check: 'check', right: 'arrow-right', left: 'arrow-left',
  external: 'external-link', down: 'chevron-down', send: 'send-horizontal', shield: 'shield-check', calendar: 'calendar-days', scroll: 'scroll-text', quiz: 'circle-help',
  user: 'user', settings: 'sliders-horizontal', trash: 'trash-2', download: 'download', upload: 'upload', bell: 'bell', pin: 'map-pin', mail: 'mail', info: 'info', alert: 'triangle-alert',
  plus: 'plus', minus: 'minus', rotate: 'rotate-3d', path: 'footprints', home: 'house', hand: 'hand-heart', scales: 'scale', stop: 'square', refresh: 'rotate-ccw', target: 'target', lock: 'lock', chat: 'message-circle', list: 'list', flag: 'flag', text: 'a-large-small',
};
const own = {
  star: '<path d="M5 5h14v14H5z"/><path d="M12 2.100 21.900 12 12 21.900 2.100 12z"/>',
  kaaba: '<path d="M12 3 21 7v10.500L12 21.500 3 17.500V7zM3 7l9 4 9-4M12 11v10.500"/><path d="M3 10.300l9 4 9-4"/>',
  arch: '<path d="M4 21V11.500C4 7 8.500 6.500 12 2.500c3.500 4 8 4.500 8 9V21z"/><path d="M8.500 21v-7.500c0-2 1.800-2.500 3.500-4.500 1.700 2 3.500 2.500 3.500 4.500V21"/>',
  pillars: '<path d="M3 21h18M4 5.500h16M5.500 5.500v15.500M9 5.500v15.500M12 5.500v15.500M15 5.500v15.500M18.500 5.500v15.500M3 5.500 12 2l9 3.500"/>',
};
let out = '<svg xmlns="http://www.w3.org/2000/svg">\n<!-- Icons: Lucide (ISC licence, https://lucide.dev) and A.D.S Islam originals -->\n';
const sym = (id, inner) => `<symbol id="${id}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${inner}</symbol>\n`;
for (const [id, name] of Object.entries(LUCIDE)) {
  let svg;
  for (const n of [name, { 'triangle-alert': 'alert-triangle', 'circle-help': 'help-circle', house: 'home' }[name]]) { try { svg = readFileSync(`${dir}/${n}.svg`, 'utf8'); break; } catch { /* try alias */ } }
  if (!svg) throw new Error(`No icon ${name}`);
  out += sym(id, svg.replace(/<!--.*?-->/gs, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/\s*\n\s*/g, ''));
}
for (const [id, inner] of Object.entries(own)) out += sym(id, inner);
writeFileSync(new URL('../../assets/img/icons.svg', import.meta.url), `${out}</svg>\n`);
