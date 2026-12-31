// Where Guide conversations are kept: in this browser, or in the person's account when they are signed in
// and chose that. The page uses the same functions for both, so it never has to know which one it is.
import * as store from './store.js';
import { api } from './ui.js';
import { session } from './sync.js';
import { has, toggle } from './library-core.js';
import { forLibrary } from './answer.js';
import { foldLatin, hasArabic, normalizeArabic } from './lib/text.js';

const KEY = 'ads.guide'; const OPEN = 'ads.chat'; const CHATS = 30; const MESSAGES = 24;
let d = null; const read = () => { try { d = JSON.parse(localStorage.getItem(KEY)); } catch { d = null; } if (!Array.isArray(d?.chats)) d = { open: null, chats: [] }; }; read();
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function save() {
  for (;;) { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch { if (d.chats.length < 2) return false; d.chats.pop(); } } // full: the oldest conversation goes first
}
// A conversation from before there was a history, and answers saved before there was a library
{ const old = store.get('guide'); if (Array.isArray(old) && old.length) { const c = { id: newId(), at: Date.now(), messages: old }; d.chats.unshift(c); d.open = c.id; if (save()) store.set('guide', undefined); } }
if (Array.isArray(d.saved)) { for (const s of [...d.saved].reverse()) if (s?.m?.answer && !isSaved(s.m)) toggleSaved(s.m, s.q); delete d.saved; save(); }

export const where = () => (session() && store.get('private', {}).guide === 'account' ? 'account' : 'device');
const call = (path, opts = {}) => api(`/account/conversations${path}`, { token: session()?.token, ...opts });
const tab = { get: () => { try { return sessionStorage.getItem(OPEN); } catch { return null; } }, set: (id) => { try { if (id) sessionStorage.setItem(OPEN, id); else sessionStorage.removeItem(OPEN); } catch { /* this page only */ } } };
const titleOf = (messages) => messages.find((m) => m.role === 'user')?.text.slice(0, 160) ?? '';
const asked = (messages) => messages.filter((m) => m.role === 'user').length;

export const openId = () => (where() === 'account' ? tab.get() : d.open);
export function setOpen(id) { if (where() === 'account') tab.set(id); else { d.open = id; save(); } }
/** The messages of one conversation, or null when it is gone. */
export async function messagesOf(id) {
  if (!id) return null; if (where() === 'device') return d.chats.find((c) => c.id === id)?.messages ?? null;
  try { return (await call(`/${encodeURIComponent(id)}`)).messages; } catch (e) { if (e.status === 404) return null; throw e; }
}
/** Keeps the open conversation in this browser. In an account the server keeps it, with each answer. */
export function keep(messages) {
  if (where() === 'account') return true; let c = d.chats.find((x) => x.id === d.open);
  if (!messages.length) { d.open = null; return save(); }
  if (!c) { c = { id: newId() }; d.open = c.id; }
  c.messages = messages.slice(-MESSAGES); c.at = Date.now(); c.title ??= titleOf(messages); delete c.archived;
  d.chats = [c, ...d.chats.filter((x) => x !== c)].slice(0, CHATS); return save();
}

const plain = (s) => `${foldLatin(s)} ${normalizeArabic(s)}`;
const textOf = (m) => (m.role === 'user' ? m.text : `${m.answer?.text ?? ''} ${(m.answer?.sources ?? []).map((s) => s.label).join(' ')}`);
/** Newest first: { id, title, at, questions, archived }. */
export async function list(query = '') {
  if (where() === 'account') return (await call(query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '')).rows;
  const words = query.split(/\s+/).map((w) => (hasArabic(w) ? normalizeArabic(w) : foldLatin(w))).filter(Boolean); const fits = (c) => { const h = plain(`${c.title ?? ''} ${c.messages.map(textOf).join(' ')}`); return words.every((w) => h.includes(w)); };
  return d.chats.filter((c) => !words.length || fits(c)).map((c) => ({ id: c.id, title: c.title ?? titleOf(c.messages), at: c.at, questions: asked(c.messages), archived: !!c.archived }));
}
export async function change(id, { title, archived }) {
  if (where() === 'account') { await call(`/${encodeURIComponent(id)}`, { method: 'PUT', body: { title, archived } }); return; }
  const c = d.chats.find((x) => x.id === id); if (!c) return; if (title !== undefined && title.trim()) c.title = title.replace(/\s+/g, ' ').trim().slice(0, 160); if (archived !== undefined) { if (archived) c.archived = true; else delete c.archived; } save();
}
export async function remove(id) { if (where() === 'account') await call(`/${encodeURIComponent(id)}`, { method: 'DELETE' }); else { d.chats = d.chats.filter((c) => c.id !== id); save(); } if (openId() === id) setOpen(null); }
export async function removeAll() { if (where() === 'account') await call('', { method: 'DELETE' }); else { d.chats = []; save(); } setOpen(null); }

/** Conversations this browser holds, for moving them to an account. */
export const localChats = () => d.chats.filter((c) => c.messages?.length).map(({ id, title, at, messages }) => ({ id, title, at, messages }));
export const dropLocal = (ids) => { d.chats = d.chats.filter((c) => !ids.includes(c.id)); if (ids.includes(d.open)) d.open = null; save(); };

export function isSaved(m) { return has(`answer:${m.id}`); }
/** An answer in the library is a copy of its own: it stays when the conversation is deleted. */
export function toggleSaved(m, q) { return toggle(`answer:${m.id}`, { k: 'answer', t: q, u: '/guide', a: forLibrary(m.answer) }); }
