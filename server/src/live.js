// Tells a person's other open devices that something changed, so that they read it again. Only the kind of
// change travels here, never what it is. The greeting says which copy the account holds, so that a device that missed something
// while its line was closed knows at once.
const EACH = 6; const ALL = 2000;
export function createLive() {
  const open = new Map(); let n = 0;
  return {
    /** Keeps the answer open. Returns false when there are too many, and the device goes on asking now and then. */
    join(user, sid, res) {
      const mine = open.get(user) ?? new Set(); if (n >= ALL) return false; if (mine.size >= EACH) [...mine][0].res.end(); // the oldest one makes room
      const me = { sid, res }; mine.add(me); open.set(user, mine); n++;
      res.set({ 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' });
      const beat = setInterval(() => res.write('\n'), 25_000); beat.unref?.(); const rest = setTimeout(() => res.end(), 30 * 60_000); rest.unref?.(); // opened again by the page, which also checks the sign-in again
      res.on('close', () => { clearInterval(beat); clearTimeout(rest); if (mine.delete(me)) n--; if (!mine.size && open.get(user) === mine) open.delete(user); }); return true;
    },
    /** Said after joining, so that a change made in between is not lost. */
    greet(res, rev) { if (!res.writableEnded && !res.destroyed) res.write(`${JSON.stringify({ type: 'hello', rev })}\n`); },
    /** `from` is the device that made the change. It knows already. */
    tell(user, type, from) { for (const x of open.get(user) ?? []) if (x.sid !== from) x.res.write(`${JSON.stringify({ type })}\n`); },
    /** After signing out a device or deleting an account, its open line ends too. */
    end(user, keep) { for (const x of [...open.get(user) ?? []]) if (x.sid !== keep) x.res.end(); },
    count: () => n,
  };
}
