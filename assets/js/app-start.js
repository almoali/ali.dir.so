// Only in the Android and iPhone app, where every page names this script instead of its own. The key of the session is
// read from the phone's secure storage first, and then the scripts of the page start in their order.
// No script that others share may wait at its top level: Safari and the iPhone would start those others too early.
import { begin } from './native.js';

const names = document.querySelector('script[data-run]').dataset.run.split(' '); await begin(); const all = [];
for (const n of names) { const one = import(`./${n}.js`).catch((e) => { console.error(n, e); }); all.push(one); if (n === 'site') await one; }
await Promise.all(all); document.documentElement.dataset.started = Math.round(performance.now()); // milliseconds since the page was asked for
