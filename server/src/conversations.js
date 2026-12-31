// Guide conversations of signed-in people who chose to keep them in their account.
// Titles and messages are encrypted with the owner's number, so they open only for that account.
// There is no way for an administrator to read them: no such route exists.
import { randomUUID } from 'node:crypto';
import { tx } from './db.js';
import { invalid, PublicError } from './errors.js';
import { foldLatin, hasArabic, normalizeArabic } from './lib/text.js';

export const LIMITS = { conversations: 200, messages: 80, imported: 30 };
const plain = (s) => `${foldLatin(s)} ${normalizeArabic(s)}`;
const text = (v, max) => (typeof v === 'string' ? v.replace(/\u0000/g, '').slice(0, max) : '');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const missing = () => new PublicError(404, 'no_conversation', 'That conversation was not found.');
export const shownText = (m) => (m.role === 'user' ? m.text : (m.answer.text ?? '').replace(/\[\[\d+\]\]/g, ''));

/** An answer that comes from a browser is rebuilt field by field. Links may only go to this site or to https addresses. */
const url = (v) => (typeof v === 'string' && v.length < 400 && (/^\/(?!\/)/.test(v) || /^https:\/\//.test(v)) ? v : undefined);
function cleanAnswer(a) {
  if (!a || typeof a !== 'object') return null;
  const list = (v, n, f) => (Array.isArray(v) ? v.slice(0, n).map(f).filter(Boolean) : []);
  return { mode: text(a.mode, 20), lang: a.lang === 'ar' ? 'ar' : 'en', text: text(a.text, 12000), notice: text(a.notice, 600) || undefined, standing: text(a.standing, 20) || undefined, scholar: text(a.scholar, 800) || undefined, unverified: list(a.unverified, 10, (x) => text(x, 400)), followUps: list(a.followUps, 5, (x) => text(x, 200)),
    views: list(a.views, 8, (x) => x && { who: text(x.who, 200), view: text(x.view, 3000) }),
    sources: list(a.sources, 20, (s) => s && { kind: text(s.kind, 20), label: text(s.label, 200), short: text(s.short, 120), ar: text(s.ar, 6000), en: text(s.en, 6000), grade: text(s.grade, 20) || undefined, gradeText: text(s.gradeText, 300) || undefined, credit: text(s.credit, 200), url: url(s.url) ?? '/hadith', verify: url(s.verify), verifyName: text(s.verifyName, 60) }) };
}
export function cleanMessages(list) {
  if (!Array.isArray(list)) throw invalid('The conversation could not be read.');
  return list.slice(-LIMITS.messages).map((m) => { if (m?.role === 'user') { const t = text(m.text, 1000).trim(); return t && { role: 'user', text: t }; } const answer = m?.role === 'guide' && cleanAnswer(m.answer); return answer && { role: 'guide', id: text(m.id, 40).replace(/[^\w-]/g, '') || randomUUID().slice(0, 8), answer }; }).filter(Boolean);
}

export function createConversations({ accounts, now = () => Date.now() }) {
  const { db, sealed } = accounts; const at = (ms) => new Date(ms).toISOString();
  const lock = (user, id) => `conversation:${user}:${id}`;
  const open = (user, r) => { try { return sealed.open(r.title, lock(user, r.id)); } catch { return ''; } };
  const row = (user, r) => ({ id: r.id, title: open(user, r), at: new Date(r.updated_at).getTime(), questions: r.questions, archived: r.archived });
  const mine = async (user, id, c = db) => { const r = UUID.test(id ?? '') && (await c.query('SELECT * FROM conversations WHERE id = $1 AND user_id = $2', [id, user])).rows[0]; if (!r) throw missing(); return r; };
  const read = async (user, id, c = db) => (await c.query('SELECT body FROM messages WHERE conversation_id = $1 ORDER BY seq', [id])).rows.map((m) => sealed.open(m.body, lock(user, id)));
  async function put(c, user, id, messages, from) { for (const [i, m] of messages.entries()) await c.query('INSERT INTO messages (conversation_id, seq, body) VALUES ($1,$2,$3)', [id, from + i, sealed.seal(m, lock(user, id))]); }
  async function make(c, user, messages, { title, when = now() } = {}) {
    if (Number((await c.query('SELECT count(*) AS n FROM conversations WHERE user_id = $1', [user])).rows[0].n) >= LIMITS.conversations) throw new PublicError(409, 'full', 'Your account holds 200 conversations, which is the most it can keep. Delete a few to save new ones.');
    const id = randomUUID(); const first = messages.find((m) => m.role === 'user')?.text ?? ''; const t = text(title, 160).trim() || first.slice(0, 160); const questions = messages.filter((m) => m.role === 'user').length;
    await c.query('INSERT INTO conversations (id, user_id, title, created_at, updated_at, questions) VALUES ($1,$2,$3,$4,$4,$5)', [id, user, sealed.seal(t, lock(user, id)), at(when), questions]); await put(c, user, id, messages, 0);
    return { id, title: t, at: when, questions, archived: false };
  }
  return {
    /** Newest first. Searching opens the person's own conversations in memory; nothing is indexed. */
    async list(user, q = '') {
      const rows = (await db.query('SELECT * FROM conversations WHERE user_id = $1 ORDER BY updated_at DESC', [user])).rows; const words = String(q).slice(0, 100).split(/\s+/).map((w) => (hasArabic(w) ? normalizeArabic(w) : foldLatin(w))).filter(Boolean); if (!words.length) return rows.map((r) => row(user, r));
      const bodies = new Map(); for (const m of (await db.query('SELECT m.conversation_id AS id, m.body FROM messages m JOIN conversations c ON c.id = m.conversation_id WHERE c.user_id = $1 ORDER BY m.conversation_id, m.seq', [user])).rows) { const v = sealed.open(m.body, lock(user, m.id)); bodies.set(m.id, `${bodies.get(m.id) ?? ''} ${shownText(v)} ${(v.answer?.sources ?? []).map((s) => s.label).join(' ')}`); }
      return rows.map((r) => row(user, r)).filter((c) => { const hay = plain(`${c.title} ${bodies.get(c.id) ?? ''}`); return words.every((w) => hay.includes(w)); });
    },
    async get(user, id) { const r = await mine(user, id); return { ...row(user, r), messages: await read(user, id) }; },
    /** The part of the conversation that the Guide needs to understand a follow-up question. */
    async context(user, id) { const r = await mine(user, id); if (r.questions * 2 >= LIMITS.messages) throw new PublicError(409, 'long', 'This conversation has reached its longest length. Please start a new one.'); return (await read(user, id)).slice(-6).map((m) => ({ role: m.role, text: shownText(m).slice(0, 1500) })).filter((m) => m.text); },
    /** Adds a question and its answer together, so a conversation never holds half of one. */
    async add(user, id, question, answer) {
      const pair = [{ role: 'user', text: question }, { role: 'guide', id: randomUUID().slice(0, 13), answer }];
      const conversation = await tx(db, async (c) => {
        if (!id) return make(c, user, pair);
        const r = (await c.query('SELECT * FROM conversations WHERE id = $1 AND user_id = $2 FOR UPDATE', [id, user])).rows[0]; if (!r) throw missing();
        const n = Number((await c.query('SELECT coalesce(max(seq) + 1, 0) AS n FROM messages WHERE conversation_id = $1', [id])).rows[0].n); await put(c, user, id, pair, n);
        await c.query('UPDATE conversations SET updated_at = $2, questions = questions + 1, archived = false WHERE id = $1', [id, at(now())]); return row(user, { ...r, updated_at: now(), questions: r.questions + 1, archived: false });
      });
      return { conversation, messages: pair };
    },
    /** Conversations a person began before signing in, and chose to bring along. */
    async bring(user, list) {
      if (!Array.isArray(list) || !list.length || list.length > LIMITS.imported) throw invalid('The conversation could not be read.');
      const ready = list.map((x) => ({ messages: cleanMessages(x?.messages), title: x?.title, when: Math.min(now(), Number(x?.at) || now()) })).filter((x) => x.messages.some((m) => m.role === 'user'));
      return tx(db, async (c) => { let n = 0; for (const x of ready) { await make(c, user, x.messages, x); n++; } return n; });
    },
    async change(user, id, { title, archived }) {
      await mine(user, id);
      if (title !== undefined) { const t = text(title, 160).replace(/\s+/g, ' ').trim(); if (!t) throw invalid('Please type a title.'); await db.query('UPDATE conversations SET title = $2 WHERE id = $1', [id, sealed.seal(t, lock(user, id))]); }
      if (archived !== undefined) await db.query('UPDATE conversations SET archived = $2 WHERE id = $1', [id, archived === true]);
    },
    async remove(user, id) { await mine(user, id); await db.query('DELETE FROM conversations WHERE id = $1', [id]); },
    async clear(user) { await db.query('DELETE FROM conversations WHERE user_id = $1', [user]); },
    async all(user) { const out = []; for (const c of await this.list(user)) out.push({ title: c.title, updated: at(c.at), archived: c.archived, messages: await read(user, c.id) }); return out; },
  };
}
