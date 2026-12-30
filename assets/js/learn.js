import * as store from './store.js';
import { $, $$ } from './ui.js';
import './article.js';

const total = $$('[data-day]').length;
function paint() {
  const done = store.get('learn', {});
  let next = 0;
  for (let i = 1; i <= total; i++) {
    const is = !!done[i];
    if (!is && !next) next = i;
    $(`[data-day="${i}"]`).classList.toggle('is-done', is); $(`[data-dot="${i}"]`).classList.toggle('is-done', is);
    const b = $(`[data-done="${i}"]`); b.setAttribute('aria-pressed', String(is)); $('span', b).textContent = is ? `Day ${i} done` : `Mark day ${i} as done`;
  }
  const n = Object.keys(done).length; const go = $('[data-learn-go]');
  $('[data-learn-label]').textContent = !n ? 'Ready when you are' : next ? `${n} of ${total} days done` : 'You have finished all thirty days';
  $('[data-learn-next]').textContent = next ? `Day ${next}: ${$(`#day-${next} strong`).textContent}` : 'May Allah place blessing in what you learned';
  go.textContent = next ? `Open day ${next}` : 'See your journey'; go.href = next ? `#day-${next}` : '/journey';
}
$$('[data-done]').forEach((b) => b.addEventListener('click', () => { const d = b.dataset.done; store.update('learn', {}, (l) => { if (l[d]) delete l[d]; else l[d] = store.dayKey(); return l; }); paint(); }));
store.onChange(paint);
paint();
