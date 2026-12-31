// The free trial of A.D.S Plus. No card is asked for, nothing renews and nothing is charged: when it ends the
// account is on the free plan again, with everything still in it. The dates are kept here and nowhere else.
import { tx } from './db.js';
import { letter } from './emails.js';
import { PublicError, invalid } from './errors.js';

const DAY = 864e5; const iso = (v) => (v ? new Date(v).toISOString() : null); const ms = (v) => new Date(v).getTime();
/** The mailbox behind an address: first.last+anything@gmail.com and firstlast@gmail.com are one. */
export function mailbox(email) { const [name, host] = email.toLowerCase().split('@'); const plain = name.replace(/\+.*$/, ''); return ['gmail.com', 'googlemail.com'].includes(host) ? `${plain.replaceAll('.', '')}@gmail.com` : `${plain}@${host}`; }

export function createTrial({ accounts, mailer, rules, site, contact, now = () => Date.now() }) {
  const { db } = accounts; const at = (t) => new Date(t).toISOString(); const one = async (sql, p, c = db) => (await c.query(sql, p)).rows[0]; const mark = (email) => accounts.scramble('trial', mailbox(email));
  const no = { off: 'The free trial is not offered at the moment.', has_plan: 'You already have a membership, so there is nothing to try.', used: 'The free trial can be used once, and it was already used with this address.', paid_before: 'The free trial is for people who have not had a paid membership yet.' };
  const shown = (r) => r && { plan: r.plan, started: iso(r.started_at), ends: iso(r.ends_at), ended: iso(r.ended_at), active: !r.ended_at && ms(r.ends_at) > now(), remind: r.remind };
  async function why(s, c = db) {
    if (!rules.trial().on || !rules.on('trial', s.id)) return 'off'; if ((await accounts.membership.of(s.id)).plan !== 'free') return 'has_plan';
    if (await one('SELECT 1 FROM trials WHERE user_id = $1', [s.id], c) || await one('SELECT 1 FROM trial_marks WHERE mark = $1', [mark(s.email)], c)) return 'used';
    return rules.trial().who === 'never_paid' && await one("SELECT 1 FROM payments WHERE user_id = $1 AND status <> 'pending'", [s.id], c) ? 'paid_before' : null;
  }
  return {
    async of(user) { return shown(await one('SELECT * FROM trials WHERE user_id = $1', [user])) ?? null; },
    /** Everything a person has to know before starting. The page shows these answers and adds none of its own. */
    async offer(s) {
      const { days, remind } = rules.trial(); const price = await one("SELECT amount, currency FROM prices WHERE plan = 'plus' AND period = 'month' AND active", []);
      const open = rules.trial().on && rules.on('trial', s?.id); const reason = s ? await why(s) : open ? null : 'off';
      return { eligible: s ? !reason : null, reason, open, plan: 'plus', days, starts: at(now()), ends: at(now() + days * DAY), card: false, renews: false, charge: 0, after: price ? { amount: price.amount, currency: price.currency, period: 'month' } : null, remind, benefits: rules.extrasOf('plus') };
    },
    async start(s, { agree, remind } = {}) {
      if (agree !== true) throw invalid('Please confirm that you have read how the trial works.'); const reason = await why(s); if (reason) throw new PublicError(409, reason, no[reason]);
      const { days } = rules.trial();
      await tx(db, async (c) => { // two requests at the same moment: one of them finds the row or the mark already there
        const row = await one('INSERT INTO trials (user_id, plan, started_at, ends_at, remind) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING user_id', [s.id, 'plus', at(now()), at(now() + days * DAY), remind === true], c);
        if (!row || !(await one('INSERT INTO trial_marks (mark, used_on) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING mark', [mark(s.email), at(now()).slice(0, 10)], c))) throw new PublicError(409, 'used', no.used);
      });
      return this.of(s.id);
    },
    async stop(s) { if (!(await one('UPDATE trials SET ended_at = $2 WHERE user_id = $1 AND ended_at IS NULL AND ends_at > $2 RETURNING user_id', [s.id, at(now())]))) throw new PublicError(404, 'no_trial', 'There is no trial to end.'); return this.of(s.id); },
    async remind(user, on) { await db.query('UPDATE trials SET remind = $2 WHERE user_id = $1', [user, on === true]); return this.of(user); },
    /** The reminders that are due, one per person at most. Run every few minutes, on any number of servers. */
    async tell() {
      await db.query('DELETE FROM trial_marks WHERE used_on < $1', [at(now() - 730 * DAY).slice(0, 10)]); const steps = rules.trial().remind; if (!steps.length || !mailer) return 0; let sent = 0; const far = Math.max(...steps);
      const { rows } = await db.query('SELECT t.user_id, t.ends_at, t.told, u.email, u.lang FROM trials t JOIN users u ON u.id = t.user_id WHERE t.remind AND t.ended_at IS NULL AND t.ends_at BETWEEN $1 AND $2', [at(now() - 2 * DAY), at(now() + far * DAY)]);
      for (const r of rows) {
        const left = ms(r.ends_at) - now(); const due = steps.filter((d) => left <= d * DAY && !r.told.includes(d)); if (!due.length) continue; const d = Math.min(...due); const over = left <= 0; if (over !== (d === 0)) continue;
        if (!(await one('UPDATE trials SET told = told || $2::int[] WHERE user_id = $1 AND NOT told @> $2::int[] RETURNING user_id', [r.user_id, due]))) continue; // claimed before sending, so it is never sent twice
        const paid = (await accounts.membership.of(r.user_id)); if (paid.plan !== 'free' && paid.via !== 'trial') continue;
        try { await mailer.send({ to: r.email, ...letter(over ? 'trialOver' : 'trialSoon', r.lang, { ends: r.ends_at, link: `${site}${r.lang === 'ar' ? '/ar' : ''}/plans` }), ...(contact ? { replyTo: contact } : {}) }); sent++; } catch { await db.query('UPDATE trials SET told = $2 WHERE user_id = $1', [r.user_id, r.told]); accounts.note('mail', 'a reminder about a trial could not be sent').catch(() => {}); }
      }
      return sent;
    },
  };
}
