# Report

Part D is the newest: one ecosystem for website, Android and iPhone. Parts D and C are on the work branch and not yet published. Parts A and B are live. Where an older part says something is missing, Part D counts.

# Part D: one ecosystem for website, Android and iPhone

This answers the master specification, version 2. It is on the work branch and **not published**. Nothing in it has run with real members, real payments or in a store.

What was there before, and the plan: [ECOSYSTEM.md](ECOSYSTEM.md). What works on which platform: [FEATURES.md](FEATURES.md).

## State of each part

The five words are those of the specification. "Tested" means automatic tests of the real code. Stand-ins are named.

| Part | State | What is missing |
|---|---|---|
| **Architecture** | | |
| One server, one account and one database for all three | Implemented and tested | The server is not hosted. Needs your Render account |
| Description of every address: [API.md](API.md) | Implemented | |
| Syncing on its own between open devices, and after time offline | Implemented and tested | |
| **Memberships** | | |
| Free, Plus and Family, decided only by the server | Implemented and tested | |
| Free week of Plus, once per person, without a card | Implemented and tested | Real email |
| Monthly and annual payment, renewals, refunds, failed cards | Implemented but not fully tested | Tested against a stand-in for Polar. Needs your Polar account, then the checklist in [ACCOUNTS.md](ACCOUNTS.md). Annual prices are for you to decide |
| Buying in the apps through Apple and Google | Not implemented | Store accounts first |
| **Administration** | | |
| Lessons, articles, questions, announcements in English and Arabic, with drafts, dates, versions and review marks | Implemented and tested | |
| Features per plan, switches, gradual release, notices, app versions | Implemented and tested | |
| Five roles, activity log, no access to private conversations | Implemented and tested | |
| **Apps** | | |
| Android app | Implemented and tested on an emulator | Real phones, signing key, Google Play Console |
| iPhone app | Implemented and tested in a simulator | Real iPhones, Apple Developer account |
| Release in the stores | Blocked by an external dependency | Your store accounts |
| **Daily worship** | | |
| Prayer times with 12 methods, two Asr rules and adjustments in minutes | Implemented and tested | |
| Alerts for each prayer with their own sound and early reminder | Implemented and tested on an emulator and a simulator | Real phones |
| Full adhan | Blocked by an external dependency | A licensed recording |
| Qibla | Implemented and tested | The turning compass on a real phone |
| Quran: reader, search, recitation, bookmarks, notes, plans, memorisation | Implemented and tested | Written permission for the recitation before money is earned |
| Duas, adhkar, tasbih, the 99 Names | Implemented and tested | Review by a qualified person |
| Prayer record, fasting, Hijri calendar, Ramadan | Implemented and tested | Review by a qualified person |
| Mosques | Partially implemented | A button opens the map. There is no verified list of mosques |
| Mode during menstruation | Not implemented | A review of the rulings and of privacy first, as the specification asks |
| Widgets, watch, CarPlay, Android Auto | Not implemented | After the first release |
| **Friction-free worship** | | |
| Time left to pray | Implemented and tested | |
| Focus session with an optional question afterwards | Implemented and tested | No oath, no recording, nothing is locked. Other apps are not blocked |
| Between Prayers | Implemented and tested | 159 cards, each with its source. Review by a qualified person |
| Missed prayers planner | Implemented and tested | Review by a qualified person. It counts what a person enters and rules on nothing |
| Similar verses | Implemented and tested | 154 pairs found by comparing the exact text. Review by a Quran teacher |
| Listening mode | Implemented and tested | Adhkar and Seerah recordings need licences |
| Evening check | Implemented and tested | |
| Safe browser with blurring | Not implemented | The specification places it in a later release |
| **Running it** | | |
| Tests on every change, and both apps built each time | Implemented and tested | |
| Test server | Implemented but not fully tested | Written down in `render.staging.yaml`, never started. Needs your Render account |
| Backups | Implemented but not fully tested | Rehearsed by hand. Automatic ones come with a paid database |
| Alarm when the server stops | Not implemented | A free watcher on `/api/health`, see [ENVIRONMENTS.md](ENVIRONMENTS.md) |

## Boundaries, as asked for

- **When a prayer ends.** Fajr at sunrise, Dhuhr at Asr, Asr at Maghrib, Maghrib at Isha. Isha is shown until the middle of the night, then as late until Fajr. This follows Sahih Muslim 612. The page says that scholars differ and that it is a help, not a ruling.
- **Evening answers** stay on the device unless the person chooses to sync them. There is no reminder unless it is switched on, no score and no streak to lose.
- **Quran text** is Tanzil Uthmani 1.1, unchanged, with checksums. Every reference is checked at each build. See [SOURCES.md](SOURCES.md).

