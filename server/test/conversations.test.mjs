// Saved Guide conversations: only when asked for, encrypted, and never open to anyone else.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { closeAll, draft, events, guideWith, plan } from './helpers.mjs';
import { SITE, world } from './world.mjs';
import { LIMITS } from '../src/conversations.js';

let w; let gemini;
before(async () => { const g = guideWith((o) => plan({ search_en: ['patience'], standalone_question: o.input?.includes?.('second') ? 'What is the second?' : '' }), draft({ answer: 'Patience is praised in the Quran.' })); gemini = g.gemini; w = await world({ guide: g.guide, env: { GUIDE_DAILY_PER_VISITOR: '3', GUIDE_DAILY_PER_MEMBER: '5', GUIDE_PER_MINUTE: '50' } }); });
after(async () => { await closeAll(); await w.db.close(); });
const ask = (who, question, more = {}) => w.call('POST', '/api/guide', { question, adult: true, ...more }, who?.h ?? SITE).then((r) => ({ ...r, last: r.status === 200 ? events(r.text).at(-1) : r.json }));
const list = async (who, q = '') => (await who.call('GET', `/api/account/conversations?q=${encodeURIComponent(q)}`)).json.rows;

test('nothing is kept unless the person asks for it with the question', async () => {
  const a = await w.enter('a@example.com'); const r = await ask(a, 'What is patience?'); assert.equal(r.last.type, 'answer'); assert.equal(r.last.conversation, undefined); assert.deepEqual(await list(a), []); assert.equal((await ask(null, 'What is patience?', { save: true })).last.error.code, 'signed_out', 'a visitor is never told that something was saved');
});
test('save, reopen, continue with the context, rename, archive, search and delete', async () => {
  const a = await w.enter('b@example.com'); const one = (await ask(a, 'What is patience?', { save: true })).last; const id = one.conversation.id; assert.equal(one.conversation.title, 'What is patience?');
  const raw = JSON.stringify([(await w.db.query('SELECT * FROM conversations')).rows, (await w.db.query('SELECT * FROM messages')).rows]); assert.ok(!/patience/i.test(raw), 'the database holds no readable question or answer');
  gemini.calls.plan.length = 0; const two = (await ask(a, 'And the second kind?', { save: true, conversation: id, history: [{ role: 'user', text: 'made up by the browser' }] })).last; assert.equal(two.conversation.questions, 2); const seen = JSON.stringify(gemini.calls.plan[0]); assert.ok(seen.includes('What is patience?')); assert.ok(!seen.includes('made up by the browser'), 'the context comes from the account');
  const open = (await a.call('GET', `/api/account/conversations/${id}`)).json; assert.deepEqual(open.messages.map((m) => m.role), ['user', 'guide', 'user', 'guide']); assert.equal(open.messages[1].answer.mode !== undefined, true);
  assert.equal((await a.call('PUT', `/api/account/conversations/${id}`, { title: '  About   sabr ' })).status, 200); assert.equal((await a.call('PUT', `/api/account/conversations/${id}`, { title: ' ' })).status, 400); assert.equal((await a.call('PUT', `/api/account/conversations/${id}`, { archived: true })).status, 200);
  const [c] = await list(a); assert.deepEqual([c.title, c.archived], ['About sabr', true]); assert.equal((await list(a, 'second KIND')).length, 1, 'search looks inside'); assert.equal((await list(a, 'zakat')).length, 0);
  assert.equal((await a.call('DELETE', `/api/account/conversations/${id}`)).status, 200); assert.equal((await a.call('GET', `/api/account/conversations/${id}`)).status, 404); assert.equal((await w.db.query('SELECT count(*)::int n FROM messages WHERE conversation_id = $1', [id])).rows[0].n, 0, 'really gone');
});
test('another member cannot list, open, change, continue or delete it', async () => {
  const a = await w.enter('c@example.com'); const x = await w.enter('d@example.com'); const { conversation: { id } } = (await ask(a, 'What is patience?', { save: true })).last;
  assert.deepEqual(await list(x), []); assert.deepEqual(await list(x, 'patience'), []); assert.equal((await x.call('GET', `/api/account/conversations/${id}`)).status, 404); assert.equal((await x.call('PUT', `/api/account/conversations/${id}`, { title: 'mine' })).status, 404); assert.equal((await x.call('DELETE', `/api/account/conversations/${id}`)).status, 404); assert.equal((await ask(x, 'And more?', { save: true, conversation: id })).status, 404);
  assert.equal((await w.call('GET', `/api/account/conversations/${id}`, undefined, SITE)).status, 401, 'there is no public address'); assert.equal((await list(a))[0].title, 'What is patience?'); assert.equal((await a.call('GET', '/api/account/conversations/not-a-number')).status, 404);
  const chief = await w.enter('chief@example.com'); for (const p of ['conversations', `members/${a.id}/conversations`, `conversations/${id}`]) assert.equal((await chief.call('GET', `/api/admin/${p}`)).status, 404, 'no route for administrators'); const seen = await chief.call('GET', `/api/admin/members/${a.id}`); assert.equal(seen.status, 200); assert.ok(!/patience|conversation/i.test(seen.text)); assert.ok((await chief.call('GET', '/api/admin/audit')).json.rows.some((r) => r.action === 'member opened'));
});
test('bringing earlier conversations into the account, with everything unexpected removed', async () => {
  const a = await w.enter('e@example.com'); const bring = (conversations) => a.call('POST', '/api/account/conversations', { conversations });
  const r = await bring([{ title: 'Before', at: w.time.now - 5000, messages: [{ role: 'user', text: 'Hello?' }, { role: 'guide', answer: { text: 'Peace.', mode: 'answer', html: '<img onerror=x>', sources: [{ label: 'Quran 2:153', url: 'javascript:alert(1)', verify: 'https://quran.com/2/153' }] } }, { role: 'admin', text: 'x' }] }]); assert.equal(r.json.added, 1, r.text);
  const [c] = await list(a); const { messages } = (await a.call('GET', `/api/account/conversations/${c.id}`)).json; assert.equal(messages.length, 2); assert.equal(messages[1].answer.html, undefined); assert.equal(messages[1].answer.sources[0].url, '/hadith'); assert.equal(messages[1].answer.sources[0].verify, 'https://quran.com/2/153');
  assert.equal((await bring('x')).status, 400); assert.equal((await bring(Array(31).fill({ messages: [] }))).status, 400); assert.equal((await a.call('DELETE', '/api/account/conversations')).status, 200); assert.deepEqual(await list(a), []);
});
test('there is a most that one account can hold', async () => {
  const a = await w.enter('f@example.com'); for (let i = 0; i < 6; i++) await a.call('POST', '/api/account/conversations', { conversations: Array.from({ length: 30 }, (_, n) => ({ title: `T${i}-${n}`, messages: [{ role: 'user', text: 'Q' }] })) }); assert.equal((await list(a)).length, 180);
  assert.equal((await a.call('POST', '/api/account/conversations', { conversations: Array.from({ length: 30 }, () => ({ messages: [{ role: 'user', text: 'Q' }] })) })).json.error.code, 'full'); assert.equal((await list(a)).length, 180, 'all or nothing'); assert.equal(LIMITS.conversations, 200);
});
test('everything about a person leaves with them, and they can take a copy first', async () => {
  const a = await w.enter('g@example.com'); await ask(a, 'What is patience?', { save: true }); await a.call('POST', '/api/account/support', { topic: 'sign_in', message: 'I need help with my account' }); const { json } = await a.call('GET', '/api/account/export'); assert.equal(json.conversations[0].messages[0].text, 'What is patience?'); assert.equal(json.helpRequests[0].text, 'I need help with my account'); assert.equal((await a.call('DELETE', '/api/account')).status, 200);
  for (const t of ['conversations', 'support', 'sessions', 'progress', 'identities']) assert.equal((await w.db.query(`SELECT count(*)::int n FROM ${t} WHERE user_id = $1`, [a.id])).rows[0].n, 0, t);
});
test('the number of questions follows the plan on the server, not what the browser says', async () => {
  const guest = async (n, h) => { let ok = 0; for (let i = 0; i < n; i++) if ((await w.server.call('POST', '/api/guide', { question: 'What is patience?', adult: true, plan: 'plus', extras: ['guide_more_questions'] }, { ...SITE, 'cf-connecting-ip': '10.9.9.9', ...h })).status === 200) ok++; return ok; };
  assert.equal(await guest(5, {}), 3); const a = await w.enter('h@example.com'); assert.equal(await guest(2, a.h), 0, 'a free account shares the visitor’s limit'); await w.accounts.grant(a.id, 'plus', 30); assert.equal((await a.call('GET', '/api/account')).json.guidePerDay, 5); assert.equal(await guest(7, a.h), 5); await w.accounts.grant(a.id, 'free'); assert.equal(await guest(1, a.h), 0);
});
test('help requests are encrypted, listed for support, and closed', async () => {
  const a = await w.enter('i@example.com'); const chief = await w.enter('chief@example.com'); assert.equal((await a.call('POST', '/api/account/support', { topic: 'nothing', message: 'I need help with my account' })).status, 400); assert.equal((await a.call('POST', '/api/account/support', { topic: 'membership', message: 'My receipt is missing, please.' })).status, 200); assert.ok(!w.sent.at(-1).text.includes('receipt'), 'the notice carries no content');
  assert.ok(!JSON.stringify((await w.db.query('SELECT * FROM support')).rows).includes('receipt')); assert.equal((await a.call('GET', '/api/admin/help')).status, 403); const row = (await chief.call('GET', '/api/admin/help')).json.rows.find((r) => r.email === 'i@example.com'); assert.equal(row.text, 'My receipt is missing, please.'); await chief.call('PUT', `/api/admin/help/${row.id}`, { closed: true }); assert.ok(!(await chief.call('GET', '/api/admin/help')).json.rows.some((r) => r.id === row.id)); assert.ok((await chief.call('GET', '/api/admin/help?status=closed')).json.rows.some((r) => r.id === row.id));
});
