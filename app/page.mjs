// What differs between a page of the website and the same page in the app: only the way its scripts start.
// The app first reads the key of the session from the phone's secure storage. See assets/js/app-start.js.
const SCRIPT = /<script type="module" src="\/assets\/js\/([\w-]+)\.js"><\/script>\n?/g;
export function forApp(html) {
  const names = [...html.matchAll(SCRIPT)].map((m) => m[1]); if (!names.length || names[0] === 'app-start') return html; let first = true;
  return html.replace(SCRIPT, () => { if (!first) return ''; first = false; return `${names.map((n) => `<link rel="modulepreload" href="/assets/js/${n}.js">`).join('\n')}\n<script type="module" src="/assets/js/app-start.js" data-run="${names.join(' ')}"></script>\n`; });
}
