import { $, $$, copy } from './ui.js';
import './article.js';

for (const b of $$('.counter')) {
  const max = Number(b.dataset.counter); let n = 0;
  const label = b.getAttribute('aria-label').replace(/,? ?0 of \d+\. Tap to count/, '').trim();
  b.addEventListener('click', () => {
    n = n >= max ? 0 : n + 1;
    $('b', b).textContent = n;
    b.classList.toggle('is-done', n === max);
    b.setAttribute('aria-label', `${label ? `${label}, ` : ''}${n} of ${max}. ${n === max ? 'Tap to start again' : 'Tap to count'}`);
    if (n === max) navigator.vibrate?.(60);
  });
}
$$('[data-copy-dua]').forEach((b) => b.addEventListener('click', () => {
  const d = b.closest('.dua');
  const lines = $$('.dua-ar, .dua-translit, .dua-en', d).map((x) => x.textContent);
  copy(`${lines.join('\n')}\n\n${$('footer .cite', d)?.title ?? ''}\nhttps://ali.dir.so/duas#${d.id}`, 'Dua copied');
}));
