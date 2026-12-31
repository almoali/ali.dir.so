// The site's knowledge articles. Pages render them and A.D.S Guide searches them, so both always agree.
//
// Citations are written as ids and resolved from the verified datasets at build time:
//   {{q:2:255}}  {{h:3313}}   a full source block (Arabic, translation, reference, link)
//   [[q:5:6]]    [[h:3313]]   an inline reference
//   > differ: …               a "Where scholars differ" note
// A reference that does not exist stops the build. Add `reviewedBy: { name, role, date }` to an
// article only after a qualified person has read and approved it. The page and the Guide then name them.

export const articles = [
  // ───────────────────────────── About Islam
  {
    id: 'what-is-islam', page: 'aboutislam', title: 'What is Islam?',
    summary: 'Islam means willing submission to the one God, Allah. It is lived through belief, worship and good character.',
    body: `
The word *Islam* comes from the Arabic root *s-l-m*, which carries the meanings of peace, soundness and submission. A Muslim is someone who willingly submits to Allah, the one God who created everything.

When the angel Jibril (Gabriel) came to the Prophet Muhammad ﷺ in human form and asked him about the religion, his answers set out three levels: **Islam** (what we do), **Iman** (what we believe) and **Ihsan** (worshipping Allah as though you see Him). [[h:4563]]

Muslims understand Islam not as a new religion but as the same call to worship one God that was brought by earlier prophets, including Adam, Nuh (Noah), Ibrahim (Abraham), Musa (Moses) and Isa (Jesus), peace be upon them all.

{{q:42:13}}

Today about two billion people are Muslim, roughly a quarter of the world. ([Pew Research Center, 2020 data](https://www.pewresearch.org/religion/2025/06/09/how-the-global-religious-landscape-changed-from-2010-to-2020/))`,
  },
  {
    id: 'who-is-allah', page: 'aboutislam', title: 'Who is Allah?',
    summary: 'Allah is the Arabic name for the one God: eternal, unlike creation, and nearer to us than we think.',
    body: `
*Allah* is the Arabic name for the one God. Arabic-speaking Christians and Jews use the same word. The heart of Islam is **tawhid**: Allah is one, He has no partner, child or equal, and He alone deserves worship.

{{q:112:1}}
{{q:112:2}}
{{q:112:3}}
{{q:112:4}}

He is beyond comparison, yet He is close. He hears those who call on Him. [[q:2:186]] His mercy is described as greater than a mother's mercy towards her child. [[h:10095]]`,
  },
  {
    id: 'prophets', page: 'aboutislam', title: 'The prophets',
    summary: 'Muslims believe in all the prophets, from Adam to Muhammad ﷺ, and make no distinction in believing in them.',
    body: `
Allah sent prophets to every nation with the same essential message: worship Allah alone. [[q:16:36]] Muslims honour all of them, and believing in them is part of faith.

{{q:2:285}}

Isa (Jesus), peace be upon him, is one of the greatest prophets. He was born miraculously to Maryam (Mary), and a whole surah of the Quran carries her name. Muslims do not regard him as divine. [[q:4:171]]

Muhammad ﷺ is the final prophet. [[q:33:40]] When asked about his character, his wife Aishah, may Allah be pleased with her, said that his character was the Quran. [[h:8265]]`,
  },
  {
    id: 'quran-and-sunnah', page: 'aboutislam', title: 'The Quran and the Sunnah',
    summary: 'The Quran is the word of Allah. The Sunnah, recorded in hadith, shows how the Prophet ﷺ lived it.',
    body: `
**The Quran** is believed by Muslims to be the word of Allah, revealed in Arabic to the Prophet Muhammad ﷺ through the angel Jibril over about twenty-three years. It has 114 surahs. Allah promises to preserve it. [[q:15:9]]

**The Sunnah** is the Prophet's way: what he said, did and approved. It reached us through **hadith**, reports passed on by named narrators. Scholars examined each chain of narrators and graded reports, for example as *sahih* (authentic), *hasan* (sound) or *da'if* (weak).

This is why every hadith on this website shows its grade. A report being famous does not make it authentic, and the Prophet ﷺ gave a severe warning about attributing to him what he did not say. [[h:65043]]

A **translation** of the Quran explains its meaning in another language. It is not the Quran itself, and translators sometimes choose different words.`,
  },
  {
    id: 'life-after-death', page: 'aboutislam', title: 'Life after death',
    summary: 'This life is a test. Everyone will be raised, judged with perfect justice, and shown mercy as Allah wills.',
    body: `
Muslims believe that this life is temporary and that every person will be raised and called to account. Nothing is lost, however small.

{{q:99:7}}
{{q:99:8}}

Those whom Allah admits by His mercy enter **Jannah** (Paradise). **Jahannam** (Hell) is a real warning. The Quran holds hope and accountability together and tells those who have wronged themselves not to despair of Allah's mercy. [[q:39:53]]`,
  },
  {
    id: 'islam-in-history', page: 'aboutislam', title: 'Islam in history',
    summary: 'From Makkah in the seventh century, Islam reached much of the world through teaching, travel, trade and the growth of states.',
    body: `
The first revelation came in 610 CE in the Cave of Hira, on the mountain known as Jabal an-Nur near Makkah. Within a few generations Islam had reached from Spain to Central Asia. It spread in different ways in different places: through teaching, trade and migration, and also alongside the expansion of Muslim-ruled states. Conversion was often gradual, and the Quran says there is no compulsion in religion. [[q:2:256]]

Between about the eighth and thirteenth centuries, cities such as Baghdad, Cairo and Córdoba became centres of learning. Scholars writing in Arabic, Muslims and others among them, advanced mathematics, medicine, astronomy and philosophy.

Islam is not tied to one people. Allah says that He made nations and tribes so that they may know one another, and that the most noble are the most righteous.

{{q:49:13}}`,
  },

  // ───────────────────────────── Five pillars
  {
    id: 'pillar-shahadah', page: 'thepillars', group: 'pillars', arabic: 'الشهادة', title: 'Shahadah: the testimony of faith',
    summary: 'To testify that none has the right to be worshipped but Allah, and that Muhammad ﷺ is His messenger.',
    body: `
The shahadah is the door into Islam: *Ash-hadu an la ilaha illa Allah, wa ash-hadu anna Muhammadan rasulu Allah*. "I bear witness that none has the right to be worshipped but Allah, and I bear witness that Muhammad is the Messenger of Allah."

It has two halves. The first directs all worship to Allah. The second accepts the Prophet's guidance on how to do so. [[q:47:19]] [[q:48:29]]

Someone who says it sincerely, understanding and believing it, is a Muslim. No ceremony is required, though many people choose to say it with others at a mosque so that they have support from the first day.`,
  },
  {
    id: 'pillar-salah', page: 'thepillars', group: 'pillars', arabic: 'الصلاة', title: 'Salah: the five daily prayers',
    summary: 'Five prayers at set times connect the whole day to Allah.',
    body: `
Salah is prayed five times a day: **Fajr** (dawn), **Dhuhr** (after midday), **Asr** (afternoon), **Maghrib** (after sunset) and **Isha** (night). The Quran says that prayer has fixed times. [[q:4:103]]

It includes standing, reciting the Quran, bowing and prostrating, facing the Ka'aba in Makkah. When the Prophet ﷺ was asked which deed is dearest to Allah, the first thing he named was prayer at its proper time. [[h:3365]]

Learn it step by step on the [Fiqh basics](/fiqh#salah) page, or see [today's times](/prayer).`,
  },
  {
    id: 'pillar-zakat', page: 'thepillars', group: 'pillars', arabic: 'الزكاة', title: 'Zakat: the due on wealth',
    summary: 'A set share of qualifying wealth that belongs by right to those in need.',
    body: `
Zakat is an annual duty on Muslims whose wealth stays above a minimum (the *nisab*) for a lunar year. On savings, gold, silver and trade goods it is 2.5%. Farm produce and livestock have their own rates.

The Prophet ﷺ described it as charity taken from the wealthy among a people and given to their poor. [[h:3390]] The Quran lists the eight groups who may receive it.

{{q:9:60}}

Zakat differs from **sadaqah**, which is voluntary and can be given at any time, in any amount. Working out what you owe can depend on debts, jewellery or business stock, so ask a scholar or a trusted zakat body about your own case.`,
  },
  {
    id: 'pillar-sawm', page: 'thepillars', group: 'pillars', arabic: 'الصوم', title: 'Sawm: fasting in Ramadan',
    summary: 'From dawn to sunset in Ramadan, Muslims leave food, drink and intimacy for the sake of Allah.',
    body: `
Adult Muslims who are able fast every day of Ramadan, the month in which the Quran was first revealed. [[q:2:185]] The aim is *taqwa*: being mindful of Allah.

{{q:2:183}}

Those who are ill or travelling may make up the days later, and there is relief for those who cannot fast at all. [[q:2:184]] Women do not fast during menstruation and make up those days. Pregnant and breastfeeding women, and anyone with a health condition, should ask both a doctor and a scholar.

Whoever fasts Ramadan with faith, hoping for its reward, has their past sins forgiven. [[h:4196]]`,
  },
  {
    id: 'pillar-hajj', page: 'thepillars', group: 'pillars', arabic: 'الحج', title: 'Hajj: the pilgrimage',
    summary: 'Once in a lifetime for those who are able, Muslims gather at the House of Allah in Makkah.',
    body: `
Hajj takes place in the month of Dhul-Hijjah. It is a duty once in a lifetime for those who are physically and financially able.

{{q:3:97}}

Pilgrims enter a state of consecration called *ihram*, walk around the Ka'aba (*tawaf*), walk between Safa and Marwah, and stand in worship at Arafah. Many of its rites recall Ibrahim, Hajar and Ismail, peace be upon them.

Umrah is a shorter pilgrimage that can be made at most times of the year.`,
  },

  // ───────────────────────────── Six articles of faith
  {
    id: 'faith-allah', page: 'thepillars', group: 'faith', arabic: 'الإيمان بالله', title: 'Belief in Allah',
    summary: 'Allah is one. He alone creates, sustains and deserves worship.',
    body: `Belief in Allah means affirming that He exists, that He alone is Lord and Creator, that He alone deserves worship, and that His names and attributes are perfect. [[q:2:255]] [[q:112:1]]`,
  },
  {
    id: 'faith-angels', page: 'thepillars', group: 'faith', arabic: 'الملائكة', title: 'Belief in the angels',
    summary: 'Angels were created from light and never disobey Allah.',
    body: `Angels were created from light. [[h:8264]] They worship Allah and carry out what He commands. [[q:66:6]] Among those named are Jibril, who brought revelation, and Mikail. [[q:2:98]]`,
  },
  {
    id: 'faith-books', page: 'thepillars', group: 'faith', arabic: 'الكتب', title: 'Belief in the revealed books',
    summary: 'The Torah, the Psalms, the Gospel and the Quran were all revealed by Allah.',
    body: `Muslims believe that Allah revealed scriptures to His messengers, including the Tawrah of Musa, the Zabur of Dawud, the Injil of Isa and the Quran. [[q:5:44]] [[q:5:46]] [[q:4:163]] The Quran confirms the earlier revelations and is the final one. [[q:5:48]]`,
  },
  {
    id: 'faith-messengers', page: 'thepillars', group: 'faith', arabic: 'الرسل', title: 'Belief in the messengers',
    summary: 'Every messenger called to the worship of Allah alone.',
    body: `Allah sent messengers to every nation. [[q:16:36]] Twenty-five prophets are commonly counted as named in the Quran, and it says there were others whose stories were not told. [[q:4:164]] Muhammad ﷺ is the last of them. [[q:33:40]]`,
  },
  {
    id: 'faith-last-day', page: 'thepillars', group: 'faith', arabic: 'اليوم الآخر', title: 'Belief in the Last Day',
    summary: 'Resurrection, judgement, Paradise and Hell are real.',
    body: `Everyone will be raised and will see what they did. [[q:99:7]] The scales will be just, and no soul will be wronged at all. [[q:21:47]] This belief gives weight to choices that nobody else sees.`,
  },
  {
    id: 'faith-decree', page: 'thepillars', group: 'faith', arabic: 'القدر', title: 'Belief in the divine decree',
    summary: 'Allah knows and wills all things, and people are still responsible for their choices.',
    body: `Belief in *qadar* means that nothing happens outside the knowledge and will of Allah. [[q:54:49]] It does not remove responsibility: people make real choices and answer for them. [[q:76:3]] It brings patience in hardship and humility in success, which the Prophet ﷺ described as the remarkable state of the believer. [[h:3298]]`,
  },

  // ───────────────────────────── Fiqh basics
  {
    id: 'what-is-fiqh', page: 'fiqh', anchor: 'what-is-fiqh', title: 'What is fiqh?',
    summary: 'Fiqh is the human effort to understand how Allah wants us to live, drawn from the Quran and Sunnah.',
    body: `
*Fiqh* literally means deep understanding. In practice it is knowledge of how Islamic guidance applies to actions such as praying, fasting, trading and marrying.

Scholars derive rulings from the **Quran** and the **Sunnah**, then from **scholarly consensus** (*ijma*) and **analogy** (*qiyas*), using careful methods.

Four Sunni schools of law (*madhhabs*) are followed around the world: **Hanafi, Maliki, Shafi'i and Hanbali**. They agree on the foundations and differ on many details. Those differences come from honest effort to understand the same sources. The Prophet ﷺ said that a judge who strives and is right has two rewards, and one who strives and is mistaken has one. [[h:64682]]

If you are new, a practical approach is to learn the basics from one trustworthy teacher or school, and to be gracious towards people who learned another.`,
  },
  {
    id: 'fard-and-sunnah', page: 'fiqh', anchor: 'rulings', title: 'Fard, sunnah and the five rulings',
    summary: 'Fard is required; sunnah is recommended. Every action falls under one of five rulings.',
    body: `
Scholars place actions into five categories:

- **Fard** or **wajib** (required): rewarded when done, sinful to leave without an excuse. Example: the five daily prayers.
- **Sunnah** or **mustahabb** (recommended): rewarded when done, no sin when left. Example: the voluntary prayers before and after the obligatory ones.
- **Mubah** (permitted): neutral in itself. Example: choosing between two lawful foods.
- **Makruh** (disliked): better to avoid.
- **Haram** (forbidden): sinful to do, rewarded when left for the sake of Allah.

So the difference between fard and sunnah is one of obligation. A man asked the Prophet ﷺ what was required of him. Each time he asked whether he owed anything more, the answer was no, unless he chose to volunteer. [[h:3700]]

The word *Sunnah* also has a wider meaning: the whole way of the Prophet ﷺ, which includes acts that are obligatory. Context tells you which meaning is intended.

> differ: The Hanafi school separates *fard* (established by definitive evidence) from *wajib* (required, but established by less than definitive evidence). In the other three schools the two words generally mean the same thing.`,
  },
  {
    id: 'wudu', page: 'fiqh', anchor: 'wudu', title: 'How to perform wudu (ablution)',
    summary: 'Wudu is washing the face and arms, wiping the head and washing the feet, with intention, before prayer.',
    body: `
Wudu is required before prayer. The Quran names its four essential parts.

{{q:5:6}}

A complete wudu, following the way the Companions described it [[h:3313]]:

1. **Intend** in your heart to make wudu for the sake of Allah, and say *Bismillah*.
2. **Wash your hands** to the wrists three times.
3. **Rinse your mouth and nose** three times.
4. **Wash your face** three times, from the hairline to the chin and from ear to ear.
5. **Wash your arms** up to and including the elbows three times, right then left.
6. **Wipe your head** once with wet hands, and wipe your ears.
7. **Wash your feet** up to and including the ankles three times, right then left.

Washing each part once is enough, and washing twice or three times is also from the Sunnah. [[h:65081]] [[h:65082]] Make sure water reaches everywhere: the Prophet ﷺ told a man who had left a spot the size of a fingernail dry on his foot to go back and do his wudu well. [[h:8386]]

Afterwards it is recommended to say the shahadah.

> differ: The schools agree on the four parts named in the verse. They differ on how much of the head must be wiped (all of it for the Malikis and Hanbalis, a quarter for the Hanafis, any part for the Shafi'is), and on whether intention, order, continuity and saying *Bismillah* are required or recommended. Following the full method above satisfies all of them.`,
  },
  {
    id: 'what-breaks-wudu', page: 'fiqh', anchor: 'breaks-wudu', title: 'What breaks wudu?',
    summary: 'Using the toilet, passing wind and losing consciousness break wudu. The schools differ on some other causes.',
    body: `
Scholars agree that wudu is broken by:

- anything that normally leaves the body from the private parts: urine, stool or wind [[h:3534]]
- losing consciousness, such as fainting. Deep sleep is treated in a similar way, though the details differ

**Doubt does not break wudu.** If you are not sure whether you passed wind, you still have wudu until you are certain. [[h:3064]]

> differ: **Touching the private parts** directly breaks wudu in the Maliki, Shafi'i and Hanbali schools under their respective conditions, but not in the Hanafi school. **Skin contact between a man and a woman** breaks it in the Shafi'i school, breaks it only with desire for the Malikis and Hanbalis, and does not in itself break it for the Hanafis. **Flowing blood** breaks it for the Hanafis. **Eating camel meat** breaks it for the Hanbalis.`,
  },
  {
    id: 'ghusl', page: 'fiqh', anchor: 'ghusl', title: 'Ghusl: the full wash',
    summary: 'Ghusl is washing the whole body with intention. It is required after certain states before praying.',
    body: `
Ghusl is required after marital relations, after ejaculation, and when menstruation or post-natal bleeding ends. It is recommended before the Friday prayer.

The essential part is to **intend** it and let water reach the **whole body**, including the roots of the hair. The Prophet's own way was to wash his hands, wash his private parts, make wudu, and then pour water over his head and the rest of his body. [[h:10032]]

When water is not available or would cause harm, **tayammum** (wiping the face and hands with clean earth) takes the place of both wudu and ghusl. [[q:5:6]] [[h:3461]]`,
  },
  {
    id: 'salah', page: 'fiqh', anchor: 'salah', title: 'How to pray, step by step',
    summary: 'Prepare, face the qiblah, say Allahu Akbar, recite al-Fatihah, bow, prostrate, and finish with the tashahhud and salam.',
    body: `
**Before you begin:** the prayer's time has started, you have wudu, your body, clothes and place are clean, you are covered properly, and you are facing the qiblah. Know in your heart which prayer you are praying.

1. **Opening takbir.** Stand, raise your hands and say *Allahu akbar* (Allah is the Greatest).
2. **Recite al-Fatihah.** It is essential to the prayer. [[h:5378]] In the first two rak'ahs, add another short surah or some verses.
3. **Bow (ruku).** Say *Allahu akbar*, bow with a level back, and say *Subhana rabbiya al-azim* three times.
4. **Stand up straight.** Say *Sami'a Allahu liman hamidah*, then *Rabbana wa laka al-hamd*.
5. **Prostrate (sujud).** Rest on the forehead with the nose, both palms, both knees and the toes of both feet. [[h:10925]] Say *Subhana rabbiya al-a'la* three times.
6. **Sit briefly.** Say *Rabbi ighfir li* (My Lord, forgive me). [[h:65104]]
7. **Prostrate a second time.** That completes one rak'ah.
8. **Sit for the tashahhud** after every second rak'ah and at the end. [[h:10943]] In the final sitting, send blessings on the Prophet ﷺ. [[h:5377]]
9. **Finish with salam.** Turn your head to the right and then the left, saying *As-salamu alaykum wa rahmatullah*.

**Obligatory rak'ahs:** Fajr 2, Dhuhr 4, Asr 4, Maghrib 3, Isha 4.

Do not rush. The Prophet ﷺ told a man who prayed quickly to go back and pray, because he had not prayed, and then taught him to be still in every position. [[h:3185]]

If you are new and have not memorised the words yet, start now with what you can and keep learning. Praying beside someone experienced is the fastest way to learn.

> differ: Recognised differences include where to place the hands while standing, whether to raise them again when bowing and rising [[h:3095]] (the Shafi’i and Hanbali schools do, the Hanafi school does not, and both views are reported among the Malikis), whether to say *Ameen* aloud, and whether to recite al-Fatihah behind an imam. The prayer is valid in each school's way. Follow what you were taught, and do not argue over it.`,
  },
  {
    id: 'what-invalidates-salah', page: 'fiqh', anchor: 'invalidates-salah', title: 'What invalidates salah?',
    summary: 'Losing wudu, deliberate talking, eating or drinking, or leaving out an essential part without an excuse.',
    body: `
Scholars agree that these break the prayer:

- losing your wudu [[h:3534]]
- **speaking deliberately** about something outside the prayer. The Companions used to talk during prayer until they were commanded to be silent [[h:5204]] [[q:2:238]]
- **eating or drinking** deliberately in an obligatory prayer
- **laughing** out loud
- deliberately **leaving out an essential part**, such as bowing or prostrating
- deliberately uncovering what must be covered, or turning the body away from the qiblah without need
- a lot of continuous movement that has nothing to do with the prayer

These do **not** break it: a passing thought, crying from awe of Allah, or a small necessary movement. If you forget something, the *prostration of forgetfulness* (*sujud as-sahw*) usually puts it right.

If you missed a prayer through sleep or forgetfulness, pray it as soon as you remember. [[h:65088]]

> differ: Speaking briefly by mistake or out of ignorance invalidates the prayer in the Hanafi school, but not in the view of most others. Schools also differ on how much movement counts as "a lot".`,
  },
  {
    id: 'prayer-times', page: 'fiqh', anchor: 'prayer-times', title: 'When is each prayer?',
    summary: 'Each prayer has a window set by the position of the sun.',
    body: `
The Prophet ﷺ explained the start and end of each prayer. [[h:10596]]

- **Fajr:** from true dawn until sunrise.
- **Dhuhr:** from just after the sun passes its highest point until Asr begins.
- **Asr:** from when an object's shadow equals its length (plus the short midday shadow) until sunset. Avoid delaying it until the sun turns yellow.
- **Maghrib:** from sunset until the red twilight fades.
- **Isha:** from the end of twilight until the middle of the night. Many scholars allow it until dawn in case of need.

Timetables differ by some minutes because Fajr and Isha are calculated from the sun's angle below the horizon, and authorities use different angles. Our [prayer times](/prayer) page lets you choose the method your local mosque uses.

> differ: In the Hanafi school's main view, Asr begins later, when the shadow is **twice** the object's length.`,
  },
  {
    id: 'fasting-basics', page: 'fiqh', anchor: 'fasting', title: 'What breaks the fast?',
    summary: 'Deliberately eating, drinking or marital relations between dawn and sunset. Forgetting does not.',
    body: `
The fast runs from true dawn to sunset. It is broken by deliberately eating or drinking, marital relations, deliberate vomiting, and the start of menstruation.

**If you eat or drink because you forgot, carry on fasting.** It was Allah who fed you and gave you drink. [[h:4525]]

It is recommended to eat the pre-dawn meal, *suhur*, because there is blessing in it [[h:4498]], and not to delay breaking the fast once the sun has set. [[h:4438]]

Fasting is also about conduct: guarding the tongue and temper is part of it. [[h:3546]]

> differ: Scholars differ on some modern matters such as inhalers, injections and drops. If you need medication, ask a scholar who understands the medical question, and never stop treatment without speaking to your doctor.`,
  },

  // ───────────────────────────── Night prayer and the last ten nights
  {
    id: 'qiyam', page: 'ramadan', title: 'What is the night prayer?',
    summary: 'Qiyam al-layl is any voluntary prayer between Isha and Fajr. Tahajjud usually means the part you wake up for.',
    body: `
The Prophet ﷺ called it the best prayer after the obligatory ones. [[h:11261]] The Quran praises those who leave their beds to call on their Lord.

{{q:32:16}}

**How to pray it:** in twos. Say the salam after every two rak'ahs, and finish the night with one that makes the total odd. [[h:11259]] There is no fixed number that everyone must pray.

**When:** any time from after Isha until Fajr. The last third of the night has a special place. [[h:10412]]

**Tahajjud** is mentioned by name in the Quran, as extra worship for the Prophet ﷺ. [[q:17:79]] If you are not sure you will wake up, pray before you sleep.

Begin with two short rak'ahs. A little that you can repeat is better than one long night that you never try again.`,
  },
  {
    id: 'taraweeh', page: 'ramadan', title: 'What is taraweeh?',
    summary: 'Taraweeh is the night prayer of Ramadan, usually prayed together after Isha.',
    body: `
Taraweeh is a recommended prayer and not an obligation. The Prophet ﷺ led his Companions in it on some nights of Ramadan and then stayed at home. [[h:11264]] Later, in the time of Umar, people were gathered behind one reciter in the mosque, and Muslims have continued to pray it together.

You can pray it in the mosque or at home, alone or with your family. You may read from a copy of the Quran if you have not memorised much, though this is not done in the Hanafi school.

> differ: **How many rak'ahs?** A'ishah said that the Prophet ﷺ did not pray more than eleven at night, in Ramadan or outside it. [[h:11268]] Asked about the night prayer, he also said "two by two" without naming a limit. [[h:11259]] The Hanafi, Shafi'i and Hanbali schools prefer twenty rak'ahs, followed by witr. Many people pray eight. Both are established practices, so pray with your imam and do not make it a cause of argument.`,
  },
  {
    id: 'witr', page: 'ramadan', title: 'How do I pray witr?',
    summary: 'Witr is an odd number of rak’ahs that closes the night prayer.',
    body: `
*Witr* means odd. The Prophet ﷺ told us to make it the last prayer of the night [[h:11259]] and to pray it before morning. [[h:3655]] It can be one, three, five or seven rak'ahs. [[h:11262]]

If you have prayed witr and then wake up later, you can still pray more in twos. You do not repeat the witr, because there are not two witrs in one night. [[h:11272]]

> differ: In the Hanafi school witr is *wajib*, a duty just below the obligatory prayers, and is prayed as three rak'ahs with one salam. The other schools consider it a strongly emphasised sunnah, as Ali said. [[h:11263]] They also differ on when to say the *qunut* dua: all year, only in the second half of Ramadan, or before or after bowing.`,
  },
  {
    id: 'last-ten', page: 'ramadan', title: 'What are the last ten nights?',
    summary: 'The nights from the twenty-first of Ramadan to its end, when the Prophet ﷺ increased his worship.',
    body: `
A'ishah said that he worked harder in these nights than at any other time. [[h:3755]] He also spent them in the mosque in *i'tikaf*, a retreat for worship. [[h:4495]]

The night comes before the day in the Islamic calendar, so the twenty-first night begins at sunset on the twentieth.

Simple ways to fill them: pray some rak'ahs, read Quran, make dua, give a little each night, and wake your family gently. If you work or care for children, choose one quiet half hour.

> differ: Scholars differ on the shortest i'tikaf, and on whether it is valid outside a mosque. Most say that it must be in a mosque. Ask your local imam before you plan it.`,
  },
  {
    id: 'laylat-al-qadr', page: 'ramadan', title: 'What is Laylat al-Qadr?',
    summary: 'The Night of Decree, on which the Quran was sent down. It is better than a thousand months.',
    body: `
{{q:97:1}}
{{q:97:2}}
{{q:97:3}}
{{q:97:4}}
{{q:97:5}}

We are told to look for it in the odd nights of the last ten. [[h:4540]] The Prophet ﷺ was told its date and then made to forget it. [[h:4459]] Whoever prays on that night with faith and hope is promised forgiveness. [[h:4202]]

> differ: Many Muslims expect it on the twenty-seventh night, following the view of some Companions. Others say that it moves from year to year. No one can say for certain, so do not rely on one night alone.`,
  },

  // ───────────────────────────── The Ka'aba
  {
    id: 'kaaba', page: 'theka3ba', anchor: 'about', title: "What is the Ka'aba?",
    summary: "The Ka'aba is the sacred House in Makkah, the direction Muslims face in prayer. Muslims worship Allah, not the building.",
    body: `
The Ka'aba stands in the centre of al-Masjid al-Haram in Makkah. The Quran calls it the first House established for people.

{{q:3:96}}

Ibrahim and his son Ismail, peace be upon them, raised its foundations and prayed that Allah would accept it from them.

{{q:2:127}}

It is the **qiblah**, the direction Muslims face in prayer wherever they are. [[q:2:144]] For a period after the migration to Madinah, Muslims prayed towards Jerusalem before the direction was changed.

**Muslims do not worship the Ka'aba.** They worship Allah and face the direction He chose, together. When Umar kissed the Black Stone he said he knew that it was a stone that could neither harm nor benefit, and that he kissed it only because he had seen the Prophet ﷺ do so. [[h:3024]]`,
  },
];

