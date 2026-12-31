# Costs, income and apps

Prices were looked up on 30 and 31 December 2026. Check them before you commit to anything. Nothing here is a forecast of income: there are no visitor figures to base one on.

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

1. **Voluntary support** (first). The website has no donation page. Before adding one, decide who legally receives the money, publish the running costs, and show how it was spent. Tell people on that page not to give zakat there, unless a scholar and an adviser both confirm otherwise.
2. **A.D.S Plus** (once people return regularly). More Guide questions a day and extra study tools.
3. **A.D.S Academy: small live courses with qualified teachers** (after the articles are reviewed). This is likely the strongest income, because people pay for a teacher, feedback and a group, not for text.
4. **A.D.S Family**, after its privacy check.
5. **Licences for mosques, schools and new-Muslim groups**: a branded page, a class area, printed material.

| Plan | Your price to test | You keep, after Paymob's card fee | What it adds |
|---|---|---|---|
| Free, always | 0 | | All worship and learning basics, private questions, sync, and Guide questions up to a daily limit |
| Plus | EGP 149 a month | about EGP 141.90 | More Guide questions, extra study tools and programmes |
| Family | EGP 249 a month | about EGP 239.15 | Family profiles and shared goals |
| Academy | EGP 399 a month | about EGP 385.03 | Courses, live groups, marked work. A certificate of attendance only |

These prices are guesses to test, not final. Before building anything paid, ask ten people in Egypt what they would pay and for what. Offer a free place to anyone who cannot pay. Tax, and any VAT on the fee, are not included.

**The Academy price needs care.** A live teacher costs far more than software. At EGP 399 a month, a group of 15 brings in under EGP 5,800, which has to cover the teacher.

**Break-even.** An always-awake server ($7) and the Guide at its set daily limit ($19) cost about $26 a month. If a dollar were 50 pounds, that is EGP 1,300, or about 10 Plus members. Use the real rate on the day.

## Payment providers

| | Paymob | International seller of record (Polar, Dodo, Fungies and others) | Apple and Google |
|---|---|---|---|
| Fits | Egypt: local cards, wallets, pounds | Buyers abroad. They handle foreign sales tax | Needed for digital plans sold inside phone apps |
| Card fee | [2.75% plus EGP 3](https://paymob.com/en/pricing), no monthly fee | Usually higher, because tax is included | See the table on apps |
| Subscriptions | [Yes](https://developers.paymob.com/paymob-docs/payments-and-features/core-features/subscriptions): plans, automatic charges, retries, pause and cancel | Yes | Yes |
| Not clear yet | Fees for wallets and for repeat charges, and the approval that repeat charges without the customer need. **Ask Paymob in writing** | Whether they pay out to a seller in Egypt. [Fungies lists Egypt](https://fungies.io/global-availability.md). For [Polar](https://polar.sh/docs/merchant-of-record/supported-countries.md) and [Dodo](https://dodopayments.com/blogs/merchant-of-record-in-egypt), confirm with them directly | |

**Recommendation:** Paymob first, for Egypt. Add an international provider only when people abroad ask to pay.

**Payments stay off until all of these pass in the provider's test mode:** a first payment, a renewal, a failed renewal and retry, cancelling, a refund, an upgrade, a message from the provider that arrives twice or is forged, access ending on the right day, and deleting an account that has a plan. The part that decides who may use what is already built and tested. No payment code exists.

**To start with Paymob you need:** a registered business or whatever proof they accept from an individual, a bank account in Egypt, and an account with them. Then enter their keys on the server yourself, never in a message.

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

**Recommendation:** publish the website first. Then build one app for both systems, starting with prayer times and adhan, when a few hundred people return each week. The steps are in [ARCHITECTURE.md](ARCHITECTURE.md). The website cannot send reliable adhan alerts, which is why it offers prayer times as a calendar file. The app's About page must show "Founded by Ali Mohamed".

## Launch and growth without adverts

1. **Quiet launch:** 20 to 30 people from different backgrounds, including new Muslims and at least one imam. Fix what they find.
2. **Review:** publish the name of each reviewer on the articles they approved.
3. **Ramadan:** the site has a fasting log, a Ramadan page and prayer reminders. Ramadan 1448 is expected around 8 February 2027, depending on the moon sighting, so aim to be ready by mid-January.
4. **Search:** all 114 surah pages and each article now have proper titles and a sitemap. Submit it in Google Search Console.
5. **People:** offer the 30-day introduction to mosques and new-Muslim groups as a free printed QR code.
6. **Sharing:** every verse and dua can be copied with its source, which brings people back.

Measure only what helps: how many questions the Guide answers a day (Render logs), the mistakes reported, and how many people reply to you. If you want visitor counts, use a tool without cookies and add it to the privacy policy.

## Roadmap

See [ROADMAP.md](ROADMAP.md).
