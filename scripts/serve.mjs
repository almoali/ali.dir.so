// Serves the built website the way GitHub Pages does: extensionless URLs and 404.html.
//   node scripts/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('..', import.meta.url)));
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
const PRIVATE = /^\/(src|server|scripts|tests|docs|data|brand|node_modules|package|render\.yaml|\.)/;

export function serve(port = 0) {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const tries = path.endsWith('/') ? [`${path}index.html`] : extname(path) ? [path] : [`${path}.html`];
    if (!PRIVATE.test(path) && req.method === 'GET') for (const t of tries) { try { const body = await readFile(join(ROOT, t)); res.writeHead(200, { 'content-type': TYPES[extname(t)] ?? 'application/octet-stream' }); res.end(body); return; } catch { /* next */ } }
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }); res.end(await readFile(join(ROOT, '404.html')));
  });
  return new Promise((ok) => { server.listen(port, '127.0.0.1', () => ok({ server, url: `http://127.0.0.1:${server.address().port}` })); });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) serve(Number(process.argv[2]) || 8080).then(({ url }) => console.log(`Website: ${url}`));
