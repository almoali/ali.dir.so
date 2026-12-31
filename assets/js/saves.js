// Buttons that save something to the library. In a page: <button data-save="dua:sleep" data-k="dua">, inside the
// part it belongs to; its title, address and first words are read from there.
import { $, $$, esc, icon, toast } from './ui.js';
import { has, toggle } from './library-core.js';
import * as store from './store.js';
import { t } from './i18n.js';

export const saveButton = (id, k, title, u, words = '') => `<button type="button" class="save-btn" data-save="${esc(id)}" data-k="${k}" data-t="${esc(title)}" data-u="${esc(u)}"${words ? ` data-s="${esc(words)}"` : ''} aria-pressed="${has(id)}">${icon('bookmark')}<span>${esc(has(id) ? t('Saved') : t('Save'))}</span></button>`;
export function paintSaves(root = document) { for (const b of $$('[data-save]', root)) { const on = has(b.dataset.save); b.setAttribute('aria-pressed', String(on)); $('span', b).textContent = on ? t('Saved') : t('Save'); } }
function item(b) {
  const { k, t: title, u, s } = b.dataset; if (title) return { k, t: title, u, s }; const part = b.closest('[id]');
  return { k, t: ($('h1, h2, h3, summary strong', part) ?? $('h1')).textContent, u: `${location.pathname.replace(/^\/ar(?=\/)/, '')}#${part.id}`, s: $('.summary, .dua-en, .dua-ar, .lday-body > p', part)?.textContent };
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-save]'); if (!b) return; e.preventDefault();
  const on = toggle(b.dataset.save, item(b)); if (on === null) { toast(t('Your library is full. Take something out first.')); return; }
  paintSaves(); toast(on ? t('Saved to your library') : t('Taken out of your library'));
});
store.onChange(() => paintSaves()); paintSaves();
