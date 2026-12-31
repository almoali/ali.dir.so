import { icon } from '../html.mjs';
import { pageHead } from '../layout.mjs';
import { slot } from './content.mjs';

const GOOGLE = '<svg class="brand-mark" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const APPLE = '<svg class="brand-mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>';
export const providerButton = (id, label) => `<button type="button" class="btn provider provider-${id}" data-provider="${id}" hidden>${id === 'google' ? GOOGLE : APPLE}<span>${label}</span></button>`;

const field = (id, label, input, help = '') => `<div class="field"><label for="${id}">${label}</label>${input}${help ? `<p class="help" id="${id}-h">${help}</p>` : ''}</div>`;
const email = (id, auto = 'username') => field(id, 'Email address', `<input id="${id}" type="email" autocomplete="${auto}" maxlength="200" required dir="ltr">`);
export const password = (id, label, kind = 'new', help = '') => field(id, label, `<span class="pw"><input id="${id}" type="password" autocomplete="${kind}-password" maxlength="200" dir="ltr"${help ? ` aria-describedby="${id}-h"` : ''}><button type="button" class="icon-btn" data-peek aria-pressed="false" aria-label="Show password">${icon('eye')}</button></span>`, help);
const agree = `<label class="check"><input type="checkbox" data-adult><span>I am 18 or over</span></label>
      <label class="check"><input type="checkbox" data-terms><span>I agree to the <a href="/terms" target="_blank">Terms of Service</a> and the <a href="/privacy#account" target="_blank">Privacy Policy</a></span></label>`;
const submit = (label) => `<button class="btn btn-primary btn-wide" type="submit">${label}</button>`;
const back = '<button class="text-btn" type="button" data-back>Back</button>';

