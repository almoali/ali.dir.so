# Accounts, saved conversations and memberships

How the account system works, what is needed to switch it on, and how to keep its data safe.

**Status on 31 December 2026: built and tested, not switched on.** There is no server and no database yet. Google, Apple and Polar were tested against stand-ins that behave like them, not against the real services and not in Polar's sandbox. Nothing is sold.

## 1. The plan that was followed

**What was there:** a website that needs no server, a small Express server, sign-in by emailed code or password, syncing, four roles and a list of plans. All of it was kept and extended. Nothing was rewritten in another framework, and there is one server and one database for everything.

| Step | What was added |
|---|---|
| 1. Database | A second numbered migration: sign-in with Google and Apple, conversations, prices, subscriptions, payments, family seats, help requests, events |
| 2. Sign-in | Register, sign in, reset by link or code, change of email, Google, Apple, account menu |
| 3. Personal pages | Welcome and "Continue where you left off", settings, library |
| 4. Conversations | Saving with permission, search, rename, archive, delete |
| 5. Memberships | One place that decides what a plan may do, plans page, payments through Polar, family seats |
| 6. Administration | Members, help requests, prices, payments, problems, switches |

```
 Website or later app ── bearer token ──►  Express server  ──►  Postgres
                                            │   ▲
            Google, Apple (OpenID Connect) ◄┘   └── signed messages from Polar
```

## 2. What it does

**Signing in.** Name, email and password, checked by an emailed six-digit code. Later by password, by code, or with Google or Apple. The buttons for Google and Apple appear only when the server has their keys. Registering needs a tick for the terms and for being 18 or over.

**The same answer for everyone.** Asking for a code or a reset looks the same whether or not the address has an account. Codes last ten minutes and allow five tries. Wrong passwords slow the next try down and then block it for a while.

**Conversations with the Guide** are saved to the account only after the member agrees, and the setting can be changed at any time. Up to 200 conversations of 80 messages each. Guests keep theirs on their own device and are told so.

**The library** holds saved verses, hadiths, tafsir references, duas, articles, lessons, answers and notes, in groups, with search. It is part of the same record that syncs between devices, so a phone app can use it as it is.

**Memberships.** What someone may use is decided in `server/src/membership.js` and nowhere else. It reads what the payment provider confirmed, a seat in a family plan, or a plan given by an administrator. Anything the browser says is ignored.

| Plan | Price | What it really adds today |
|---|---|---|
| Free | £0 | All worship and learning, 30 Guide questions a day, saved conversations, library, syncing |
| Plus | £4.99 a month | 60 Guide questions a day |
| Family | £9.99 a month | The same for the person who pays and up to five others, each with their own private account |

Plus has **one** real extra. The plans page says exactly that and promises nothing else. Consider adding a second useful extra before selling it.

**When something changes**

| Event | What happens |
|---|---|
| Payment confirmed | Access begins after the server has asked Polar itself, not when the page says "paid" |
| Upgrade | At once. Polar charges the difference |
| Downgrade | With the next period |
| Cancel | Two taps, no questions. Access stays until the paid period ends. It can be undone until then |
| Renewal confirmed late | Three days of patience |
| Card refused | Seven days to put it right, with a notice in the account |
| Full refund or dispute | The membership it paid for ends |
| Message arrives twice, late or forged | Counted once, older news never replaces newer news, forged messages are refused |
| Account deleted | The subscription is ended first. If Polar cannot be reached, the account stays, so nobody pays for an account that is gone |
| Family plan ends | Members keep their accounts and everything in them, and go back to the free plan |

## 3. What to set up

Do this in order. Enter every value in Render under **Environment**, never in a message, an issue or the code. Each part stays off until it is filled in, and the website says so.

### 3.1 Server, email and database (needed for accounts)

| Name | Where it comes from |
|---|---|
| Server | Render, from `render.yaml`. See [SETUP.md](SETUP.md), step 3 |
| `RESEND_API_KEY`, `MAIL_FROM` | Resend, with the domain verified. See [SETUP.md](SETUP.md), step 4 |
| `DATABASE_URL` | A Postgres database. See section 4 for which kind |
| `ACCOUNT_SECRET` | Made by Render. At least 32 characters |
| `DATA_KEY` | Made by Render. **Copy it to a password manager.** Without it nobody can read a backup |
| `ADMIN_EMAILS` | Your own address, or several separated by commas |

Then open `/api/status` on the server. `accounts` should be `true`.

### 3.2 Google

