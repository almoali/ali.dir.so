# Architecture

One product, one server, one account. The website, the installable website and the later phone apps are three ways into the same thing.

```
 Website (GitHub Pages)      Installed website (PWA)       Android / iPhone app (later)
          \                          |                          /
           \______________  the same API, /api/*  _____________/
                                     |
                     Server (Node.js, Express, Render)
        Guide | questions | accounts | memberships | admin | usage
                                     |
   Postgres      Gemini      Email (Resend)      Google, Apple      Polar
```

Most of the site needs no server at all. Prayer times, the Quran, hadith, duas, plans, fasting and lessons work in the browser, also without a connection. The server is needed only for the Guide, messages, accounts and memberships. If it stops, worship and learning go on.

## Parts and their borders

| Area | In the browser | On the server |
|---|---|---|
| Accounts | `sign-in.js`, `account.js`, `identity.js`, `sync.js`, `store.js` | `accounts.js`, `oidc.js`, `passwords.js`, `seal.js`, `mail.js`, `emails.js` |
| Saved conversations | `guide-store.js` | `conversations.js` |
| Library | `saves.js`, `library.js` | part of the synced record |
| Profile and settings | `store.js`, `/account` | part of the synced record |
| Prayer | `prayer-core.js`, `prayer.js`, `ics.js` | none |
| Quran | `reader.js`, `mushaf*.js`, `plan*.js`, `hifz-core.js`, `memorise.js` | none |
| Ramadan and fasting | `ramadan.js`, `fasts.js`, `hijri.js` | none |
| Learning | `paths.js`, `learn.js`, `foundations.js`, `change*.js`, `quiz.js`, `new-muslim.js`, `life-map.js` | none |
| Evidence and search | `evidence.js`, `hadith-core.js`, `search.js`, `lib/` | the same `lib/` files |
| A.D.S Guide | `guide.js`, `guide-store.js` | `guide/` |
| Reminders | calendar files, alerts while a page is open | none yet |
| Memberships | `plans.js` shows what the server says | `membership.js`, `plans.js`, `family.js`, `billing/` |
| Help requests | in `account.js` | `support.js` |
| Administration | `admin.js` | `admin.js` |

Each area can be changed without touching the others. They share only the store, the language file and the page frame. There are no separate services, because one small server is cheaper, easier to secure and enough for many thousands of people.

## How pages are made

`scripts/build.mjs` turns `src/` into plain HTML files. It has no dependencies. It also:

- resolves every Quran and hadith reference against the verified files in `data/`, and stops if one does not exist;
- writes the Arabic pages from the finished English ones with `src/ar/`, and stops if a text has no Arabic. Scripture is never translated by us: Arabic pages show the original only;
- copies the search code from the server, so both search in the same way;
- gives the offline copy a new version when anything changes.

Lessons and articles are in English for now. On Arabic pages, links to them are marked EN.

## Data

**Public:** the Quran, hadith and lessons are files on the website.

**On the device:** progress, settings and location are in the browser's storage under one key, `ads.v1`. Guide conversations are kept apart, and go to the account only if the member agrees.

**On the server**, only for people who open an account:

| Table | Holds |
|---|---|
| `users`, `identities` | email, name, language, scrambled password if chosen, role, Google or Apple number, day joined, last day seen |
| `sessions`, `login_codes`, `email_links`, `email_changes`, `password_tries`, `oauth_flows`, `handoffs` | signing in. Tokens and codes are always scrambled |
| `progress` | one encrypted record per person with everything synced, the library included |
| `conversations`, `messages` | Guide conversations, encrypted, only for members who agreed |
| `prices`, `products` | what the plans cost |
| `subscriptions`, `payments`, `webhook_events` | what the payment provider confirmed |
| `entitlements`, `family_seats` | plans given by an administrator, and seats in a family plan |
| `support` | help requests, encrypted |
| `events` | sign-in and server problems, for 60 days |
| `settings`, `audit` | switches, and a log of what administrators did |
| `usage_days` | daily totals with no link to a person |

Deleting an account deletes all of its rows at once. Only payment records stay, without a name or address. How to set all this up and keep it safe is in [ACCOUNTS.md](ACCOUNTS.md).

