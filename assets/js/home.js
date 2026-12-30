import * as store from './store.js';
import { $, load, reduced } from './ui.js';
import { hijriText, long } from './hijri.js';
import { next, settings, NAMES, clock, remaining } from './prayer-core.js';

const now = new Date();
const h = hijriText(now);
if (h) { $('[data-hijri]').textContent = h; $('[data-gregorian]').textContent = long(now); } else { $('[data-hijri]').textContent = long(now); $('[data-gregorian]').textContent = 'Open the calendar'; }

function prayer() {
  const place = settings();
  if (!place) return;
  const n = next(place);
  $('[data-next-prayer]').textContent = `${NAMES[n.key]} ${clock(n.at, place)}`;
  $('[data-next-prayer-sub]').textContent = `In ${remaining(n.at - new Date())}, ${place.name}`;
}
prayer();
setInterval(prayer, 30000);

const reading = store.get('reading');
const learn = Object.keys(store.get('learn', {})).length;
if (reading?.last) {
  const { s, a, name } = reading.last;
  $('[data-continue]').href = `/surahs/${s}#v${a}`;
  $('[data-continue-label]').textContent = 'Continue reading';
  $('[data-continue-title]').textContent = name;
  $('[data-continue-sub]').textContent = `Verse ${a}`;
} else if (learn) {
  $('[data-continue]').href = '/learn';
  $('[data-continue-label]').textContent = '30-day introduction';
  $('[data-continue-title]').textContent = `${learn} of 30 days done`;
  $('[data-continue-sub]').textContent = 'Pick up where you left off';
}

load('daily').then((list) => {
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  const v = list[day % list.length];
  $('[data-ar]').textContent = v.ar; $('[data-en]').textContent = v.en;
  const ref = $('[data-ref]'); ref.textContent = `Quran ${v.name} ${v.ref}`; ref.href = v.url;
}).catch(() => { /* the verse already on the page stays */ });

// The emblem leans gently towards the pointer.
const stage = $('.emblem-stage'); const hero = $('.hero');
if (stage && !reduced() && matchMedia('(pointer: fine)').matches) {
  let frame;
  hero.addEventListener('pointermove', (e) => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) / innerWidth; const y = (e.clientY - r.top - r.height / 2) / innerHeight;
      stage.style.setProperty('--ry', `${Math.max(-1, Math.min(1, x * 1.6)) * 16}deg`); stage.style.setProperty('--rx', `${Math.max(-1, Math.min(1, -y * 1.6)) * 14}deg`);
    });
  });
  hero.addEventListener('pointerleave', () => { stage.style.removeProperty('--rx'); stage.style.removeProperty('--ry'); });
}