function auth(mode) {
  const isNew = mode === 'new'; const start = isNew ? `<section data-part="new" hidden><h1 tabindex="-1">Create your account</h1>
    <div data-ways hidden><p class="provider-row">${providerButton('google', 'Continue with Google')}${providerButton('apple', 'Continue with Apple')}</p><p class="or"><span>or with your email address</span></p></div>
    <form>${field('au-name', 'Your name', '<input id="au-name" autocomplete="name" maxlength="80">')}${email('au-email', 'email')}
      ${password('au-pw', 'Password', 'new', 'At least 10 characters. A few words together are easy to remember and hard to guess.')}${password('au-pw2', 'Password again')}
      ${agree}${submit('Continue')}</form><p class="auth-swap">Already have an account? <a href="/sign-in">Sign in</a></p></section>`
    : `<section data-part="in" hidden><h1 tabindex="-1">Sign in</h1>
    <div data-ways hidden><p class="provider-row">${providerButton('google', 'Continue with Google')}${providerButton('apple', 'Continue with Apple')}</p><p class="or"><span>or with your email address</span></p></div>
    <form>${email('au-email')}${password('au-pw', 'Password', 'current')}<p class="auth-side"><button type="button" class="text-btn" data-forgot>Forgot your password?</button></p>${submit('Sign in')}</form>
    <p class="auth-code"><button class="btn btn-quiet btn-wide" type="button" data-by-code>${icon('mail')}Email me a code instead</button></p><p class="auth-swap">New here? <a href="/register">Create an account</a></p></section>
    <section data-part="forgot" hidden><h2 tabindex="-1">Choose a new password</h2><p>We will email you a link and a code. Either one works.</p><form>${email('au-forgot')}${submit('Send the email')}</form>${back}</section>`;
  return `<div class="auth wrap" data-auth="${mode}">
  <div class="auth-card"><noscript><p class="empty">Signing in needs JavaScript.</p></noscript>
    <p class="form-msg" data-auth-msg role="status"></p>
    <section data-part="wait"><h2 tabindex="-1">Your account</h2><p data-wait>One moment…</p></section>
    ${start}
    <section data-part="code" hidden><h2 tabindex="-1">Check your email</h2><p>Type the six-digit code we sent to <strong data-code-to dir="ltr"></strong>.</p>
      <form>${field('au-code', 'Six-digit code', '<input id="au-code" class="code-in" inputmode="numeric" autocomplete="one-time-code" maxlength="7" dir="ltr">')}<div data-code-pw hidden>${password('au-new', 'New password', 'new', 'At least 10 characters. Your other devices will be signed out.')}</div>
      <button class="btn btn-primary btn-wide" type="submit"><span data-code-for="in">Sign in</span><span data-code-for="create" hidden>Create my account</span><span data-code-for="finish" hidden>Confirm and continue</span><span data-code-for="reset" hidden>Save the new password</span></button></form>
      <p class="help">Nothing after a minute? Look in the spam folder.</p><p class="auth-side"><button type="button" class="text-btn" data-again>Send it again</button> ${back}</p></section>
    <section data-part="reset" hidden><h2 tabindex="-1">Choose a new password</h2><p>Your other devices will be signed out.</p><form>${password('au-reset', 'New password', 'new', 'At least 10 characters. A few words together are easy to remember and hard to guess.')}${submit('Save and sign in')}</form>${back}</section>
    <section data-part="finish" hidden><h2 tabindex="-1">One last step</h2><p>There is no account for <strong data-finish-email dir="ltr"></strong> yet. Check your name and agree, and it is ready.</p><form>${field('au-fname', 'Your name', '<input id="au-fname" autocomplete="name" maxlength="80">')}${agree}${submit('Create my account')}</form>${back}</section>
    <section data-part="none" hidden><h2 tabindex="-1">No account yet</h2><p>There is no account with this address. You can create one in a minute.</p><p class="btn-row"><a class="btn btn-primary" href="/register">Create an account</a><button class="btn btn-quiet" type="button" data-back>Use another address</button></p></section>
    <section data-part="other" hidden><h2 tabindex="-1">This device holds someone else’s progress</h2><p>Another account was used here, and its progress is still on this device. To keep the two apart, remove it from this device first. What is saved in that account stays there.</p><p class="btn-row"><button class="btn btn-primary" type="button" data-other-yes>Remove it and continue</button><button class="btn btn-quiet" type="button" data-other-no>Do not sign in</button></p></section>
    <section data-part="welcome" hidden><h2 tabindex="-1" data-welcome-h>Welcome</h2><p>Your reading, plans, bookmarks and other progress are now saved in your account. Conversations with A.D.S Guide can be personal, so you decide where they are kept.</p>
      <form data-welcome><fieldset class="choices"><legend>Guide conversations</legend>
        <label class="option"><input type="radio" name="where" value="account"><span><strong>Save them in my account</strong><small>You can open, search and continue them on any device. They are encrypted, and no one else can open them here.</small></span></label>
        <label class="option"><input type="radio" name="where" value="device"><span><strong>Keep them on this device only</strong><small>They are not sent to your account. Clearing this browser deletes them.</small></span></label></fieldset>
        <div data-bring-row hidden><label class="check"><input type="checkbox" data-bring checked><span data-bring-n></span></label></div>${submit('Continue')}</form><p class="help">You can change this at any time in your settings.</p></section>
    <section data-part="here" hidden><h2 tabindex="-1">You are signed in</h2><p>This device uses the account <strong data-here-email dir="ltr"></strong>.</p><p class="btn-row"><a class="btn btn-primary" href="/journey">Open my journey</a><a class="btn btn-quiet" href="/account">Account and settings</a><button class="btn btn-quiet" type="button" data-sign-out>Sign out</button></p></section>
    <section data-part="closed" hidden><h2 tabindex="-1">New accounts are paused</h2><p>New accounts cannot be opened at the moment. If you already have one, you can sign in as usual.</p><p><a class="btn btn-primary" href="/sign-in">Sign in</a></p></section>
  </div>
  <aside class="auth-side-card" aria-labelledby="why-h"><h2 id="why-h">What an account is for</h2>
    <ul class="plain-list"><li>${icon('path')}<span><strong>Your journey on every device.</strong> Quran reading, plans, memorisation, lessons and goals.</span></li><li>${icon('bookmark')}<span><strong>Your own library.</strong> Verses, duas, hadiths, articles and answers, with your notes.</span></li><li>${icon('chat')}<span><strong>Your Guide conversations,</strong> only if you want them saved.</span></li></ul>
    <p>You never need an account to pray, read or learn here. It is free, and your progress is never shown to anyone else.</p></aside>
</div>`;
}
export const signInPage = () => ({ path: '/sign-in', title: 'Sign in', noindex: true, description: 'Sign in to your A.D.S Islam account and carry on where you left off, on any device.', body: auth('in'), scripts: ['sign-in'], plainFooter: true, bodyClass: 'auth-page' });
export const registerPage = () => ({ path: '/register', title: 'Create your account', description: 'Create a free A.D.S Islam account to keep your Quran reading, plans, bookmarks and notes on every device.', body: auth('new'), scripts: ['sign-in'], plainFooter: true, bodyClass: 'auth-page' });

