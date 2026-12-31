import { $, $$ } from './ui.js';
import { visited } from './library-core.js';
import './saves.js';

// Opens a folded section when a link points to it, including links to a part inside it.
function reveal() {
  const id = decodeURIComponent(location.hash.slice(1));
  const el = id && document.getElementById(id);
  if (!el) return;
  const d = el.closest('details') ?? el.querySelector('details');
  if (d && !d.open) { d.open = true; el.scrollIntoView(); }
}
addEventListener('hashchange', reveal);
reveal();

const links = $$('.toc a');
if (links.length && 'IntersectionObserver' in window) {
  const seen = new Map();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => seen.set(e.target.id, e.isIntersecting));
    const id = links.map((l) => l.hash.slice(1)).find((x) => seen.get(x));
    if (id) links.forEach((l) => l.classList.toggle('is-active', l.hash === `#${id}`));
  }, { rootMargin: '-15% 0px -60% 0px' });
  links.forEach((l) => { const t = $(l.hash); if (t) io.observe(t); });
}

// "Continue where you left off": a page counts as read after a while on it, not when it is only opened.
const READ = ['/aboutislam', '/thepillars', '/fiqh', '/seerah', '/kaaba', '/evidence']; const here = location.pathname.replace(/^\/ar(?=\/)/, '');
if (READ.includes(here)) {
  const note = () => { const at = $('.toc a.is-active'); const part = at && $(at.hash); visited(here + (part ? at.hash : ''), ($('h2, h3', part ?? document) ?? $('h1')).textContent, 'article'); };
  setTimeout(() => { if (!document.hidden) note(); }, 15000); addEventListener('pagehide', () => { if (performance.now() > 15000) note(); });
}
