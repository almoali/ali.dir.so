// Memberships. Nothing is sold yet: there is no payment code, and everyone is on the free plan
// unless an administrator grants another one. Worship and learning basics are never behind a plan.
export const PLANS = ['free', 'plus', 'family', 'academy'];
export const ESSENTIAL = ['prayer_times', 'qibla', 'quran', 'hadith', 'duas', 'calendar', 'ramadan', 'fasting', 'quran_plan', 'memorisation', 'learning_paths', 'guide', 'private_question', 'sync', 'export', 'delete_account'];
const EXTRA = { guide_more_questions: ['plus', 'family', 'academy'], family_space: ['family', 'academy'], taught_courses: ['academy'] };

/** The plan someone has right now. An expired or unknown one is the free plan. */
export const planNow = (row, now = Date.now()) => (row && PLANS.includes(row.plan) && (!row.expires_at || new Date(row.expires_at).getTime() > now) ? row.plan : 'free');
/** The only place that decides what a plan may use. Unknown features are refused. */
export const allowed = (plan, feature) => ESSENTIAL.includes(feature) || !!EXTRA[feature]?.includes(plan);
export const extrasOf = (plan) => Object.keys(EXTRA).filter((f) => allowed(plan, f));