## Test results (31 December 2026, on GitHub's machines)

| Checks | Result |
|---|---|
| Server, on PostgreSQL 17 | 123 of 123 pass |
| Website: links, sources, Arabic pairs, calculations, alerts, scripts | 71 of 71 pass |
| Every page and feature in Chrome's engine, with accessibility checks | 197 of 197 pass |
| The same in Safari's engine | 197 of 197 pass |
| The real Android app on emulators with Android 16 and Android 15 | 35 of 35 pass on each |
| The real iPhone app in a simulator with iOS 26.4 | 24 of 24 pass |
| Known security problems in the software used | 0 |
| Search for keys and passwords in the files and in everything this branch adds | none found |

Testing the real apps found faults that tests in Chrome could not show. All of them are corrected here:

- **Pages stopped halfway in Safari and on iPhones.** 27 of the 42 Arabic pages were affected, and signing in inside the iPhone app. The published website had this fault on 14 of its 16 Arabic pages. **It was corrected there on 31 December 2026**, separately from the rest of this branch. All 16 were then opened on ali.dir.so in the engines of Safari and Chrome, and none stops any more.
- **The iPhone gave every prayer alert at once** instead of at its time.
- If Android closed the app while alerts were being set, some stayed after they were switched off.
- The notice about a new version could disappear by itself.
- A lesson that was read once could not be read again without a connection on an iPhone.
- After signing out, the header could still look signed in if the phone closed the app at that moment.
- Android can end the process that draws the pages, for example when memory is short. The app then closed. Now it opens the same page again.
- On Android the soft fade between pages could end that process when the app came back from the browser. The app has no fade there now.
- The Arabic start page opened "page not found" on the iPhone.
- A change made on another device while a page was closed could stay unseen for up to ten minutes. Now it arrives about a second after opening.
- The location package asked Android for a permission that the app does not use. It is taken out.
- "Vibrate only", chosen on an Android phone, looked possible on an iPhone. It is shown as silent there.
- On Android a strip of the prayer card lay over the heading of the prayer page in a third to two thirds of the views. The page was right, only the phone's picture of it was wrong. It is corrected, and the test now looks at the phone's screen itself.
- On an Android phone without a working web view, for example while Google Play updates it, the app closed at once. Now it says what to do, in English or Arabic.
- Arabic pages showed some sources partly in English, such as "Agreed upon" and ten collectors' names. All of them have Arabic names now, and a test looks at every source.

**Not tested, because it is not possible from here:** real phones, Android 17, screen readers on phones, the hosted server, real email, Google, Apple and Polar themselves, and many people at once.

**Failed tests:** none. **Known defects:** none that are still open.

## Security findings

- The server stores no password, key or sign-in token in readable form. None of the project's own keys is in the pages or the apps.
- The server alone decides who may use what. Changed requests, forged payment messages and administrators who try to raise their own rights are refused, with tests for each.
- **Open:** delete the old Gemini key at Google, see [SECURITY.md](SECURITY.md). Only you can do that.
- **Open:** nobody outside this project has tested the security yet. Do that before taking money.

## What needs you

| What | Why | Without it |
|---|---|---|
| Render account: server and a paid PostgreSQL | Everything with an account, the Guide, content | These parts say that the service cannot be reached. The header does not offer to sign in |
| `ACCOUNT_SECRET`, `DATA_KEY`, `ADMIN_EMAILS` | Signing in, encryption, `/admin` | No accounts. Keep a copy of `DATA_KEY` |
| Resend key and a verified domain | Emails with codes | No accounts, no contact form through the server |
| New Gemini key with billing. Delete the old one | The Guide | The Guide stays off |
| Google client id and secret | Sign in with Google | The button stays hidden |
| Apple Developer Program | Sign in with Apple, iPhone app | Neither |
| Google Play Console | Android app | The app can only be installed by hand |
| Polar: approval, keys, products, refund rule, annual prices | Selling | Nothing is sold |
| A qualified reviewer, a Quran teacher, an Arabic proof-reader | Religious texts, similar verses, interface | The pages with our own texts or selections keep saying that they have not been reviewed |
| Licences for the adhan, adhkar and recitation | Sound | Soft tone; streaming only |
| Legal check of Privacy and Terms | Members and payments | A risk to you |

Not needed: keys for push messages. The phones give the alerts themselves.

