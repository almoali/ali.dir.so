import { icon, esc } from '../html.mjs';
import { pageHead, CONTACT_EMAIL } from '../layout.mjs';
import { hadithData } from '../content/resolve.mjs';

const nf = (n) => n.toLocaleString('en-GB');
const prose = (html) => `<div class="wrap narrow prose info">${html}</div>`;
const EFFECTIVE = '30 December 2026';

export function guidePage() {
  const starters = ['What breaks wudu?', 'What does the Quran say about patience?', 'What is the difference between fard and sunnah?', 'What is the evidence for fasting Ramadan?', 'Do scholars agree about raising the hands in prayer?', 'كيف أتوضأ؟'];
  return { path: '/guide', title: 'A.D.S Guide', description: 'Ask questions about Islam in English or Arabic. A.D.S Guide searches the Quran, graded hadith and our articles, and shows the sources behind each answer.',
    body: `<div class="chat" data-guide>
  <div class="chat-top wrap narrow"><div><h1>A.D.S Guide</h1><p>An AI study assistant. Not a mufti.</p></div><div class="btn-row"><button type="button" class="btn btn-quiet btn-small" data-new hidden>${icon('plus')}New</button><button type="button" class="btn btn-quiet btn-small" data-about aria-haspopup="dialog">${icon('info')}How it works</button></div></div>
  <div class="chat-log wrap narrow" data-log role="log" aria-label="Conversation" aria-live="polite">
    <div class="chat-empty" data-empty>
      <img src="/assets/img/emblem-192.webp" width="112" height="112" alt="">
      <h2>What would you like to understand?</h2>
      <p>Ask in English or Arabic. I look in the Quran, ${nf(hadithData.hadith.size)} graded hadiths and our articles, then answer with the sources beside it.</p>
      <div class="starters">${starters.map((s) => `<button type="button" data-ask="${esc(s)}"${/[\u0621-\u064A]/.test(s) ? ' lang="ar" dir="rtl"' : ''}>${esc(s)}</button>`).join('')}</div>
    </div>
  </div>
  <div class="composer"><div class="wrap narrow">
    <form data-form><label class="sr" for="q">Your question</label><textarea id="q" rows="1" maxlength="1000" placeholder="Ask a question about Islam" dir="auto" enterkeyhint="send"></textarea><button class="btn btn-gold send" type="submit" aria-label="Send">${icon('send')}</button></form>
    <p class="composer-note">It can make mistakes, so check the sources. For a personal matter, <a href="/contact#private">ask privately</a> or speak to a scholar. <span data-remaining></span></p>
  </div></div>
</div>
<dialog class="sheet" id="consent" aria-labelledby="consent-h"><h2 id="consent-h">Before your first question</h2>
  <ul class="plain-list"><li>${icon('star')}<span>The Guide is an <strong>AI assistant</strong>. It can be wrong, and it does not give fatwas.</span></li><li>${icon('send')}<span>Your question, and the recent messages in this conversation, are sent to our server and to <strong>Google’s Gemini service</strong> to write the answer. Please leave out names and private details.</span></li><li>${icon('lock')}<span>We do not store your conversation. It is kept in this browser until you clear it.</span></li><li>${icon('user')}<span>You must be <strong>18 or over</strong> to use the Guide. The rest of the website is open to everyone.</span></li></ul>
  <p class="btn-row"><button type="button" class="btn btn-primary" data-agree>I understand and I am 18 or over</button><button type="button" class="btn btn-quiet" data-decline>Not now</button></p><p class="help"><a href="/privacy#guide">Read the privacy policy</a></p></dialog>
<dialog class="sheet" id="how" aria-labelledby="how-h"><div class="sheet-top"><h2 id="how-h">How the Guide works</h2><button class="icon-btn" type="button" data-close aria-label="Close">${icon('close')}</button></div>
  <ol class="how"><li><strong>It works out what you are asking,</strong> including Arabic terms and different spellings.</li><li><strong>It searches our library</strong> of Quran verses, graded hadiths and articles.</li><li><strong>It writes an answer from those sources only.</strong></li><li><strong>Our server checks every reference.</strong> Anything that does not match the database is removed, and the quotes you see are copied from the database, not written by the AI.</li></ol>
  <p>What it will not do: give a personal ruling on divorce, inheritance or similar matters, or present a weak hadith as authentic. When a question depends on your situation it will explain the general guidance and suggest a scholar.</p><p><a href="/sources#guide">More about sources and checks</a></p></dialog>`,
    scripts: ['guide'], bodyClass: 'guide-page', plainFooter: true };
}