**Syncing.** The device sends its record with the revision it last saw. If another device has written since, the two are joined, and nothing is lost from either. The newest wording wins where only one can stay. Each person can keep fasting, prayers, goals or the Life Map off the server.

## Decisions, and why

| Decision | Reason | When to look again |
|---|---|---|
| Keep plain HTML and JavaScript, no framework | Fast on old phones, works offline, nothing to upgrade. A rewrite would risk what works | If several developers join |
| Sign-in token kept in browser storage, not a cookie | The API is on another domain, where browsers increasingly block cookies. A strict content policy allows no inline or foreign scripts, output is escaped, tokens expire and can be ended everywhere | Move to a cookie if the API gets an address under `ali.dir.so` |
| One JSON record for progress | Simple, private, easy to export and delete. Nobody needs to query it | When family or group features need shared data |
| Limits counted in the server's memory | Enough for one server | Before running a second server |
| Quran, hadith and prayer times calculated on the device | Private, free and available offline | No reason to change |

## Phone apps

**Recommendation: React Native with Expo**, from one code base for both systems, using this same server.

What an app can reuse as it is:

- the API and accounts. Tokens are already sent in a header, which suits an app. They would go into the phone's secure storage;
- the data files, and the calculation modules: `prayer-core`, `plan-core`, `hifz-core`, `change-core`, `hijri` and `lib/`. Before the app starts, move them into a shared folder and pass storage and language in, because three of them import the browser versions today;
- all texts in both languages, the colours and the icons.

What has to be written again: every screen, navigation, audio in the background, and notifications.

### Milestones

| Step | Result | Begin when |
|---|---|---|
| 0 | Shared folder for calculations, with the present tests running against it | Before any app work |
| 1 | Prayer app: times, qibla, adhan alerts, Hijri date, both languages. No account needed | A few hundred people return each week |
| 2 | Quran reader offline, plan, memorisation, duas | Step 1 is stable |
| 3 | Sign-in, sync, dashboard, Ramadan, fasting | Accounts are live on the website |
| 4 | Guide and learning | The Guide's answers have been reviewed |
| 5 | Widgets, then memberships through the stores | People ask for them |

You will need a Google Play account and an Apple Developer account (fees in [BUSINESS.md](BUSINESS.md)), permission for the adhan and recitation audio, and real phones for testing. Nothing has been built or tested for the app stores yet.

### What each platform can and cannot do

| | Website and installed website | Android app | iPhone app |
|---|---|---|---|
| Alert at prayer time while closed | **Not reliably.** A page cannot schedule one. Our calendar file can | Yes. Exact timing needs a permission that is [off by default since Android 14](https://developer.android.com/about/versions/14/changes/schedule-exact-alarms) | Yes, but only [64 alerts can wait at a time](https://developer.apple.com/forums/thread/811171), so the app must refill them when opened |
| Messages sent by a server | On iPhone only [after adding it to the Home Screen](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/), from iOS 16.4 | Yes | Yes |
| Full adhan sound | While the page is open | Yes | [30 seconds at most](https://developer.apple.com/documentation/usernotifications/unnotificationsound) |
| Compass for qibla | Where the browser allows it | Yes | Yes |
| Widgets | No | Yes | Yes |
| Reading offline | Yes, but the system may clear stored data | Yes | Yes |

An installed website is not a full app, and we do not describe it as one.

## Later features, prepared for but not built

**Family Deen.** The Family plan today is only seats: five other adults with their own private accounts. Shared goals and children's profiles are not built. They need `families` (owner, name) and `family_members` (user or child profile, role). A child's profile has a first name only, no email, no Guide and no messages, and is managed by a parent. Shared goals would be a new table. A parent sees goals the family shares, not another adult's prayers. Laws on children's data, such as consent by a parent, must be checked with a lawyer first.

**Accountability Circles.** Needs `circles`, `circle_members` and `circle_checkins`. By invitation only, small, for learning goals only. No ranking, no list of who prayed or fasted, leave at any time, and a way to report someone. Do not open them without a person who can moderate.

**Teachers and courses.** Not planned now, because there is no Academy plan. If that changes, it needs `instructors` (with checked qualifications), `courses`, `enrolments` and `submissions`.

**Payments inside phone apps.** Apple and Google usually require their own payment systems there. The `subscriptions` table already names the provider of each row, so they can be added beside Polar. That part is not built.