## Steps to finish, in order

1. **Published** on 31 December 2026 after your approval. While there is no server, the header does not offer to sign in, and the account pages say that the service cannot be reached.
2. **Test server:** open Render, create `render.staging.yaml` as a Blueprint, enter the keys, go through [ENVIRONMENTS.md](ENVIRONMENTS.md).
3. **Real server:** the same with a paid database, then the keys for email, Google, Apple and Gemini. When it runs, set `OPEN` to `true` in `src/layout.mjs`, run `npm run build` and publish: the header then offers to sign in.
4. **Reviews:** religious texts, similar verses, Arabic, Privacy and Terms. Reviewed texts are marked at `/admin`, with name and date.
5. **Payments:** Polar's test mode with the checklist in [ACCOUNTS.md](ACCOUNTS.md), then real ones.
6. **Apps:** the checklist for real phones in [app/README.md](../app/README.md), then the store accounts, signing and the first upload.

# Part C: accounts, saved conversations and memberships

The guide to all of it, with what you need to supply, is [ACCOUNTS.md](ACCOUNTS.md).

| Asked for | State |
|---|---|
| Sign In and Get Started, account menu, on phones too | Built and tested |
| Register, verify by email, sign in, forgotten password, change of email, devices | Built and tested. Real email not tested yet |
| Google and Apple | Built. Tested against a stand-in that speaks the same protocol, not against Google or Apple. The buttons stay hidden until the keys are there |
| Welcome, My journey, "Continue where you left off" | Built and tested on two devices |
| Guide history: titles, dates, search, reopen, continue, rename, archive, delete one or all | Built and tested. Saved only with permission |
| Library with groups, search and notes | Built and tested |
| Free, Plus and Family with prices from the server | Built and tested. Plus has one real extra: 60 Guide questions a day instead of 30 |
| Payments, renewals, failures, refunds, repeated and forged messages | Built for Polar. Tested against a stand-in, **not in Polar's sandbox and not with real money** |
| One place that decides who may use what | Built and tested, also with changed requests |
| Settings, download, deletion | Built and tested |
| Administration with four roles | Built and tested |
| Arabic for every page, message and email | Built and tested. Needs a native proof-reader. The administration page is in English only |
| Backup and recovery | Rehearsed with a real PostgreSQL 16. Automatic backups come with a paid database |
| Alerts when something breaks | Not built. Problems are listed at `/admin` |
| Memberships sold inside phone apps | Not built. There is no phone app yet |

## Test results (31 December 2026)

| Checks | Result |
|---|---|
| Server: accounts, privacy between members, conversations, payments, roles, limits, Guide | 111 of 111 pass |
| The account, conversation and payment tests again on PostgreSQL 16 | 35 of 35 pass |
| Website: links, sources, Quran text, Arabic pairs, messages, no secrets | 41 of 41 pass |
| Features in a real browser, 22 of them for accounts, memberships and administration | 73 of 73 pass |
| 42 English page types, each at five combinations of size and theme, with accessibility checks | 42 of 42 pass |
| 22 Arabic pages, and five more checks of the language choice and direction | 27 of 27 pass |
| Known security problems in the software used (`npm audit`) | 0 |

**Failed on the way, and corrected:** the new account button did not fit beside the logo on very narrow phones. A sync that finished just after signing out brought the session back. Signing in on an Arabic device changed the language to English. The privacy policy said nothing about our own backup copies. Six messages about payments and registration had no Arabic.

**Not tested, because it is not possible from here:** the hosted server and database, real email, Google, Apple and Polar themselves, real phones and screen readers.

# Part A: from website to daily companion

| Phase | What was built | What remains |
|---|---|---|
| Accounts | Sign up by emailed code, optional password, reset, sign out everywhere, profile, privacy choices, download, deletion, sync between devices | Database, email and settings from you. Until then the page says accounts are not open |
| Dashboard | Today's prayers, Quran plan, learning, goals, fasts, dates, a dua. Cards can be hidden and moved | |
| Daily tools | Adjusting times to a mosque, reminders for prayer, Quran and adhkar as a calendar file, alerts while a page is open | Reliable alerts while closed need a phone app |
| Quran | 604 pages, plan for 30, 60, 90 days or your own, recalculated after missed days, memorisation with revision dates, notes and private recording, whole Quran offline | Permission for the audio |
| Ramadan | Suhur and iftar with the method named, countdown, private fasting record without judgement, 30 lessons, night prayer, voluntary fasts | Review by a scholar |
| A.D.S Guide | Saved answers, search in the history, several conversations, usage and cost, pause button | Server and billing |
| Learning | Short assessment, 20 Foundations lessons with questions, 30-Day Transformation with weekly reviews | Review by a teacher |
| Arabic | 15 pages from right to left, city search in Arabic, a remembered choice | Lessons, articles and legal pages. A native proof-reader |
| Distinctive features | Evidence Explorer (68 topics), New Muslim Journey (16 steps), Life Map | Family Deen and Circles are designed, not built |
| Memberships | Rights are decided on the server. Nothing is sold | Payment provider and its tests |
| Administration | Overview, members, roles, plans, content status, usage, cost, Guide settings, log | Payments and notifications, when they exist |