export function searchPage() {
  return { path: '/search', title: 'Search', noindex: true, description: 'Search the Quran, hadith, articles and duas on A.D.S Islam.',
    body: `${pageHead({ title: 'Search', lead: 'Articles, surahs, verses, hadiths and duas. Arabic and different spellings both work.' })}
<div class="wrap narrow" data-search><form class="filter-bar" role="search" action="/search"><label class="field-search">${icon('search')}<span class="sr">Search</span><input type="search" name="q" autocomplete="off" maxlength="200" placeholder="Try “patience”, “2:255” or “الصبر”"></label><button class="btn btn-primary" type="submit">Search</button></form>
<div data-out aria-live="polite"></div><noscript><p class="empty">Search needs JavaScript. You can still browse the <a href="/aboutquran">Quran</a> and the <a href="/hadith">hadith library</a>.</p></noscript></div>`, scripts: ['search'] };
}

const hp = '<div class="hp" aria-hidden="true"><label>Leave this empty<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>';
export function contactPage() {
  return { path: '/contact', title: 'Contact', description: 'Send A.D.S Islam a message, report a mistake, or ask a private question by email.',
    body: `${pageHead({ title: 'Contact', lead: 'Send us a message, report a mistake, or ask something privately.' })}
<div class="wrap contact-grid" data-contact>
  <section aria-labelledby="msg-h" class="form-card"><h2 id="msg-h">Send a message</h2>
    <form data-contact-form novalidate>${hp}
      <div class="field"><label for="c-topic">What is it about?</label><select id="c-topic" name="topic"><option value="general">General message</option><option value="correction">A mistake on the website</option><option value="technical">A technical problem</option><option value="partnership">Working together</option></select></div>
      <div class="field"><label for="c-name">Name <span>optional</span></label><input id="c-name" name="name" autocomplete="name" maxlength="80"></div>
      <div class="field"><label for="c-email">Email, so we can reply</label><input id="c-email" name="email" type="email" autocomplete="email" maxlength="200" required aria-describedby="c-email-e"><p class="err" id="c-email-e"></p></div>
      <div class="field"><label for="c-msg">Message</label><textarea id="c-msg" name="message" rows="6" maxlength="4000" required aria-describedby="c-msg-e"></textarea><p class="err" id="c-msg-e"></p></div>
      <button class="btn btn-primary" type="submit">Send message</button><p class="form-msg" role="status"></p></form></section>
  <section aria-labelledby="pq-h" class="form-card form-private" id="private"><h2 id="pq-h">${icon('lock')}Ask a private question</h2>
    <p>For questions you would rather not ask in public. Your question is emailed to the A.D.S Islam administration. It is not published and we do not keep a copy on our server.</p>
    <p class="callout-small">${icon('info')}<span>The administration is not a panel of scholars. We may point you to general guidance or suggest that you speak to a qualified scholar, and we cannot promise a reply or a ruling. If you or someone else is in danger, contact your local emergency services first.</span></p>
    <form data-private-form novalidate>${hp}
      <div class="field"><label for="p-q">Your question</label><textarea id="p-q" name="question" rows="6" maxlength="4000" required aria-describedby="p-q-h p-q-e"></textarea><p class="help" id="p-q-h">Please leave out names and identifying details of other people.</p><p class="err" id="p-q-e"></p></div>
      <div class="field" data-context hidden><label class="check"><input type="checkbox" name="includeContext"><span>Also send the Guide conversation shown below</span></label><details class="fold"><summary>See exactly what would be sent</summary><pre data-context-text></pre></details></div>
      <div class="field"><label for="p-email">Reply email <span>optional</span></label><input id="p-email" name="replyEmail" type="email" autocomplete="email" maxlength="200" aria-describedby="p-email-h p-email-e"><p class="help" id="p-email-h">Without it we cannot reply.</p><p class="err" id="p-email-e"></p></div>
      <div class="send-summary"><h3>What will be sent</h3><ul data-summary><li>Your question</li><li>The date and time</li></ul></div>
      <div class="field"><label class="check"><input type="checkbox" name="consent" required aria-describedby="p-c-e"><span>I agree that the information listed above is emailed to the A.D.S Islam administration so they can read and answer it.</span></label><p class="err" id="p-c-e"></p></div>
      <button class="btn btn-primary" type="submit">Send privately</button><p class="form-msg" role="status"></p></form></section>
  <p class="contact-direct">You can also write to <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.</p>
</div>`, scripts: ['contact'] };
}

