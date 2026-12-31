# Roadmap and status

Status on 31 December 2026. "Ready" means built and tested on the work branch. The live website still shows the version of 30 December until you approve publishing.

## The eleven phases

| Phase | Status | What is left |
|---|---|---|
| 1. Audit and foundation | Ready | |
| 2. Design | Ready: one design on every page, light and dark, phone to desktop | |
| 3. Accounts | Ready, but switched off | A database, email, and two settings from you |
| 4. Daily tools | Ready: prayer times, qibla, calendar, reminders | Reliable alerts while closed need a phone app |
| 5. Quran | Ready: reader, 604 pages, plan, memorisation, audio, offline | Written permission for the audio. Tafsir is linked, not included |
| 6. Ramadan | Ready: suhur and iftar, private fasting record, 30 lessons, night prayer, voluntary fasts | Review by a scholar before February |
| 7. A.D.S Guide | Ready, but no server is running | A server, billing on the Gemini key, review of real answers |
| 8. Learning | Ready: paths, introduction, Foundations, 30-Day Transformation, quiz | Review by a teacher. Advanced courses need a real teacher |
| 9. Distinctive features | First versions ready: New Muslim Journey, Evidence Explorer, Life Map | Family Deen and Circles are designed only, see [ARCHITECTURE.md](ARCHITECTURE.md) |
| 10. Memberships | Prepared: plans and rights are decided on the server | No payment code. Nothing is sold |
| 11. Quality | Automatic checks for all of the above, see [REPORT.md](REPORT.md) | Real phones, screen readers, a native Arabic reader |

## What the administration pages cover

| You asked to manage | Now |
|---|---|
| Users, roles, memberships | Yes, at `/admin` |
| Guide settings, usage, tokens and cost | Yes |
| Content, courses, programmes, sources | Shows what exists and what still needs review. Texts are edited in the project files, so that every reference is checked before anything is published |
| Email submissions | Counts only. Messages go to your mailbox and are not stored, to protect the people who write |
| Analytics | Daily totals without tracking people |
| Notifications | Not yet. The website sends none from the server |
| Instructors, payment records | Not yet. They begin with the first teacher and the first payment |

## In order

**Now, before Ramadan (expected around 8 February 2027)**

1. Publish this version.
2. Start the server and turn on Gemini billing and email.
3. Ask a scholar to review Ramadan, fiqh and New Muslim texts first, and a native speaker to read the Arabic interface.
4. Switch on accounts for a small group, then for everyone.
5. Quiet launch with 20 to 30 people, on their own phones.

**Spring 2027**

1. Arabic lessons and articles, written or checked by a qualified Arabic speaker. Not by machine alone.
2. The Guide cites reviewed answers and licensed books, where permission is given.
3. Shared calculation folder, then the first phone app: prayer times and adhan.
4. More hadith collections, if a licensed and graded source is found.

**Summer 2027**

1. First live course with a named, checked teacher.
2. A.D.S Plus as a small test, only after the payment checks in [BUSINESS.md](BUSINESS.md) pass.
3. Quran, plan and memorisation in the phone app.

**Later**

Family Deen, then Circles, then the Academy. Each needs its own privacy and safety check first.

## Known gaps

- No religious text has been reviewed by a qualified person yet. Every page says so.
- The Arabic interface was written during development and needs a native proof-reader.
- Lessons, articles, hadith explanations, the surah pages and the legal pages are in English only.
- Memorisation can record your recitation to listen back. It does not judge it, and says so.
- Accounts, administration and email were tested with a real database engine and stand-ins for the email and Gemini services, not yet with the hosted services.
