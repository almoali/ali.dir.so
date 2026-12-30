import { $, $$, reduced } from './ui.js';

const view = $('[data-view]'); const scene = $('[data-scene]');
let y = 38; let x = -22;
const FACE = { 'black-stone': [45, -14], door: [18, -12], kiswah: [38, -16], hijr: [-68, -34], mizab: [-52, -40], yemeni: [135, -16], maqam: [8, -32] };
const draw = (ease) => { scene.classList.toggle('is-easing', !!ease && !reduced()); scene.style.setProperty('--ky', `${y}deg`); scene.style.setProperty('--kx', `${x}deg`); };
draw();

let drag = null;
view.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = { px: e.clientX, py: e.clientY, y, x }; view.setPointerCapture(e.pointerId); });
view.addEventListener('pointermove', (e) => { if (!drag) return; y = drag.y + (e.clientX - drag.px) * 0.45; if (e.pointerType === 'mouse') x = Math.max(-70, Math.min(-6, drag.x - (e.clientY - drag.py) * 0.25)); draw(); });
for (const ev of ['pointerup', 'pointercancel']) view.addEventListener(ev, () => { drag = null; });
$$('[data-turn]').forEach((b) => b.addEventListener('click', () => { y += Number(b.dataset.turn); draw(true); }));

const buttons = $$('[data-part]');
buttons.forEach((b) => b.addEventListener('click', () => {
  const open = b.getAttribute('aria-expanded') === 'true';
  buttons.forEach((o) => { const on = o === b && !open; o.setAttribute('aria-expanded', String(on)); document.getElementById(o.getAttribute('aria-controls')).hidden = !on; });
  if (open) return;
  const [ty, tx] = FACE[b.dataset.part];
  // Turn the short way round.
  y += ((((ty - y) % 360) + 540) % 360) - 180; x = tx; draw(true);
}));
