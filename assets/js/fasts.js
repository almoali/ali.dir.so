// Fasting records. A day is 1 (fasted), or { s: 'fast' | 'missed', k?: 'makeup', up?: true, n?: note }.
import * as store from './store.js';
import { $, esc, icon, closeOnBackdrop } from './ui.js';
import { t } from './i18n.js';
import { addDays, hijri, hijriText, long, nextOccurrence } from './hijri.js';

export const all = () => store.get('fasts', {});
export const fasted = (v) => v === 1 || v?.s === 'fast';
export const missed = (v) => v?.s === 'missed';
/** The two Eids and the days of Tashriq. */
export const noFast = (h) => (h.m === 10 && h.d === 1) || (h.m === 12 && h.d >= 10 && h.d <= 13);
export const dateOf = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
/** Days someone chose to make up, less the days they have since made up. */
export function toMakeUp(map = all()) { const v = Object.values(map); return Math.max(0, v.filter((x) => missed(x) && x.up).length - v.filter((x) => fasted(x) && x.k === 'makeup').length); }
export const fastedIn = (test, map = all()) => Object.keys(map).filter((k) => fasted(map[k]) && test(hijri(dateOf(k))));

/** The next days of each voluntary fast, from today. */
export function nextVoluntary(from = new Date()) {
  const find = (ok) => { for (let i = 0; i < 390; i++) { const d = addDays(from, i); const h = hijri(d); if (h.m !== 9 && !noFast(h) && ok(d, h)) return { date: d, days: i }; } return null; };
  return { monthu: find((d) => d.getDay() === 1 || d.getDay() === 4), white: find((_, h) => h.d >= 13 && h.d <= 15), shawwal: find((_, h) => h.m === 10), arafah: nextOccurrence(12, 9, from), ashura: nextOccurrence(1, 10, from) };
}

let sheet; let key; let then;
/** Opens the small form for one day. It never asks why a fast was missed. */
export function openDay(k, onSave) {
  key = k; then = onSave;
  if (!sheet) {
    sheet = document.createElement('dialog'); sheet.className = 'sheet fast-sheet'; sheet.setAttribute('aria-labelledby', 'fs-h');
    sheet.innerHTML = `<div class="sheet-top"><h2 id="fs-h"></h2><button type="button" class="icon-btn" data-x aria-label="${esc(t('Close'))}">${icon('close')}</button></div><p class="help" data-fs-hijri></p><form method="dialog"><fieldset class="choices"><legend class="sr">${esc(t('This day'))}</legend><div class="choice-row">${[['fast', t('I fasted')], ['missed', t('I did not fast')], ['', t('Nothing recorded')]].map(([v, l]) => `<label class="choice"><input type="radio" name="fs" value="${v}"><span>${esc(l)}</span></label>`).join('')}</div></fieldset>
      <label class="check" data-fs-make><input type="checkbox" name="mk"><span></span></label><div class="field"><label for="fs-note">${esc(t('Private note'))} <span>${esc(t('(optional)'))}</span></label><textarea id="fs-note" rows="2" maxlength="300"></textarea></div><p class="help">${esc(t('Saved on this device, and in your account if you are signed in. You never need to give a reason.'))}</p><p class="btn-row"><button class="btn btn-primary" value="save">${esc(t('Save'))}</button></p></form>`;
    document.body.append(sheet); closeOnBackdrop(sheet); $('[data-x]', sheet).addEventListener('click', () => sheet.close());
    sheet.addEventListener('change', label);
    $('form', sheet).addEventListener('submit', save);
  }
  const v = all()[k]; const d = dateOf(k); $('#fs-h', sheet).textContent = long(d); $('[data-fs-hijri]', sheet).textContent = hijriText(d) ?? '';
  $(`[name="fs"][value="${fasted(v) ? 'fast' : missed(v) ? 'missed' : ''}"]`, sheet).checked = true; $('[name="mk"]', sheet).checked = missed(v) ? !!v.up : v?.k === 'makeup'; $('#fs-note', sheet).value = v?.n ?? '';
  label(); sheet.showModal();
}
const chosen = () => $('[name="fs"]:checked', sheet).value;
function label() {
  const s = chosen(); const ram = hijri(dateOf(key))?.m === 9; const box = $('[data-fs-make]', sheet);
  box.hidden = !s || (s === 'fast' && ram); $('span', box).textContent = s === 'fast' ? t('This makes up a day I missed in Ramadan') : t('Add it to my days to make up');
}
function save() {
  const s = chosen(); const mk = $('[name="mk"]', sheet).checked && !$('[data-fs-make]', sheet).hidden; const n = $('#fs-note', sheet).value.trim().slice(0, 300);
  store.update('fasts', {}, (f) => { if (!s) delete f[key]; else if (s === 'fast' && !mk && !n) f[key] = 1; else f[key] = { s, ...(mk ? (s === 'fast' ? { k: 'makeup' } : { up: true }) : {}), ...(n ? { n } : {}) }; return f; });
  then?.();
}
