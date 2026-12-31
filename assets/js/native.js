// The way to what only the phone apps can do: secure storage, alerts, the share sheet, the browser for signing in.
// On the website `app` is null, and nothing in this file does anything. The apps show these same pages; see app/README.md.
const C = globalThis.Capacitor;
/** 'android', 'ios', or null on the website. */
export const app = C?.isNativePlatform?.() && ['android', 'ios'].includes(C.getPlatform()) ? C.getPlatform() : null;
export const call = (plugin, method, options = {}) => (app ? C.nativePromise(plugin, method, options) : Promise.reject(new Error('Only in the app')));
export const heard = (plugin, eventName, f) => { if (app) C.nativeCallback(plugin, 'addListener', { eventName }, f); };

// ---- The key of the signed-in session. In the app it lies in the Android Keystore or the iPhone Keychain, not in the page's storage.
const KEY = { prefixedKey: 'ads_session', sync: false }; let secret = null; let sure = false;
const within = (ms, p) => Promise.race([p, new Promise((_, no) => { setTimeout(() => no(new Error('late')), ms); })]);
/** Called once, before the scripts of a page start. See app-start.js. */
export async function begin() { if (app) secret = await within(4000, call('SecureStorage', 'internalGetItem', KEY)).then((r) => { sure = true; return r?.data || null; }, () => null); }
export const held = () => secret;
/** The storage answered that there is no key, and was not only slow. */
export const none = () => sure && !secret;
export function hold(token) { if (token === secret) return; secret = token; (token ? call('SecureStorage', 'internalSetItem', { ...KEY, data: token, access: 1 }) : call('SecureStorage', 'internalRemoveItem', KEY)).catch(() => { /* signed in until the app is closed */ }); }

/** A file goes through the phone's share sheet, where it can be saved, sent or opened in another app. */
export async function shareFile(text, name) {
  const { uri } = await call('Filesystem', 'writeFile', { path: name, data: text, directory: 'CACHE', encoding: 'utf8', recursive: true });
  await call('Share', 'share', { files: [uri] }).catch(closed);
}
export const shareText = (text) => call('Share', 'share', { text }).catch(closed);
const closed = (e) => { if (!/cancel/i.test(e?.message ?? '')) throw e; }; // the person closed the sheet

/** Where the phone is, to about a hundred metres. The app asks for the approximate place only. */
export const whereabouts = () => call('Geolocation', 'getCurrentPosition', { enableHighAccuracy: false, timeout: 12_000, maximumAge: 600_000 });

/** Android stops the sound of a page in the background unless it is announced as playing. An iPhone reads this from the page itself. */
export const player = {
  now(state, about) { if (app !== 'android') return; if (about) call('MediaSession', 'setMetadata', about).catch(() => {}); call('MediaSession', 'setPlaybackState', { playbackState: state }).catch(() => {}); },
  keys(list) { if (app === 'android') for (const [action, f] of Object.entries(list)) C.nativeCallback('MediaSession', 'setActionHandler', { action, enabled: true }, () => f()); },
};
