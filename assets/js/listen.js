// Recitation for a walk or a journey: a list chosen first, large buttons, the controls of the lock screen, car and
// headphones, and a place that is remembered to the verse. It plays verse by verse, from the same source as the reader.
import * as store from './store.js';
import { $, $$, esc, icon, load, toast } from './ui.js';
import { count, lang, num, surahName, t } from './i18n.js';
import { gate } from './remote.js';
import { player } from './native.js';

const SETS = JSON.parse($('[data-sets]').textContent); const RECITER = lang === 'ar' ? 'مشاري راشد العفاسي' : 'Mishary Rashid Alafasy'; const SAVE_EACH = 60_000;
const s = { set: 'short', own: [], i: 0, a: 1, loop: false, ...store.get('listen', {}) }; let surahs = []; let start = []; let saved = 0; let until = 0; let wanted = false;
const audio = new Audio(); audio.preload = 'none'; const ahead = new Audio(); ahead.preload = 'auto'; // the next verse is fetched early, so that there is hardly a gap
const list = () => (s.set === 'own' ? s.own : SETS.find((x) => x.id === s.set)?.list ?? []); const surah = () => list()[s.i]; const name = (n) => surahName(n, surahs[n - 1]?.[0]); const verses = (n) => surahs[n - 1][3];
const url = (n, a) => `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${start[n - 1] + a}.mp3`;
const save = () => { saved = Date.now(); store.set('listen', { set: s.set, own: s.own, i: s.i, a: s.a, loop: s.loop }); };
const msg = (x = '', bad = false) => { const p = $('[data-listen-msg]'); p.textContent = x; p.className = `form-msg${bad ? ' is-bad' : ''}`; };
/** The verse after this one, or null at the end of the list. */
function following() { const n = surah(); if (s.a < verses(n)) return { i: s.i, a: s.a + 1 }; if (s.i + 1 < list().length) return { i: s.i + 1, a: 1 }; return s.loop ? { i: 0, a: 1 } : null; }
function title() {
  const n = surah(); $('[data-title]').textContent = n ? t('Surah {name}', { name: name(n) }) : t('Choose something to hear'); $('[data-sub]').textContent = n ? t('Verse {a} of {b}', { a: num(s.a), b: num(verses(n)) }) : t('Add a surah to your list first.');
  const b = $('[data-play]'); const says = wanted ? t('Pause') : t('Play'); if (b.getAttribute('aria-label') !== says || !b.firstElementChild) { b.innerHTML = icon(wanted ? 'pause' : 'play'); b.setAttribute('aria-label', says); } /* a new icon under a finger would lose the tap */ for (const x of $$('.listen-keys button')) x.disabled = !n;
  $$('[data-list] li').forEach((li, i) => { if (i === s.i) li.setAttribute('aria-current', 'true'); else li.removeAttribute('aria-current'); });
  if ('mediaSession' in navigator) { if (n) navigator.mediaSession.metadata = new MediaMetadata({ title: t('Surah {name}', { name: name(n) }), artist: RECITER, album: 'A.D.S Islam', artwork: [{ src: '/assets/img/icon-512.png', sizes: '512x512', type: 'image/png' }] }); navigator.mediaSession.playbackState = wanted ? 'playing' : n ? 'paused' : 'none'; }
  player.now(wanted ? 'playing' : n && audio.src ? 'paused' : 'none', n ? { title: t('Surah {name}', { name: name(n) }), artist: RECITER, album: 'A.D.S Islam' } : undefined);
}
function play() { const n = surah(); if (!n) return; wanted = true; msg(); const src = url(n, s.a); if (audio.src !== src) audio.src = src; audio.play().catch((e) => { if (e.name !== 'AbortError') failed(); }); const f = following(); if (f) ahead.src = url(list()[f.i], f.a); title(); if (Date.now() - saved > SAVE_EACH) save(); }
function pause() { wanted = false; audio.pause(); title(); save(); }
function failed() { if (!wanted) return; pause(); audio.removeAttribute('src'); /* so that pressing play asks again */ msg(navigator.onLine === false ? t('There is no connection. Your place is kept.') : t('The recitation could not be loaded. Your place is kept, so you can try again.'), true); }
/** To another surah of the list. Back goes to the start of this one first, as music players do. */
function jump(by) { const l = list(); if (!l.length) return; if (by < 0 && s.a > 1) s.a = 1; else { s.i = (s.i + by + l.length) % l.length; s.a = 1; } if (wanted) play(); else { audio.removeAttribute('src'); title(); save(); } }
audio.addEventListener('ended', () => { const f = following(); if (!f) { s.i = 0; s.a = 1; pause(); msg(t('The list is finished.')); return; } Object.assign(s, f); if (until && Date.now() >= until) { until = 0; $('[data-sleep]').value = '0'; audio.removeAttribute('src'); pause(); msg(t('Stopped at the time you chose. Your place is kept.')); return; } play(); });
audio.addEventListener('error', () => { if (audio.src) failed(); }); audio.addEventListener('pause', () => { if (wanted && !audio.ended && !audio.error) setTimeout(() => { if (wanted && audio.paused && !audio.ended && audio.readyState > 2) pause(); }, 400); }); // a call, or the headphones taken out
if ('mediaSession' in navigator) for (const [k, f] of [['play', play], ['pause', pause], ['stop', pause], ['previoustrack', () => jump(-1)], ['nexttrack', () => jump(1)]]) try { navigator.mediaSession.setActionHandler(k, f); } catch { /* not on this browser */ }
player.keys({ play, pause, stop: pause, previoustrack: () => jump(-1), nexttrack: () => jump(1) });
$('[data-play]').addEventListener('click', () => (wanted ? pause() : play())); $('[data-prev]').addEventListener('click', () => jump(-1)); $('[data-next]').addEventListener('click', () => jump(1));
$('[data-loop]').addEventListener('change', (e) => { s.loop = e.target.checked; save(); }); $('[data-sleep]').addEventListener('change', (e) => { until = Number(e.target.value) ? Date.now() + Number(e.target.value) * 6e4 : 0; });
addEventListener('pagehide', () => { if (wanted) save(); });
function paint() {
  const own = s.set === 'own'; $('[data-own-list]').hidden = !own; if (s.i >= list().length) { s.i = 0; s.a = 1; } const tools = (i) => (own ? `<span class="row-tools"><button type="button" class="icon-btn is-up" data-up="${i}" aria-label="${esc(t('Move up: {what}', { what: name(s.own[i]) }))}"${i ? '' : ' disabled'}>${icon('down')}</button><button type="button" class="icon-btn" data-out="${i}" aria-label="${esc(t('Take out: {what}', { what: name(s.own[i]) }))}">${icon('close')}</button></span>` : '');
  $('[data-list]').innerHTML = list().map((n, i) => `<li><button type="button" data-at="${i}"><span class="num">${num(n)}</span><strong>${esc(name(n))}</strong><span>${esc(count(verses(n), 'verse'))}</span></button>${tools(i)}</li>`).join(''); title();
}
$$('[name="set"]').forEach((r) => r.addEventListener('change', () => { if (wanted) pause(); audio.removeAttribute('src'); s.set = r.value; s.i = 0; s.a = 1; paint(); save(); }));
$('[data-add]').addEventListener('submit', (e) => { e.preventDefault(); if (s.own.length >= 114) return; s.own.push(Number($('[data-surahs]').value)); paint(); save(); toast(t('Added')); });
$('[data-list]').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const now = surah(); if (b.dataset.at) { s.i = Number(b.dataset.at); s.a = 1; play(); return; }
  const i = Number(b.dataset.up ?? b.dataset.out); if (b.dataset.up) { [s.own[i - 1], s.own[i]] = [s.own[i], s.own[i - 1]]; if (s.i === i) s.i--; else if (s.i === i - 1) s.i++; } else { s.own.splice(i, 1); if (i < s.i) s.i--; else if (i === s.i) { s.a = 1; if (wanted && surah() !== now) pause(); audio.removeAttribute('src'); } }
  paint(); save(); ($(`[data-list] li:nth-child(${Math.max(1, i)}) button`) ?? $('[data-surahs]')).focus();
});
if (await gate('listen', $('[data-gate]'))) {
  try {
    surahs = await load('surahs'); let n = 0; start = surahs.map((x) => { const was = n; n += x[3]; return was; }); s.own = s.own.filter((x) => surahs[x - 1]); if (!SETS.some((x) => x.id === s.set)) s.set = 'short'; const v = surah(); if (v && !(s.a >= 1 && s.a <= verses(v))) s.a = 1;
    $('[data-surahs]').innerHTML = surahs.map((x, i) => `<option value="${i + 1}">${num(i + 1)}. ${esc(name(i + 1))}</option>`).join(''); $(`[name="set"][value="${s.set}"]`).checked = true; $('[data-loop]').checked = s.loop; paint();
  } catch { msg(t('The list of surahs could not be loaded. Check your connection.'), true); }
}