export function aboutPage() {
  return { path: '/about', title: 'About A.D.S Islam', description: 'What A.D.S Islam is, who it is for, how it is made and who founded it.',
    body: `${pageHead({ title: 'About A.D.S Islam', lead: 'A free place to learn Islam from its sources, at your own pace.' })}${prose(`
<p>A.D.S Islam is for people who are new to Islam and for Muslims who want to understand their faith better. It brings the Quran, graded hadith, practical guides and daily tools together, and it shows where each piece of information comes from.</p>
<div class="founder-card"><img src="/assets/img/emblem-192.webp" width="88" height="88" alt="A.D.S Islam emblem"><div><p class="founder-line">Founded by Ali Mohamed</p><p>A.D.S Islam began as a small website and is growing into a wider set of tools for learning and practice.</p></div></div>
<h2>What we try to do</h2><ul><li><strong>Show the source.</strong> A verse, a collection, a grade and a link, so you can check it.</li><li><strong>Say when scholars differ.</strong> We name the view and who holds it.</li><li><strong>Know our limits.</strong> We explain. We do not issue fatwas.</li><li><strong>Respect your attention.</strong> No adverts, no tracking, no streaks to keep alive.</li></ul>
<h2>Who checks the content?</h2><p>The Quran and hadith texts come from established projects that are listed on our <a href="/sources">sources page</a>. The explanatory articles were written from those sources and <strong>have not yet been reviewed by a qualified scholar</strong>. We would like to change that. If you are qualified and willing to help, please <a href="/contact">get in touch</a>.</p>
<h2>The A.D.S Guide</h2><p>The Guide is an AI assistant. It searches this library before it answers, and our server checks each reference against the database. It can still misunderstand or explain something poorly, so treat it as a study companion.</p>`)}` };
}

export function sourcesPage() {
  const withNum = [...hadithData.hadith.values()].filter((h) => h.refs.length).length;
  return { path: '/sources', title: 'Our sources and method', description: 'Where the Quran text, translations, hadith, prayer times and audio on A.D.S Islam come from, and how A.D.S Guide checks its references.',
    body: `${pageHead({ title: 'Our sources and method', lead: 'What we use, where it comes from, and what we do not know.' })}${prose(`
<h2 id="quran">Quran</h2><ul><li><strong>Arabic text:</strong> Tanzil Project, Uthmani text version 1.1, unchanged, under CC BY 3.0. Updates are published at <a href="https://tanzil.net/updates/" rel="noopener external">tanzil.net</a>. We compared it word by word with a second edition and found no difference in its letters.</li><li><strong>English:</strong> Saheeh International, published by <a href="https://quranenc.com/en/browse/english_saheeh" rel="noopener external">QuranEnc.com</a>, and Marmaduke Pickthall (1930), which is in the public domain.</li><li><strong>Recitation:</strong> Mishary Rashid Alafasy, streamed from the <a href="https://islamic.network" rel="noopener external">Islamic Network</a> only when you press play.</li><li><strong>Tafsir:</strong> we link to Quran.com’s tafsir pages and do not copy them.</li></ul>
<h2 id="hadith">Hadith</h2><p>${nf(hadithData.hadith.size)} hadiths from <a href="https://hadeethenc.com/en" rel="noopener external">HadeethEnc.com</a>, English version ${hadithData.version} (updated ${hadithData.updated.slice(0, 10)}), shown unchanged with its grading and explanation. HadeethEnc does not endorse this website.</p><p>The source gives the collection but not the hadith number. We matched the Arabic wording against the collections to add a number and a Sunnah.com link to ${nf(withNum)} of them. Where we could not match one safely, we show the collection only and link to HadeethEnc.</p>
<h3>What the grades mean</h3><ul><li><span class="grade grade-sahih">Sahih (authentic)</span> The chain and text meet the conditions of authenticity.</li><li><span class="grade grade-hasan">Hasan (sound)</span> Acceptable as evidence, slightly below sahih.</li><li><span class="grade grade-mixed">See grading note</span> The source attaches a condition to the grade, for example a weak addition. Read the note before relying on it.</li></ul><p>Scholars sometimes grade the same hadith differently. We show HadeethEnc’s grading.</p>
<h2 id="articles">Our articles</h2><p>Written for this website from the verses and hadiths they cite and from well-known positions of the four Sunni schools. They have <strong>not yet been reviewed by a qualified scholar</strong>. When one is reviewed, the page will name the reviewer and the date.</p>
<h2 id="guide">How A.D.S Guide is kept accurate</h2><ol><li>It searches the same library you see on this website.</li><li>The AI model, Google’s Gemini, is given the passages that were found and told to answer from them only.</li><li>The model can only point to a source by its id. Our server replaces the id with the real text from the database. An id that was not in the search results is removed.</li><li>Any other reference written in the answer is looked up. If it does not exist or does not match, it is removed and the answer says so.</li><li>For questions about a personal situation it gives general guidance and suggests a scholar. It does not give a ruling.</li></ol><p>These checks stop invented references. They cannot guarantee that the AI has understood a source correctly, so please read the source itself.</p>
<h2 id="tools">Tools</h2><ul><li><strong>Prayer times and qibla:</strong> the open-source <a href="https://github.com/batoulapps/adhan-js" rel="noopener external">Adhan</a> library (MIT). City names and coordinates: <a href="https://www.geonames.org" rel="noopener external">GeoNames</a> (CC BY 4.0).</li><li><strong>Hijri dates:</strong> the Umm al-Qura calendar built into your browser.</li><li><strong>Fonts:</strong> Playfair Display, Inter and Amiri (SIL Open Font License). <strong>Icons:</strong> Lucide (ISC).</li></ul>
<h2>Found a mistake?</h2><p>Please <a href="/contact?topic=correction">tell us</a>. Mistakes about religion matter more than any other kind.</p>`)}` };
}

