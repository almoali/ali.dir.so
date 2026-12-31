// What each plan may do. Worship and learning basics are never behind a plan, and no administrator can put
// them there. A benefit is listed here only when the server really provides it, and the plans page reads this list.
export const PLANS = ['free', 'plus', 'family']; // from the smallest to the largest
export const PERIODS = ['month', 'year'];
export const ESSENTIAL = ['prayer_times', 'prayer_alerts', 'qibla', 'quran', 'hadith', 'duas', 'tasbih', 'names', 'prayer_record', 'calendar', 'ramadan', 'fasting', 'quran_plan', 'memorisation', 'time_left', 'between_prayers', 'evening_check', 'missed_prayers', 'focus', 'similar_verses_starter', 'learning_paths', 'guide', 'private_question', 'sync', 'conversations', 'library', 'export', 'delete_account'];
/** `plans` is who has it to begin with. `may` is where an administrator can move it. */
export const EXTRA = {
  guide_more_questions: { plans: ['plus', 'family'], may: ['plus', 'family'] },
  insights: { plans: ['plus', 'family'], may: ['free', 'plus', 'family'] },
  similar_verses_all: { plans: ['plus', 'family'], may: ['free', 'plus', 'family'] },
  family_seats: { plans: ['family'], may: ['family'] },
};
export const FAMILY_SEATS = 5; // besides the person who pays, unless an administrator chose another number

/** The only place that decides what a plan may use. Unknown plans and features are refused. */
export const allowed = (plan, feature, chosen = {}) => ESSENTIAL.includes(feature) || (!!EXTRA[feature] && EXTRA[feature].may.includes(plan) && (chosen[feature] ?? EXTRA[feature].plans).includes(plan));
