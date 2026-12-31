// Checks a restored copy of the database: is every table there, and can the private texts be opened with
// the key we keep? It prints numbers only, and changes nothing.
//   DATABASE_URL=… DATA_KEY=… npm run check-copy
import { readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createSeal } from '../src/seal.js';

export async function checkCopy(db, keys) {
  const sealed = createSeal(keys); const rows = async (sql) => (await db.query(sql)).rows; const count = async (table) => Number((await rows(`SELECT count(*) AS n FROM ${table}`))[0].n);
  const wanted = readdirSync(new URL('../migrations/', import.meta.url)).filter((f) => f.endsWith('.sql')); const have = (await rows('SELECT name FROM migrations')).map((r) => r.name);
  const texts = [
    ['progress', (await rows("SELECT data->>'sealed' AS text, 'progress:' || user_id AS about FROM progress WHERE data ? 'sealed'"))],
    ['conversation titles', (await rows("SELECT title AS text, 'conversation:' || user_id || ':' || id AS about FROM conversations"))],
    ['messages', (await rows("SELECT m.body AS text, 'conversation:' || c.user_id || ':' || c.id AS about FROM messages m JOIN conversations c ON c.id = m.conversation_id"))],
    ['help requests', (await rows("SELECT body AS text, 'support:' || id AS about FROM support"))],
  ].map(([name, list]) => { let good = 0; for (const r of list) { try { sealed.open(r.text, r.about); good++; } catch { /* counted as unreadable */ } } return { name, good, all: list.length }; });
  return { missing: wanted.filter((f) => !have.includes(f)), counts: { accounts: await count('users'), subscriptions: await count('subscriptions'), payments: await count('payments') }, texts };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const keys = (process.env.DATA_KEY || process.env.ACCOUNT_SECRET || '').split(',').map((s) => s.trim()).filter(Boolean); if (!process.env.DATABASE_URL || !keys.length) { console.error('Set DATABASE_URL and DATA_KEY first.'); process.exit(2); }
  const { default: pg } = await import('pg'); const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect(); const r = await checkCopy(db, keys); await db.end();
  for (const [k, n] of Object.entries(r.counts)) console.log(`${k}: ${n}`); for (const x of r.texts) console.log(`${x.name}: ${x.good} of ${x.all} can be opened`); const bad = r.missing.length || r.texts.some((x) => x.good < x.all);
  if (r.missing.length) console.log(`Missing database changes: ${r.missing.join(', ')}`); console.log(bad ? 'This copy is NOT complete, or the key is not the right one.' : 'This copy is complete and readable.'); process.exit(bad ? 1 : 0);
}
