import { $, $$, copy } from './ui.js';
import { num, t, to } from './i18n.js';
import './article.js';

for (const b of $$('.counter')) {
  const max = Number(b.dataset.counter); let n = 0;
  b.addEventListener('click', () => {
    n = n >= max ? 0 : n + 1;
    $('b', b).textContent = num(n);
    b.classList.toggle('is-done', n === max);
    const hint = $('[data-hint]', b); if (hint) hint.textContent = n === max ? t('. Finished. Tap to start again') : t('. Tap to count');
    if (n === max) navigator.vibrate?.(60);
  });
}
$$('[data-copy-dua]').forEach((b) => b.addEventListener('click', () => {
  const d = b.closest('.dua');
  const lines = $$('.dua-ar, .dua-translit, .dua-en', d).map((x) => x.textContent);
  copy(`${lines.join('\n')}\n\n${$('footer .cite', d)?.title ?? ''}\nhttps://ali.dir.so${to('/duas')}#${d.id}`, t('Dua copied'));
}));
