# A.D.S Islam

The website at [ali.dir.so](https://ali.dir.so) and the server behind A.D.S Guide.
Founded by Ali Mohamed.

| Folder | What it holds |
|---|---|
| `src/` | Page templates and all written content. `src/ar/` holds the Arabic texts |
| `data/` | Quran and hadith source files, unchanged, with their licences and checksums |
| `assets/` | Styles, scripts, fonts, images and generated data |
| `server/` | The one server behind the website and the apps: Guide, accounts, plans, content, administration |
| `app/` | The Android and iPhone app, which carries the same pages |
| `tests/` | Website, browser and accessibility checks. Server checks are in `server/test/` |
| `docs/` | Reports and setup guides |

The `.html` files in the main folder, `ar/` and `surahs/` are **generated**. A page text that has no Arabic stops the build and is listed by name. Edit `src/`, then build. Changes made directly to those files are lost at the next build.

## Work on it

You need Node.js 22 or later.

```bash
npm install && npm --prefix server install
```

```bash
npm run build
```

Website and server together, at http://localhost:3000 (copy `server/.env.example` to `server/.env` first if you want the Guide to answer):

```bash
npm --prefix server run dev
```

Checks:

```bash
npm test
```

```bash
npm run test:browser
```

The browser checks also need Playwright with Chromium: `npm install --no-save playwright && npx playwright install chromium`. With `webkit` instead, and `ENGINE=webkit npm run test:browser`, they run in the engine of Safari and the iPhone. GitHub runs them in both.

## Publish

GitHub Pages serves the `main` branch, so merging to `main` publishes the website. The server runs separately on Render. See [docs/SETUP.md](docs/SETUP.md).

## Documents

- [ROADMAP.md](docs/ROADMAP.md): what is ready, what is missing, and what comes next
- [FEATURES.md](docs/FEATURES.md): what works on the website, on Android and on iPhone
- [ARCHITECTURE.md](docs/ARCHITECTURE.md): how it is built, the data, and the phone apps
- [app/README.md](app/README.md): building, testing and releasing the apps
- [ENVIRONMENTS.md](docs/ENVIRONMENTS.md): test server, releases and going back
- [API.md](docs/API.md): every address of the server
- [REPORT.md](docs/REPORT.md): audit, what changed, new features, test results, known limits
- [GUIDE.md](docs/GUIDE.md): how A.D.S Guide works and how references are checked
- [SETUP.md](docs/SETUP.md): Gemini, email and server, step by step
- [ACCOUNTS.md](docs/ACCOUNTS.md): accounts, Google and Apple, saved conversations, memberships, payments, backups and recovery
- [SOURCES.md](docs/SOURCES.md): Quran, hadith and other sources, with licences
- [SECURITY.md](docs/SECURITY.md): security, privacy and the leaked key
- [BUSINESS.md](docs/BUSINESS.md): running costs, memberships, payment providers and apps
