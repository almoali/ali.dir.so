// Safari and the iPhone start a script too early when a script that it shares with another one waits at its top level. Pages then stop
// halfway, and only there. So a script may wait at its top level only when no other script imports it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const dir = new URL('../../assets/js/', import.meta.url); const files = Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => [f, readFileSync(new URL(f, dir), 'utf8')]));
const bare = (s) => s.replace(/^import\s+(?:[^'"]*?\sfrom\s+)?['"][^'"]+['"];?/gm, '').replace(/^export\s+\{[^}]*\}(\s+from\s+['"][^'"]+['"])?;?/gm, '').replace(/^export\s+default\s+/gm, 'const default_ = ').replace(/^export\s+(?=(const|let|class|function|async)\b)/gm, '').replace(/;\s*export\s+(?=(const|let|class|function|async)\b)/g, '; ').replace(/import\.meta/g, '({})');
/** Whether a script waits before it is ready. As the body of an ordinary function that is an error, and in an async one it is not. */
export function waits(source) { const s = `"use strict";${bare(source)}`; const AsyncFunction = (async () => {}).constructor; AsyncFunction(s); try { Function(s); return false; } catch { return true; } }

test('no script that others share waits at its top level', () => {
  assert.equal(waits('import { a } from "./a.js";\nconst x = await a();'), true); assert.equal(waits('export const f = async () => { await 1; };'), false);
  const waiting = Object.keys(files).filter((f) => waits(files[f])); assert.ok(waiting.includes('sign-in.js'), 'the check finds the pages that do wait'); const wrong = [];
  for (const [f, s] of Object.entries(files)) for (const [, to] of s.matchAll(/(?:from|import)\s+['"]\.\/([\w-]+\.js)['"]/g)) if (waiting.includes(to)) wrong.push(`${f} imports ${to}`);
  assert.deepEqual(wrong, []);
});
test('Arabic pages load the Arabic words before every script that uses them', () => {
  const root = new URL('../../ar/', import.meta.url); for (const f of readdirSync(root)) { const s = readFileSync(new URL(f, root), 'utf8'); const all = [...s.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]); assert.deepEqual(all.slice(0, 3), ['/assets/js/theme.js', '/assets/js/ar.js', '/assets/js/site.js'], f); }
  assert.match(files['ar.js'], /^\/\/[^\n]*\nglobalThis\.ADS_AR = \{/);
});