/** Labelled parts of the interactive Ka'aba model. */
export const kaabaParts = [
  { id: 'black-stone', name: 'The Black Stone', ar: 'الحجر الأسود', text: "Set in the eastern corner. Each circuit of tawaf begins and ends in line with it. Touching it is a sunnah when it can be done without harming anyone; otherwise pilgrims point towards it.", cite: 'h:3024' },
  { id: 'door', name: 'The door', ar: 'باب الكعبة', text: 'On the north-eastern wall, raised about two metres above the ground. The space between the door and the Black Stone is known as al-Multazam.' },
  { id: 'kiswah', name: 'The Kiswah', ar: 'الكسوة', text: 'The black silk cloth that covers the House, embroidered with verses of the Quran in gold and silver thread. It is replaced every year.' },
  { id: 'hijr', name: 'Al-Hijr (the Hatim)', ar: 'الحجر', text: "The low curved wall on the north-western side. Most of this area was part of the Ka'aba on its original foundations, so tawaf is made around the outside of it." },
  { id: 'mizab', name: 'The Mizab', ar: 'الميزاب', text: 'The golden spout that drains rainwater from the roof into the Hijr.' },
  { id: 'yemeni', name: 'The Yemeni corner', ar: 'الركن اليماني', text: 'The southern corner. The Prophet ﷺ used to touch only this corner and the corner of the Black Stone.', cite: 'h:3026' },
  { id: 'maqam', name: 'Maqam Ibrahim', ar: 'مقام إبراهيم', text: 'The station of Ibrahim, now in a small glass enclosure facing the door side. Pilgrims pray two rak\'ahs behind it after tawaf where there is room.', cite: 'q:2:125' },
];

