// Notable days of the Hijri year. `basis` says why the day is listed, so custom is never shown as revelation.
export const hijriMonths = [
  ['Muharram', 'محرم'], ['Safar', 'صفر'], ["Rabi' al-Awwal", 'ربيع الأول'], ["Rabi' al-Thani", 'ربيع الآخر'], ['Jumada al-Ula', 'جمادى الأولى'], ['Jumada al-Akhirah', 'جمادى الآخرة'],
  ['Rajab', 'رجب'], ["Sha'ban", 'شعبان'], ['Ramadan', 'رمضان'], ['Shawwal', 'شوال'], ["Dhul-Qa'dah", 'ذو القعدة'], ['Dhul-Hijjah', 'ذو الحجة'],
];
export const events = [
  { m: 1, d: 1, title: 'New Hijri year', text: 'The first day of the lunar year. There is no special worship reported for it.' },
  { m: 1, d: 9, title: "Tasu'a", text: 'The Prophet ﷺ intended to fast this day together with the tenth.', ref: 'h:6217', fast: true },
  { m: 1, d: 10, title: 'Ashura', text: 'The Prophet ﷺ fasted this day and told the Muslims to fast it. It is a recommended fast.', ref: 'h:10121', fast: true },
  { m: 9, d: 1, title: 'Ramadan begins', text: 'The month of fasting, in which the Quran was sent down.', ref: 'q:2:185', fast: true },
  { m: 9, d: 21, title: 'The last ten nights', text: 'Laylat al-Qadr is sought in the last ten nights, especially the odd ones.', ref: 'q:97:3' },
  { m: 10, d: 1, title: 'Eid al-Fitr', text: 'The festival that follows Ramadan. Fasting on this day is not allowed. Zakat al-fitr is due before the Eid prayer.', ref: 'h:4520' },
  { m: 12, d: 1, title: 'The ten days of Dhul-Hijjah', text: 'Days in which good deeds are especially beloved to Allah.' },
  { m: 12, d: 9, title: 'Day of Arafah', text: 'The heart of the Hajj, and a recommended fast for those who are not on pilgrimage.', ref: 'h:8288', fast: true },
  { m: 12, d: 10, title: 'Eid al-Adha', text: 'The festival of sacrifice. Fasting on this day is not allowed.' },
  { m: 12, d: 11, title: 'Days of Tashriq', text: 'The 11th to 13th: days of eating, drinking and remembering Allah.' },
];
export const ramadanNotes = [
  { title: 'Before it begins', items: ['Make up any missed fasts from last year.', 'Speak to your doctor if you take medication or have a health condition.', 'Set a realistic amount of Quran to read each day.'] },
  { title: 'Every day', items: ['Eat suhur, even a little.', 'Break the fast promptly at sunset.', 'Guard your tongue and your temper.', 'Pray at night, at home or in the mosque.'] },
  { title: 'The last ten nights', items: ['Seek Laylat al-Qadr with prayer, Quran and dua.', 'Pay zakat al-fitr before the Eid prayer.'] },
];