export function supportPage() {
  return { path: '/support', title: 'Support the project', description: 'How A.D.S Islam is paid for, and how you can help.',
    body: `${pageHead({ title: 'Support the project', lead: 'Reading, prayer tools and learning on A.D.S Islam are free, and we intend to keep them free.' })}${prose(`
<div data-support><div class="callout"><h3>${icon('hand')}We are not accepting donations yet</h3><p>If that changes, this page will say who receives the money, what it is used for, and what it costs to run the website.</p></div></div>
<h2>Not zakat</h2><p>Any future donation to A.D.S Islam would be a voluntary gift towards running the website. <strong>Please do not give your zakat here.</strong> Zakat has specific recipients named in the Quran, so give it through a trusted zakat organisation or directly to those entitled to it.</p>
<h2>Ways to help today</h2><ul><li>Share a page with someone who would benefit from it.</li><li><a href="/contact?topic=correction">Report a mistake</a>, however small.</li><li>If you are a qualified scholar or teacher, <a href="/contact">offer to review an article</a>.</li></ul>`)}`, scripts: [] };
}

export function privacyPage() {
  return { path: '/privacy', title: 'Privacy Policy', description: 'What information A.D.S Islam handles, why, who receives it, and your choices.',
    body: `${pageHead({ title: 'Privacy Policy', lead: `In force from ${EFFECTIVE}. Written to be read.` })}${prose(`
<div class="callout"><h3>${icon('shield')}In short</h3><ul><li>No adverts, analytics or tracking cookies.</li><li>Your progress, bookmarks, prayers and location stay in your browser.</li><li>Questions to A.D.S Guide are processed by our server and by Google. We do not store them.</li><li>Forms are emailed to us only when you press send.</li></ul></div>
<h2>Who we are</h2><p>A.D.S Islam (ali.dir.so) was founded by Ali Mohamed, who is responsible for this website. Contact: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.</p>
<h2 id="device">Kept on your device</h2><p>Theme, reading place, bookmarks, prayer settings, chosen location, prayer and fasting logs, intentions, quiz results and your Guide conversation are saved in your browser’s local storage. We cannot see them. You can export or delete them on <a href="/journey">My journey</a>, or by clearing this website’s data in your browser.</p>
<h2 id="guide">A.D.S Guide</h2><p>When you ask a question, your question and up to six recent messages from that conversation are sent to our server and then to <strong>Google (Gemini API)</strong>, which writes the answer. We tell Google not to store the interaction for later retrieval. Google may still process and keep limited logs under <a href="https://ai.google.dev/gemini-api/terms" rel="noopener external">its own terms</a>. We do not save or log the text of your questions. Religious belief can be sensitive information, so please leave out names and private details. You must be 18 or over to use the Guide.</p>
<h2 id="messages">Contact form and private questions</h2><p>What you write, your email address if you give one, the date, and a Guide conversation only if you tick the box, are emailed to our administration. Delivery is handled by an email service provider (Resend). If our server is unavailable, the general contact form uses Web3Forms instead. The private question form never does. Our server does not keep a copy. The email stays in our mailbox until we no longer need it, and you can ask us to delete it.</p>
<h2 id="account">Optional account</h2><p>Where accounts are switched on, you can sign in with your email address to keep your progress on several devices. We then store your email address, a scrambled (hashed) sign-in token, and the progress data you choose to sync. Nothing else. You can delete the account and its data at any time from <a href="/journey">My journey</a>, and it is removed immediately.</p>
<h2>Technical data</h2><p>Your IP address is used briefly in our server’s memory to limit abuse. It is not written to a database. The companies that host the website and server (GitHub and Render) keep their own technical logs. Pressing play in the Quran reader requests audio from cdn.islamic.network, which then sees your IP address. City search and prayer times work without sending your location anywhere.</p>
<h2>Why we may use your information</h2><p>We answer messages and run the Guide because you asked us to and agreed to it. We limit abuse because we have a legitimate interest in keeping the service available. We never sell information or use it for advertising.</p>
<h2>Your choices</h2><p>You can ask us what we hold about you, and ask us to correct or delete it, by writing to <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>. Depending on where you live you may also have the right to complain to a data protection authority.</p>
<h2>Children</h2><p>The library can be read by anyone and needs no personal information. A.D.S Guide and accounts are for people aged 18 or over.</p>
<h2>Changes</h2><p>If we change how information is handled, we will update this page and its date before the change takes effect.</p>`)}` };
}

