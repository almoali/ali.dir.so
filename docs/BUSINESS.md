# Costs, income and apps

Prices were looked up on 30 and 31 December 2026. Check them before you commit to anything. Nothing here is a forecast of income: there are no visitor figures to base one on.

**All amounts are in pounds sterling.** Google, Render, Resend, Neon, Apple and the Play Store list their prices in dollars, so those are rounded conversions at £0.78 to the dollar ([rate of 23 December 2026](https://www.macrotrends.net/2549/us-dollar-british-pound-exchange-rate-historical-chart)). What you pay moves with the rate.

## What it costs to run

| Item | Start | When it grows |
|---|---|---|
| Website (GitHub Pages) | £0 | £0 |
| Server (Render) | £0, sleeps when idle | About £5.50 a month, always awake ([Render](https://render.com/pricing)) |
| Email (Resend) | £0 up to 3,000 a month and 100 a day | About £15.60 a month for 50,000 ([Resend](https://resend.com/pricing)) |
| Accounts (Neon) | £0 up to 1 GB | Pay for use ([Neon](https://neon.com/pricing)) |
| Gemini | See below | See below |
| Domain | What you pay now | Same |

### Gemini

Measured on 30 December 2026 over 66 real answers from Gemini 3.5 Flash-Lite: about 5,600 tokens in, 260 out and 520 for the model's own thinking, which Google charges as output. Planning the search adds an estimated 700 in and 200 out. Prices are Google's [paid rates](https://ai.google.dev/gemini-api/docs/pricing) from 1 January 2027.

| Answers written by | Per question | 20 a day | 150 a day (the set limit) | 500 a day |
|---|---|---|---|---|
| Gemini 3.5 Flash-Lite (set now) | about 0.3p | £2.30 a month | £15 | £51 |
| Gemini 3.8 Flash | about 1.2p, if it thinks as much | £7 a month | £52 | £175 |

Gemini 3.8 Flash was overloaded at every try, so its answers have not been compared yet. If they turn out clearly better, the difference is about £37 a month at the set limit.

## Recommended approach

**Keep religious essentials free for everyone: Quran, hadith, prayer times, duas, lessons and a fair number of Guide questions. Charge for people's time and for extra convenience, never for access to the religion.** Trust is the main thing this project has, and it is hard to win back.

In this order:

1. **Voluntary support** (first). The website has no donation page. Before adding one, decide who legally receives the money, publish the running costs, and show how it was spent. Tell people on that page not to give zakat there, unless a scholar and an adviser both confirm otherwise.
2. **A.D.S Plus** (once people return regularly). More Guide questions a day and extra study tools.
3. **A.D.S Academy: small live courses with qualified teachers** (after the articles are reviewed). This is likely the strongest income, because people pay for a teacher, feedback and a group, not for text.
4. **A.D.S Family**, after its privacy check.
5. **Licences for mosques, schools and new-Muslim groups**: a branded page, a class area, printed material.

| Plan | Price to test | You keep, after Stripe's fees | What it adds |
|---|---|---|---|
| Free, always | £0 | | All worship and learning basics, private questions, sync, and Guide questions up to a daily limit |
| Plus | £2 a month | about £1.76 | More Guide questions, extra study tools and programmes |
| Family | £3.50 a month | about £3.22 | Family profiles and shared goals |
| Academy | £5.75 a month | about £5.42 | Courses, live groups, marked work. A certificate of attendance only |

These are your first prices (149, 249 and 399 Egyptian pounds) changed to sterling at about [69.6 to the pound](https://www.bankygate.com/en/204058), the bank rate of mid-December 2026, and rounded. Fees are for a standard UK card: [1.5% plus 20p](https://stripe.com/gb/pricing), and 0.7% for subscriptions.

They are guesses to test, not final. For people in the UK they are low, and the fixed 20p takes a tenth of the £2 plan. £3 to £5 for Plus would be normal to test there. Paying by the year also saves most of that fee. Before building anything paid, ask ten people in the countries you want to serve what they would pay and for what. Offer a free place to anyone who cannot pay. Tax, and any VAT on the fee, are not included.

**The Academy price needs care.** A live teacher costs far more than software. At £5.75 a month, a group of 15 brings in about £81 after fees, which has to cover the teacher.

**Break-even.** An always-awake server (£5.50) and the Guide at its set daily limit (£15) cost about £20 a month. That is about 12 Plus members at £2, or 6 at £4.

## Payment providers

| | Stripe | Paymob | International seller of record (Polar, Dodo, Fungies and others) | Apple and Google |
|---|---|---|---|---|
| Fits | Prices in sterling, with a business and bank account in the UK or another country Stripe accepts | Egypt: local cards and wallets, in Egyptian pounds | Buyers abroad. They handle foreign sales tax | Needed for digital plans sold inside phone apps |
| Card fee | [1.5% plus 20p](https://stripe.com/gb/pricing) for standard UK cards, more for others. No monthly fee | [2.75% plus a fixed fee of about 4p](https://paymob.com/en/pricing), no monthly fee | Usually higher, because tax is included | See the table on apps |
| Subscriptions | Yes, for another 0.7% | [Yes](https://developers.paymob.com/paymob-docs/payments-and-features/core-features/subscriptions): plans, automatic charges, retries, pause and cancel | Yes | Yes |
| Not clear yet | Whether it opens accounts for a business in Egypt. [Check its list](https://stripe.com/global) | **Whether it can charge or pay out in sterling:** I found nothing that confirms it. Also fees for wallets and for repeat charges, and the approval that repeat charges without the customer need. **Ask Paymob in writing** | Whether they pay out to a seller in Egypt. [Fungies lists Egypt](https://fungies.io/global-availability.md). For [Polar](https://polar.sh/docs/merchant-of-record/supported-countries.md) and [Dodo](https://dodopayments.com/blogs/merchant-of-record-in-egypt), confirm with them directly | |

**Recommendation:** with prices in sterling, it depends on where your business and bank account are.

- **In the UK:** Stripe.
- **In Egypt:** first get a written answer from Paymob, or from a seller of record, that they can charge in sterling and pay you.

People paying with an Egyptian card would be paying in a foreign currency. Their bank may add a fee or set a limit. If many members are in Egypt, a second price in Egyptian pounds may be worth adding later.

**Payments stay off until all of these pass in the provider's test mode:** a first payment, a renewal, a failed renewal and retry, cancelling, a refund, an upgrade, a message from the provider that arrives twice or is forged, access ending on the right day, and deleting an account that has a plan. The part that decides who may use what is already built and tested. No payment code exists.

**To start you need:** a registered business or whatever proof the provider accepts from an individual, a bank account in a country and currency it can pay into, and an account with it. Then enter their keys on the server yourself, never in a message.

**Avoid:** adverts beside Quran or hadith (HadeethEnc's terms forbid unsuitable ones), paid answers to religious questions, selling data, streak pressure, and partners whose products are doubtful (interest-based finance, for example).

**Before the first payment:** get permission for the recitation audio, choose a legal form, and have the terms and privacy policy checked. If you want tax relief on gifts, you will need charity status. Rules differ by country.

## Website, Android or iPhone?

| | Installable website (done) | Android | iPhone |
|---|---|---|---|
| Works now | Yes, and opens offline after a first visit | Can wrap the website | Needs real app features |
| Fees | None | About £20 once | About £77 a year ([some non-profits are exempt](https://developer.apple.com/support/fee-waiver)) |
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