1. Open the [Google Cloud console](https://console.cloud.google.com/apis/credentials) and create a project for this website.
2. Fill in the consent screen: name, support address, and the links to `/privacy` and `/terms`. Only `openid`, `email` and `profile` are asked for. Those are [not sensitive permissions](https://support.google.com/cloud/answer/13463073), so the long review does not apply. To show your name and logo, Google asks for a shorter check of the brand.
3. Create an OAuth client of the type "Web application" with this redirect address:
   `https://ali-dir-so.onrender.com/api/auth/google/callback`
4. Set the app to "In production".
5. Enter `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

### 3.3 Apple

Needs a paid Apple Developer membership (about £77 a year).

1. Create an App ID with "Sign in with Apple", then a [Services ID linked to it](https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web/).
2. In the Services ID, enter the domain `ali-dir-so.onrender.com` and this return address:
   `https://ali-dir-so.onrender.com/api/auth/apple/callback`
3. Create a key for "Sign in with Apple" and download the `.p8` file. Apple lets you download it once.
4. Enter `APPLE_CLIENT_ID` (the Services ID), `APPLE_TEAM_ID`, `APPLE_KEY_ID` and `APPLE_PRIVATE_KEY`.
5. Register the sending address of your emails with Apple, or people who hide their address will not get them.

If the server moves to another address, set `PUBLIC_URL` and change the addresses at Google, Apple and Polar.

### 3.4 Payments

[BUSINESS.md](BUSINESS.md) explains why Polar is recommended and what to ask first. **Ask Polar in writing whether they accept this website before you build on it.**

**Try it in the sandbox**

1. Create an account at `sandbox.polar.sh`. It is separate from the real one.
2. Create two products, billed monthly: Plus at £4.99 and Family at £9.99, in pounds, with **tax included**. Otherwise people would pay more than the website says, and the server refuses the product.
3. Create an organisation access token that may: write checkouts, read products, read and write subscriptions, read orders, write customer sessions.
4. Create a webhook to `https://ali-dir-so.onrender.com/api/webhooks/payments`, format "Raw", with every event whose name begins with `subscription.`, `order.` or `refund.`.
5. In Polar's settings, let customers have one subscription at most, and turn off changing plans in Polar's own portal. Changes are made on this website.
6. Enter `POLAR_ACCESS_TOKEN` and `POLAR_WEBHOOK_SECRET`. Leave `POLAR_SERVER=sandbox` and set `PAYMENTS_OPEN=yes`. In the sandbox **only administrators can buy**.
7. In `/admin`, open **Payments and prices**, enter the number of each product and save. The server asks Polar and refuses a product with another price, currency or period.
8. Go through this list with Polar's test cards and write down the result of each line:

- [ ] first payment
- [ ] renewal
- [ ] refused card, then a good one
- [ ] upgrade
- [ ] downgrade
- [ ] cancel, and undo
- [ ] cancel, and access ends on the right day
- [ ] refund
- [ ] receipt opens
- [ ] deleting an account that has a membership

**Then for real**

1. Polar must have approved your account and your payout details.
2. Create the products, token and webhook again in the real account.
3. Set `POLAR_SERVER=production` with the new values, and enter the new product numbers in `/admin`.
4. Buy one membership yourself with a real card, and refund it.
5. Before that, decide a refund rule and put it in the terms. They only say to write to you.

Selling can be paused at any time in `/admin`, **Settings**. People who already pay are not affected.

**Another provider** can replace Polar with one file that offers the same functions as `server/src/billing/polar.js`.

**Phone apps later.** Apple and Google have their own rules for memberships sold inside an app, and usually want their own payment system there. The same `subscriptions` table can hold those with another `provider`. That part is not built.

### 3.5 What you can change without a developer

All of this is at `/admin`, reaches the website and the apps within a minute or so, and is written to the activity log.

| Part | What you can do |
|---|---|
| Features per plan | Move an extra between Free, Plus and Family, change the number of Guide questions and family seats. Prayer times, qibla, the Quran, adhkar, tasbih and the prayer record always stay free: the server refuses anything else |
| Free week | On or off, 1 to 60 days, for everyone or only people who never paid, and when the reminder is sent |
| Switches | Turn nine features off, or release them to 10%, 50% or all people |
| Notice | A message on every page, for example during maintenance |
| App versions | The latest and the oldest supported version, with the store address |
| Content | Write in English and Arabic, preview, publish now or later, restore an earlier version. Verses and hadiths go in by number, and the verified text is filled in |

**The free week of Plus.** A member starts it on the plans page after reading what happens. No card is asked for and nothing renews, so nothing can be charged. An email reminds them before the end. Afterwards the account is on the free plan with everything still in it. One per mailbox: a scrambled mark of the address stays for two years, also after the account is deleted.

## 4. Backups and recovery

**Choose a paid database before you invite people.** Render's free database is [deleted after 30 days and has no backups](https://docs.render.com/free). On paid ones, Render can go back to any moment in the last 3 days, or 7 on the Pro plan ([prices](https://render.com/pricing)). Render keeps nothing after a database is deleted. Neon is another choice: check how far back your plan can go.

**Also keep your own copy**, once a week and before any large change, on a computer or drive that is encrypted. Do not use GitHub Actions of this repository for it: the repository is public.

```bash
pg_dump --format=custom --no-owner --file=ads-islam.dump "$DATABASE_URL"
```

A copy holds email addresses, names and payment records. Conversations, progress and help requests are encrypted inside it, and only `DATA_KEY` opens them. So keep the key and the copy in **different** places, and delete each copy after three months at the latest: the privacy policy promises it.

**To go back**

1. Pause the server in Render, so that nothing new is written.
2. Create an empty database and fill it:

   ```bash
   pg_restore --no-owner --exit-on-error --dbname="$NEW_DATABASE_URL" ads-islam.dump
   ```

3. Check the copy. This prints numbers only and changes nothing:

   ```bash
   cd server && DATABASE_URL="$NEW_DATABASE_URL" DATA_KEY="your-data-key" npm run check-copy
   ```

4. If it says "complete and readable", change `DATABASE_URL` in Render and start the server.
5. In `/admin`, open the members who paid since the copy was made and choose **Ask the payment provider again**. Polar knows every payment, so nothing paid for is lost.
6. Accounts deleted after the copy was made are back. Delete them again.

This was rehearsed on 31 December 2026 with PostgreSQL 16: copy, restore, check with the right key, check with a wrong key (noticed), and reading a member's progress from the restored database. Rehearse it with the real database twice a year.

**If `DATA_KEY` may have leaked:** put a new one first and keep the old one after a comma. New texts use the new key, and old ones stay readable. **If it is lost,** conversations and progress on the server cannot be recovered. Accounts, memberships and what is on each person's device are not affected.

## 5. Watching over it

- **Is it running?** `/api/health` for the server. Render checks it and starts the server again if it stops.
- **What went wrong?** `/admin`, **Problems**: refused sign-ins, server errors, emails not sent, payment messages that failed. Kept for 60 days, without passwords, questions or answers.
- **Who did what?** `/admin`, **Activity log**: every change, and every time someone opened a member or the help requests. Kept for a year.
- **Logs in Render** hold one line per event and never a question, an answer or an address.

There is no message to your phone when something breaks. A free uptime service that opens `/api/health` every few minutes would add that.

## 6. Who can see what

| | Member | Support | Editor | Membership | Admin |
|---|---|---|---|---|---|
| Own data | all of it | | | | |
| Members' names, emails, plan, devices | no | yes | no | yes | yes |
| Help requests | own | yes | no | no | yes |
| Payments and prices, giving a plan, features per plan, the free week | own | no | no | yes | yes |
| Lessons, articles, announcements | read | read | write and publish | read | write and publish |
| Settings, switches, roles, problems, activity log | no | no | no | no | yes |
| Someone else's conversations, progress, library | **no** | **no** | **no** | **no** | **no** |

Nobody can change their own role or give themselves a plan.

No page and no route returns another person's conversations or progress, for any role. They are encrypted in the database. Whoever holds both the database and `DATA_KEY` could open them, which is why few people should have access to Render.

The person who pays for a family plan sees who has a seat, and nothing else about them.

## 7. For developers

| Path | Use |
|---|---|
| `server/migrations/` | Numbered SQL files. Each runs once, in order, all or nothing. Never change one that has run: add a new one |
| `server/src/routes/account.js` | Every route for members |
| `server/src/admin.js` | Every route for administrators, with the table of roles |
| `server/src/membership.js`, `plans.js` | Who has which plan, and what each may do |
| `server/src/oidc.js` | Google and Apple |
| `server/src/billing/` | Prices, payments, messages from Polar |
| `server/src/trial.js` | The free week |
| `server/src/rules.js` | Features per plan, switches, notices, app versions |
| `server/src/content.js` | Lessons, articles and announcements with their versions |
| `server/src/live.js` | Tells a person's other devices that something changed |
| `server/src/seal.js` | Encryption of personal texts |
| `server/scripts/check-copy.mjs` | Check of a restored copy |
| `assets/js/account.js`, `sign-in.js`, `library.js`, `plans.js`, `identity.js`, `sync.js` | The pages |

The apps use the same routes. Every address is described in [API.md](API.md).

To run the server tests on a real Postgres instead of the built-in one:

```bash
cd server && TEST_DATABASE_URL="postgres://localhost/postgres" npm test
```
