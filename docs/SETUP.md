# Setup

The website works without any of this. Each part below switches on one feature. Until it is set up, the website says so plainly and offers something that does work.

| Feature | Needs | Until then |
|---|---|---|
| A.D.S Guide | Gemini key | Shows matching sources from the library, without an AI answer |
| Private questions | Resend key and `MAIL_FROM` | Says it was not sent and offers a ready-made email |
| Contact form | Resend key and `MAIL_FROM` | Uses the existing Web3Forms service |
| Accounts, library in the cloud, saved conversations | Database, two secrets and email | Progress stays on the visitor's device |
| Google and Apple buttons | Keys from Google and Apple | The buttons do not appear |
| Paid plans | Approval and keys from Polar | The plans page says that plans cannot be bought yet |

## 1. Revoke the old Gemini key first

The old key was public on GitHub. Open [Google AI Studio, API keys](https://aistudio.google.com/apikey), delete that key, then check the project's usage for anything you do not recognise. See [SECURITY.md](SECURITY.md).

## 2. Create a new Gemini key

1. In [AI Studio](https://aistudio.google.com/apikey), create a new key in a project used only for this website.
2. Turn on billing for the project. Google's [terms](https://ai.google.dev/gemini-api/terms) require the paid service if you offer the Guide to people in the UK, the European Economic Area or Switzerland. On the unpaid service Google may also use what people type to improve its products, which is wrong for religious questions.
   You can tell which service a key uses from its limits. A free key answers only about 7 questions a minute for all visitors together (15 requests a minute, and each question needs two), and then shows sources without a written answer.
3. Set a budget alert in Google Cloud Billing. An alert only warns you. The hard limit is `GUIDE_DAILY_TOTAL` below.

Google's terms also say the API may only be used by people aged 18 or over, and not in services likely to be used by under-18s. The Guide asks each visitor to confirm this.

## 3. Start the server on Render

The website expects the server at `https://ali-dir-so.onrender.com`. No server was running there on 30 December 2026, so you need to create one. If yours gets another address, change `API` in `src/layout.mjs`, run `npm run build` and publish.

- **New service:** in Render choose New, then Blueprint, and select this repository. `render.yaml` fills in everything except the secrets.
- **If you already have a service under another name:** set the build command to `cd server && npm ci --omit=dev`, the start command to `cd server && npm start`, and the health check path to `/api/health`.

Under Environment, add:

| Name | Value |
|---|---|
| `GEMINI_API_KEY` | Your new key |
| `RESEND_API_KEY` | From step 4 |
| `MAIL_FROM` | `A.D.S Islam <website@ali.dir.so>`, once step 4 is done |
| `MAIL_TO` | `admin@ali.dir.so` |

Optional settings:

| Name | Default | Meaning |
|---|---|---|
| `GUIDE_DAILY_TOTAL` | 500 (`render.yaml` sets 150) | Most questions answered per day for everyone. This caps your bill. |
| `GUIDE_DAILY_PER_VISITOR` | 30 | Per visitor, per day |
| `GUIDE_PER_MINUTE` | 6 | Per visitor, per minute |
| `GEMINI_ANSWER_MODEL` | `gemini-3.5-flash-lite` | Writes the answer. To try a stronger model, set `gemini-3.8-flash` and run step 6 again |
| `GEMINI_PLANNER_MODEL` | `gemini-3.5-flash-lite` | Works out what is being asked |
| `GEMINI_FALLBACK_MODEL` | `gemini-3.1-flash-lite` | Used at once when either model above is overloaded, at its limit or retired |
| `ADMIN_EMAILS` | none | Who may open `/admin`. Needs accounts (step 5) |
| `GEMINI_PRICE_IN`, `GEMINI_PRICE_OUT` | 0.30 and 2.50 | Google's prices in dollars per million tokens. The admin page shows the estimate in pounds |
| `USD_TO_GBP` | 0.78 | What one dollar is in pounds, for the same estimate |

Never put a key in the code, in a GitHub issue or in a chat. `server/.env` is ignored by Git and is only for your own computer.

The free Render plan sleeps after 15 minutes without visitors, and the first question then takes up to a minute. The website tells people when this happens. The Starter plan stays awake.

## 4. Email

1. Create a [Resend](https://resend.com) account and add the domain `ali.dir.so`.
2. Resend shows a few DNS records. Add them where the domain's DNS is managed. Your current mail provider keeps working: these records are only for sending. If an SPF record already exists for the same name, merge them instead of adding a second one.
3. When Resend shows the domain as verified, create an API key with sending access only.
4. Add `RESEND_API_KEY` and `MAIL_FROM` in Render.
5. Send yourself a test from `/contact#private` and check that it arrives, including in the spam folder.

## 5. Accounts (optional)

Needed for progress on more than one device, saved conversations, memberships and the administration page. **[ACCOUNTS.md](ACCOUNTS.md) has the full guide**, with Google, Apple, payments, backups and recovery. In short:

1. Create a Postgres database and copy its connection address. For a first try a free one is enough. Before you invite people, choose one with backups: see [ACCOUNTS.md](ACCOUNTS.md), section 4.
2. Add `DATABASE_URL` in Render.
3. `ACCOUNT_SECRET` and `DATA_KEY` are created for you by `render.yaml`. **Copy `DATA_KEY` to a password manager**, because a backup cannot be read without it. For an existing service, make each one with:

   ```bash
   openssl rand -hex 32
   ```

Tables are created on the first start. Email (step 4) must be working, because codes are emailed to open an account, to reset a password, and to open the administration page.

4. Add `ADMIN_EMAILS` with your own address (several are separated by commas). Then open `/register`, create an account with that address, and choose **Administration** in your account. For these pages an emailed code is always needed, and it counts for 12 hours.

What each role may do:

| Role | Overview | Members, help requests | Content | Usage, settings, payments, problems, roles, activity log |
|---|---|---|---|---|
| Support | yes | look and answer | no | no |
| Editor | yes | no | yes | no |
| Admin | yes | yes | yes | yes |

Nobody can see a member's prayers, fasts, library or conversations there. The server has no route that returns them.

## 6. Check that it works

`https://your-server-address/api/status` lists each feature as `true` or `false`.

Then run the Guide's question set with the real key. It asks 36 questions in English and Arabic, including attempts to make it invent hadith, and writes the answers to `evaluation/latest.md`:

```bash
GEMINI_API_KEY=your-key node scripts/evaluate-guide.mjs
```

On a free key add `--per-minute=6`, or most questions will hit Google's limit.

The automatic checks catch broken behaviour. Please ask a knowledgeable person to read the answers before you announce the Guide.
