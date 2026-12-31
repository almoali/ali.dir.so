// The New Muslim Journey: what to do first, and what can wait. Not yet reviewed by a qualified teacher.
// `[[...]]` sources are checked against the verified datasets when the site is built.
export const stages = [
  { id: 'first-days', title: 'The first days', lead: 'Four things. Everything else can wait.', steps: [
    { id: 'begun', title: 'Know what you have begun', text: 'A person enters Islam by testifying, with belief, that none has the right to be worshipped except Allah and that Muhammad ﷺ is His Messenger. What came before is forgiven. [[q:8:38]] The Prophet ﷺ said that Islam wipes out what preceded it. [[h:3446]]', link: ['/thepillars#pillar-shahadah', 'Read about the shahadah'] },
    { id: 'wash-pray', title: 'Learn to wash and to pray', text: 'When the Prophet ﷺ sent Mu‘adh to teach people who were new to Islam, the five daily prayers came first after the testimony. [[h:3390]] Nobody knows it all on the first day. Pray beside others, or with the steps open in front of you.', link: ['/fiqh#salah', 'How to pray, step by step'], more: ['/fiqh#wudu', 'How to perform wudu'] },
    { id: 'fatihah', title: 'Start learning al-Fatihah', text: 'These seven short verses are recited in every prayer. Listen, repeat one verse at a time, and take as many days as you need.', link: ['/surahs/1', 'Open al-Fatihah'], more: ['/memorise', 'Keep track of what you know'] },
    { id: 'person', title: 'Find one person to ask', text: 'A website cannot correct your recitation or know your situation. Ask a nearby mosque who helps new Muslims. Many have someone for this.' },
  ] },
  { id: 'first-weeks', title: 'The first weeks', lead: 'Let the day take its shape around prayer.', steps: [
    { id: 'times', title: 'Set your prayer times', text: 'The times move with the sun. Choose your city, then compare with the timetable of your mosque.', link: ['/prayer', 'Set my prayer times'] },
    { id: 'intro', title: 'Begin the 30-day introduction', text: 'One short reading, one verse or hadith and one small step a day. Nothing resets if you miss a day.', link: ['/learn', 'Open the introduction'] },
    { id: 'leave', title: 'Leave what is clearly forbidden', text: 'Pork [[q:5:3]] and intoxicants [[q:5:90]] are two that come up at once. If you are dependent on something, get medical help to stop safely. Asking for help is not a failure of faith.' },
    { id: 'visit', title: 'Visit a mosque', text: 'Wear something modest and loose, take off your shoes where others do, and say that you are new. Friday prayer is around midday and begins with a talk.' },
  ] },
  { id: 'first-months', title: 'The first months', lead: 'Build slowly. The Prophet ﷺ said that the religion is easy, and that no one overburdens himself in it without being overwhelmed. [[h:5795]]', steps: [
    { id: 'quran', title: 'Read the Quran in your language', text: 'A page a day is a good start. Keep a list of what you do not understand, and ask someone rather than guessing.', link: ['/aboutquran', 'Read the Quran'] },
    { id: 'seerah', title: 'Meet the Prophet ﷺ', text: 'His life shows what the teachings look like in practice, at home, in loss and in success.', link: ['/seerah', 'Read the Seerah'] },
    { id: 'ramadan', title: 'Prepare for Ramadan', text: 'If you are ill, pregnant, travelling or taking medicine, there are allowances. [[q:2:185]] Speak to your doctor before the month begins.', link: ['/ramadan', 'Open the Ramadan companion'] },
    { id: 'duas', title: 'Add a few daily words', text: 'Choose one dua for the morning and one before sleep. Dua in your own language is also dua.', link: ['/duas', 'Choose a dua'] },
  ] },
  { id: 'first-year', title: 'The first year and after', lead: 'From following steps to understanding them.', steps: [
    { id: 'foundations', title: 'Study how it fits together', text: 'Belief, rulings, hadith, tafsir and history, in twenty lessons with a question after each.', link: ['/foundations', 'Open Foundations'] },
    { id: 'teacher', title: 'Learn with a teacher', text: 'Ask where they studied and with whom, and what they would do if they did not know an answer. A good teacher will not mind.' },
    { id: 'map', title: 'Look further ahead', text: 'Write down what you hope for in the coming years, and one small step towards it.', link: ['/life-map', 'Open my Life Map'] },
    { id: 'help', title: 'Be the person you needed', text: 'Someone at your mosque is in their first week. You remember what that was like.' },
  ] },
];

export const questions = [
  { q: 'What about everything I did before?', a: 'Allah forgives it. [[q:8:38]] For those who repent, believe and do good, He replaces their evil deeds with good. [[q:25:70]] If you owe people money or have taken something, returning it is still part of putting things right.' },
  { q: 'Do I need a witness or a certificate?', a: 'The testimony is between you and Allah. Many people also say it at a mosque, so that the community knows them. A certificate is a practical document. It can be asked for, for example, when arranging Hajj or a marriage.' },
  { q: 'Do I need a new name?', a: 'You do not need an Arabic name. Scholars advise changing a name when its meaning goes against Islam, for example one that means servant of something other than Allah.' },
  { q: 'Do I have to wash when I become Muslim?', a: 'A full wash is part of a good beginning.', differ: 'Some scholars hold that the full wash (ghusl) is required on entering Islam. Others hold that it is recommended, and required only if something that calls for ghusl has happened. Doing it satisfies both views.', link: ['/fiqh#ghusl', 'How to do ghusl'] },
  { q: 'Do I have to tell my family?', a: 'You do not have to tell everyone at once. If telling them could put you in danger, first plan with someone you trust. The Quran tells believers to keep kind company with parents who do not share their faith, without following them in worshipping others. [[q:31:15]] It also calls for kindness and justice towards people who live in peace with you. [[q:60:8]]' },
  { q: 'What if I forget a prayer or make mistakes?', a: 'Pray it when you remember. [[h:65088]] Allah does not charge a soul beyond its capacity. [[q:2:286]]' },
  { q: 'I am married, or have children, and my family is not Muslim. What now?', a: 'Do not rush, and do not take a ruling from a website or from an AI. This depends on details that a qualified scholar needs to hear from you. If you do not know whom to ask, write to us privately. We are not a body of scholars and cannot give a ruling, but we can try to point you to someone.', link: ['/contact#private', 'Ask a private question'] },
  { q: 'How do I know whom to trust?', a: 'Nobody needs your money, your passwords, secrecy or a quick marriage in order to teach you Islam. Be careful with anyone who tells you to cut off your family, to hide what they teach you, or to harm others. Leave, and tell someone you trust.' },
];
export const stepCount = stages.reduce((n, s) => n + s.steps.length, 0);
