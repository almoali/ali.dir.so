# What works where

This lists what is really there, not what is planned. **Tested** means that an automatic test of the real thing passed. For the apps that is an emulator with Android 16 and 15 and a simulator with iOS 26.4, not a phone in a hand. No app is in a store yet.

| Feature | Website | Android app | iPhone app |
|---|---|---|---|
| Pages in English and Arabic | Tested in the engines of Chrome and of Safari | Same pages, tested | Same pages, tested |
| Signing in with email | Tested | Tested | Tested |
| Signing in with Google and Apple | Built, needs keys | Built, needs keys | Built, needs keys |
| Key of the session | Browser storage | Android Keystore, tested | iPhone Keychain, tested |
| One account and one progress on all devices | Tested | Tested in both directions | Tested in both directions |
| Free, Plus, Family decided by the server | Tested | Tested | Tested |
| Buying a plan | Built, tested with a stand-in for Polar | Not offered | Not offered |
| Prayer times | Tested | Same calculation, tested | Same calculation, tested |
| Prayer alerts while closed | Not possible. Calendar file instead | Tested | Tested |
| A sound, or an early reminder, for each prayer | Calendar file | Tested | Sound and early reminder. No choice of vibration only |
| Daily reminders: Quran, adhkar, own text | Calendar file | Tested | Same code |
| Full adhan | No licence for a recording | No licence | No licence, and 30 seconds at most |
| Qibla direction | Tested | Tested | Tested |
| Turning compass | In browsers that allow it | Sensor reading tested | Not testable in a simulator |
| Nearest city from the location | Tested | Tested | Tested |
| Quran, hadith, duas, tools without a connection | After the first visit | Always, tested | Always, tested |
| Recitation | Tested | Tested, also in the background | Tested, also in the background |
| Controls outside the app while listening | Browser decides | Tested | Given by iPhone, not tested |
| Recording myself | Tested | Same code, not tested | Same code, not tested |
| A.D.S Guide | Built, needs the server | Same pages | Same pages |
| Texts from the content system, also without a connection once read | Tested | Tested | Tested |
| Notice about a newer version | Not needed | Tested | Tested |
| Administration | Tested, English only | Not in the app | Not in the app |
| Widgets, watch, CarPlay, Android Auto | Not built | Not built | Not built |
| Blocking other apps | Not possible | Not built | Not built |

## Free and paid

The server holds this list (`server/src/plans.js`), and an administrator can move the extras.

| | Free | Plus | Family |
|---|---|---|---|
| Prayer times, alerts, qibla, calendar | Yes | Yes | Yes |
| Quran, hadith, duas, tasbih, names, search | Yes | Yes | Yes |
| Prayer and fasting record, plans, memorisation, Ramadan, lessons | Yes | Yes | Yes |
| Account, syncing, library, saved conversations | Yes | Yes | Yes |
| Guide questions a day | 30 | 60 | 60 each |
| Similar verses | the first pairs | all pairs | all pairs |
| Progress report | no | Yes | Yes |
| Seats for others | no | no | 5 |
| Price a month | £0 | £4.99 | £9.99 |

Nothing is sold yet.
