# Costs, income, apps and roadmap

Prices were looked up on 30 December 2026. Check them before you commit to anything. Nothing here is a forecast of income: there are no visitor figures to base one on.

## What it costs to run

| Item | Start | When it grows |
|---|---|---|
| Website (GitHub Pages) | $0 | $0 |
| Server (Render) | $0, sleeps when idle | About $7 a month, always awake ([Render](https://render.com/pricing)) |
| Email (Resend) | $0 up to 3,000 a month and 100 a day | $20 a month for 50,000 ([Resend](https://resend.com/pricing)) |
| Accounts (Neon) | $0 up to 1 GB | Pay for use ([Neon](https://neon.com/pricing)) |
| Gemini | See below | See below |
| Domain | What you pay now | Same |

### Gemini

Measured on 30 December 2026 over 66 real answers from Gemini 3.5 Flash-Lite: about 5,600 tokens in, 260 out and 520 for the model's own thinking, which Google charges as output. Planning the search adds an estimated 700 in and 200 out. Prices are Google's [paid rates](https://ai.google.dev/gemini-api/docs/pricing) from 1 January 2027.

| Answers written by | Per question | 20 a day | 150 a day (the set limit) | 500 a day |
|---|---|---|---|---|
| Gemini 3.5 Flash-Lite (set now) | about 0.4 cents | $3 a month | $19 | $65 |
| Gemini 3.8 Flash | about 1.5 cents, if it thinks as much | $9 a month | $67 | $224 |

Gemini 3.8 Flash was overloaded at every try, so its answers have not been compared yet. If they turn out clearly better, the difference is about $48 a month at the set limit.

## Recommended approach

**Keep religious essentials free for everyone: Quran, hadith, prayer times, duas, lessons and a fair number of Guide questions. Charge for people's time and for extra convenience, never for access to the religion.** Trust is the main thing this project has, and it is hard to win back.

In this order:

1. **Voluntary support** (first). A donation page is ready and says honestly that donations are not open. Before opening it, decide who legally receives the money, publish the running costs, and show how it was spent. The page tells people not to give zakat here. Leave that in place unless a scholar and an adviser both confirm otherwise.
2. **Supporter membership** (once people return regularly). More Guide questions a day and other extras that cost you money to provide.
3. **Small live courses with qualified teachers** (after the articles are reviewed). This is likely the strongest income, because people pay for a teacher, feedback and a group, not for text.
4. **Licences for mosques, schools and new-Muslim groups**: a branded page, a class area, printed material.

| Free, always | Supporter | Courses |
|---|---|---|
| Quran, hadith, prayer, duas, calendar | More Guide questions a day | Live classes with a named teacher |
| All articles, quizzes and the 30-day introduction | Longer study plans and printable notes | Work marked, questions answered |
| Guide with a daily limit, and private questions | Early access to new tools | Certificate of attendance only, no claim of religious qualification |

**Prices to test, not predictions:** supporter 3 to 5 pounds a month, with a free option for anyone who cannot pay; a four-week course 25 to 60 pounds, with some free places; a mosque licence 15 to 40 pounds a month. Ask ten real people before building any of these.

**Break-even:** divide the monthly cost by what you keep from each supporter. Stripe charges [1.5% plus 20p](https://stripe.com/gb/pricing) on a standard UK card, so a 4 pound payment leaves about 3.74 before Stripe's subscription fee. If running costs were 75 pounds a month, about 21 supporters would cover them.

**Avoid:** adverts beside Quran or hadith (HadeethEnc's terms forbid unsuitable ones), paid answers to religious questions, selling data, streak pressure, and partners whose products are doubtful (interest-based finance, for example).

**Before the first payment:** get permission for the recitation audio, choose a legal form, and have the terms and privacy policy checked. If you want tax relief on gifts, you will need charity status. Rules differ by country.

## Website, Android or iPhone?

| | Installable website (done) | Android | iPhone |
|---|---|---|---|
| Works now | Yes, and opens offline after a first visit | Can wrap the website | Needs real app features |
| Fees | None | $25 once | $99 a year ([some non-profits are exempt](https://developer.apple.com/support/fee-waiver)) |
| Store's share of digital sales | None | Yes | 15% for [small businesses](https://developer.apple.com/app-store/small-business-program/) |
| Hurdles | People must know to choose "Add to Home Screen" | New personal accounts need [12 testers for 14 days](https://support.google.com/googleplay/android-developer/answer/14151465) | Apple can reject apps that are only a website |
| Main gain | Cheapest to improve | Found in the Play Store | Reliable adhan alerts, widgets |

**Recommendation:** stay with the website now. Build the Android version when at least a few hundred people return each week, and the iPhone app only when adhan notifications are a common request. The website cannot send reliable adhan alerts, which is why it offers prayer times as a calendar file. The app's About page must show "Founded by Ali Mohamed".

## Launch and growth without adverts

1. **Quiet launch:** 20 to 30 people from different backgrounds, including new Muslims and at least one imam. Fix what they find.
2. **Review:** publish the name of each reviewer on the articles they approved.
3. **Ramadan:** the site has a fasting log, a Ramadan page and prayer reminders. Ramadan 1448 is expected around 8 February 2027, depending on the moon sighting, so aim to be ready by mid-January.
4. **Search:** all 114 surah pages and each article now have proper titles and a sitemap. Submit it in Google Search Console.
5. **People:** offer the 30-day introduction to mosques and new-Muslim groups as a free printed QR code.
6. **Sharing:** every verse and dua can be copied with its source, which brings people back.

Measure only what helps: how many questions the Guide answers a day (Render logs), the mistakes reported, and how many people reply to you. If you want visitor counts, use a tool without cookies and add it to the privacy policy.

## Roadmap

**Next two weeks:** revoke the old key, turn on Gemini billing, set up the server and email, have a scholar read the [test answers](../evaluation/2026-12-30.md).

**Before Ramadan:** scholar review of fiqh and pillars first, then the rest. Confirm the Saheeh International version. Quiet launch.

**Spring 2027:** Arabic version of the website itself. More hadith collections, if a licensed and graded source is found. Automatic checks on GitHub for every change. Accounts, if people ask for them.

**Summer 2027:** first live course, if a teacher agrees. Open donations once the legal side is settled. Vector search, if the evaluation shows it is needed.

**Later:** Android, then iPhone. A teacher's area. Verified answers written by scholars, which the Guide can cite.
