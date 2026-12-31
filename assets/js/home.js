import * as store from './store.js';
import { $, load, reduced } from './ui.js';
import { cited, digits, lang, num, surahName, t, to } from './i18n.js';
import { hijriText, long } from './hijri.js';
import { current, next, settings, NAMES, clock, remaining } from './prayer-core.js';

const now = new Date();
const h = hijriText(now);
if (h) { $('[data-hijri]').textContent = h; $('[data-gregorian]').textContent = long(now); } else { $('[data-hijri]').textContent = long(now); $('[data-gregorian]').textContent = t('Open the calendar'); }

function prayer() {
  const place = settings();
  if (!place) return;
  const n = next(place);
  $('[data-next-prayer]').textContent = `${NAMES[n.key]} ${clock(n.at, place)}`;
  $('[data-next-prayer-sub]').textContent = t('In {time}, {place}', { time: remaining(n.at - new Date()), place: place.name });
  const c = current(place); const left = $('[data-time-left]'); left.hidden = !c || !!c.late; if (!left.hidden) left.textContent = t('{time} left for {prayer}', { time: remaining(c.to - new Date()), prayer: NAMES[c.key] });
}
prayer();
setInterval(prayer, 30000);

const reading = store.get('reading');
const learn = Object.keys(store.get('learn', {})).length; const page = store.get('mushaf', {}).page;
if (lang === 'ar' && page > 1) {
  $('[data-continue]').href = to(`/mushaf?p=${Number(page)}`);
  $('[data-continue-label]').textContent = t('Continue reading');
  $('[data-continue-title]').textContent = t('Page {a}', { a: num(page) });
} else if (reading?.last) {
  const { s, a, name } = reading.last;
  $('[data-continue]').href = to(`/surahs/${s}#v${a}`);
  $('[data-continue-label]').textContent = t('Continue reading');
  $('[data-continue-title]').textContent = surahName(s, name);
  $('[data-continue-sub]').textContent = t('Verse {a}', { a: num(a) });
} else if (learn) {
  $('[data-continue]').href = '/learn';
  $('[data-continue-label]').textContent = t('30-day introduction');
  $('[data-continue-title]').textContent = t('{n} of 30 days done', { n: num(learn) });
  $('[data-continue-sub]').textContent = t('Pick up where you left off');
}

load('daily').then((list) => {
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  const v = list[day % list.length];
  $('[data-ar]').textContent = digits(v.ar); if (lang !== 'ar') $('[data-en]').textContent = v.en;
  const ref = $('[data-ref]'); ref.textContent = cited(`Quran ${v.name} ${v.ref}`); ref.href = to(v.url);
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
