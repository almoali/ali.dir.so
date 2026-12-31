import * as store from './store.js';
import { $, $$ } from './ui.js';
import './article.js';

const steps = $$('[data-nm-step]');
function paint() {
  const done = store.get('newm', {}); const next = steps.find((s) => !done[s.id]); const n = steps.filter((s) => done[s.id]).length;
  for (const s of steps) { s.classList.toggle('is-done', !!done[s.id]); $('[data-nm-done]', s).setAttribute('aria-pressed', String(!!done[s.id])); }
  const now = $('[data-nm-now]'); now.hidden = !n; if (!n) return;
  now.textContent = ''; if (!next) { now.textContent = 'You have been through every step. May Allah keep you firm and make it easy.'; return; }
  const a = document.createElement('a'); a.href = `#${next.id}`; a.textContent = $('h3', next).textContent; now.append('Next, when you are ready: ', a);
}
for (const b of $$('[data-nm-done]')) b.addEventListener('click', () => { store.update('newm', {}, (x) => { const id = b.dataset.nmDone; if (x[id]) delete x[id]; else x[id] = store.dayKey(); return x; }); paint(); });
store.onChange(paint);
paint();
