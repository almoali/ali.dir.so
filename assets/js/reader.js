import * as store from './store.js';
import { $, $$, copy, load, toast, icon } from './ui.js';
import { toggle } from './library-core.js';
import { saveButton } from './saves.js';
import { player as player_ } from './native.js';

const root = $('.reader');
const s = Number(root.dataset.surah); const { name } = root.dataset; const count = Number(root.dataset.count); const offset = Number(root.dataset.offset);
const ayah = (a) => document.getElementById(`v${a}`);

// Reading settings
const size = $('[data-size]'); const tr = $('[data-translation]');
const english = $$('.ayah .translation').map((p) => p.textContent);
async function apply() {
  const r = store.get('reader', {});
  size.value = r.size ?? 2; tr.value = ['saheeh', 'pickthall', 'none'].includes(r.translation) ? r.translation : 'saheeh';
  root.style.setProperty('--quran-size', `${size.value}rem`);
  root.toggleAttribute('data-hide-translation', tr.value === 'none');
  let text = english;
  if (tr.value === 'pickthall') { try { text = await load(`pickthall/${s}`); } catch { toast('That translation could not be loaded'); tr.value = 'saheeh'; } }
  $$('.ayah .translation').forEach((p, i) => { p.textContent = text[i]; });
  $('[data-credit]').textContent = tr.value === 'pickthall' ? 'Marmaduke Pickthall (1930)' : 'Saheeh International';
}
size.addEventListener('input', () => { root.style.setProperty('--quran-size', `${size.value}rem`); });
size.addEventListener('change', () => store.update('reader', {}, (r) => ({ ...r, size: Number(size.value) })));
tr.addEventListener('change', () => { store.update('reader', {}, (r) => ({ ...r, translation: tr.value })); apply(); });
if (store.get('reader')) apply();
const setBtn = $('[data-reader-settings]');
setBtn.addEventListener('click', () => { const p = $('#reader-settings'); p.hidden = !p.hidden; setBtn.setAttribute('aria-expanded', String(!p.hidden)); });
// Verses far from the screen are measured only when they come near, so a jump is corrected until it settles.
function settle(el, block = 'start') {
  let still = 0; let last = null; let left = 40; let stopped = false; const stop = () => { stopped = true; };
  for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, stop, { once: true, passive: true });
  const step = () => { if (stopped) return; el.scrollIntoView({ block, behavior: 'instant' }); const { top } = el.getBoundingClientRect(); still = last !== null && Math.abs(top - last) < 1 ? still + 1 : 0; last = top; if (still < 3 && --left) requestAnimationFrame(step); };
  step();
}
const go = (a) => { const el = ayah(a); if (el) { history.replaceState(null, '', `#v${a}`); settle(el); } };
const toHash = () => { const m = /^#v(\d+)$/.exec(location.hash); if (m && ayah(m[1])) settle(ayah(m[1])); };
addEventListener('hashchange', toHash); toHash();
$('[data-jump]').addEventListener('change', (e) => { const a = Math.min(count, Math.max(1, Math.round(Number(e.target.value)) || 1)); e.target.value = a; go(a); });

// Place in the surah
const progress = $('[data-progress]');
let saveTimer; let moved = false;
addEventListener('scroll', () => { moved = true; }, { passive: true, once: true });
const visible = new Set();
const io = new IntersectionObserver((es) => {
  es.forEach((e) => { const a = Number(e.target.dataset.a); if (e.isIntersecting) visible.add(a); else visible.delete(a); });
  if (!visible.size) return;
  const a = Math.min(...visible);
  progress.textContent = `${a} / ${count}`;
  clearTimeout(saveTimer);
  // Opening a page is not reading it: the place is saved after a pause on a verse.
  saveTimer = setTimeout(() => { if (moved || location.hash) store.update('reading', {}, (r) => { const read = { ...r.read }; read[s] = Math.max(read[s] ?? 0, Math.max(...visible)); return { ...r, last: { s, a, name, count }, read }; }); }, 1500);
}, { rootMargin: '-150px 0px -35% 0px' });
$$('.ayah').forEach((el) => io.observe(el));

// Bookmarks
const paintMarks = () => { const m = new Set(store.get('bookmarks', [])); $$('[data-act="mark"]').forEach((b) => b.setAttribute('aria-pressed', String(m.has(`${s}:${b.closest('.ayah').dataset.a}`)))); };
paintMarks();

// Audio, requested only after a tap
const audio = new Audio(); audio.preload = 'none';
const player = $('[data-player]'); let playing = 0; let single = false;
const src = (a) => `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${offset + a}.mp3`;
function play(a, one) {
  playing = a; single = one; player.hidden = false;
  $('[data-player-title]').textContent = `${name}, verse ${a}`;
  $$('.is-playing').forEach((x) => x.classList.remove('is-playing')); ayah(a).classList.add('is-playing');
  audio.src = src(a);
  audio.play().catch((e) => { if (e.name !== 'AbortError') fail(); });
  if (!one) settle(ayah(a), 'center');
}
function stop() { audio.pause(); audio.removeAttribute('src'); player.hidden = true; $$('.is-playing').forEach((x) => x.classList.remove('is-playing')); playing = 0; }
function fail() { if (!playing) return; stop(); toast('The recitation could not be loaded. Check your connection.'); }
audio.addEventListener('ended', () => (single || playing >= count ? stop() : play(playing + 1, false)));
audio.addEventListener('error', fail);
const paintPlay = () => { const b = $('[data-player-toggle]'); b.innerHTML = icon(audio.paused ? 'play' : 'pause'); b.setAttribute('aria-label', audio.paused ? 'Play' : 'Pause'); };
audio.addEventListener('play', paintPlay); audio.addEventListener('pause', paintPlay);
const announce = () => player_.now(!playing ? 'none' : audio.paused && !audio.ended ? 'paused' : 'playing', playing ? { title: `${name}, verse ${playing}`, artist: 'Mishary Rashid Alafasy', album: 'A.D.S Islam' } : undefined);
for (const e of ['play', 'pause', 'emptied']) audio.addEventListener(e, announce); player_.keys({ play: () => audio.play().catch(fail), pause: () => audio.pause(), stop });
$('[data-player-toggle]').addEventListener('click', () => (audio.paused ? audio.play().catch(fail) : audio.pause()));
$('[data-player-stop]').addEventListener('click', stop);
$('[data-play-all]').addEventListener('click', () => play(visible.size ? Math.min(...visible) : 1, false));

root.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const li = b.closest('.ayah'); const a = Number(li.dataset.a); const key = `${s}:${a}`;
  if (b.dataset.act === 'play') play(a, true);
  if (b.dataset.act === 'mark') { const on = toggle(`verse:${key}`); paintMarks(); toast(on === null ? 'Your library is full. Take something out first.' : on ? 'Saved to your library' : 'Taken out of your library'); }
  if (b.dataset.act === 'copy') { const ar = $('.quran', li).firstChild.textContent.trim(); copy(`${ar}\n\n${$('.translation', li).textContent}\n\nQuran ${name} ${key} (${$('[data-credit]').textContent})\nhttps://ali.dir.so/surahs/${s}#v${a}`, `Verse ${key} copied`); }
  if (b.dataset.act === 'more') {
    $('#vm-title').textContent = `${name} ${key}`;
    $('[data-vm-body]').innerHTML = `<p class="help">Tafsir is the scholars’ explanation of the Quran. These links open Quran.com.</p><div class="sheet-links"><a href="https://quran.com/${key}/tafsirs/en-tafisr-ibn-kathir" rel="noopener external">Tafsir Ibn Kathir, in English${icon('external')}</a><a href="https://quran.com/${s}/${a}" rel="noopener external">This verse on Quran.com${icon('external')}</a><a href="/guide?q=${encodeURIComponent(`What does Quran ${key} mean?`)}">Ask A.D.S Guide about this verse${icon('star')}</a></div><p>${saveButton(`tafsir:${key}`, 'tafsir', `Tafsir Ibn Kathir on ${name} ${key}`, `https://quran.com/${key}/tafsirs/en-tafisr-ibn-kathir`)}</p>`;
    $('#verse-more').showModal();
  }
});