/** Seerah timeline. `certainty` is shown to readers: early dates are estimates and biographies differ. */
export const seerah = [
  { id: 'birth', year: 'c. 570 CE', title: 'Birth in Makkah', body: 'Muhammad ﷺ is born in Makkah in the year known as the Year of the Elephant. His father Abdullah has already died. His mother Aminah dies when he is about six, and he is raised by his grandfather and then by his uncle Abu Talib.', refs: ['q:105:1', 'q:93:6'], certainty: 'approximate' },
  { id: 'shepherd', year: 'Youth', title: 'Shepherd and merchant', body: 'He tends sheep, as he said every prophet had done, and later works in trade. The people of Makkah know him as *al-Amin*, the trustworthy.', refs: ['h:6219'] },
  { id: 'khadijah', year: 'c. 595 CE', title: 'Marriage to Khadijah', body: 'He marries Khadijah, a respected businesswoman, may Allah be pleased with her. She becomes the first person to believe in him, and he takes no other wife during her lifetime.', refs: ['h:11176', 'h:3140'], certainty: 'approximate' },
  { id: 'revelation', year: '610 CE', title: 'The first revelation', body: 'In the Cave of Hira, at about forty years of age, he is met by the angel Jibril and receives the first words of the Quran. Khadijah comforts him: Allah would never disgrace one who keeps family ties, helps the weak and honours the guest.', refs: ['q:96:1', 'h:66303'] },
  { id: 'public-call', year: 'c. 613 CE', title: 'The public call', body: 'After a period of private teaching he is commanded to call people openly. Many of the leaders of Quraysh oppose him, and the weaker Muslims are persecuted.', refs: ['q:26:214', 'q:15:94'], certainty: 'approximate' },
  { id: 'abyssinia', year: 'c. 615 CE', title: 'Refuge in Abyssinia', body: 'A group of Muslims migrate to Abyssinia, where a just Christian king, the Negus, protects them. Years later the Prophet ﷺ leads the funeral prayer for him.', refs: ['h:4851'], certainty: 'approximate' },
  { id: 'sorrow', year: 'c. 619 CE', title: 'The year of sorrow and Ta’if', body: 'Khadijah and Abu Talib die within a short time of each other. The people of Ta’if reject him harshly. Offered the punishment of those who harmed him, he hopes instead that their descendants will worship Allah alone.', refs: ['h:6406'], certainty: 'approximate' },
  { id: 'night-journey', year: 'Before the Hijrah', title: 'The Night Journey', body: 'He is taken by night from Makkah to Jerusalem and then raised through the heavens. The five daily prayers are given to the Muslims. Scholars differ on the exact date.', refs: ['q:17:1'], certainty: 'date differed over' },
  { id: 'hijrah', year: '622 CE · 1 AH', title: 'The Hijrah to Madinah', body: 'He migrates to Yathrib, later known as Madinah, with Abu Bakr. When they are hiding in the cave he reassures his companion that Allah is with them. The Islamic calendar is later dated from this year.', refs: ['q:9:40', 'h:3447'] },
  { id: 'badr', year: '624 CE · 2 AH', title: 'Badr', body: 'The Muslims, few and poorly equipped, meet the army of Quraysh at Badr and are given victory. Fasting in Ramadan is made obligatory in the same year.', refs: ['q:3:123', 'h:4925'] },
  { id: 'uhud', year: '625 CE · 3 AH', title: 'Uhud', body: 'The Muslims suffer a painful setback at Uhud and the Prophet ﷺ is wounded. The verses that follow teach patience, consultation and forgiveness.', refs: ['q:3:139', 'q:3:159'] },
  { id: 'trench', year: '627 CE · 5 AH', title: 'The Trench', body: 'An alliance besieges Madinah. On the advice of Salman the Persian the Muslims dig a trench, and the siege fails.', refs: ['q:33:9'] },
  { id: 'hudaybiyyah', year: '628 CE · 6 AH', title: 'The Treaty of Hudaybiyyah', body: 'Prevented from making umrah, the Prophet ﷺ accepts a truce on terms that seem hard. The Quran calls it a clear victory, and many people enter Islam in the peace that follows.', refs: ['q:48:1', 'h:65787'] },
  { id: 'conquest', year: '630 CE · 8 AH', title: 'The opening of Makkah', body: 'After the treaty is broken he returns to Makkah with thousands of Companions. The city is taken with little fighting, the idols around the Ka’aba are removed, and he grants a general pardon to its people.', refs: ['q:110:1', 'q:17:81'] },
  { id: 'farewell', year: '632 CE · 10 AH', title: 'The Farewell Pilgrimage', body: 'He leads the Hajj and reminds the people that their lives, property and honour are sacred. A verse declaring the religion complete is revealed at Arafah.', refs: ['q:5:3', 'h:65298'] },
  { id: 'death', year: '632 CE · 11 AH', title: 'His passing', body: 'He dies in Madinah, in the room of Aishah, may Allah be pleased with her. Abu Bakr steadies the people by reciting that Muhammad is but a messenger, and that messengers passed away before him.', refs: ['q:3:144', 'q:39:30'] },
];
