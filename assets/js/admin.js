// The administration page. It only shows what the server sends; every check is made there.
import { $, $$, api, esc, icon } from './ui.js';
import { keep, session } from './sync.js';
import * as cms from './admin-content.js';
import * as rules from './admin-rules.js';

const body = $('[data-admin-body]'); const nav = $('[data-admin-nav]'); const msg = $('[data-admin-msg]'); const token = session()?.token;
const say = (text, bad) => { msg.textContent = text; msg.className = `form-msg ${bad ? 'is-bad' : 'is-ok'}`; };
const get = (p) => api(`/admin/${p}`, { token }); const put = (p, b) => api(`/admin/${p}`, { method: 'PUT', token, body: b }); const post = (p) => api(`/admin/${p}`, { method: 'POST', token });
const n = (x) => Number(x ?? 0).toLocaleString('en-GB'); const gbp = (x) => `£${Number(x ?? 0).toFixed(x && x < 1 ? 3 : 2)}`;
const stats = (list) => `<div class="admin-stats">${list.map(([v, l]) => `<p class="stat"><b>${esc(v)}</b>${esc(l)}</p>`).join('')}</div>`;
const table = (label, head, rows) => `<div class="table-scroll" tabindex="0" role="region" aria-label="${esc(label)}"><table class="admin-table"><thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
const pounds = (pence, currency = 'gbp') => (pence / 100).toLocaleString('en-GB', { style: 'currency', currency: currency.toUpperCase() }); const time = (v) => new Date(v).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }); const day = (v) => (v ? new Date(v).toLocaleDateString('en-GB', { dateStyle: 'medium' }) : '–');
const facts = (label, list) => table(label, ['About', 'Value'], list.map(([k, v]) => [esc(k), v]));
const PLANS = { free: 'Free', plus: 'Plus', family: 'Family' }; const ROLES = { member: 'Member', support: 'Support', editor: 'Content', membership: 'Membership', admin: 'Full administrator' };
let me = null; const kit = { call: (method, p, b) => api(`/admin/${p}`, { method, token, body: b }), say, table, time };

const VIEWS = {
  overview: ['Overview', async () => {
    const o = me; const on = (x) => (x ? `<span class="tag is-on">${icon('check')}On</span>` : '<span class="tag">Off</span>');
    return `${stats([[n(o.members.total), 'accounts'], [n(o.members.week), 'new in 7 days'], [n(o.members.active), 'visited in 30 days'], [n(o.week.questions), 'Guide questions in 7 days'], [n(o.week.private), 'private questions in 7 days'], [n(o.week.contact), 'contact messages in 7 days'], [gbp(o.week.cost), 'estimated Gemini cost in 7 days']])}
      ${o.week.mailFailures ? `<p class="standing is-warn">${icon('alert')}<span>${n(o.week.mailFailures)} emails could not be sent in the last 7 days. Check the Resend account.</span></p>` : ''}
      <h2>Services</h2>${table('Services', ['Service', 'State'], [['A.D.S Guide', on(o.features.guide)], ['Private questions and contact form', on(o.features.questions)], ['Accounts', on(o.features.accounts)], ['New accounts', on(o.registration)], ['Signing in with Google', on(o.providers.includes('google'))], ['Signing in with Apple', on(o.providers.includes('apple'))], ['Selling paid plans', o.payments === 'test' ? '<span class="tag">Test mode</span>' : on(o.payments === 'on')], ['Push notifications from the server', '<span class="tag">Not built</span>'], ['Instructors and taught courses', '<span class="tag">Not built</span>']])}
      ${o.help ? `<p><button type="button" class="link-btn" data-view="help">${n(o.help)} open request${o.help === 1 ? '' : 's'} for help</button></p>` : ''}<p class="help">Private questions and messages go to the administration’s mailbox. The server keeps only how many there were, never their words.</p>`;
  }],
  members: ['Members', async () => `<form class="inline-form" data-find><label class="sr" for="m-q">Search by email or name</label><input id="m-q" type="search" maxlength="100" placeholder="Search by email or name"><button class="btn btn-primary" type="submit">Search</button></form><div data-list></div><div data-one></div>`, members],
  help: ['Help requests', async () => '<div class="admin-nav"><button type="button" data-status="open" aria-current="true">Open</button><button type="button" data-status="closed">Closed</button></div><p class="help">Written by members to the administration about their account. Opening this list is written in the activity log. Answer by email, then close the request.</p><div data-help></div>', help],
  billing: ['Payments and prices', async () => {
    const { prices: p, report: r, open: now } = await get('billing'); const label = p.provider ? `${esc(p.provider)}${p.test ? ', test mode' : ''}` : 'Not connected';
    return `${stats([[n(r.subscriptions.filter((s) => ['active', 'trialing', 'past_due'].includes(s.status)).reduce((a, s) => a + s.n, 0)), 'running memberships'], [pounds(r.month), 'received in 30 days, after refunds']])}
      ${facts('State of selling', [['Payment provider', label], ['Allowed on the server (PAYMENTS_OPEN)', p.allowed ? 'Yes' : 'No'], ['Switched on here', now.sellingSwitch ? 'Yes' : 'No']])}${p.provider ? '' : '<p class="standing is-warn">Nothing can be bought until the provider’s access token and webhook secret are set on the server. See docs/ACCOUNTS.md.</p>'}
      <h2>Prices</h2><p class="help">What the plans page shows. A price can only be offered with a product at the provider that costs exactly the same, with tax included.</p><div class="admin-prices">${['plus', 'family'].flatMap((plan) => ['month', 'year'].map((period) => p.rows.find((x) => x.plan === plan && x.period === period) ?? { plan, period, amount: null, active: false })).map((x) => `<form class="card admin-form" data-price="${x.plan}:${x.period}"><h3>${PLANS[x.plan]}, each ${x.period}</h3><div class="field"><label for="a-${x.plan}-${x.period}">Price in pounds</label><input id="a-${x.plan}-${x.period}" name="amount" inputmode="decimal" value="${x.amount ? (x.amount / 100).toFixed(2) : ''}"></div><div class="field"><label for="p-${x.plan}-${x.period}">Product number at the provider</label><input id="p-${x.plan}-${x.period}" name="product" value="${esc(x.product ?? '')}" maxlength="64" autocomplete="off"></div><label class="check"><input type="checkbox" name="active"${x.active ? ' checked' : ''}><span>Show this price on the plans page</span></label><button class="btn btn-primary btn-small" type="submit">Save this price</button></form>`).join('')}</div>
      <h2>Memberships</h2>${r.subscriptions.length ? table('Memberships', ['Plan', 'State', 'How many'], r.subscriptions.map((s) => [esc(PLANS[s.plan] ?? s.plan), esc(s.status), n(s.n)])) : '<p class="empty">None yet.</p>'}
      <h2>Payments</h2>${r.payments.length ? table('Payments', ['When', 'Amount', 'Returned', 'State', 'Member'], r.payments.map((x) => [esc(time(x.paid_at)), esc(pounds(x.amount, x.currency)), x.refunded ? esc(pounds(x.refunded, x.currency)) : '–', esc(x.status), x.user_id ? `<button type="button" class="link-btn" data-open="${esc(x.user_id)}">${esc(x.user_id.slice(0, 8))}</button>` : 'Deleted account'])) : '<p class="empty">None yet.</p>'}
      <h2>Messages from the provider</h2>${r.events.length ? table('Messages from the provider', ['When', 'Message', 'Result'], r.events.map((x) => [esc(time(x.received_at)), esc(x.type), esc(x.result ?? '')])) : '<p class="empty">None yet.</p>'}`;
  }, billing],
  problems: ['Problems', async () => {
    const p = await get('problems'); const list = (rows) => (rows.length ? table('Problems', ['When', 'What happened'], rows.map((r) => [esc(time(r.at)), esc(r.detail)])) : '<p class="empty">Nothing in the last 60 days.</p>');
    return `<p>What went wrong in the last 60 days, without passwords, questions or answers.</p><h2>Signing in</h2>${list(p.signIn)}<h2>Server, Guide and email</h2>${list(p.system)}<h2>Payments</h2>${list(p.payment)}`;
  }],
  cms: [cms.title, cms.html, () => cms.wire(kit)],
  plans: [rules.title, () => rules.html(kit), () => rules.wire(kit)],
  content: ['Texts in the code', async () => {
    const c = await get('content');
    return `<p>Religious text lives in the website’s files, so that every change is recorded and checked against the sources before it is published. This is the state of what is published now.</p>${table('Content', ['Kind', 'Items', 'Reviewed by a scholar', 'File'], c.kinds.map((k) => [esc(k.name), n(k.total), k.reviewed === null ? esc(k.note) : `${n(k.reviewed)} of ${n(k.total)}`, `<code>${esc(k.file)}</code>`]))}
      <h2>Waiting for review</h2><p class="help">${n(c.waiting.length)} articles have no reviewer yet. To record one, add the reviewer’s name, role and date in <code>src/content/articles.mjs</code>.</p><details><summary>Show the list</summary><ul class="admin-list">${c.waiting.map((a) => `<li><a href="${esc(a.url)}">${esc(a.title)}</a></li>`).join('')}</ul></details>`;
  }],
  usage: ['Usage and costs', async () => {
    const u = await get('usage?days=30'); const sum = (k) => u.days.reduce((a, d) => a + (d[k] ?? 0), 0); const answered = sum('guide_answers');
    return `${stats([[n(sum('guide_questions')), 'questions in 30 days'], [n(sum('tokens_in')), 'tokens in'], [n(sum('tokens_out')), 'tokens out'], [gbp(sum('cost')), 'estimated cost'], [answered ? gbp(sum('cost') / answered) : '–', 'per answer']])}
      <p class="help">Estimated from ${gbp(u.prices.in)} per million tokens in and ${gbp(u.prices.out)} out. Google charges in dollars, counted here at £${u.prices.rate} each. Google’s bill is what counts.${u.kept ? '' : ' These numbers are lost when the server restarts, because there is no database.'}</p>
      ${table('Usage by day', ['Day', 'Questions', 'Answers', 'Failed', 'Tokens in', 'Tokens out', 'Cost', 'Emails', 'New accounts'], u.days.filter((d, i) => i < 7 || Object.keys(d).length > 2).map((d) => [esc(d.day), n(d.guide_questions), n(d.guide_answers), n(d.guide_failures), n(d.tokens_in), n(d.tokens_out), gbp(d.cost), n((d.private_questions ?? 0) + (d.contact_messages ?? 0)), n(d.accounts_created)]))}`;
  }],
  settings: ['Settings', async () => {
    const { guide: g, switches: w } = await get('settings');
    return `<form class="card admin-form" data-switches><h3>Accounts and plans</h3><label class="check"><input type="checkbox" name="registration"${w.registration ? ' checked' : ''}><span><strong>New accounts can be created</strong><br>When this is off, members can still sign in.</span></label><label class="check"><input type="checkbox" name="selling"${w.selling ? ' checked' : ''}><span><strong>Paid plans can be bought</strong><br>Also needs the payment provider and PAYMENTS_OPEN on the server. Members who already pay are not affected.</span></label><button class="btn btn-primary" type="submit">Save</button></form>
      <form class="card admin-form" data-guide-set><h3>A.D.S Guide</h3><label class="check"><input type="checkbox" name="paused"${g.paused ? ' checked' : ''}><span><strong>Pause the Guide</strong><br>Visitors see the closest hadiths, but no written answers. Nothing is sent to Google.</span></label>
      <div class="field"><label for="g-n">Most questions a day, for everyone together</label><input id="g-n" name="n" type="number" min="0" max="${g.ceiling}" value="${g.dailyTotal}" inputmode="numeric"><p class="help">From 0 to ${n(g.ceiling)}. The upper limit is GUIDE_DAILY_TOTAL on the server, so that nobody can raise the bill from here.</p></div><button class="btn btn-primary" type="submit">Save</button></form>
      ${table('Set on the server', ['Set on the server', 'Value'], [['Gemini key', g.keySet ? 'Set' : 'Missing'], ['Writes the answer', `<code>${esc(g.models.answer)}</code>`], ['Plans the search', `<code>${esc(g.models.planner)}</code>`], ['Backup', `<code>${esc(g.models.fallback)}</code>`], ['Questions per visitor a day', n(g.perVisitorDay)]])}`;
  }, () => { const w = $('[data-switches]'); w.addEventListener('submit', async (e) => { e.preventDefault(); try { await put('switches', { registration: w.registration.checked, selling: w.selling.checked }); me = await get('overview'); say('Saved. It applies at once.'); } catch (err) { say(err.message, true); } }); const f = $('[data-guide-set]'); f.addEventListener('submit', async (e) => { e.preventDefault(); try { await put('settings', { paused: f.paused.checked, dailyTotal: Number(f.n.value) }); say('Saved. It applies at once.'); } catch (err) { say(err.message, true); } }); }],
  audit: ['Activity log', async () => { const { rows } = await get('audit'); return rows.length ? table('Activity log', ['When', 'Who', 'What', 'Detail'], rows.map((r) => [esc(time(r.at)), esc(r.actor), esc(r.action), esc(r.detail)])) : '<p class="empty">Nothing has been changed yet.</p>'; }],
};

function members() {
  const list = $('[data-list]'); let page = 1; let q = '';
  const load = async () => {
    const r = await get(`members?q=${encodeURIComponent(q)}&page=${page}`); const edit = me.may.includes('roles'); const give = me.may.includes('plans');
    const pick = (m, kind, all, value) => ((kind === 'role' ? edit : give) && !m.fixed ? `<select data-${kind}="${esc(m.id)}" aria-label="${kind === 'role' ? 'Role' : 'Plan'} of ${esc(m.email)}">${Object.entries(all).map(([k, v]) => `<option value="${k}"${k === value ? ' selected' : ''}>${v}</option>`).join('')}</select>` : esc(all[value]));
    list.innerHTML = r.rows.length ? `${table('Members', ['Email', 'Joined', 'Last visit', 'Plan', 'Role', 'Number'], r.rows.map((m) => [`<button type="button" class="link-btn admin-mail" data-open="${esc(m.id)}">${esc(m.email)}</button>`, esc(m.created), esc(m.seen ?? '–'), pick(m, 'plan', PLANS, m.plan), pick(m, 'role', ROLES, m.role), `<code>${esc(m.id.slice(0, 8))}</code>`]))}<p class="btn-row"><button type="button" class="btn btn-quiet btn-small" data-page="-1"${page === 1 ? ' disabled' : ''}>Newer</button><button type="button" class="btn btn-quiet btn-small" data-page="1"${r.more ? '' : ' disabled'}>Older</button></p><p class="help">A new role signs that person out. Plans given here last 30 days and involve no payment.</p>` : '<p class="empty">No account matches.</p>';
  };
  const safely = (f) => f().catch((e) => say(e.message, true)); if (wanted) { const w = wanted; wanted = null; safely(() => one(w)); }
  $('[data-find]').addEventListener('submit', (e) => { e.preventDefault(); q = $('#m-q').value.trim(); page = 1; safely(load); });
  list.addEventListener('click', (e) => { const b = e.target.closest('[data-page]'); if (b) { page += Number(b.dataset.page); safely(load); } });
  list.addEventListener('change', (e) => {
    const kind = e.target.dataset.role ? 'role' : 'plan'; const id = e.target.dataset[kind]; const who = $('.admin-mail', e.target.closest('tr')).textContent;
    if (!confirm(kind === 'role' ? `Make ${who} ${ROLES[e.target.value]}?` : `Give ${who} the ${PLANS[e.target.value]} plan?`)) { safely(load); return; }
    safely(async () => { try { await put(`members/${id}/${kind}`, { [kind]: e.target.value }); say('Saved.'); } finally { await load(); } });
  });
  return load();
}

let wanted = null; // a member to show, chosen from the payments or the help requests
/** What is needed to help one person with their account. Nothing about their worship, library or conversations is sent here. */
async function one(id) {
  const box = $('[data-one]'); const m = await get(`members/${id}`); const s = m.subscription; const WAY = { subscription: 'paid', family: 'a seat in a family plan', granted: 'given here', trial: 'free trial', none: '' };
  box.innerHTML = `<h2 tabindex="-1">${esc(m.email)}</h2>${facts('Member', [['Name', esc(m.name || '–')], ['Language', m.lang === 'ar' ? 'Arabic' : 'English'], ['Joined', esc(m.created)], ['Last visit', esc(m.seen ?? '–')], ['Signs in with', esc(['an emailed code', ...(m.hasPassword ? ['a password'] : []), ...m.ways.map((w) => ({ google: 'Google', apple: 'Apple' })[w])].join(', '))], ['Devices signed in', n(m.devices)], ['Plan', `${esc(PLANS[m.membership.plan] ?? m.membership.plan)}${WAY[m.membership.via] ? `, ${WAY[m.membership.via]}` : ''}${m.membership.until ? ` until ${esc(day(m.membership.until))}` : ''}`], ...(s ? [['Subscription', `${esc(PLANS[s.plan] ?? s.plan)}, each ${esc(s.period)}, ${esc(s.status)}${s.endsAtRenewal ? ', ends at renewal' : ''}, access until ${esc(day(s.accessUntil))}`]] : []), ['Family seats used', n(m.seats)], ['Number', `<code>${esc(m.id)}</code>`]])}
    ${m.payments.length ? table('Payments of this member', ['When', 'Amount', 'Returned', 'State'], m.payments.map((x) => [esc(time(x.paid_at)), esc(pounds(x.amount, x.currency)), x.refunded ? esc(pounds(x.refunded, x.currency)) : '–', esc(x.status)])) : ''}
    <p class="btn-row">${me.may.includes('billing') ? '<button type="button" class="btn btn-quiet btn-small" data-check>Ask the payment provider again</button>' : ''}<button type="button" class="btn btn-quiet btn-small" data-shut>Close</button></p><p class="help">Refunds are made at the payment provider. This page follows by itself. Opening a member is written in the activity log.</p>`;
  $('h2', box).focus(); $('[data-shut]', box).addEventListener('click', () => { box.innerHTML = ''; }); $('[data-check]', box)?.addEventListener('click', async (e) => { e.target.disabled = true; try { await post(`members/${id}/refresh`); await one(id); say('Checked with the payment provider.'); } catch (err) { say(err.message, true); e.target.disabled = false; } });
}
function help() {
  const TOPIC = { sign_in: 'Signing in', membership: 'Membership or a payment', data: 'Their data', other: 'Something else' }; const box = $('[data-help]'); let status = 'open';
  const load = async () => { const { rows } = await get(`help?status=${status}`); box.innerHTML = rows.length ? rows.map((r) => `<article class="card admin-ask"><p class="help">${esc(time(r.at))}, ${esc(TOPIC[r.topic] ?? r.topic)}</p><p class="admin-words" dir="auto">${esc(r.text)}</p><p class="btn-row"><a class="btn btn-primary btn-small" href="mailto:${encodeURIComponent(r.email)}?subject=${encodeURIComponent('Your question to A.D.S Islam')}">Answer by email</a><button type="button" class="btn btn-quiet btn-small" data-open="${esc(r.member)}">${esc(r.email)}</button><button type="button" class="btn btn-quiet btn-small" data-done="${esc(r.id)}">${status === 'open' ? 'Close' : 'Open again'}</button></p></article>`).join('') : '<p class="empty">Nothing here.</p>'; };
  body.querySelector('.admin-nav').addEventListener('click', (e) => { const b = e.target.closest('[data-status]'); if (!b) return; status = b.dataset.status; for (const x of $$('[data-status]')) x.toggleAttribute('aria-current', x === b); load().catch((x) => say(x.message, true)); });
  box.addEventListener('click', async (e) => { const b = e.target.closest('[data-done]'); if (!b) return; b.disabled = true; try { await put(`help/${b.dataset.done}`, { closed: status === 'open' }); await load(); say('Saved.'); } catch (x) { say(x.message, true); b.disabled = false; } }); return load();
}
function billing() {
  for (const f of $$('[data-price]')) f.addEventListener('submit', async (e) => { e.preventDefault(); const [plan, period] = f.dataset.price.split(':'); const amount = Math.round(Number(f.amount.value.replace(',', '.')) * 100); const b = $('[type=submit]', f); b.disabled = true; try { await put('billing/price', { plan, period, amount, product: f.product.value.trim() || null, active: f.active.checked }); say(`Saved: ${PLANS[plan]} costs ${pounds(amount)} each ${period}.`); } catch (x) { say(x.message, true); } finally { b.disabled = false; } });
}

async function open(id) {
  $$('button', nav).forEach((b) => { if (b.dataset.view === id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); say('');
  const [title, html, wire] = VIEWS[id]; body.innerHTML = '<p class="empty">Loading…</p>';
  try { const h = await html(); body.innerHTML = `<h2 class="admin-title">${title}</h2>${h}`; await wire?.(); } catch (e) { refuse(e); }
}
function refuse(e) {
  const code = e.code === 'fresh_code'; nav.hidden = nav.hidden || e.status === 401 || code;
  body.innerHTML = `<div class="empty"><p>${esc(code ? 'These pages need a sign-in with an emailed code. It counts for 12 hours.' : e.status === 401 ? 'Please sign in first.' : e.status === 403 ? 'This part is for the administration.' : 'The server could not be reached. It may be waking up, so please try again in a minute.')}</p>${code ? '<p class="btn-row"><button type="button" class="btn btn-primary" data-mail-me>Email me a code</button></p><form class="inline-form" data-mail-code hidden><label class="sr" for="ad-code">Six-digit code</label><input id="ad-code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="Six-digit code"><button class="btn btn-primary" type="submit">Continue</button></form>' : `<p class="btn-row"><a class="btn btn-primary" href="${e.status === 401 ? '/sign-in?next=/admin' : '/account'}">${e.status === 401 ? 'Sign in' : 'Account and settings'}</a></p>`}</div>`; if (!code) return;
  const { email } = session(); $('[data-mail-me]').addEventListener('click', async (x) => { x.target.disabled = true; try { await api('/account/code', { method: 'POST', body: { email, why: 'in', lang: 'en' } }); $('[data-mail-code]').hidden = false; $('#ad-code').focus(); say(`A code was sent to ${email}.`); } catch (err) { say(err.message, true); x.target.disabled = false; } });
  $('[data-mail-code]').addEventListener('submit', async (x) => { x.preventDefault(); try { const r = await api('/account/session', { method: 'POST', body: { email, code: $('#ad-code').value.replace(/\D/g, '') } }); keep({ ...session(), token: r.token }); location.reload(); } catch (err) { say(err.message, true); } });
}
const go = (id) => { history.replaceState(null, '', `#${id}`); open(id); };
body.addEventListener('click', (e) => { const v = e.target.closest('[data-view]'); if (v) { go(v.dataset.view); return; } const m = e.target.closest('[data-open]'); if (!m) return; if ($('[data-one]')) one(m.dataset.open).catch((x) => say(x.message, true)); else { wanted = m.dataset.open; go('members'); } });
if (!token) refuse({ status: 401 }); else {
  try { me = await get('overview'); if (me.may.includes('content')) me.may.push('cms'); nav.innerHTML = Object.keys(VIEWS).filter((k) => me.may.includes(k)).map((k) => `<button type="button" data-view="${k}">${VIEWS[k][0]}</button>`).join(''); nav.hidden = false; nav.addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b) go(b.dataset.view); }); const want = location.hash.slice(1); await open(me.may.includes(want) && VIEWS[want] ? want : 'overview'); } catch (e) { refuse(e); }
}
