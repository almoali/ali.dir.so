// Help with an account or a payment, asked from inside the account. The text is encrypted, and is
// deleted a year later or together with the account. Private questions about religion never come here.
import { randomUUID } from 'node:crypto';
import { invalid } from './errors.js';

export const TOPICS = ['sign_in', 'membership', 'data', 'other'];
export function createSupport({ accounts, now = () => Date.now() }) {
  const { db, sealed } = accounts; const at = (ms) => new Date(ms).toISOString(); const about = (id) => `support:${id}`;
  return {
    async ask(user, topic, text) { if (!TOPICS.includes(topic)) throw invalid('Please choose a topic.'); await db.query('DELETE FROM support WHERE created_at < $1', [at(now() - 365 * 864e5)]); const id = randomUUID(); await db.query('INSERT INTO support (id, user_id, topic, body, created_at) VALUES ($1,$2,$3,$4,$5)', [id, user, topic, sealed.seal(text, about(id)), at(now())]); return id; },
    async list(status = 'open') { return (await db.query('SELECT s.id, s.topic, s.body, s.status, s.created_at, u.email, u.id AS member FROM support s JOIN users u ON u.id = s.user_id WHERE s.status = $1 ORDER BY s.created_at DESC LIMIT 100', [status === 'closed' ? 'closed' : 'open'])).rows.map((r) => ({ id: r.id, topic: r.topic, text: sealed.open(r.body, about(r.id)), status: r.status, at: r.created_at, email: r.email, member: r.member })); },
    async close(id, closed) { await db.query("UPDATE support SET status = $2, closed_at = $3 WHERE id::text = $1", [String(id), closed ? 'closed' : 'open', closed ? at(now()) : null]); },
    async of(user) { return (await db.query('SELECT id, topic, body, status, created_at FROM support WHERE user_id = $1 ORDER BY created_at DESC', [user])).rows.map((r) => ({ topic: r.topic, text: sealed.open(r.body, about(r.id)), status: r.status, at: r.created_at })); },
  };
}
