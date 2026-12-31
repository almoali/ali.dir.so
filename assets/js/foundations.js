import * as store from './store.js';
import { $, $$ } from './ui.js';
import './article.js';
import { locale, num, t } from './i18n.js';

const all = $$('[data-lesson]').map((l) => l.dataset.lesson); const title = (id) => $(`#${id} strong`).textContent;
function paint() {
  const done = store.get('found', {}); const n = all.filter((id) => done[id]).length; const next = all.find((id) => !done[id]);
  all.forEach((id) => $(`#${id}`).classList.toggle('is-done', !!done[id]));
  $('[data-fd-label]').textContent = !n ? t('Ready when you are') : next ? t('{a} of {b} finished', { a: num(n), b: num(all.length) }) : t('You have finished every lesson');
  $('[data-fd-next]').textContent = next ? title(next) : t('May Allah place blessing in what you learned');
  const go = $('[data-fd-go]'); go.textContent = next ? t('Open lesson {n}', { n: num(all.indexOf(next) + 1) }) : t('See my record'); go.href = next ? `#${next}` : '#record';
  $('[data-fd-meter]').style.setProperty('--w', `${(n / all.length) * 100}%`);
  $$('[data-fd-sub]').forEach((s) => { const l = $$(`#${s.dataset.fdSub} [data-lesson]`); s.textContent = t('{a} of {b} finished', { a: num(l.filter((x) => done[x.dataset.lesson]).length), b: num(l.length) }); });
  $('[data-rec-wait]').hidden = !next; $('[data-rec-ready]').hidden = !!next;
  if (!next) $('[data-rec-date]').textContent = t('Completed on {date}', { date: new Date(`${Object.values(done).sort().at(-1)}T12:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) });
}
$$('[data-q]').forEach((f) => f.addEventListener('submit', (e) => {
  e.preventDefault(); const v = $('input:checked', f)?.value; const why = $('[data-why]', f); const head = $('strong', why); why.hidden = false; const text = $('span', why);
  if (v === undefined) { head.textContent = t('Choose an answer first.'); text.hidden = true; return; }
  const right = v === f.dataset.a; head.textContent = right ? t('Yes.') : t('Not quite. Read the lesson again and try once more.'); text.hidden = !right; why.classList.toggle('is-right', right);
  if (right) { store.update('found', {}, (d) => ({ ...d, [f.dataset.q]: d[f.dataset.q] ?? store.dayKey() })); paint(); }
}));
$('[data-rec-form]').addEventListener('submit', (e) => { e.preventDefault(); $('[data-rec-name]').textContent = $('#rec-name').value.trim() || t('The reader'); document.documentElement.classList.add('print-record'); print(); document.documentElement.classList.remove('print-record'); });
store.onChange(paint); paint();
