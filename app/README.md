# The Android and iPhone app

One app for both systems. It carries the finished pages of the website and adds what only a phone can do. Accounts, plans, content and settings come from the same server as the website, so there is nothing to keep in step by hand.

| Only in the app | How |
|---|---|
| Prayer alerts while the app is closed and without a connection | The phone's own alerts, set for up to 30 days (`assets/js/alerts.js`, `alert-plan.js`) |
| A sound and an early reminder for each prayer, daily reminders | Android channels, iPhone sounds |
| The key of the session in the Android Keystore or iPhone Keychain | `assets/js/native.js`, `sync.js` |
| Compass, approximate location, microphone | With the phone's own questions for permission |
| Recitation in the background, with controls outside the app | Android media session, iPhone background audio |
| Sharing and saving files through the phone's own sheet | |
| A notice when a newer version exists | Set at `/admin`. It never blocks the app |

On the website these parts are hidden (`app-only`), and parts that make no sense in an app are hidden there (`web-only`). The administration and the page with prices are not in the app at all.

## Build it

You need Node.js 24, and Android Studio or, on a Mac, Xcode 26.

```bash
npm install && npm run build && npm --prefix app install && npm --prefix app run sync
```

The pages are copied by `pack.mjs`. Only the start of their scripts is changed (`page.mjs`): the app first reads the key of the session from the phone, then starts the scripts of the page (`assets/js/app-start.js`).

Then open `app/android` in Android Studio, or `app/ios/App/App.xcodeproj` in Xcode, and press Run.

Every change on a work branch is also built and tested by GitHub (`.github/workflows/apps.yml`). The run keeps `ads-islam.apk` for 14 days. It can be installed on an Android phone to try the app. It is signed with a test key, so it cannot go to Google Play.

## Tests

| What | Where |
|---|---|
| Which alerts are set, for places, seasons, limits and choices | `tests/site/alerts.test.mjs` |
| The pages with a stand-in for the phone, in the engines of Chrome and of Safari | `tests/browser/app.test.mjs` |
| No shared script waits at its top level, which stops pages in Safari and on the iPhone | `tests/site/scripts.test.mjs` |
| The addresses of pages on Android | `PagePathTest.java` |
| **The real app on emulators with Android 16 and 15**, with the real server | `app/test/android.mjs` |
| **The real app in an iPhone simulator**, with the real server | `app/test/ios.mjs` |

An emulator is not a phone. Before the first release, go through this on at least one real Android phone and one real iPhone:

- [ ] an alert with the screen locked, overnight, in battery saving, in silent mode and with Focus or Do Not Disturb;
- [ ] alerts after restarting the phone, after flying to another time zone, and after a week without opening the app;
- [ ] the question for permission to send alerts, answered with yes and with no;
- [ ] the compass outdoors, compared with a map;
- [ ] a recitation with the screen locked, with headphones, and interrupted by a call;
- [ ] signing in with Google and with Apple, there and back;
- [ ] TalkBack and VoiceOver, large text, and Arabic.

Samsung, Xiaomi, Huawei and others stop apps more strictly than Google does. Test on one of them too.

## What the systems allow

- **iPhone keeps 64 waiting alerts at most.** With five prayers a day that is about twelve days, or six with early reminders. Opening the app sets the next ones, and the last alert says so.
- **Android may give alerts a few minutes late** until the person allows exact alarms. The app explains this and opens the right settings page.
- **Silent mode, Focus and battery saving win.** The app says so where alerts are switched on.
- **There is no adhan recording.** The project has no licence for one. An alert plays two soft notes made for this project (`resources.mjs`). An iPhone alert could play 30 seconds at most.
- **Other apps are not blocked.** The focus page is a page, and points to the phone's own Focus settings.
- **Nothing is sold in the app.** Apple and Google ask for their own payment systems. What was bought on the website works in the app. The app does not say where to buy.

## Release

1. Accounts: Google Play Console and the Apple Developer Program, both in your name or that of a company.
2. Decide on the app's id. It is `so.dir.ali.app` and **cannot be changed after the first upload**.
3. Android: make an upload key, keep it and its password outside this repository, and sign `ads-islam-unsigned.aab` with it. Leave the final key to Play App Signing.
4. iPhone: choose your team in Xcode, then Product > Archive.
5. For each release raise `versionCode` and `versionName` in `android/app/build.gradle`, and `CURRENT_PROJECT_VERSION` and `MARKETING_VERSION` in the Xcode project.
6. In the texts of the privacy page, make the part "In this app" visible on the website too. The stores ask for a public address.
7. Fill in the stores' questions about data: email and name for the account, content the person writes, no tracking, no advertising. `PrivacyInfo.xcprivacy` says the same to Apple.
8. After the release, enter the version and the store address at `/admin`, under settings. People with an older version then see a notice.

An older version keeps working with a newer server: new answers of the server may add fields but not remove any. Raise the oldest supported version only when an old one could lose or damage data.
