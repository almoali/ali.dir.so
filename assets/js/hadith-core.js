// Hadith lookup shared by the library page and site search.
import { load } from './ui.js';
import { SearchIndex } from './lib/search.js';
import { foldLatin } from './lib/text.js';

let ready;
export function hadiths() {
  ready ??= load('hadith/index').then((rows) => {
    const byId = new Map(); const byRef = new Map(); const index = new SearchIndex();
    for (const [id, title, titleAr, grade, cite, refs, shard, extra, forty] of rows) {
      const h = { id: String(id), title, titleAr, grade, cite, shard, forty };
      byId.set(h.id, h);
      for (const r of refs.split(' ')) if (r) { byRef.set(r, h); const plain = r.replace(/[a-z]$/, ''); if (!byRef.has(plain)) byRef.set(plain, h); }
      index.add(h.id, 'h', [[title, 3], [titleAr, 3], [extra, 1], [cite, 0.5]]);
    }
    index.finish();
    return { byId, byRef, index };
  }).catch((e) => { ready = null; throw e; });
  return ready;
}
const COLL = [['bukhari', /bukh?ari/], ['muslim', /muslim/], ['abudawud', /ab[iu]? ?da(w|oo|wo|wu)?d/], ['tirmidhi', /tirmi(dh|z|d)i/], ['nasai', /nasai/], ['ibnmajah', /maja/], ['malik', /malik|muwatta/]];
export async function find(q, limit = 30) {
  const db = await hadiths();
  const f = foldLatin(q);
  const num = /(\d+[a-z]?)\s*$/.exec(f);
  if (num) { const c = COLL.find(([, re]) => re.test(f)); if (c) { const h = db.byRef.get(`${c[0]}:${num[1]}`); return { exact: true, collection: c[0], number: num[1], hits: h ? [h] : [] }; } }
  const nw = /nawawi\D*(\d+)/.exec(f);
  if (nw) { const h = [...db.byId.values()].find((x) => x.forty === Number(nw[1])); if (h) return { exact: true, hits: [h] }; }
  return { hits: db.index.search(q, { limit }).filter((x) => x.coverage > 0.3).map((x) => db.byId.get(x.id)) };
}
export async function full(id) {
  const db = await hadiths(); const h = db.byId.get(String(id));
  if (!h) return null;
  return { ...h, ...(await load(`hadith/${h.shard}`))[h.id] };
}
