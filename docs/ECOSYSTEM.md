# One ecosystem: audit and plan

This maps the master specification (version 2) to what the project already had, and says how the rest is being built. The state of each feature after the work is in [REPORT.md](REPORT.md), part D.

## What was there

| Layer | Found | Decision |
|---|---|---|
| Website | Static pages made by one build script, no framework, English and Arabic, works offline | Keep. It becomes the shared set of screens for all three platforms |
| Server | One Express server in `server/`, ready for Render, not hosted yet | Keep and extend. No second server |
| Database | PostgreSQL with numbered migrations. Personal data is encrypted | Keep. New tables come as new migrations |
| Accounts | Emailed codes, passwords, Google and Apple (need keys), devices, export, deletion | Keep |
| Payments | Polar, monthly and annual prices, signed messages, the provider asked again before anything is given | Keep |
| Guide | Answers from verified sources, limits, saved conversations | Keep |
| Administration | Members, prices, problems, switches. Texts could only be changed in the code | Add a content system |
| Phone apps | None | Build |

## Requirement by requirement

| Part of the specification | Already there | Missing |
|---|---|---|
| 1. One platform | One server, one account, one record of progress | Apps; a list of what each platform supports |
| 2. Free, Plus, Family | Plans, seats, prices from the database | Benefits that an administrator can move between plans; more in Plus than extra questions |
| 3. Seven-day trial | Nothing | Everything: eligibility, dates, notices, reminders, end |
| 4. Payments | Web payments, refunds, disputes, late cards, records | Apple and Google purchases (need store accounts) |
| 5. Accounts and syncing | Joining two devices without loss, export, deletion | Changes that arrive on an open device by themselves |
| 6. Content system | Roles for support, content and full administrators | Writing, scheduling, versions, review, both languages; a membership administrator |
| 7. Remote settings | Two switches and the Guide's limits | Switches per feature and per plan, gradual release, announcements, maintenance notice |
| 8. Website and apps | Website | Apps with alerts, compass, safe storage, offline reading |
| 8A. Daily worship | Prayer times, adjustments, qibla compass, tracker, Quran reader with search, audio, notes, plans, memorisation, duas, Hijri calendar, Ramadan, fasting | Tasbih, 99 Names, adhkar after prayer as a set, alerts on phones |
| 8B. Small habits | Nothing | Time left to pray, Between Prayers, missed prayers planner, similar verses, evening check, focus, listening mode, safe browser |
| 9. Content reaches everyone | Only by publishing the website | A public address for content, with caching and offline copies |
| 10. Versions | Migrations, health address | Tests on every change, a test environment, minimum app version |
| 11. Security | Rate limits, roles, encryption, change log | The same rules for everything new |
| 12. Tests | 111 server, 41 site, over 140 in a browser | Tests for everything new, on phones as well |

## How it fits together

```
           Website (ali.dir.so)      Android app      iPhone app
           the same pages in all three, English and Arabic
           app only: alerts, safe token storage, compass, sharing
                         │  HTTPS, one API  │
                    ┌────┴──────────────────┴────┐
                    │  server/                    │  Google, Apple: signing in
                    │  accounts, plans, trial     │  Polar: payments on the web
                    │  content, settings, Guide   │  Resend: email   Gemini: Guide
                    └────────────┬────────────────┘
                            PostgreSQL
```

**The apps share the website's screens.** An earlier note recommended React Native, which means writing every screen a second time, and then every change twice. That is what the specification asks us not to do. Instead the pages are packed inside an app made with [Capacitor](https://capacitorjs.com/docs), and only what a web page cannot do is written for the phone: alerts while closed, safe storage, sensors, sharing. The price of this choice: scrolling and menus feel like a very good website rather than like Apple's or Google's own controls, and [Apple expects an app to offer more than its website](https://developer.apple.com/app-store/review/guidelines/), so the alerts and offline use matter.

**One place decides who may use what.** `server/src/plans.js` lists every feature the server knows. An administrator can move an extra between plans or change a limit, but cannot put prayer times, qibla, the Quran, adhkar, tasbih or the prayer record behind a plan: the server refuses.

**Content written by administrators** is stored with its versions, in both languages. Verses and hadiths are put in by number, and the server fills in the verified text, so nobody types Quran by hand.

## What the platforms do not allow

| Wish | Limit | What we do instead |
|---|---|---|
| Alerts at prayer time from a website | A closed page cannot wake a device | Calendar file on the web; real alerts in the apps |
| Alerts to the minute on Android | Exact alarms [must be allowed by the person since Android 14](https://developer.android.com/about/versions/14/changes/schedule-exact-alarms) | The app asks, explains, and still works a few minutes less exactly without it |
| Many alerts on iPhone | [64 can wait at a time](https://developer.apple.com/forums/thread/811171) | The nearest ones are set, and refilled whenever the app opens |
| A full adhan on iPhone | A notification sound lasts [30 seconds at most](https://developer.apple.com/documentation/usernotifications/unnotificationsound) | A short sound. The full adhan only while the app is open, once a recording is licensed |
| Closing other apps at prayer time | iPhone needs [permission from Apple for each app that does this](https://developer.apple.com/documentation/xcode/configuring-family-controls); on Android the ways to do it are meant for accessibility and parental control | A focus session inside the app, and a guide to the phone's own Focus settings. Never a claim that other apps are blocked |
| Selling plans inside the apps | Apple and Google want their own payment systems, and [plans bought on a website may be used in an app that also sells them there](https://developer.apple.com/app-store/review/guidelines/) | The apps show what a person has. They sell nothing until store purchases are set up |
| A browser that blurs pictures | Needs an image model tested for errors on the phone | Left for later, as the specification says |

## Order of work

1. Server: features per plan, roles, trial, remote settings, content.
2. Administration pages for them.
3. Syncing that arrives by itself.
4. Worship features on the shared pages, all calculated on the device.
5. Apps, built and tested automatically on GitHub's machines.
6. Test environment, full tests, documentation, report.

After each step the website builds and every test passes.

## Not planned until you decide

- **Mode for women during menstruation.** It needs a review of the rulings and of the privacy first. Until then nothing in the site asks about it, and a day without prayers is never called missed.
- **Mosque finder with details.** There is no verified list of mosques. A button can open the phone's own map.
- **Recordings.** The adhan, adhkar and longer recitations need a licence in your name.
