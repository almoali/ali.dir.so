// Loaded only while someone is signed in: their menu in the header, signing out, and keeping the account up to date.
import { $, $$, closeOnBackdrop, esc, icon } from './ui.js';
import { follow, session } from './sync.js';
import { initial, leave } from './identity.js';
import { t, to } from './i18n.js';

const s = session();
if (s) {
  for (const x of $$('[data-me-letter]')) x.innerHTML = initial(s);
  for (const x of $$('[data-me-name]')) x.textContent = s.name || t('Your account'); for (const x of $$('[data-me-email]')) x.textContent = s.email;
  follow();
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-sign-out]')) ask(); });

/** Asks one thing before signing out: whether this is a shared device. */
function ask() {
  $('#menu')?.close(); let d = $('#sign-out');
  if (!d) {
    d = document.createElement('dialog'); d.className = 'sheet'; d.id = 'sign-out'; d.setAttribute('aria-labelledby', 'so-h');
    d.innerHTML = `<div class="sheet-top"><h2 id="so-h">${esc(t('Sign out?'))}</h2><button type="button" class="icon-btn" data-x aria-label="${esc(t('Close'))}">${icon('close')}</button></div><p>${esc(t('Your progress stays in your account. A copy also stays on this device unless you remove it.'))}</p><label class="check"><input type="checkbox" data-clean><span>${esc(t('This is a shared device: remove my progress from it'))}</span></label><p class="btn-row"><button type="button" class="btn btn-primary" data-yes>${esc(t('Sign out'))}</button><button type="button" class="btn btn-quiet" data-x>${esc(t('Stay signed in'))}</button></p>`;
    document.body.append(d); closeOnBackdrop(d); for (const x of $$('[data-x]', d)) x.addEventListener('click', () => d.close());
    $('[data-yes]', d).addEventListener('click', async (e) => { e.currentTarget.disabled = true; await leave({ clean: $('[data-clean]', d).checked }); location.assign(to('/sign-in')); });
  }
  $('[data-clean]', d).checked = false; d.showModal();
}
