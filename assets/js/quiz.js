import * as store from './store.js';
import { $, $$, esc, icon, load } from './ui.js';

const day = store.dayKey(); const run = $('[data-quiz-run]'); const start = $('[data-quiz-start]'); const dailyBox = $('[data-daily-question]');
const shuffle = (a, rnd = Math.random) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
// A repeatable order, so today's question looks the same if the page is reopened.
const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const why = (q, right) => `<div class="q-why"><p><strong>${right ? 'Correct.' : `The answer is: ${esc(q.options[0])}.`}</strong> ${esc(q.why)}</p>${q.refs.length ? `<p>${q.refs.map((r) => `<a class="cite" href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.label)}</a>`).join(' ')}</p>` : ''}</div>`;

function ask(box, q, order, done, chosen) {
  box.innerHTML = `<p class="q-text" tabindex="-1">${esc(q.q)}</p><div class="q-options">${order.map((o) => `<button type="button">${esc(o)}</button>`).join('')}</div><div data-why></div>`;
  const reveal = (pick) => {
    $$('.q-options button', box).forEach((b) => { b.disabled = true; const t = b.firstChild.textContent; if (t === q.options[0]) { b.classList.add('is-right'); b.insertAdjacentHTML('beforeend', `${icon('check')}<span class="sr">Correct answer</span>`); } else if (t === pick) { b.classList.add('is-wrong'); b.insertAdjacentHTML('beforeend', `${icon('close')}<span class="sr">Your answer</span>`); } });
    $('[data-why]', box).innerHTML = why(q, pick === q.options[0]);
  };
  if (chosen) return reveal(chosen);
  $$('.q-options button', box).forEach((b) => b.addEventListener('click', () => { const pick = b.firstChild.textContent; reveal(pick); done(pick === q.options[0], pick); }));
  return null;
}
function paintBest() { const best = store.get('quiz', {}).best ?? {}; $$('[data-best]').forEach((e) => { e.textContent = best[e.dataset.best] === undefined ? 'Ten questions' : `Best so far: ${best[e.dataset.best]} of 10`; }); }

try {
  const all = await load('quiz');
  const days = Math.floor(Date.UTC(...day.split('-').map((x, i) => (i === 1 ? x - 1 : Number(x)))) / 864e5);
  const q = all[(days * 7) % all.length];
  const saved = store.get('quiz', {}).daily;
  ask(dailyBox, q, shuffle(q.options, seeded(days)), (right, pick) => { store.update('quiz', {}, (x) => ({ ...x, daily: { day, id: q.id, pick, right } })); dailyBox.insertAdjacentHTML('beforeend', '<p class="help">A new question appears tomorrow.</p>'); }, saved?.day === day && saved.id === q.id ? saved.pick : null);

  const play = (level) => {
    const set = shuffle(all.filter((x) => x.level === level)).slice(0, 10); let i = 0; let score = 0; const wrong = [];
    start.hidden = true; run.hidden = false;
    const step = () => {
      if (i === set.length) return finish();
      run.innerHTML = `<div class="q-top"><span>Question ${i + 1} of ${set.length}</span><button type="button" class="btn btn-quiet btn-small" data-quit>Leave quiz</button></div><div class="q-bar"><i></i></div><div data-q></div>`;
      $('.q-bar i', run).style.setProperty('--w', `${(i / set.length) * 100}%`);
      $('[data-quit]', run).addEventListener('click', leave);
      ask($('[data-q]', run), set[i], shuffle(set[i].options), (right) => {
        if (right) score++; else wrong.push(set[i]);
        i++;
        $('[data-q]', run).insertAdjacentHTML('beforeend', `<button type="button" class="btn btn-primary" data-next>${i === set.length ? 'See your result' : 'Next question'}</button>`);
        $('[data-next]', run).addEventListener('click', step); $('[data-next]', run).focus();
      });
      if (i) $('.q-text', run).focus();
      return null;
    };
    const leave = () => { run.hidden = true; run.innerHTML = ''; start.hidden = false; paintBest(); $(`[data-level="${level}"]`).focus(); };
    const finish = () => {
      store.update('quiz', {}, (x) => ({ ...x, best: { ...x.best, [level]: Math.max(x.best?.[level] ?? 0, score) }, played: (x.played ?? 0) + 1 }));
      run.innerHTML = `<div class="q-result"><h2 tabindex="-1">Finished</h2><p class="score">${score} / ${set.length}</p><p>${score === set.length ? 'All correct, praise be to Allah.' : 'What you missed is worth reading once more.'}</p><p class="btn-row"><button type="button" class="btn btn-primary" data-again>Ten more questions</button><button type="button" class="btn btn-quiet" data-leave>Choose another level</button></p>${wrong.length ? `<ul class="q-review">${wrong.map((w) => `<li><strong>${esc(w.q)}</strong>${why(w, false)}</li>`).join('')}</ul>` : ''}</div>`;
      $('[data-again]', run).addEventListener('click', () => play(level)); $('[data-leave]', run).addEventListener('click', leave); $('h2', run).focus();
      return null;
    };
    step();
  };
  $$('[data-level]').forEach((b) => b.addEventListener('click', () => play(b.dataset.level)));
  paintBest();
} catch { dailyBox.innerHTML = '<p class="empty">The questions could not be loaded. Check your connection and reload the page.</p>'; }