## Test results (31 December 2026)

| Checks | Result |
|---|---|
| Server: Guide, consent, accounts, roles, limits, privacy | 75 of 75 pass |
| Website: links, sources, Quran text, Arabic pairs, titles, no secrets | 39 of 39 pass |
| Features in a real browser | 61 of 61 pass |
| 38 English page types, each at five combinations of size and theme, with accessibility checks | 38 of 38 pass |
| 15 Arabic pages at four combinations, including a search for leftover English | 15 of 15 pass |
| Known security problems in the software used (`npm audit`) | 0 |

**Failed on the way, and corrected:** on narrow phones the logo ran into the search button. Six surah names in our list were misspelt in Arabic (for example سبإ for سبأ). The verse text itself was never affected. Items deleted on one device came back after syncing.

**Not tested, because it is not possible from here:** the hosted database and real email, real phones, screen readers, and the recitation audio.

**Costs:** nothing new until you start the server. See [BUSINESS.md](BUSINESS.md). What comes next is in [ROADMAP.md](ROADMAP.md).

# Part B: December 2026 rebuild

Comparison pictures: [desktop](images/before-after-desktop.jpg), [phone](images/before-after-mobile.jpg).

## 1. Audit

**Already excellent, and kept:** the emerald and gold identity, the star emblem, the Playfair headings, the line "Seek Knowledge, Find Peace.", the overall structure, all 114 surah addresses, and the humble tone of the Guide's instructions.

**Urgent**

| Problem | Result |
|---|---|
| Gemini key, sign-in secret and two user accounts were public on GitHub | Removed from the current files. The old key must be revoked if that is not done yet. See [SECURITY.md](SECURITY.md) |
| The live website let anyone download that user database | Stopped. Checked on 31 December 2026 |
| A.D.S Guide could not work: no server is running at its Render address, and the code used a retired Gemini model | Rebuilt. A server must be created |
| The server published its own source files | Fixed |

**Needed rebuilding**

- The stray address `http://ali.dir.so/zoho-domain-verification.html` was printed above the homepage header.
- The menu button did nothing on phones on seven pages, and the menu differed from page to page.
- Search knew seven topics and answered in a pop-up box.
- The Hijri date never appeared.
- The contact form said "sent" even when sending failed.
- Privacy Policy and Terms were empty links. Quiz and Fiqh said "Coming Soon".
- Surah pages depended on other websites and used a copyrighted translation.
- The Quran page heading was dark text on a dark background.
- No descriptions for search engines, no sitemap, no "page not found" page, no labels for screen readers.

**Corrected content:** the Ka'aba page said the inside is empty and unadorned, which is not accurate. Misspelt surah names were fixed. Claims without a source were removed or given one.

**Unnecessary, removed:** 96 MB of Windows programs, an external cartoon mascot, unused style and script files. Everything can still be recovered from Git history.

**Missing, now added:** see section 3.

## 2. What was improved

- One design on every page, light and dark, built from your colours, with new geometric patterns drawn from the emblem.
- One menu everywhere, a bottom bar on phones, and a homepage that says what the site is, what you can learn, how the Guide works and why to trust it.
- The Ka'aba model is labelled and can be turned with buttons, keyboard or finger. It stays still for people who ask for less motion.
- Reading works without JavaScript. Pages open again offline after a visit.
- Pages are lighter. The 11 main pages used to load 509 to 1,287 KB each, not counting fonts and icons from other websites. They now load 204 to 452 KB each, with fonts and icons included, before compression.
- "Founded by Ali Mohamed" appears in the footer of every page and on the About page.

| | Before | After |
|---|---|---|
| Homepage | Eight identical cards and a search that rarely found anything | One clear message, search, Guide, and today's date and next prayer |
| Quran | A list, then text loaded from other sites | Search, juz, bookmarks, two translations, audio, reading place remembered |
| Guide | Login required, then an error | No login. Answers with checked sources beside them |
| Phone | Broken menu, search button cut off | Bottom bar, nothing cut off from 320 pixels wide |

