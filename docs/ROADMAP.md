# Roadmap and status

Status on 31 December 2026. "Ready" means built and tested. The website is live, with the biography. Accounts, the daily tools, the content system and the phone apps are on the work branch until you approve publishing. The state of each part is in [REPORT.md](REPORT.md), part D.

## The eleven phases

| Phase | Status | What is left |
|---|---|---|
| 1. Audit and foundation | Ready | |
| 2. Design | Ready: one design on every page, light and dark, phone to desktop | |
| 3. Accounts | Ready, but switched off: sign-in with email, Google or Apple, library, saved conversations | Server, database, email and keys from you. See [ACCOUNTS.md](ACCOUNTS.md) |
| 4. Daily tools | Ready: prayer times, qibla, calendar, reminders, tasbih, names, listening, evening check, missed prayers, focus | Alerts while closed come from the phone apps, which are built and not yet in a store |
| 5. Quran | Ready: reader, 604 pages, plan, memorisation, audio, offline | Written permission for the audio. Tafsir is linked, not included |
| 6. Ramadan | Ready: suhur and iftar, private fasting record, 30 lessons, night prayer, voluntary fasts | Review by a scholar before February |
| 7. A.D.S Guide | Ready, but no server is running | A server, billing on the Gemini key, review of real answers |
| 8. Learning | Ready: paths, introduction, Foundations, 30-Day Transformation, quiz | Review by a teacher |
| 9. Distinctive features | First versions ready: New Muslim Journey, Evidence Explorer, Life Map | Family Deen and Circles are designed only, see [ARCHITECTURE.md](ARCHITECTURE.md) |
| 10. Memberships | Ready, but switched off: plans page, payments through Polar, family seats | Polar's approval, their keys, and the checklist in their sandbox. Nothing is sold |
| 11. Quality | Automatic checks for all of the above, see [REPORT.md](REPORT.md) | Real phones, screen readers, a native Arabic reader |

## What the administration pages cover

| You asked to manage | Now |
|---|---|
| Users, roles, memberships, help requests | Yes, at `/admin` |
| Guide settings, usage, tokens and cost | Yes |
| Content, courses, programmes, sources | Yes. New texts are written, planned and published there in both languages, and references are checked. The texts that came with the website stay in the project files |
| Private questions and contact messages | Counts only. Messages go to your mailbox and are not stored, to protect the people who write |
| Analytics | Daily totals without tracking people |
| Notifications | Notices on the pages, yes. Alerts come from the phone itself, never from the server |
| Prices, subscriptions, payments and messages from the provider | Yes. Refunds are made at the provider |
| Failed sign-ins and system errors | Yes, for 60 days |
| Opening and closing registration and selling | Yes |
| Instructors | Not planned, because there is no Academy plan |

## In order

**Now, before Ramadan (expected around 8 February 2027)**

1. Publish the account pages and the daily tools.
2. Start the server and turn on Gemini billing and email.
3. Ask a scholar to review Ramadan, fiqh and New Muslim texts first, and a native speaker to read the Arabic interface.
4. Switch on accounts for a small group, then for everyone. Choose a database with backups first.
5. Ask Polar whether they accept the website, and go through the sandbox checklist.
6. Quiet launch with 20 to 30 people, on their own phones.

**Spring 2027**

1. Arabic lessons and articles, written or checked by a qualified Arabic speaker. Not by machine alone.
2. The Guide cites reviewed answers and licensed books, where permission is given.
3. Test the phone apps on real phones, then a first release in Google Play and the App Store. See [app/README.md](../app/README.md).
4. More hadith collections, if a licensed and graded source is found.

**Summer 2027**

1. A.D.S Plus as a small test at £4.99, only after the checklist in [ACCOUNTS.md](ACCOUNTS.md) has passed. A second real extra for Plus before that.
2. Widgets for the next prayer, if people ask for them.

**Later**

Family Deen, then Circles. Each needs its own privacy and safety check first.

## Known gaps

- No religious text has been reviewed by a qualified person yet. Every page says so.
- The Arabic interface was written during development and needs a native proof-reader.
- The lessons, articles, hadith explanations and surah pages that came with the website are in English only. New ones can be written in both languages. The administration page is in English only.
- Memorisation can record your recitation to listen back. It does not judge it, and says so.
- Accounts, administration and memberships were tested with a real PostgreSQL 16, and with stand-ins for email, Gemini, Google, Apple and Polar. Not yet with the real services.
- The Guide searches the texts that came with the website. It does not search texts written later in the content system.
- Texts from the content system are shown by a script, so search engines may not see them.
- The adhan is not played anywhere, for want of a licence. Adhkar and lectures have no recordings either.
- Tafsir and mosques are links to other websites.
- Nothing warns you when the server stops. See [ENVIRONMENTS.md](ENVIRONMENTS.md) for a free way to do it.
