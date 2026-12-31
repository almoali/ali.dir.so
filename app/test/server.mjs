// The real server of A.D.S Islam with a database of its own, for the app tests, and the line to the iPhone app.
// Only emails are kept back instead of being sent, so that the test can read the code in them.
import http from 'node:http';
import { world } from '../../server/test/world.mjs';

export async function backend(port = 8787) {
  const w = await world(); const inner = new URL(w.server.url); const jobs = []; const waiting = []; const answers = new Map(); let n = 0; let seen = 0; let cut = false;
  const cors = (req) => ({ 'access-control-allow-origin': req.headers.origin ?? '*', 'access-control-allow-headers': 'content-type', 'cache-control': 'no-store' });
  const give = () => { while (jobs.length && waiting.length) { const res = waiting.shift(); if (!res.writableEnded && !res.destroyed) res.end(JSON.stringify(jobs.shift())); } };
  const front = http.createServer((req, res) => {
    if (req.url.startsWith('/_t/')) {
      if (req.method === 'OPTIONS') { res.writeHead(204, cors(req)); res.end(); return; } seen = Date.now(); res.writeHead(200, { ...cors(req), 'content-type': 'application/json' });
      if (req.url === '/_t/next') { waiting.push(res); setTimeout(() => { if (!res.writableEnded) res.end('null'); }, 8000); give(); return; }
      let s = ''; req.on('data', (c) => { s += c; }); req.on('end', () => { const a = JSON.parse(s); answers.get(a.id)?.(a); answers.delete(a.id); res.end('{}'); }); return;
    }
    if (cut) { req.socket.destroy(); return; }
    const to = http.request({ host: inner.hostname, port: inner.port, path: req.url, method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); }); to.on('error', () => res.destroy()); res.on('close', () => to.destroy()); req.pipe(to);
  });
  await new Promise((ok) => { front.listen(port, '127.0.0.1', ok); });
  return { ...w, lastSeen: () => seen,
    /** Without the server: every request of the app fails, as without a connection. Only the line for the test stays. */
    cut(on) { cut = on; },
    /** Asks the page that is open in the iPhone app for one step. */
    ask(name, args = [], ms = 70_000) { const id = ++n; return new Promise((ok, no) => { const t = setTimeout(() => { answers.delete(id); no(new Error(`${name}: no answer from the app`)); }, ms); answers.set(id, (a) => { clearTimeout(t); if (a.error) no(new Error(`${name}: ${a.error}`)); else ok(a.value); }); jobs.push({ id, name, args }); give(); }); },
    async end() { front.closeAllConnections(); front.close(); await w.stop(); } };
}
/** Runs checks one after another, says each result, and does not stop at the first that fails. */
export function report() {
  const list = []; return { list, async check(name, f) { const t = Date.now(); try { const more = await f(); list.push([name, true]); console.log(`ok   ${name}${more ? `: ${typeof more === 'string' ? more : JSON.stringify(more)}` : ''} (${((Date.now() - t) / 1000).toFixed(1)} s)`); } catch (e) { list.push([name, false]); console.log(`FAIL ${name}: ${e.message}`); } }, done() { const bad = list.filter(([, ok]) => !ok); console.log(`${list.length - bad.length} of ${list.length} checks passed`); process.exitCode = bad.length ? 1 : 0; } };
}