## 3. New features

- **A.D.S Guide** in English and Arabic. See [GUIDE.md](GUIDE.md).
- **Private questions** to the administration, with clear consent.
- **Quran reader** with two translations, audio and bookmarks.
- **Hadith library:** 2,328 graded hadiths in Arabic and English, with search and links to verify.
- **Search** across Quran, hadith, articles and duas. It understands different spellings and Arabic.
- **Prayer times** worldwide, qibla, monthly table, and reminders through your own calendar.
- **Duas and adhkar:** 38, each with its source and a counter.
- **Quiz:** 60 questions on three levels, each explained.
- **30-day introduction** for beginners, and fiqh basics that name the differences between the schools.
- **Hijri calendar**, Ramadan page and fasting log.
- **My journey:** prayers, fasts, reading and intentions, private to the device. No points, no streak pressure.
- **Installable** on phones from the browser.

## 4. Test results (30 December 2026)

| Checks | Result |
|---|---|
| Server: limits, consent, invented references, Gemini failures, accounts | 64 of 64 pass |
| Guide with the real Gemini, 36 questions in English and Arabic | All 36 answers pass, but Google refused five on the first try (overloaded or over the free limit). [Read them](../evaluation/2026-12-30.md) |
| Website: every internal link, sources, dates, prayer times, titles, no secrets | 22 of 22 pass |
| Features in a real browser, including the Guide's screens | 25 of 25 pass |
| 25 page types, each on five combinations of size and theme, with automatic accessibility checks | 25 of 25 pass |

Reading the first real answers by hand was as useful as the automatic checks. It led to these corrections:

- **Wrong hadith numbers.** "Sahih Muslim 675a" stood on a hadith it does not belong to, because a short phrase shared by many hadiths had matched. A number now needs the whole text and the reporting Companion to agree. 50 of 1,617 numbers were removed and 42 replaced.
- **A misquoted verse.** One Arabic answer had a wrong word in Surah al-Ikhlas. Arabic is now compared with the whole Quran: of 12,472 correct verses none is flagged, and 92 to 99 in 100 altered ones are caught.
- **Long waits** of more than 90 seconds when a Gemini model hung. There are now firm limits and a separate backup model.

Prayer times were compared with a published almanac and qibla directions with known bearings.

**Not tested, because it was not possible from the workspace:**

- Gemini 3.8 Flash, the larger model. It was overloaded at Google every time it was tried. All real answers so far come from Gemini 3.5 Flash-Lite, now the default.
- Real email and a real hosted database. No server exists yet at `ali-dir-so.onrender.com`.
- Recitation audio, which comes from a website that was not reachable.
- The new version on the live address, real phones and screen readers. A test browser stood in for phones. The live website was compared on 30 December 2026: it is still the old version, and every old page address exists in the new one.

## 5. Known limits

- No article has been reviewed by a scholar yet, and every article says so.
- The Guide proves that a source exists and is quoted exactly. It cannot prove that the AI understood it, or that it picked the best of the sources it was given. In the test answers it sometimes added a source that was only loosely related.
- 908 of the 2,328 hadiths have no number, because none could be matched safely.
- The Saheeh International file does not state its version. See [SOURCES.md](SOURCES.md).
- Lessons, articles, surah pages and legal pages are in English only.
- Tafsir is linked, not included.
- Hijri dates follow the Umm al-Qura calendar and can differ by a day from a local moon sighting.
- Browser reminders at exact prayer times are not reliable, so the site offers a calendar file instead.
- On the free server plan the first question after a quiet spell takes up to a minute.

## 6. What needs you

| | What | Why |
|---|---|---|
| 1 | Revoke the old Gemini key, if not done yet | It is public |
| 2 | Billing on the new Gemini key, in Google AI Studio | The key works but is on the free tier: about 7 questions a minute, and Google's terms do not allow the free tier for a public service in the UK, EEA or Switzerland |
| 3 | Resend account and DNS records for ali.dir.so | Switches on private questions |
| 4 | A server on Render from `render.yaml` | Runs both |
| 5 | A qualified person to review the articles and real Guide answers | Trust |
| 6 | Approval for each later update | Merging to `main` publishes it |
| 7 | Later: donation details, legal check, audio permission, database for accounts | Only for those features |

Steps are in [SETUP.md](SETUP.md).
