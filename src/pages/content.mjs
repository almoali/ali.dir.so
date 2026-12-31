// The page for everything that comes from the content system, and the places kept for it on other pages.
import { pageHead } from '../layout.mjs';

/** Stays hidden while there is nothing to show. */
export const slot = (kinds) => `<div class="published-here" data-content="${kinds}" hidden></div>`;
export function lessonsPage() {
  return { path: '/lessons', title: 'Lessons and articles', description: 'Lessons, articles, courses and answers from A.D.S Islam, with the sources they rest on.',
    body: `${pageHead({ title: 'Lessons and articles', lead: 'Written by the A.D.S Islam team, with the verses and hadiths each one rests on.' })}
<div class="wrap" data-lessons aria-live="polite"><noscript><p class="empty">This page needs JavaScript.</p></noscript><p class="empty">Loading…</p></div>`, scripts: ['lessons'] };
}
