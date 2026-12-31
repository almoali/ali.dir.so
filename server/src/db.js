// Database changes are numbered files in server/migrations. Each runs once, in order, all or nothing.
import { readdirSync, readFileSync } from 'node:fs';

const DIR = new URL('../migrations/', import.meta.url);

/** Runs `work` in one transaction. Inside it, use the connection it is given and nothing else. */
export async function tx(db, work) {
  if (typeof db.transaction === 'function') return db.transaction(work); // the engine used in tests
  const c = await db.connect();
  try { await c.query('BEGIN'); const r = await work(c); await c.query('COMMIT'); return r; } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
}

export async function migrate(db) {
  await db.query('CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
  for (const name of readdirSync(DIR).filter((f) => /^\d{3}_\w+\.sql$/.test(f)).sort()) {
    await tx(db, async (c) => {
      await c.query('SELECT pg_advisory_xact_lock(4180001)'); // two servers starting at once take turns
      if ((await c.query('SELECT 1 FROM migrations WHERE name = $1', [name])).rows.length) return;
      const sql = readFileSync(new URL(name, DIR), 'utf8').replace(/^\s*--.*$/gm, '');
      for (const s of sql.split(/;\s*(?:\n|$)/)) if (s.trim()) await c.query(s);
      await c.query('INSERT INTO migrations (name) VALUES ($1)', [name]);
    });
  }
}
