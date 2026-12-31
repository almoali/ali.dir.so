// Guide conversations and saved answers. Kept apart from everything else because they are large, and
// because they never leave this browser: an account does not sync them.
import * as store from './store.js';
import { foldLatin, hasArabic, normalizeArabic } from './lib/text.js';

const KEY = 'ads.guide'; const CHATS = 30; const MESSAGES = 24; const SAVED = 100;
let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch { /* damaged or blocked: begin again */ }
if (!Array.isArray(d?.chats) || !Array.isArray(d?.saved)) d = { open: null, chats: [], saved: [] };
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function save() {
  for (;;) { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch { if (d.chats.length < 2) return false; d.chats.pop(); } } // full: the oldest conversation goes first
}
// A conversation from before there was a history
{ const old = store.get('guide'); if (Array.isArray(old) && old.length) { const c = { id: id(), at: Date.now(), messages: old }; d.chats.unshift(c); d.open = c.id; if (save()) store.set('guide', undefined); } }

export const current = () => d.chats.find((c) => c.id === d.open)?.messages ?? [];
export function keep(messages) {
  let c = d.chats.find((x) => x.id === d.open);
  if (!messages.length) { if (c) d.chats = d.chats.filter((x) => x !== c); d.open = null; return save(); }
  if (!c) { c = { id: id() }; d.open = c.id; }
  c.messages = messages.slice(-MESSAGES); c.at = Date.now(); c.title ??= messages.find((m) => m.role === 'user')?.text.slice(0, 160);
  d.chats = [c, ...d.chats.filter((x) => x !== c)].slice(0, CHATS); return save();
}
export const fresh = () => { d.open = null; save(); };
export const openChat = (x) => { if (d.chats.some((c) => c.id === x)) { d.open = x; save(); } };
export const removeChat = (x) => { d.chats = d.chats.filter((c) => c.id !== x); if (d.open === x) d.open = null; save(); };
export const removeChats = () => { d.chats = []; d.open = null; save(); };

export const isSaved = (m) => d.saved.some((s) => s.m.id === m.id);
export function toggleSaved(m, q) { if (isSaved(m)) d.saved = d.saved.filter((s) => s.m.id !== m.id); else d.saved = [{ q, m, chat: d.open, at: Date.now() }, ...d.saved].slice(0, SAVED); save(); return isSaved(m); }
export const removeSaved = (mid) => { d.saved = d.saved.filter((s) => s.m.id !== mid); save(); };
/** Opens a saved answer where it was given, or as a conversation of its own when that one is gone. */
export function openSaved(mid) {
  const s = d.saved.find((x) => x.m.id === mid); if (!s) return; const home = d.chats.find((c) => c.messages.some((m) => m.id === mid));
  if (home) d.open = home.id; else { d.open = null; keep([{ role: 'user', text: s.q }, s.m]); } save();
}

const plain = (s) => `${foldLatin(s)} ${normalizeArabic(s)}`;
const textOf = (m) => (m.role === 'user' ? m.text : `${m.answer?.text ?? ''} ${(m.answer?.sources ?? []).map((s) => s.label).join(' ')}`);
const has = (hay, words) => { const h = plain(hay); return words.every((w) => h.includes(w)); };
export function find(query = '') {
  const words = query.split(/\s+/).map((w) => (hasArabic(w) ? normalizeArabic(w) : foldLatin(w))).filter(Boolean);
  return { chats: d.chats.filter((c) => !words.length || has(c.messages.map(textOf).join(' '), words)), saved: d.saved.filter((s) => !words.length || has(`${s.q} ${textOf(s.m)}`, words)), any: d.chats.length + d.saved.length > 0 };
}
