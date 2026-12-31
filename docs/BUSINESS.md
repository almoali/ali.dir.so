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
3. **A.D.S Family**, after its privacy check.
4. **Licences for mosques, schools and new-Muslim groups**: a branded page, a class area, printed material.

| Plan | Price, VAT included | You keep | What it adds today |
|---|---|---|---|
| Free, always | £0 | | All worship and learning, private questions, syncing, saved conversations, library, 30 Guide questions a day |
| Plus | £4.99 a month | about £3.50 from a buyer in the UK, £4.35 where no VAT is due | 60 Guide questions a day |
| Family | £9.99 a month | about £7.45 in the UK, £9.10 without VAT | The same for you and up to five others, each with a private account |

There are two paid plans and no Academy. What you keep is counted with [Polar's fee](https://polar.sh/resources/pricing) of 5% plus 50 US cents (about 39p) and 20% VAT in the UK. Fees for foreign cards and for paying out to your bank come on top.

**Plus has only one real extra so far.** Most people will never need 60 questions a day, so few will buy it. A second useful extra would help more than a lower price. The plans page never promises something that is not there.

£4.99 is about 347 Egyptian pounds and £9.99 about 695, at [69.6 to the pound](https://www.bankygate.com/en/204058) in mid-December 2026. That suits buyers in the UK more than buyers in Egypt.

Before selling, ask ten people in the countries you want to serve what they would pay and for what. Offer a free place to anyone who cannot pay. Income tax is not included.

**Break-even.** An always-awake server (£5.50) and the Guide at its set daily limit (£15) cost about £20 a month. That is 6 Plus members in the UK, or 3 Family members. Paying members also ask more questions: the server allows all members together 300 a day, which would cost about £30 a month if it were ever reached.

## Payment providers

**Recommendation: Polar.** It is a *seller of record*: Polar is the legal seller, takes the payment, works out and pays the sales tax of each country, and pays you what is left. The payment part of this website is written for it.

Why this matters: a seller outside the UK must [register for UK VAT from the first sale](https://www.gov.uk/government/publications/vat-notice-7001-should-i-be-registered-for-vat/vat-notice-7001-should-i-be-registered-for-vat) to people there, and other countries have similar rules. With Stripe or Paymob that is your work. With a seller of record it is theirs.

| | Polar | Paddle | Stripe | Paymob | Lemon Squeezy, Dodo |
|---|---|---|---|---|---|
| Pays out to Egypt | [Listed](https://polar.sh/docs/merchant-of-record/supported-countries) | Egypt is [not excluded](https://www.paddle.com/help/start/intro-to-paddle/which-countries-are-supported-by-paddle), payouts not confirmed | Not for a business in Egypt, as far as I could find | Yes, it is Egyptian | Reported closed to [new sellers](https://agentaos.ai/lemon-squeezy-alternative), or to [new ones in Egypt](https://agentaos.ai/answers/which-merchant-of-record-pays-out-to-my-country) |
| Prices in pounds | Yes | Yes | Yes | Nothing found that confirms it | |
| Handles VAT for you | Yes | Yes | No | No | Yes |
| Fee | [5% plus 50 US cents](https://polar.sh/resources/pricing) | Similar | [1.5% plus 20p](https://stripe.com/gb/pricing), and 0.7% for subscriptions | [2.75% plus about 4p](https://paymob.com/en/pricing) | |
| Good for | Selling abroad from Egypt | The second choice | A UK business that does its own VAT | Local cards and wallets in Egyptian pounds | |

**Ask Polar first, in writing:** "We sell a membership with more questions a day to an AI study assistant on a website about Islam. Do you accept us?" Their [rules](https://polar.sh/legal/acceptable-use-policy) forbid donations and some kinds of services, they check each seller, and they say nothing about religious education. If they refuse, ask Paddle. Changing the provider means replacing one file.

People paying with an Egyptian card pay in a foreign currency. Their bank may add a fee or set a limit. If many members are in Egypt, Paymob with prices in Egyptian pounds could be added later.

**Payments stay off until the checklist in [ACCOUNTS.md](ACCOUNTS.md), section 3.4, has passed in Polar's sandbox.** The code was tested only against a stand-in for Polar so far.

**To start you need:** whatever proof of identity or business Polar asks for, a bank account it can pay into, and a refund rule. Then enter the keys on the server yourself, never in a message.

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
