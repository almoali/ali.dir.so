// Pages that exist in Arabic. The rest link to the English version, marked as such.
/** Collections as the Arabic pages name them. Longer names first, because the scripts replace them in this order. */
export const BOOKS = {
  'Sahih al-Bukhari': 'صحيح البخاري', 'Sahih Muslim': 'صحيح مسلم', 'Sunan Abi Dawud': 'سنن أبي داود', 'Sunan Abu Dawud': 'سنن أبي داود', "Jami' at-Tirmidhi": 'جامع الترمذي', 'Jami’ at-Tirmidhi': 'جامع الترمذي', "Sunan an-Nasa'i": 'سنن النسائي', 'Sunan an-Nasa’i': 'سنن النسائي', 'Sunan Ibn Majah': 'سنن ابن ماجه', 'Musnad Ahmad': 'مسند أحمد', 'Muwatta Malik': 'موطأ مالك',
  'al-Bukhari': 'البخاري', Bukhari: 'البخاري', Muslim: 'مسلم', 'Abi Dawud': 'أبو داود', 'Abu Dawud': 'أبو داود', 'at-Tirmidhi': 'الترمذي', "an-Nasa'i": 'النسائي', 'an-Nasa’i': 'النسائي', 'Ibn Majah': 'ابن ماجه', 'Ibn Khuzaymah': 'ابن خزيمة', 'ad-Darimi': 'الدارمي', Ahmad: 'أحمد', 'Our article': 'مقال من موقعنا',
};
export const AR = ['/', '/aboutquran', '/mushaf', '/plan', '/memorise', '/duas', '/prayer', '/calendar', '/ramadan', '/thirty-days', '/journey', '/life-map', '/guide', '/account', '/sign-in', '/register', '/plans', '/library', '/contact', '/about', '/privacy', '/terms', '/lessons', '/daily', '/tasbih', '/names', '/similar-verses', '/between-prayers', '/evening', '/missed-prayers', '/focus', '/listen', '/progress'];
export const arUrl = (path) => (path === '/' ? '/ar/' : `/ar${path}`);
