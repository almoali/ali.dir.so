# Environments and releases

| | Your computer | Test server | Live |
|---|---|---|---|
| Website | `npm --prefix server run dev`, at http://localhost:3000 | served by the test server | GitHub Pages, at ali.dir.so |
| Server | the same command | Render, from `render.staging.yaml` | Render, from `render.yaml` |
| Code | your folder | branch `staging` | branch `main` |
| Database | none, or a local PostgreSQL | its own, with invented people only | its own, with backups |
| Keys | `server/.env`, never committed | its own set | its own set |
| Payments | off | Polar's test mode, always | off until you switch them on |
| Exists today | yes | **no, needs your Render account** | website yes, server **no** |

Never copy live data to the test server. Never use a live key there.

## What can be released, and how

| Part | How it goes out | How to go back |
|---|---|---|
| Website | Merge to `main`. GitHub Pages publishes within minutes | Revert the commit and merge that |
| Server | Merge to `main`. Render builds it and switches over only when `/api/health` answers | Render: Deploys, choose the earlier one, Rollback |
| Database | Numbered changes run by themselves when the server starts. They only add, so an earlier server still works | A backup, see [ACCOUNTS.md](ACCOUNTS.md) part 4 |
| Texts and announcements | At `/admin`, at once or at a chosen time | Restore an earlier version there |
| Switches, limits, gradual release | At `/admin`, within a minute or so | Change it back. The log says who changed what |
| Android app | Google Play, in steps such as 10%, 50%, 100% | Stop the rollout and send a new version |
| iPhone app | App Store, after Apple's review | A new version. Apple cannot go back either |

**Order.** Database and server first, then the website, then the apps. An app stays on phones for months, so an answer of the server may gain fields but not lose any.

## Before each release

1. The checks on the work branch are green: `Tests` and, if pages or the app changed, `Apps`.
2. Merge the branch into `staging` and look at the change on the test server, in both languages, on a phone.
3. Merge into `main`.
4. Open `https://<server>/api/health`. The `version` there is the commit that is running.
5. Look at `/admin`, under problems, after ten minutes and the next day.

## Which version is where

- Website: the repository on GitHub, under Deployments.
- Server: `/api/health`, and the list of deploys on Render.
- Apps: the version in the store. The app sends its system, not its version. It compares its version with the one entered at `/admin` on the phone.

## Set up the test server

1. In Render choose New, then Blueprint, then this repository, and enter `render.staging.yaml` as the path.
2. Fill in what it asks for. Everything may stay empty except `ADMIN_EMAILS`, and email if you want to test signing in.
3. Create the branch `staging` from `main` first, or the service has nothing to build.

Render deletes free databases after some weeks ([its terms](https://docs.render.com/free)). For a test server that does no harm.

## Watching over it

- `/api/health` says whether the server answers. A free service such as UptimeRobot can ask it every five minutes and write to you.
- Server errors and failed sign-ins are listed at `/admin` for 60 days, without anyone's questions or messages.
- GitHub writes to you when a check fails on your branch.

## Settings and outside services

Every setting is explained in [`server/.env.example`](../server/.env.example). The services behind them: Render (server, database), Resend (email), Google (Guide, signing in), Apple (signing in, App Store), Polar (payments), GitHub (code, website, checks). If one of them is missing, only its part is switched off, and the page says so.
