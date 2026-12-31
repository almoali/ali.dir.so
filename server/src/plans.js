// What each plan may do. Worship and learning basics are never behind a plan.
// A benefit is listed here only when the server really provides it, and the plans page reads this list.
export const PLANS = ['free', 'plus', 'family']; // from the smallest to the largest
export const PERIODS = ['month', 'year'];
export const ESSENTIAL = ['prayer_times', 'qibla', 'quran', 'hadith', 'duas', 'calendar', 'ramadan', 'fasting', 'quran_plan', 'memorisation', 'learning_paths', 'guide', 'private_question', 'sync', 'conversations', 'library', 'export', 'delete_account'];
const EXTRA = { guide_more_questions: ['plus', 'family'], family_seats: ['family'] };
export const FAMILY_SEATS = 5; // besides the person who pays

/** The only place that decides what a plan may use. Unknown plans and features are refused. */
export const allowed = (plan, feature) => ESSENTIAL.includes(feature) || !!EXTRA[feature]?.includes(plan);
export const extrasOf = (plan) => Object.keys(EXTRA).filter((f) => allowed(plan, f));
/** Questions to the Guide in a day. */
export const guideLimit = (plan, limits) => (allowed(plan, 'guide_more_questions') ? limits.perMemberDay : limits.perVisitorDay);