const NAV = [['profile', 'Profile', 'user'], ['security', 'Sign-in and security', 'lock'], ['prefs', 'Preferences', 'settings'], ['plan', 'Membership', 'star'], ['data', 'Your data', 'shield'], ['help', 'Help', 'hand']];
const panel = (id, title, body, member = true) => `<section class="card set-card" id="${id}" aria-labelledby="${id}-h"${member ? ' data-member hidden' : ''}><h2 id="${id}-h" tabindex="-1">${title}</h2>${body}</section>`;
export function accountPage() {
  return { path: '/account', title: 'Account and settings', noindex: true, description: 'Your profile, security, membership and data, and the settings on this device.',
    body: `${pageHead({ title: 'Account and settings', lead: 'Your profile, your security, and exactly what is stored.' })}
<div class="wrap set-grid" data-account-page>
  <noscript><p class="empty">Settings need JavaScript.</p></noscript>
  <nav class="set-nav" aria-label="Settings"><ul>${NAV.map(([id, l, i]) => `<li${id === 'prefs' ? '' : ' data-member hidden'}><a href="#${id}">${icon(i)}${l}</a></li>`).join('')}</ul></nav>
  <div class="set-body">
  <p class="form-msg" data-acc-msg role="status"></p>
  <section class="card set-card acc-out" data-guest aria-labelledby="out-h"><h2 id="out-h">Your account</h2><p data-acc-wait role="status">Checking…</p><p class="btn-row" data-acc-in hidden><a class="btn btn-primary" href="/register?next=/account" data-to-new>Create an account</a><a class="btn btn-quiet" href="/sign-in?next=/account" data-to-in>Sign in</a></p></section>
  <section class="card set-card family-invite" data-invited hidden aria-labelledby="inv-h"><h2 id="inv-h">An invitation to a family plan</h2><p data-inv-text></p><p class="help">You keep your own private account. The person who invited you sees your name and email address, and nothing else.</p><p class="btn-row"><button type="button" class="btn btn-primary" data-inv-yes>Accept</button><button type="button" class="btn btn-quiet" data-inv-no>Not now</button></p></section>
  ${panel('profile', 'Profile', `<div class="acc-who"><span class="avatar big" data-me-letter aria-hidden="true"></span><p><strong data-p-name></strong><small data-p-email dir="ltr"></small><small data-p-since></small></p><a class="btn btn-quiet btn-small" href="/admin" data-p-admin hidden>${icon('shield')}Administration</a></div>
    <form data-f-name>${field('st-name', 'Your name', '<input id="st-name" maxlength="80" autocomplete="name">', 'Shown to you, and to the people in your family plan if you have one.')}<p class="btn-row"><button class="btn btn-primary" type="submit">Save</button></p></form>
    <details class="fold-small"><summary>Change my email address</summary><form data-f-email>${field('st-email', 'New email address', '<input id="st-email" type="email" autocomplete="email" maxlength="200" dir="ltr">')}<div data-email-pw>${password('st-epw', 'Your password', 'current')}</div><p class="btn-row"><button class="btn btn-primary" type="submit">Send a code to the new address</button></p></form>
      <form data-f-move hidden>${field('st-ecode', 'Six-digit code', '<input id="st-ecode" class="code-in" inputmode="numeric" autocomplete="one-time-code" maxlength="7" dir="ltr">', 'Your address changes only when you confirm it with this code or with the link in the email.')}<p class="btn-row"><button class="btn btn-primary" type="submit">Confirm the new address</button></p></form></details>`)}
  ${panel('security', 'Sign-in and security', `<h3>Password</h3><p data-pw-state></p><p class="btn-row"><button type="button" class="btn btn-quiet" data-pw-change>${icon('lock')}<span data-pw-label>Change my password</span></button></p>
    <form data-f-pw hidden>${field('st-pcode', 'Six-digit code', '<input id="st-pcode" class="code-in" inputmode="numeric" autocomplete="one-time-code" maxlength="7" dir="ltr">', 'We sent it to your email address.')}${password('st-pnew', 'New password', 'new', 'At least 10 characters. Your other devices will be signed out.')}<p class="btn-row"><button class="btn btn-primary" type="submit">Save the new password</button></p></form>
    <div data-ways-box hidden><h3>Google and Apple</h3><ul class="set-rows" data-ways-list></ul></div>
    <h3>Where you are signed in</h3><ul class="set-rows" data-devices></ul><p class="btn-row"><button type="button" class="btn btn-quiet" data-others>Sign out all other devices</button><button type="button" class="btn btn-quiet" data-sign-out>Sign out here</button></p>
    <p class="help">Lost your password, or worried that someone has it? Choose a new one here. It signs out every other device.</p>`)}
  ${panel('prefs', 'Preferences', `<div data-guest>${field('st-call', 'What should we call you? <span>(optional)</span>', '<input id="st-call" maxlength="40" autocomplete="given-name">')}</div>
    <fieldset class="choices" data-st-lang><legend>Language</legend><div class="choice-row"><label class="pick"><input type="radio" name="lang" value="en"><span lang="en">English</span></label><label class="pick"><input type="radio" name="lang" value="ar"><span lang="ar" dir="rtl">العربية</span></label></div><p class="help">Lessons and articles are in English for now.</p></fieldset>
    <fieldset class="choices" data-st-theme><legend>Appearance</legend><div class="choice-row"><label class="pick"><input type="radio" name="theme" value="light"><span>${icon('sun')}Light</span></label><label class="pick"><input type="radio" name="theme" value="dark"><span>${icon('moon')}Dark</span></label></div></fieldset>
    <ul class="set-list"><li><a href="/prayer">${icon('pin')}<span><strong>Location and calculation method</strong><small data-st-place>Not set yet</small></span>${icon('right')}</a></li><li><a href="/prayer#reminders">${icon('bell')}<span><strong>Reminders</strong><small>Prayer, Quran and adhkar, on this device</small></span>${icon('right')}</a></li></ul>
    <div data-member hidden><h3>What is saved in your account</h3><p>Reading, plans, bookmarks, lessons and your library are saved. For the rest, you choose.</p>
      <fieldset class="choices"><legend>Guide conversations</legend><label class="option"><input type="radio" name="where" value="account"><span><strong>Save them in my account</strong><small>You can open, search and continue them on any device. They are encrypted, and no one else can open them here.</small></span></label><label class="option"><input type="radio" name="where" value="device"><span><strong>Keep them on this device only</strong><small>They are not sent to your account. Clearing this browser deletes them.</small></span></label></fieldset>
      <fieldset class="choices" data-private><legend>Private records</legend>${[['fasts', 'My fasting record'], ['prayers', 'My prayer record'], ['goals', 'My intentions and 30-day goals'], ['map', 'My Life Map'], ['tools', 'My tasbih, names, similar verses and focus sessions'], ['place', 'My location and prayer settings'], ['evening', 'My evening notes'], ['qada', 'My missed prayers plan']].map(([id, l]) => `<label class="check"><input type="checkbox" data-pv="${id}"><span>${l}</span></label>`).join('')}<p class="help">Anything you untick stays on this device and is removed from your account.</p></fieldset>
      <p class="btn-row"><button type="button" class="btn btn-quiet" data-sync>${icon('refresh')}Save now</button><span class="help" data-synced></span></p></div>`, false)}
  ${panel('plan', 'Membership', `<div data-plan-now></div><div data-plan-trial></div><div data-plan-family></div><div data-plan-pay></div>`)}
  ${panel('data', 'Your data', `<p>Everything in your account is yours. You can take a copy, or remove any part of it.</p>
    <ul class="set-rows"><li><span><strong>A copy of everything</strong><small>Profile, progress, library, conversations and payments, in one file</small></span><button type="button" class="btn btn-quiet btn-small" data-dl>${icon('download')}Download</button></li>
      <li><span><strong>Guide conversations</strong><small data-n-chats></small></span><button type="button" class="btn btn-danger btn-small" data-del-chats>Delete all</button></li>
      <li><span><strong>My library</strong><small data-n-library></small></span><button type="button" class="btn btn-danger btn-small" data-del-library>Delete all</button></li></ul>
    <h3>Delete my account</h3><p>Your profile, progress, library and conversations are deleted at once. A membership is ended first, so nothing more is charged. Payment records are kept without your name, because the law asks for them.</p><p class="btn-row"><button type="button" class="btn btn-danger" data-del>${icon('trash')}Delete my account</button></p>`)}
  ${panel('help', 'Help', `<p>For a problem with your account or a payment. For a private question about Islam, please use <a href="/contact#private">the private question form</a> instead.</p>
    <form data-f-help>${field('hp-topic', 'What is it about?', '<select id="hp-topic"><option value="sign_in">Signing in</option><option value="membership">Membership or a payment</option><option value="data">My data</option><option value="other">Something else</option></select>')}${field('hp-text', 'Your message', '<textarea id="hp-text" rows="5" maxlength="3000" dir="auto"></textarea>', 'We answer by email. Please leave out passwords and card numbers.')}<p class="btn-row"><button class="btn btn-primary" type="submit">Send</button></p></form>`)}
  </div>
</div>
<dialog class="sheet" data-del-sheet aria-labelledby="del-h"><div class="sheet-top"><h2 id="del-h">Delete your account?</h2><button type="button" class="icon-btn" data-x aria-label="Close">${icon('close')}</button></div>
  <p>This cannot be undone. You may want to download a copy first.</p><div class="field"><label for="del-word">To confirm, type your email address</label><input id="del-word" autocomplete="off" dir="ltr" maxlength="200"></div><label class="check"><input type="checkbox" data-del-here><span>Also delete everything on this device</span></label>
  <p class="form-msg" data-del-msg role="status"></p><p class="btn-row"><button type="button" class="btn btn-danger" data-del-yes>Delete my account</button><button type="button" class="btn btn-quiet" data-x>Keep my account</button></p></dialog>`, scripts: ['account'] };
}

