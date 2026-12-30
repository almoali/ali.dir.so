// The 30-day introduction. Each day is one short reading and one small action.
// `read` points to a page on this site; `reflect` is a verified source shown in full on the day.
export const weeks = [
  { title: 'Knowing Allah', days: [1, 7] }, { title: 'Learning to pray', days: [8, 14] },
  { title: 'The Quran and the Prophet ﷺ', days: [15, 21] }, { title: 'Living it', days: [22, 30] },
];
const D = (title, read, label, action, reflect, minutes = 5) => ({ title, read, label, action, reflect, minutes });
export const days = [
  D('What Islam means', '/aboutislam#what-is-islam', 'What is Islam?', 'Write down one question you hope these thirty days will answer.', 'h:66511'),
  D('Allah is One', '/aboutislam#who-is-allah', 'Who is Allah?', 'Read Surah al-Ikhlas slowly, in any language, three times.', 'q:112:1'),
  D('The testimony of faith', '/thepillars#pillar-shahadah', 'Shahadah', 'Say the shahadah aloud and think about what each half asks of you.', 'q:47:19'),
  D('Angels, books and messengers', '/thepillars#faith-angels', 'Articles of faith', 'Name three prophets whose stories you already know something about.', 'q:2:285'),
  D('The Last Day', '/aboutislam#life-after-death', 'Life after death', 'Do one small good thing today that nobody will know about.', 'q:99:7'),
  D('Trusting Allah’s decree', '/thepillars#faith-decree', 'The divine decree', 'Think of something hard that later turned out to hold some good.', 'h:3298'),
  D('Hope and mercy', '/duas#sayyid-istighfar', 'The best way to ask forgiveness', 'Ask Allah for forgiveness in your own words. He understands every language.', 'q:39:53'),
  D('Making wudu', '/fiqh#wudu', 'How to perform wudu', 'Practise wudu once, step by step, with the page open.', 'q:5:6', 8),
  D('The five prayers', '/thepillars#pillar-salah', 'Salah', 'Look up today’s prayer times where you live.', 'h:3365'),
  D('Al-Fatihah', '/surahs/1', 'Surah al-Fatihah', 'Listen to it and follow the Arabic. Begin learning the first three verses.', 'h:65099', 8),
  D('How to pray', '/fiqh#salah', 'Prayer step by step', 'Go through the movements of two rak’ahs, even if you read from a page.', 'h:3185', 10),
  D('When each prayer begins', '/fiqh#prayer-times', 'Prayer times explained', 'Choose one prayer to guard every day this week.', 'q:4:103'),
  D('After the prayer', '/duas#tasbih', 'Tasbih after prayer', 'After one prayer today, stay seated for two quiet minutes.', 'h:10948'),
  D('When something goes wrong', '/fiqh#invalidates-salah', 'What invalidates salah?', 'If you missed prayers this week, begin again without despair.', 'h:65088'),
  D('What the Quran is', '/aboutislam#quran-and-sunnah', 'The Quran and the Sunnah', 'Pick a time and place where you will read a little each day.', 'q:15:9'),
  D('Three short surahs', '/surahs/112', 'Al-Ikhlas, al-Falaq and an-Nas', 'Choose one of the three and begin learning it.', 'h:65261'),
  D('A surah of comfort', '/surahs/93', 'Surah ad-Duha', 'Read it with the translation. Note one verse that speaks to you.', 'q:93:6'),
  D('The first revelation', '/seerah#revelation', 'The Cave of Hira', 'Read how Khadijah comforted him, and comfort someone today.', 'h:66303', 8),
  D('Patience in Makkah', '/seerah#sorrow', 'The year of sorrow and Ta’if', 'Forgive one person in your heart, even if they never ask.', 'h:6406'),
  D('The Hijrah', '/seerah#hijrah', 'The Hijrah to Madinah', 'Leave behind one habit that harms you, just for today.', 'q:9:40'),
  D('His character ﷺ', '/seerah#farewell', 'The final years', 'Choose one quality of his to practise this week.', 'h:8265'),
  D('Being good to parents', '/duas#parents', 'A dua for your parents', 'Call, visit or pray for a parent or someone who raised you.', 'q:17:23'),
  D('The tongue', '/hadith?q=backbiting', 'Hadiths on speech', 'Go one day without speaking about someone who is absent.', 'h:5326'),
  D('Anger', '/hadith?q=anger', 'Hadiths on anger', 'When you feel anger, pause, and sit down if you are standing.', 'h:4709'),
  D('Giving', '/thepillars#pillar-zakat', 'Zakat and charity', 'Give something small, privately. A kind word counts.', 'h:5512'),
  D('Fasting', '/thepillars#pillar-sawm', 'Sawm', 'If you are able, consider a voluntary fast on a Monday or Thursday.', 'q:2:183'),
  D('Hajj and the Ka’aba', '/theka3ba', 'The Ka’aba', 'Explore the model, then face the qiblah and make a dua.', 'q:3:96', 8),
  D('Why scholars differ', '/fiqh#what-is-fiqh', 'What is fiqh?', 'Find a local mosque or a teacher you could learn from in person.', 'h:64682'),
  D('Remembering Allah daily', '/duas#morning', 'Morning and evening duas', 'Learn one short dua by heart and say it tomorrow morning.', 'h:5507'),
  D('Keeping going', '/journey', 'Your journey', 'Set one small intention you can keep for the next month.', 'h:5795'),
];
