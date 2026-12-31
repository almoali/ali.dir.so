// A.D.S Family: the person who pays gives seats to others. Everyone keeps an account of their own.
// The two sides see each other's name and email address, and nothing else.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { emailOk } from './accounts.js';
import { tx } from './db.js';
import { letter } from './emails.js';
import { PublicError, invalid } from './errors.js';
import { FAMILY_SEATS, allowed } from './plans.js';

const DAY = 864e5; const sha = (v) => createHash('sha256').update(String(v)).digest('base64url');
const gone = () => new PublicError(404, 'invitation', 'This invitation has expired or was withdrawn. Ask for a new one.');

export function createFamily({ accounts, mailer, site, contact, now = () => Date.now() }) {
  const { db } = accounts; const at = (ms) => new Date(ms).toISOString(); const one = async (sql, p, c = db) => (await c.query(sql, p)).rows[0];
  const owns = async (s) => { if (!allowed((await accounts.membership.own(s.id)).plan, 'family_seats')) throw new PublicError(403, 'plan', 'Seats for your family are part of A.D.S Family.'); };
  const found = async (token) => { const r = await one('SELECT f.id, f.owner_id, f.email, u.name, u.email AS from FROM family_seats f JOIN users u ON u.id = f.owner_id WHERE f.token_hash = $1 AND f.member_id IS NULL AND f.invited_at > $2', [sha(token), at(now() - 14 * DAY)]); if (!r) throw gone(); return r; };
  return {
    async of(user) {
      const seats = (await db.query('SELECT f.id, f.email, f.joined_at, f.invited_at, m.name, m.email AS now FROM family_seats f LEFT JOIN users m ON m.id = f.member_id WHERE f.owner_id = $1 ORDER BY f.invited_at', [user])).rows.map((r) => ({ id: r.id, email: r.now ?? r.email, name: r.name ?? '', joined: !!r.joined_at, expired: !r.joined_at && new Date(r.invited_at).getTime() < now() - 14 * DAY }));
      const mine = await one('SELECT u.name, u.email FROM family_seats f JOIN users u ON u.id = f.owner_id WHERE f.member_id = $1', [user]); return { seats, max: FAMILY_SEATS, member: mine ?? null };
    },
    async invite(s, raw) {
      await owns(s); if (!emailOk(raw)) throw invalid('Enter an email address, for example name@example.com.'); const email = raw.trim().toLowerCase(); if (email === s.email) throw invalid('That is your own address.');
      const token = randomBytes(32).toString('base64url');
      await tx(db, async (c) => {
        await c.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [s.id]); // one invitation at a time, so the number of seats holds
        const have = await one('SELECT member_id FROM family_seats WHERE owner_id = $1 AND email = $2', [s.id, email], c); if (have?.member_id) throw invalid('This person already has a seat.');
        if (!have && Number((await one('SELECT count(*) AS n FROM family_seats WHERE owner_id = $1', [s.id], c)).n) >= FAMILY_SEATS) throw new PublicError(409, 'full', `All ${FAMILY_SEATS} seats are taken. Remove one first.`);
        await c.query('INSERT INTO family_seats (id, owner_id, email, token_hash, invited_at) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (owner_id, email) DO UPDATE SET token_hash = $4, invited_at = $5', [randomUUID(), s.id, email, sha(token), at(now())]);
      });
      await mailer.send({ to: email, ...letter('invite', s.lang, { from: s.name || s.email, link: `${site}${s.lang === 'ar' ? '/ar' : ''}/account#family=${token}` }), ...(contact ? { replyTo: contact } : {}) });
    },
    async look(s, token) { const r = await found(token); return { from: r.name || r.from, address: r.from, forYou: r.email === s.email }; },
    async accept(s, token) {
      const r = await found(token); if (r.owner_id === s.id) throw invalid('That is your own invitation.'); if (r.email !== s.email) throw new PublicError(403, 'other_address', 'This invitation was sent to another email address. Sign in with that one, or ask for a new invitation.');
      if (await one('SELECT 1 FROM family_seats WHERE member_id = $1', [s.id])) throw new PublicError(409, 'has_seat', 'You already have a seat in a family. Leave it first.');
      if (!(await one('UPDATE family_seats SET member_id = $2, joined_at = $3, token_hash = NULL WHERE id = $1 AND member_id IS NULL RETURNING id', [r.id, s.id, at(now())]))) throw gone();
    },
    async remove(user, seat) { await db.query('DELETE FROM family_seats WHERE owner_id = $1 AND id::text = $2', [user, String(seat)]); },
    async leave(user) { await db.query('DELETE FROM family_seats WHERE member_id = $1', [user]); },
  };
}