const FAQ = [
  ['What stays free?', 'Everything you need for worship and learning: the Quran, prayer times, qibla, hadith, duas, the calendar, Ramadan tools, lessons, plans, your account, your library and the Guide.'],
  ['How do I cancel?', 'In your account, under Membership. It takes one button. You keep your plan until the end of the time you have paid for, and nothing more is charged.'],
  ['What happens when a plan ends?', 'You go back to the free plan. Nothing you saved is deleted, and everything free keeps working.'],
  ['What if my card is refused?', 'Your plan carries on for a week while the payment is tried again. You can change your card in your account.'],
  ['Can I have a refund?', 'Write to us through the help form in your account. When a payment is returned in full, the plan it paid for ends.'],
  ['How does the family plan work?', 'You invite up to five adults by email. Each has their own private account. You see their names and addresses, and never their progress, library or conversations.'],
  ['Is a membership a donation or zakat?', 'No. It is a payment for a service, and it does not count as zakat.'],
];
export function plansPage() {
  return { path: '/plans', title: 'Plans', description: 'What is free, and what A.D.S Plus and A.D.S Family add. Prices in pounds sterling.',
    body: `${pageHead({ title: 'Plans', lead: 'Worship and learning are free here, and will stay free. A paid plan adds room for more questions and helps to keep the website running.' })}
<div class="wrap" data-plans><noscript><p class="empty">Prices need JavaScript.</p></noscript>
  <div class="period" data-period role="group" aria-label="Payment period" hidden><button type="button" data-every="month" aria-pressed="true">Monthly</button><button type="button" data-every="year" aria-pressed="false">Yearly</button></div>
  <p class="form-msg" data-plan-msg role="status">Checking the current prices…</p>${slot('promo')}<div class="plan-cards" data-plan-cards></div>
  <section class="card trial" data-trial-box aria-labelledby="tr-h" hidden></section>
  <section class="plan-compare" aria-labelledby="cmp-h" data-compare hidden><h2 id="cmp-h">Side by side</h2><div class="table-scroll" tabindex="0" role="region" aria-label="Comparison of the plans"><table class="cmp"><thead><tr><td></td><th scope="col">Free</th><th scope="col">A.D.S Plus</th><th scope="col">A.D.S Family</th></tr></thead><tbody data-cmp></tbody></table></div></section>
  <section class="plan-faq" aria-labelledby="faq-h"><h2 id="faq-h">Questions about plans</h2>${FAQ.map(([q, a]) => `<details class="fold"><summary>${q}</summary><div><p>${a}</p></div></details>`).join('')}<p class="help">The full conditions are in the <a href="/terms#membership">Terms of Service</a>.</p></section>
</div>`, scripts: ['plans'] };
}

