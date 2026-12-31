import { icon, esc, hadithSource, quranSource, cite } from '../html.mjs';
import { rosette, star, unfolding } from '../pattern.mjs';
import { quran, hadithData, verse } from '../content/resolve.mjs';
import { quiz } from '../content/quiz.mjs';
import { duas } from '../content/duas.mjs';
import { SITE } from '../layout.mjs';
import { slot } from './content.mjs';
import { homeTools } from './tools.mjs';

const nf = (n) => n.toLocaleString('en-GB');

export function home() {
  const paths = [
    { icon: 'arch', title: 'I’m new to Islam', text: 'Begin with what Muslims believe and why, in plain language.', main: ['/learn', 'Start the 30-day introduction'], links: [['/new-muslim', 'I have just become Muslim'], ['/aboutislam', 'What is Islam?'], ['/thepillars', 'The five pillars']] },
    { icon: 'mosque', title: 'I want to learn to pray', text: 'Wudu, the prayer itself, and when each one begins where you live.', main: ['/fiqh#salah', 'Learn the prayer step by step'], links: [['/fiqh#wudu', 'How to make wudu'], ['/prayer', 'Prayer times and qibla'], ['/duas', 'Duas after prayer']] },
    { icon: 'book', title: 'I want to go deeper', text: 'Read the Quran and graded hadith, and follow the life of the Prophet ﷺ.', main: ['/aboutquran', 'Open the Quran'], links: [['/hadith', 'Hadith library'], ['/seerah', 'The Seerah'], ['/fiqh#rulings', 'Fard, sunnah and rulings']] },
  ];
  const library = [
    ['/aboutquran', 'The Quran', '114 surahs with audio and two translations', nf(6236), 'verses'],
    ['/hadith', 'Hadith', 'Graded, with collection numbers and explanations', nf(hadithData.hadith.size), 'hadiths'],
    ['/duas', 'Duas and adhkar', 'For morning, evening, prayer, travel and hardship', nf(duas.length), 'duas'],
    ['/seerah', 'The Seerah', 'From Makkah to the Farewell Pilgrimage', '16', 'chapters'],
    ['/fiqh', 'Fiqh basics', 'Practical guidance that names the differences', '9', 'guides'],
    ['/quiz', 'Quiz', 'Three levels, each answer explained', nf(quiz.length), 'questions'],
  ];
  const body = `
<section class="hero">
  <svg class="hero-lattice" viewBox="-750 -450 1500 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1">${unfolding()}</g></svg>
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <p class="hero-new"><a href="/daily"><b>New</b><span>Daily tools between prayers</span>${icon('right')}</a></p>
      <h1>Seek Knowledge, <span>Find Peace.</span></h1>
      <p class="lead">Learn Islam from the Quran and graded hadith, at your own pace. Read, practise, and ask questions that are answered with sources you can check yourself.</p>
      <form class="ask" action="/search" role="search" data-ask>
        <label class="sr" for="ask">Search the library or ask a question</label>
        ${icon('search')}<input id="ask" name="q" type="search" placeholder="Search a surah, hadith or topic" autocomplete="off" maxlength="300" required>
        <button class="btn btn-gold" type="submit">Search</button>
      </form>
      <p class="hero-links"><a href="/guide">${icon('star')}Ask A.D.S Guide a question</a><a href="/learn">${icon('path')}Start the 30-day introduction</a></p>
    </div>
    <div class="emblem" data-emblem aria-hidden="true">
      <div class="emblem-stage">
        <svg class="emblem-ring ring-3" viewBox="-200 -200 400 400"><path d="${star(196)}"/><path d="${star(180, 0.86, 22.5)}"/></svg>
        <svg class="emblem-ring ring-2" viewBox="-200 -200 400 400"><path d="${rosette(196)}"/></svg>
        <img src="/assets/img/emblem-512.webp" width="512" height="512" alt="" fetchpriority="high">
        <svg class="emblem-ring ring-1" viewBox="-200 -200 400 400"><path d="${star(196, 0.9)}"/></svg>
      </div>
    </div>
  </div>
</section>

<section class="today" aria-label="Today" data-today>
  <div class="wrap today-grid">
    <a class="today-cell" href="/calendar"><span class="today-label">Today</span><strong data-hijri>Islamic date</strong><span data-gregorian>Open the calendar</span></a>
    <a class="today-cell" href="/prayer"><span class="today-label">Next prayer</span><strong data-next-prayer>Prayer times</strong><span data-next-prayer-sub>Set your city once to see it here</span><span data-time-left hidden></span></a>
    <a class="today-cell" href="/aboutquran" data-continue><span class="today-label" data-continue-label>Quran</span><strong data-continue-title>Begin reading</strong><span data-continue-sub>Your place is remembered</span></a>
  </div>
</section>

<div class="wrap">${slot('announcement home')}</div>

<section class="section wrap home-tools" aria-labelledby="ht-h">
  <h2 class="section-title" id="ht-h">Daily tools</h2>
  <p class="section-lead">Small things for the time between two prayers. They work without an account, and nobody is compared with anybody.</p>
  ${homeTools()}
  <p class="btn-row"><a class="btn btn-quiet" href="/daily">All daily tools</a></p>
</section>

<section class="section wrap">
  <h2 class="section-title">Where would you like to begin?</h2>
  <div class="paths">
    ${paths.map((p) => `<article class="path-card">
      <svg class="path-arch" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 120V84C0 40 82 46 150 4c68 42 150 36 150 80v36"/></svg>
      <div class="path-icon">${icon(p.icon)}</div>
      <h3>${p.title}</h3><p>${p.text.replace('ﷺ', '<span class="saw" lang="ar">ﷺ</span>')}</p>
      <a class="btn btn-primary" href="${p.main[0]}">${p.main[1]}</a>
      <ul>${p.links.map(([h, t]) => `<li><a href="${h}">${t}${icon('right')}</a></li>`).join('')}</ul>
    </article>`).join('')}
  </div>
</section>

<section class="section guide-intro">
  <div class="wrap guide-grid">
    <div>
      <h2 class="section-title">A.D.S Guide looks it up before it answers</h2>
      <p>Ask in English or Arabic, in your own words. The Guide is an AI assistant that learns from this library. It is not a mufti, and it will tell you when it cannot verify something.</p>
      <ol class="how">
        <li><strong>It searches the library.</strong> Your question is matched against ${nf(6236)} verses, ${nf(hadithData.hadith.size)} hadiths and our articles.</li>
        <li><strong>It answers from what it found.</strong> Where the schools of law differ, it says so and names them.</li>
        <li><strong>Every reference is checked.</strong> Quotes come from our database, never from the AI’s memory. A reference that cannot be matched is removed.</li>
      </ol>
      <p class="btn-row"><a class="btn btn-primary" href="/guide">Ask a question</a></p>
    </div>
    <div class="example" role="group" aria-label="Example of an answer">
      <p class="example-tag">Example of an answer</p>
      <p class="bubble-q">I can’t tell if I passed wind while praying. Do I need to stop?</p>
      <div class="bubble-a">
        <p>No. If you are not sure, your wudu still counts and you carry on praying. You only leave the prayer when you are certain. ${cite('h:3064')}</p>
        <p class="agree">${icon('check')}Scholars broadly agree on this</p>
        ${hadithSource(3064)}
      </div>
    </div>
  </div>
</section>

<section class="section verse-band">
  <div class="wrap" data-daily-verse>
    <h2 class="verse-title">Verse for today</h2>
    <p class="quran" lang="ar" dir="rtl" data-ar>${esc(verse('94:5').ar)}</p>
    <!--en--><p class="translation" data-en>${esc(verse('94:5').en)}</p><!--/en-->
    <p class="verse-ref"><a data-ref href="/surahs/94#v5">Quran Ash-Sharh 94:5</a></p>
  </div>
</section>

<section class="section wrap library">
  <h2 class="section-title">The library</h2>
  <ul class="index-list">
    ${library.map(([h, t, d, n, u]) => `<li><a href="${h}"><strong>${t}</strong><span>${d}</span><em><b>${n}</b> ${u}</em>${icon('right')}</a></li>`).join('')}
  </ul>
</section>

<section class="section trust">
  <div class="wrap trust-grid">
    <h2 class="section-title">Why you can check everything here</h2>
    <div class="trust-list">
      <div><h3>${icon('scroll')}Real sources, in full</h3><p>Each hadith shows its collection, its number where we could match one, and its grade. The Quran text is the verified Tanzil edition.</p></div>
      <div><h3>${icon('scales')}Honest about differences</h3><p>Where scholars disagree, we say who holds which view instead of presenting one as the only answer.</p></div>
      <div><h3>${icon('lock')}Private by default</h3><p>No adverts and no tracking. Your progress stays on your device unless you choose to sync it.</p></div>
      <div><h3>${icon('info')}Clear about our limits</h3><p>Our articles are written from the sources they cite and have not yet been reviewed by a qualified scholar. We say so on every page.</p></div>
    </div>
  </div>
</section>`;
  return {
    path: '/', file: 'index.html', title: 'A.D.S Islam: seek knowledge, find peace',
    description: 'Learn Islam from the Quran and graded hadith. Read, practise, check prayer times, and ask A.D.S Guide questions answered with sources you can verify.',
    body, scripts: ['home'], bodyClass: 'home', preload: ['/assets/fonts/amiri-quran.woff2'],
    schema: { '@context': 'https://schema.org', '@type': 'WebSite', name: 'A.D.S Islam', url: `${SITE}/`, inLanguage: 'en', founder: { '@type': 'Person', name: 'Ali Mohamed' }, potentialAction: { '@type': 'SearchAction', target: `${SITE}/search?q={search_term_string}`, 'query-input': 'required name=search_term_string' } },
  };
}

export const dailyVerses = ['94:5-6', '13:28', '3:139', '29:69', '50:16', '55:60', '93:3', '2:152', '33:41', '2:153', '103:1-3', '21:107', '42:43', '20:114', '51:56', '64:16', '87:14-15', '16:128', '31:17', '73:8', '76:9', '99:7', '14:7', '65:3', '39:53', '28:77', '2:186', '40:60', '16:90', '49:13'];
