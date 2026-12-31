// The administration page. It only shows what the server sends; every check is made there.
import { $, $$, api, esc, icon } from './ui.js';
import { session } from './sync.js';

const body = $('[data-admin-body]'); const nav = $('[data-admin-nav]'); const msg = $('[data-admin-msg]'); const token = session()?.token;
const say = (text, bad) => { msg.textContent = text; msg.className = `form-msg ${bad ? 'is-bad' : 'is-ok'}`; };
const get = (p) => api(`/admin/${p}`, { token }); const put = (p, b) => api(`/admin/${p}`, { method: 'PUT', token, body: b });
const n = (x) => Number(x ?? 0).toLocaleString('en-GB'); const gbp = (x) => `£${Number(x ?? 0).toFixed(x && x < 1 ? 3 : 2)}`;
const stats = (list) => `<div class="admin-stats">${list.map(([v, l]) => `<p class="stat"><b>${esc(v)}</b>${esc(l)}</p>`).join('')}</div>`;
const table = (label, head, rows) => `<div class="table-scroll" tabindex="0" role="region" aria-label="${esc(label)}"><table class="admin-table"><thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
const PLANS = { free: 'Free', plus: 'Plus', family: 'Family', academy: 'Academy' }; const ROLES = { member: 'Member', support: 'Support', editor: 'Editor', admin: 'Admin' };
let me = null;

const VIEWS = {
  overview: ['Overview', async () => {
    const o = me; const on = (x) => (x ? `<span class="tag is-on">${icon('check')}On</span>` : '<span class="tag">Off</span>');
    return `${stats([[n(o.members.total), 'accounts'], [n(o.members.week), 'new in 7 days'], [n(o.members.active), 'visited in 30 days'], [n(o.week.questions), 'Guide questions in 7 days'], [n(o.week.private), 'private questions in 7 days'], [n(o.week.contact), 'contact messages in 7 days'], [gbp(o.week.cost), 'estimated Gemini cost in 7 days']])}
      ${o.week.mailFailures ? `<p class="standing is-warn">${icon('alert')}<span>${n(o.week.mailFailures)} emails could not be sent in the last 7 days. Check the Resend account.</span></p>` : ''}
      <h2>Services</h2>${table('Services', ['Service', 'State'], [['A.D.S Guide', on(o.features.guide)], ['Private questions and contact form', on(o.features.questions)], ['Accounts', on(o.features.accounts)], ['Payments', '<span class="tag">Not built</span>'], ['Push notifications from the server', '<span class="tag">Not built</span>'], ['Instructors and taught courses', '<span class="tag">Not built</span>']])}
      <p class="help">Private questions and messages go to the administration’s mailbox. The server keeps only how many there were, never their words.</p>`;
  }],
  members: ['Members', async () => `<form class="inline-form" data-find><label class="sr" for="m-q">Search by email</label><input id="m-q" type="search" maxlength="100" placeholder="Search by email"><button class="btn btn-primary" type="submit">Search</button></form><div data-list></div>`, members],
  content: ['Content', async () => {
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
  settings: ['Guide settings', async () => {
    const { guide: g } = await get('settings');
    return `<form class="card admin-form" data-guide-set><label class="check"><input type="checkbox" name="paused"${g.paused ? ' checked' : ''}><span><strong>Pause the Guide</strong><br>Visitors see the closest hadiths, but no written answers. Nothing is sent to Google.</span></label>
      <div class="field"><label for="g-n">Most questions a day, for everyone together</label><input id="g-n" name="n" type="number" min="0" max="${g.ceiling}" value="${g.dailyTotal}" inputmode="numeric"><p class="help">From 0 to ${n(g.ceiling)}. The upper limit is GUIDE_DAILY_TOTAL on the server, so that nobody can raise the bill from here.</p></div><button class="btn btn-primary" type="submit">Save</button></form>
      ${table('Set on the server', ['Set on the server', 'Value'], [['Gemini key', g.keySet ? 'Set' : 'Missing'], ['Writes the answer', `<code>${esc(g.models.answer)}</code>`], ['Plans the search', `<code>${esc(g.models.planner)}</code>`], ['Backup', `<code>${esc(g.models.fallback)}</code>`], ['Questions per visitor a day', n(g.perVisitorDay)]])}`;
  }, () => { const f = $('[data-guide-set]'); f.addEventListener('submit', async (e) => { e.preventDefault(); try { await put('settings', { paused: f.paused.checked, dailyTotal: Number(f.n.value) }); say('Saved. It applies at once.'); } catch (err) { say(err.message, true); } }); }],
  audit: ['Activity log', async () => { const { rows } = await get('audit'); return rows.length ? table('Activity log', ['When', 'Who', 'What', 'Detail'], rows.map((r) => [esc(new Date(r.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })), esc(r.actor), esc(r.action), esc(r.detail)])) : '<p class="empty">Nothing has been changed yet.</p>'; }],
};

function members() {
  const list = $('[data-list]'); let page = 1; let q = '';
  const load = async () => {
    const r = await get(`members?q=${encodeURIComponent(q)}&page=${page}`); const edit = me.may.includes('roles');
    const pick = (m, kind, all, value) => (edit && !m.fixed ? `<select data-${kind}="${esc(m.id)}" aria-label="${kind === 'role' ? 'Role' : 'Plan'} of ${esc(m.email)}">${Object.entries(all).map(([k, v]) => `<option value="${k}"${k === value ? ' selected' : ''}>${v}</option>`).join('')}</select>` : esc(all[value]));
    list.innerHTML = r.rows.length ? `${table('Members', ['Email', 'Joined', 'Last visit', 'Plan', 'Role', 'Number'], r.rows.map((m) => [`<span class="admin-mail">${esc(m.email)}</span>`, esc(m.created), esc(m.seen ?? '–'), pick(m, 'plan', PLANS, m.plan), pick(m, 'role', ROLES, m.role), `<code>${esc(m.id.slice(0, 8))}</code>`]))}<p class="btn-row"><button type="button" class="btn btn-quiet btn-small" data-page="-1"${page === 1 ? ' disabled' : ''}>Newer</button><button type="button" class="btn btn-quiet btn-small" data-page="1"${r.more ? '' : ' disabled'}>Older</button></p><p class="help">A new role signs that person out. Plans given here last 30 days and involve no payment.</p>` : '<p class="empty">No account matches.</p>';
  };
  const safely = (f) => f().catch((e) => say(e.message, true));
  $('[data-find]').addEventListener('submit', (e) => { e.preventDefault(); q = $('#m-q').value.trim(); page = 1; safely(load); });
  list.addEventListener('click', (e) => { const b = e.target.closest('[data-page]'); if (b) { page += Number(b.dataset.page); safely(load); } });
  list.addEventListener('change', (e) => {
    const kind = e.target.dataset.role ? 'role' : 'plan'; const id = e.target.dataset[kind]; const who = $('.admin-mail', e.target.closest('tr')).textContent;
    if (!confirm(kind === 'role' ? `Make ${who} ${ROLES[e.target.value]}?` : `Give ${who} the ${PLANS[e.target.value]} plan?`)) { safely(load); return; }
    safely(async () => { try { await put(`members/${id}/${kind}`, { [kind]: e.target.value }); say('Saved.'); } finally { await load(); } });
  });
  return load();
}

async function open(id) {
  $$('button', nav).forEach((b) => { if (b.dataset.view === id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); say('');
  const [title, html, wire] = VIEWS[id]; body.innerHTML = '<p class="empty">Loading…</p>';
  try { const h = await html(); body.innerHTML = `<h2 class="admin-title">${title}</h2>${h}`; await wire?.(); } catch (e) { refuse(e); }
}
function refuse(e) {
  const again = e.status === 401 || e.code === 'fresh_code'; nav.hidden = nav.hidden || again;
  body.innerHTML = `<div class="empty"><p>${esc(e.code === 'fresh_code' ? 'For these pages, please sign in with an emailed code. That sign-in counts for 12 hours.' : e.status === 401 ? 'Please sign in first.' : e.status === 403 ? 'This part is for the administration.' : 'The server could not be reached. It may be waking up, so please try again in a minute.')}</p><p class="btn-row"><a class="btn btn-primary" href="/account">Account</a></p></div>`;
}
if (!token) refuse({ status: 401 }); else {
  try { me = await get('overview'); nav.innerHTML = me.may.filter((k) => VIEWS[k]).map((k) => `<button type="button" data-view="${k}">${VIEWS[k][0]}</button>`).join(''); nav.hidden = false; nav.addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b) { history.replaceState(null, '', `#${b.dataset.view}`); open(b.dataset.view); } }); const want = location.hash.slice(1); await open(me.may.includes(want) && VIEWS[want] ? want : 'overview'); } catch (e) { refuse(e); }
}
