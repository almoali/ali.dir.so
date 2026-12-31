// The Quran by page, in small files that are also what "keep for offline" saves.
import { load } from './ui.js';
export const PER_FILE = 20;
export const fileFor = (page) => `mushaf/${Math.floor((page - 1) / PER_FILE)}`;
/** [[surah, verse, arabic, english], …] */
export const pageVerses = async (page) => (await load(fileFor(page)))[(page - 1) % PER_FILE];
export const table = () => load('mushaf/index');
const before = (x, s, a) => x[0] < s || (x[0] === s && x[1] <= a);
/** The page a verse is on. */
export function pageOf(pages, s, a) { let lo = 0; let hi = pages.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (before(pages[mid], s, a)) lo = mid; else hi = mid - 1; } return lo + 1; }
export async function verses(s, a, b) {
  const { pages } = await table(); const from = pageOf(pages, s, a); const last = pageOf(pages, s, b); const out = [];
  for (let p = from; p <= last; p++) out.push(...(await pageVerses(p)).filter((v) => v[0] === s && v[1] >= a && v[1] <= b));
  return out;
}
