// Daily totals only: how many questions, tokens and emails. Never who, and never what was asked.
const SCHEMA = 'CREATE TABLE IF NOT EXISTS usage_days (day date NOT NULL, kind text NOT NULL, n bigint NOT NULL DEFAULT 0, PRIMARY KEY (day, kind))';
export const KINDS = ['guide_questions', 'guide_answers', 'guide_failures', 'tokens_in', 'tokens_out', 'private_questions', 'contact_messages', 'mail_failures', 'accounts_created', 'accounts_deleted', 'sign_ins'];
const keyOf = (ms) => new Date(ms).toISOString().slice(0, 10);

export async function createUsage({ db = null, prices = { in: 0, out: 0 }, now = () => Date.now(), log = () => {} } = {}) {
  const days = new Map(); const bucket = (k) => { if (!days.has(k)) { days.set(k, {}); while (days.size > 95) days.delete(days.keys().next().value); } return days.get(k); };
  if (db) { await db.query(SCHEMA); const { rows } = await db.query('SELECT kind, n FROM usage_days WHERE day = $1', [keyOf(now())]); for (const r of rows) bucket(keyOf(now()))[r.kind] = Number(r.n); }
  /** Dollars, from the prices in the settings. An estimate: Google's own bill is what counts. */
  const cost = (d) => ((d.tokens_in ?? 0) * prices.in + (d.tokens_out ?? 0) * prices.out) / 1e6;
  return {
    add(kind, n = 1) {
      if (!KINDS.includes(kind) || !(n > 0)) return; const k = keyOf(now()); const d = bucket(k); d[kind] = (d[kind] ?? 0) + n;
      if (db) db.query('INSERT INTO usage_days (day, kind, n) VALUES ($1,$2,$3) ON CONFLICT (day, kind) DO UPDATE SET n = usage_days.n + $3', [k, kind, n]).catch((e) => log({ error: 'usage', name: e?.name }));
    },
    today: (kind) => bucket(keyOf(now()))[kind] ?? 0,
    async days(count = 30) {
      const from = keyOf(now() - (count - 1) * 864e5); const out = {};
      if (db) for (const r of (await db.query('SELECT day::text AS day, kind, n FROM usage_days WHERE day >= $1', [from])).rows) (out[r.day] ??= {})[r.kind] = Number(r.n); else for (const [k, v] of days) if (k >= from) out[k] = { ...v };
      return Array.from({ length: count }, (_, i) => { const day = keyOf(now() - i * 864e5); const d = out[day] ?? {}; return { day, ...d, cost: Math.round(cost(d) * 1e6) / 1e6 }; });
    },
    kept: !!db,
  };
}
