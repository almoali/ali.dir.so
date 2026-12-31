import { icon } from '../html.mjs';
import { pageHead } from '../layout.mjs';

export function accountPage() {
  return { path: '/account', title: 'Account and settings', noindex: true, description: 'Your settings on this device, and an optional account to keep your progress on more than one device.',
    body: `${pageHead({ title: 'Account and settings', lead: 'You never need an account to pray, read or learn here. It only keeps your progress on more than one device.' })}
<div class="wrap acc-grid" data-account-page>
  <noscript><p class="empty">Settings are kept in your browser and need JavaScript.</p></noscript>
  <section class="card" aria-labelledby="st-h"><h2 id="st-h">On this device</h2>
    <div class="field"><label for="st-name">What should we call you? <span>(optional)</span></label><input id="st-name" maxlength="40" autocomplete="given-name"></div>
    <fieldset class="choices" data-st-theme><legend>Appearance</legend><div class="choice-row"><label class="pick"><input type="radio" name="theme" value="light"><span>${icon('sun')}Light</span></label><label class="pick"><input type="radio" name="theme" value="dark"><span>${icon('moon')}Dark</span></label></div></fieldset>
    <fieldset class="choices" data-st-lang><legend>Language</legend><div class="choice-row"><label class="pick"><input type="radio" name="lang" value="en"><span lang="en">English</span></label><label class="pick"><input type="radio" name="lang" value="ar"><span lang="ar" dir="rtl">العربية</span></label></div><p class="help">Lessons and articles are in English for now.</p></fieldset>
    <ul class="set-list"><li><a href="/prayer">${icon('pin')}<span><strong>Location and calculation method</strong><small data-st-place>Not set yet</small></span>${icon('right')}</a></li><li><a href="/prayer#reminders">${icon('bell')}<span><strong>Reminders</strong><small>Prayer, Quran and adhkar</small></span>${icon('right')}</a></li><li><a href="/journey#j-data">${icon('download')}<span><strong>Save or restore a copy</strong><small>Move your progress without an account</small></span>${icon('right')}</a></li><li><a href="/privacy">${icon('shield')}<span><strong>Privacy</strong><small>What is stored, and where</small></span>${icon('right')}</a></li></ul></section>
  <section class="card" aria-labelledby="ac-h"><h2 id="ac-h">Your account</h2><div data-acc-off><p data-acc-wait role="status">Checking…</p></div><div data-acc></div><p class="form-msg" data-acc-msg role="status"></p></section>
</div>
<dialog class="sheet" data-del-sheet aria-labelledby="del-h"><div class="sheet-top"><h2 id="del-h">Delete your account?</h2><button type="button" class="icon-btn" data-x aria-label="Close">${icon('close')}</button></div>
  <p>Your email address and all progress stored in the account are deleted at once. This cannot be undone. You may want to download a copy first.</p><label class="check"><input type="checkbox" data-del-here><span>Also delete everything on this device</span></label>
  <p class="btn-row"><button type="button" class="btn btn-danger" data-del-yes>Delete my account</button></p></dialog>`, scripts: ['account'] };
}

export function adminPage() {
  return { path: '/admin', title: 'Administration', noindex: true, description: 'For the people who run A.D.S Islam: accounts, content, usage and costs, and settings.',
    body: `${pageHead({ title: 'Administration', lead: 'For the people who run A.D.S Islam. Members’ prayers, fasts and other progress are never shown here.' })}
<div class="wrap admin" data-admin><noscript><p class="empty">This page needs JavaScript.</p></noscript>
  <nav class="admin-nav" aria-label="Administration" data-admin-nav hidden></nav><div data-admin-body aria-live="polite"><p class="empty">Checking…</p></div><p class="form-msg" data-admin-msg role="status"></p></div>`, scripts: ['admin'] };
}
