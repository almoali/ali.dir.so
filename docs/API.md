# The server's interface

One server answers the website and both apps. All addresses begin with `/api`. Bodies and answers are JSON. The code is in `server/src/app.js`, `routes/`, and `admin.js`.

**Signing in.** `Authorization: Bearer <token>`. The server decides everything from the account behind the token: who it is, the plan, the role. It never believes a plan or a role that is sent to it.

**Errors.** `{ "error": { "code": "signed_out", "message": "Please sign in again." } }` with a fitting status: 400 wrong input, 401 not signed in, 403 not allowed or not in the plan, 404 not there, 409 changed meanwhile, 429 too often, 503 switched off. The message can be shown to people. It is in English, and the pages hold its Arabic.

**Who may call it.** Browsers may use it from ali.dir.so and from the pages inside the two apps. Every address has a limit per person or per network address.

**Changes.** Answers may gain fields. They do not lose any, because older apps stay in use.

## For everyone

| Address | What it does |
|---|---|
| `GET /health` | Whether the server runs, and which commit |
| `GET /status` | Which parts are switched on, and which ways to sign in exist |
| `GET /config?platform=android` | Features for this person, notices, app versions |
| `GET /content?lang=ar`, `GET /content/:kind/:slug` | Published lessons, articles and announcements |
| `GET /plans` | Plans and prices |
| `POST /guide` | A question to A.D.S Guide. The answer arrives in lines while it is written |
| `POST /questions`, `POST /contact` | A private question, a message. Sent by email, not stored |

## Accounts

| Address | What it does |
|---|---|
| `POST /account/code`, `POST /account/session` | Ask for a code by email; register or sign in with the code, a password or a link |
| `DELETE /account/session`, `/account/others`, `/account/devices/:id` | Sign out here, everywhere else, or on one device |
| `GET /auth/google/start`, `/auth/apple/start` and their callbacks | Sign in at Google or Apple. `apps` in the request names the app as the place to return to |
| `POST /auth/collect`, `/auth/finish` | Exchange the result of that for a session, once, with a secret that never left the device |
| `POST`, `DELETE /account/identities/:provider` | Connect or disconnect Google or Apple |
| `GET`, `PUT`, `DELETE /account` | Read or change the profile and privacy choices; delete everything |
| `POST`, `PUT /account/email` | Change the address, with a code sent to the new one |
| `GET`, `PUT /account/progress` | The synced record. `PUT` names the revision it is based on and gets 409 if another device was faster |
| `GET /account/live` | A line that stays open and says that something changed on another device. The first line names the copy the account holds, so a device that missed something reads it again |
| `GET /account/export` | Everything stored about the person |
| `/account/conversations` | Saved Guide conversations: list, search, open, rename, archive, delete |
| `POST /account/support` | A help request |

## Memberships

| Address | What it does |
|---|---|
| `GET /account/membership` | Plan, trial, renewal, payments, seats |
| `POST`, `PUT`, `DELETE /account/trial` | Begin the free week, change its reminder, end it |
| `POST /account/membership/checkout`, `PUT /account/membership`, `POST …/card` | Buy, change or end a plan, change the card, all at Polar |
| `GET /account/payments/:id/receipt` | A receipt |
| `/account/family` | Invite, accept, leave, remove |
| `GET /account/insights`, `/account/similar-verses` | Extras of a paid plan. Refused by the server without one |
| `POST /webhooks/payments` | Messages from Polar. Checked for signature, age and repetition. The server then asks Polar itself before anything is given |

## Administration

Under `/admin`, for accounts with a role, and only after signing in with an emailed code in the last 12 hours. Each address asks for one permission, and `docs/ACCOUNTS.md` part 6 says which role has which. Changes are written to a log.

| Address | Permission |
|---|---|
| `/overview` | overview |
| `/members`, `/members/:id` | members |
| `/members/:id/role` | roles |
| `/members/:id/plan`, `/rules` | plans |
| `/members/:id/refresh`, `/billing`, `/billing/price` | billing |
| `/cms`, `/content` | content |
| `/usage` | usage |
| `/settings`, `/switches` | settings |
| `/problems`, `/help`, `/audit` | problems, help, audit |

No address opens a member's progress, location or conversations.