export function termsPage() {
  return { path: '/terms', title: 'Terms of Service', description: 'The terms for using A.D.S Islam and A.D.S Guide.',
    body: `${pageHead({ title: 'Terms of Service', lead: `In force from ${EFFECTIVE}.` })}${prose(`
<h2>Using the website</h2><p>A.D.S Islam is a free educational website. By using it you agree to these terms. If you do not agree, please do not use it.</p>
<h2>Education, not rulings</h2><p>Nothing on this website is a fatwa, or legal, medical or financial advice. Articles explain general guidance and may contain mistakes. For a decision that affects your life, your family or your worship, speak to a qualified scholar or professional who knows your situation.</p>
<h2 id="guide">A.D.S Guide</h2><ul><li>The Guide is an AI system. It checks its references against our library, but it can still misread a source or miss an important point.</li><li>You must be 18 or over to use it.</li><li>Do not use it to harass others, to create misleading religious content, to try to break its safeguards, or by automated means.</li><li>We limit how many questions can be asked, and we may restrict access to protect the service.</li></ul>
<h2>Private questions</h2><p>Sending a private question does not create a scholar and client relationship. We cannot promise a reply, a reply time or a ruling. It is not an emergency service.</p>
<h2>Content and copyright</h2><p>The Quran text, translations, hadith, fonts and other material belong to their owners and are used under the terms listed on our <a href="/sources">sources page</a>. Please follow those terms if you reuse them. Articles written by A.D.S Islam may be shared for free, unchanged, with a link back to the page.</p>
<h2>Availability</h2><p>The website is provided as it is. Prayer times are calculated and may differ from your mosque. Follow your local timetable where there is one. We are not responsible for losses that come from relying on the website, except where the law does not allow us to exclude this.</p>
<h2>Changes and contact</h2><p>We may update these terms and will change the date above when we do. Questions: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.</p>`)}` };
}

export function notFound() {
  return { path: '/404', file: '404.html', title: 'Page not found', noindex: true, description: 'This page does not exist. Search A.D.S Islam or go back to the homepage.',
    body: `<div class="wrap narrow lost"><img src="/assets/img/emblem-192.webp" width="120" height="120" alt=""><h1>We can’t find that page</h1><p class="lead">The link may be old, or there may be a typo in the address.</p><p class="btn-row"><a class="btn btn-primary" href="/">Go to the homepage</a><a class="btn btn-quiet" href="/search">Search the library</a></p></div>` };
}