const KINDS = [['all', 'Everything'], ['verse', 'Verses'], ['dua', 'Duas'], ['hadith', 'Hadiths'], ['article', 'Articles and lessons'], ['answer', 'Guide answers']];
export function libraryPage() {
  return { path: '/library', title: 'My library', noindex: true, description: 'The verses, duas, hadiths, articles and answers you saved, with your own notes and collections.',
    body: `${pageHead({ title: 'My library', lead: 'What you saved to come back to, with your own notes.' })}
<div class="wrap" data-library><noscript><p class="empty">Your library is kept in your browser and needs JavaScript.</p></noscript>
  <p class="notice-line" data-where></p>
  <div class="lib-bar"><label class="field-search"><span class="sr">Search your library</span>${icon('search')}<input type="search" data-find maxlength="100" autocomplete="off" placeholder="Search titles, texts and notes" dir="auto"></label>
    <div class="field lib-col"><label class="sr" for="lib-col">Collection</label><select id="lib-col" data-col></select></div></div>
  <div class="chips" role="group" aria-label="Kind" data-kinds>${KINDS.map(([k, l], i) => `<button type="button" class="chip" data-kind="${k}" aria-pressed="${i === 0}">${l}</button>`).join('')}</div>
  <p class="sr" role="status" data-count></p><ul class="lib-list" data-items></ul>
  <div class="lib-none" data-none hidden><h2>Nothing saved yet</h2><p>Look for this sign on verses, duas, hadiths, articles and answers from the Guide: ${icon('bookmark')}</p><p class="btn-row"><a class="btn btn-primary" href="/aboutquran">Read the Quran</a><a class="btn btn-quiet" href="/duas">Duas and adhkar</a><a class="btn btn-quiet" href="/guide">A.D.S Guide</a></p></div></div>
<dialog class="sheet" data-edit-sheet aria-labelledby="ed-h"><div class="sheet-top"><h2 id="ed-h">Note and collection</h2><button type="button" class="icon-btn" data-x aria-label="Close">${icon('close')}</button></div>
  <form data-edit><p class="help" data-ed-title dir="auto"></p>${field('ed-note', 'My note', '<textarea id="ed-note" rows="4" maxlength="1000" dir="auto"></textarea>')}${field('ed-col', 'Collection <span>(optional)</span>', '<input id="ed-col" maxlength="40" list="ed-cols" autocomplete="off" dir="auto"><datalist id="ed-cols"></datalist>', 'For example: For hard days')}<p class="btn-row"><button class="btn btn-primary" type="submit">Save</button></p></form></dialog>`, scripts: ['library'] };
}

export function adminPage() {
  return { path: '/admin', title: 'Administration', noindex: true, description: 'For the people who run A.D.S Islam: accounts, content, usage and costs, and settings.',
    body: `${pageHead({ title: 'Administration', lead: 'For the people who run A.D.S Islam. Members’ prayers, fasts, other progress and Guide conversations are never shown here.' })}
<div class="wrap admin" data-admin><noscript><p class="empty">This page needs JavaScript.</p></noscript>
  <nav class="admin-nav" aria-label="Administration" data-admin-nav hidden></nav><div data-admin-body aria-live="polite"><p class="empty">Checking…</p></div><p class="form-msg" data-admin-msg role="status"></p></div>`, scripts: ['admin'] };
}
