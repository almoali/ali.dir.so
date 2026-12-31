// The Foundations path: twenty intermediate lessons in five subjects, each with one question.
// `[[...]]` sources are checked against the verified datasets when the site is built. Not yet reviewed by a qualified teacher.
const L = (id, title, minutes, body, q, options, a, why) => ({ id, title, minutes, body, q, options, a, why });
export const subjects = [
  { id: 'aqeedah', title: 'Aqeedah', sub: 'What Muslims believe', lessons: [
    L('tawhid', 'Tawhid, the heart of belief', 6, `Every messenger brought one central message. [[q:21:25]] *Tawhid* means holding Allah to be One, in belief and in action.

Later scholars explain it under three headings, to make it easier to teach:

- **Lordship.** Allah alone creates, owns and controls everything.
- **Worship.** Prayer, dua, sacrifice and ultimate reliance are for Him alone.
- **Names and attributes.** He is described as He describes Himself, and nothing is like Him.

Most people the Prophet ﷺ first spoke to already accepted that Allah created the world. The call was to worship Him alone.

> differ: This threefold arrangement is a teaching tool. Some scholars prefer other ways of organising the same beliefs.`, 'Which of these is about the oneness of worship?', ['Believing that Allah created the heavens', 'Making dua to Allah alone', 'Knowing that Allah hears everything'], 1, 'Dua is an act of worship, so it is directed to Allah alone. The other two are about His lordship and His attributes.'),
    L('names', 'Knowing Allah by His names', 6, `Allah tells us to call on Him by His most beautiful names. [[q:7:180]] The Prophet ﷺ spoke of ninety-nine names and a great reward for those who preserve them. [[h:10416]] Many scholars explain preserving them as learning them, understanding them and living by them.

One verse gives the balance: nothing is like Allah, and He hears and sees. [[q:42:11]] So we affirm what He says about Himself, and we do not picture Him as similar to His creation.

A practical way to begin: when you ask for forgiveness, call Him *al-Ghafur*. When you need provision, call Him *ar-Razzaq*.

> differ: Sunni scholars agree that Allah is unlike creation. They differ on how to speak about some attributes: many leave the wording as it came without asking how, and others explain some of it by its meaning in Arabic. This is a subject to study with a teacher.`, 'What does Quran 42:11 teach about Allah?', ['He is similar to His creation in some ways', 'Nothing is like Him, and He hears and sees', 'His attributes should not be mentioned'], 1, 'The verse denies any likeness and affirms hearing and sight in the same sentence.'),
    L('shirk', 'What harms tawhid', 6, `*Shirk* is to give to another what belongs to Allah alone. The Quran calls it the one thing that is not forgiven for a person who dies without repenting from it. [[q:4:48]] While someone is alive, the door of repentance is open.

There is also a hidden kind: doing good so that people will notice. The Prophet ﷺ called it the minor shirk and feared it for his Companions. [[h:3381]] The cure is not to stop doing good. It is to correct the intention and to keep some good deeds private.

He also warned against superstition: seeing bad luck in signs [[h:3383]], and relying on amulets for protection. [[h:5273]] A Muslim takes ordinary means, such as medicine, and relies on Allah.

> differ: Scholars differ on wearing something with verses of the Quran on it. Some early Muslims allowed it and others did not, and leaving it is the more cautious view.`, 'You notice that you are praying longer because someone is watching. What is best?', ['Stop praying until you feel sincere', 'Correct your intention and carry on', 'Ignore it, because intentions do not matter'], 1, 'Leaving good deeds because of people is also a way of being ruled by them. Renew the intention and continue.'),
    L('qadar', 'Decree and responsibility', 6, `Muslims believe that nothing happens outside Allah’s knowledge and permission. [[q:64:11]] The Prophet ﷺ taught the young Ibn Abbas that no one can benefit or harm him except with what Allah has written. [[h:4811]]

This is not a reason to do nothing. In one hadith he said: strive for what benefits you, seek Allah’s help and do not give up. If something then happens to you, do not live in “if only”. [[h:5493]]

So there are two times. **Before** an event, plan and work, because you are responsible for your choices. **After** it, accept, and look for what to do next.

Decree is not an excuse for wrongdoing, and it is not something to say to a person in pain to end the conversation. Comfort them first.`, 'What did the Prophet ﷺ teach about effort and decree?', ['Do not plan, because everything is written', 'Strive, seek Allah’s help, and do not dwell on “if only”', 'Blame yourself for everything that happens'], 1, 'The hadith joins effort, reliance on Allah and acceptance.'),
  ] },
  { id: 'fiqh', title: 'Fiqh', sub: 'How rulings are understood', lessons: [
    L('usul', 'Where rulings come from', 6, `*Fiqh* means deep understanding. In practice it is the knowledge of rulings worked out from their sources.

- **The Quran**, the word of Allah.
- **The Sunnah**, what the Prophet ﷺ said, did and approved. When Muslims disagree, they are told to return to these two. [[q:4:59]]
- **Consensus** (*ijma*), when the qualified scholars of an age agreed.
- **Analogy** (*qiyas*), applying a known ruling to a new case that shares its reason. The ruling on wine is applied to other intoxicants for this reason.

The four Sunni schools use all of these, with differences in detail. A verse on its own is not always a ruling: scholars look at every text on the subject together.

This is why most of us ask. The Quran says to ask people of knowledge if we do not know. [[q:16:43]]`, 'What is analogy (qiyas)?', ['Following a personal feeling', 'Applying a known ruling to a new case with the same reason', 'A verse that replaces another verse'], 1, 'Analogy needs a known ruling, a new case, and a shared reason between them.'),
    L('five-rulings', 'The five kinds of ruling', 5, `Every action falls into one of five groups:

1. **Obligatory** (*wajib* or *fard*): rewarded, and sinful to leave without an excuse. The five prayers.
2. **Recommended** (*mustahabb* or *sunnah*): rewarded, and not sinful to leave. Extra fasts.
3. **Permitted** (*mubah*): neutral in itself. Most food and daily life.
4. **Disliked** (*makruh*): better to leave.
5. **Forbidden** (*haram*): sinful to do.

Knowing the group protects you from two mistakes: treating a recommendation as if it were an obligation, and treating an obligation as if it were optional.

Between the clear cases there are doubtful ones, and leaving them protects your religion and your honour. [[h:66515]]

> differ: The Hanafi school separates *fard* from *wajib* according to how certain the evidence is. Other schools usually use the two words for the same thing.`, 'Someone misses an extra, voluntary fast. Is it a sin?', ['Yes', 'No, it is recommended and not obligatory', 'Only if they told someone about it'], 1, 'Recommended acts bring reward, but leaving them is not a sin.'),
    L('madhabs', 'Why scholars differ', 6, `Two Companions had no water, so they prayed with dry ablution. Then they found water. One repeated the prayer and the other did not. The Prophet ﷺ told the first that he had a double reward, and the other that he had followed the Sunnah. [[h:10022]] Two sincere efforts, and neither was blamed.

Differences have ordinary causes. A word can have two meanings. A hadith may have reached one scholar and not another. Two scholars may grade the same report differently, or weigh two texts in different ways.

The schools of Abu Hanifa, Malik, al-Shafi’i and Ahmad are methods for answering such questions carefully. They agree on far more than they differ about.

**In practice:** follow a school or a teacher you trust, do not collect the easiest view from each, and do not accuse people who follow another recognised view.`, 'How did the Prophet ﷺ respond to the two travellers?', ['He told both to repeat the prayer', 'He approved of both', 'He blamed the one who did not repeat it'], 1, 'He told one that he had followed the Sunnah and the other that he had a double reward.'),
    L('ease', 'Ease, harm and certainty', 6, `Scholars collected the spirit of thousands of rulings in a few short rules. Three are useful every day.

**Hardship brings ease.** Allah has not placed difficulty upon us in the religion. [[q:22:78]] A traveller shortens the prayer, and a person who cannot stand prays sitting.

**Harm is removed.** There is to be no harm and no returning of harm. [[h:66531]] You are not asked to worship in a way that endangers your life.

**Certainty is not removed by doubt.** If you are sure that you made wudu and only wonder whether it broke, you still have it. This closes the door on endless worry.

Ease has limits. It follows a real need, and it comes from the texts, not from what we happen to prefer. The religion is easy, and no one overburdens themselves in it without being overcome. [[h:5795]]`, 'You are sure that you made wudu, but you are not sure whether it broke. What do you do?', ['Make wudu again every time you doubt', 'Treat your wudu as still valid', 'Skip the prayer'], 1, 'Certainty is not removed by doubt.'),
  ] },
  { id: 'hadith', title: 'Hadith', sub: 'How reports were preserved', lessons: [
    L('isnad', 'A text and its chain', 5, `A hadith has two parts. The **matn** is the text. The **isnad** is the chain of people who passed it on, each naming who they heard it from.

The Prophet ﷺ prayed for the person who hears his words and passes them on exactly. [[h:6820]] He also gave one of the strongest warnings against lying about him. [[h:65043]] These two teachings, one of hope and one of fear, shaped a whole science.

Scholars recorded the lives of thousands of narrators: when they lived, who they met, how strong their memory was, and whether they were honest. A chain is as strong as its weakest link.

That is why a good reference names the book and number. “I heard a hadith that says” is where checking begins, not where it ends.`, 'What is the isnad?', ['The text of the hadith', 'The chain of people who narrated it', 'The book in which it is printed'], 1, 'The isnad is the chain, and the matn is the text.'),
    L('grades', 'What the grades mean', 6, `- **Sahih** (authentic): an unbroken chain of upright narrators with precise memory, with no hidden fault, and not contradicting something stronger.
- **Hasan** (good): the same, with a narrator whose precision is slightly less.
- **Da’if** (weak): one or more conditions are missing.
- **Mawdu’** (fabricated): not from the Prophet ﷺ at all. It may not be shared as his words.

The Quran tells us to check news before we act on it [[q:49:6]], and no news matters more than what is attributed to him.

On this website each hadith shows its grade and who gave it. If the grade is disputed, we say so.

> differ: Scholars can grade the same report differently. Many allowed weak reports, with conditions, for encouraging good deeds that are already established, but not for rulings or beliefs. Others avoided them altogether.`, 'Which kind may not be shared as the words of the Prophet ﷺ?', ['Hasan', 'Mawdu’ (fabricated)', 'Sahih'], 1, 'A fabricated report is not from him, and attributing it to him is a serious sin.'),
    L('collections', 'The great collections', 6, `Hadiths were memorised and written from the time of the Companions, and then gathered into books arranged by subject.

- **Muwatta** of Malik (died 179 AH), one of the earliest that we still have.
- **Musnad** of Ahmad ibn Hanbal (died 241 AH), arranged by Companion.
- **Sahih al-Bukhari** (died 256 AH) and **Sahih Muslim** (died 261 AH), whose authors set out to include only authentic reports.
- The **Sunan** of Abu Dawud, at-Tirmidhi, an-Nasa’i and Ibn Majah, which contain many authentic reports and some weaker ones, so the grade matters.

“Agreed upon” means that al-Bukhari and Muslim both narrated it.

Al-Bukhari opened his book with the hadith that deeds are judged by intentions. [[h:4560]] It is a good place for a reader to begin as well.`, 'What does “agreed upon” usually mean?', ['All Muslims act on it in the same way', 'Al-Bukhari and Muslim both narrated it', 'It appears in the Quran'], 1, 'It is a term for reports found in both Sahih collections.'),
    L('reading-hadith', 'Reading a hadith with care', 5, `A man with a head wound asked his companions whether he could avoid washing. They said no, he washed, and he died. The Prophet ﷺ was severe with them: why did they not ask, when they did not know? The cure for not knowing is to ask. [[h:10019]]

They meant well, and still caused harm. An authentic text can be applied wrongly.

Before you take a ruling from a hadith, ask:

- What was the situation, and who was he speaking to?
- Are there other hadiths or verses on the same subject?
- How did the Companions and the scholars after them understand it?

Read hadith for closeness to the Prophet ﷺ, for character and for hope as much as you like. For a ruling about your own life, ask someone qualified.`, 'What is the lesson of the man with the head wound?', ['Never use water when you are ill', 'Ask people of knowledge before giving a ruling', 'Rulings do not matter on a journey'], 1, 'The Prophet ﷺ said that the cure for not knowing is to ask.'),
  ] },
  { id: 'tafsir', title: 'Tafsir', sub: 'Understanding the Quran', lessons: [
    L('revelation', 'How the Quran reached us', 6, `The Quran came down in stages over about twenty-three years, so that it could be recited to people slowly. [[q:17:106]] It was memorised by many Companions and written down by scribes during the Prophet’s ﷺ life.

After many reciters were killed at the battle of Yamamah, Umar urged Abu Bakr to have it gathered in one place. Zayd ibn Thabit collected it from written pieces and from the memories of the people. [[h:10574]] In the time of Uthman, standard copies were made and sent to the main cities.

It was revealed in seven *ahruf*, as an ease for people of different dialects and ages. [[h:10836]] The recitations we know today, such as Hafs and Warsh, are passed on by chains of teachers.

> differ: Scholars have given several explanations of exactly what the seven *ahruf* are. They are not the same thing as the seven famous recitations.`, 'Who was given the task of gathering the Quran in the time of Abu Bakr?', ['Zayd ibn Thabit', 'Al-Bukhari', 'Bilal'], 0, 'Zayd had been one of the scribes who wrote down the revelation.'),
    L('methods', 'How scholars explain a verse', 6, `Classical scholars look for the meaning in an order:

1. **The Quran itself.** One verse often explains another.
2. **The Sunnah.** The Prophet ﷺ was sent to make the message clear. [[q:16:44]]
3. **The Companions**, who saw the events, and their students.
4. **The Arabic language**, as it was used at the time.

An example: when the verse about not mixing faith with injustice came down [[q:6:82]], the Companions were worried, because everyone has wronged themselves at some time. They were shown that here it means shirk, as Luqman said to his son. [[q:31:13]] ([Sahih al-Bukhari 32](https://sunnah.com/bukhari:32))

Without that explanation, sincere people could have despaired. A translation is a helpful beginning, but it is not a tafsir.`, 'In the example, how was the word “injustice” in 6:82 explained?', ['By a dictionary', 'By another verse of the Quran', 'By a poem'], 1, 'Quran 31:13 calls shirk a great injustice, and the Prophet ﷺ pointed to it.'),
    L('context', 'Makkah, Madinah and context', 6, `Surahs revealed before the Hijrah are called **Makki**, and those after it **Madani**. Makki surahs often speak of belief, the Hereafter and earlier prophets. Madani ones include more laws and more about living as a community. This is a pattern and not a strict rule.

Some verses came because of an event. Surah ad-Duha came after a pause in the revelation, when some people said that he had been abandoned. “Your Lord has not taken leave of you.” [[q:93:3]] Knowing this lets you hear its tenderness.

Scholars have a balancing rule: a verse is not limited to the event that brought it down, if its wording is general. Its comfort is for you as well.

**Try it:** open a surah on this site and look at whether it is Makki or Madani before you read.`, 'What does Makki mean?', ['Revealed before the Hijrah', 'Recited only in Makkah', 'About the Ka’aba'], 0, 'The usual definition is by time, before or after the Hijrah.'),
    L('clear-verses', 'Clear verses and difficult ones', 6, `The Quran says that some of its verses are precise, and are the foundation of the Book, and others are not specific. [[q:3:7]] The Prophet ﷺ warned about people who chase the unclear ones. [[h:65062]]

The right way is to read the difficult through the clear. If a verse troubles you:

- read what comes before and after it
- look at what a recognised tafsir says
- ask, and be willing to say “I do not know yet”

We are also invited to reflect. [[q:4:82]] Reflection is open to everyone: what does this verse tell me about Allah, and what is it asking me to change? Announcing what a verse *means* as a ruling or a doctrine is a different task, and needs training.`, 'What is the sound way to approach a verse you find difficult?', ['Build your belief on it alone', 'Read it in the light of the clear verses, and ask', 'Avoid reading the Quran'], 1, 'The precise verses are called the foundation of the Book.'),
  ] },
  { id: 'history', title: 'Islamic history', sub: 'After the Prophet ﷺ', lessons: [
    L('caliphs', 'The rightly guided caliphs', 6, `The Prophet ﷺ told his Companions to hold to his Sunnah and that of the rightly guided caliphs after him. [[h:66529]] Sunni Muslims use this title for four men:

- **Abu Bakr** (11–13 AH) held the community together and began the gathering of the Quran.
- **Umar** (13–23 AH) set up public registers and courts, and the Hijri calendar was adopted in his time.
- **Uthman** (23–35 AH) sent out standard copies of the Quran.
- **Ali** (35–40 AH), known for his knowledge and courage, led through a time of civil war.

Three of the four were killed. Their history includes painful disagreement among people who had given everything for Islam. The Quran praises the first believers and those who follow them in goodness. [[q:9:100]] Many scholars advise learning this period without insulting any of the Companions.

> differ: Shia Muslims hold that leadership belonged to Ali and his descendants from the beginning. This is one of the main historical differences between Sunni and Shia Islam.`, 'In whose time was the Hijri calendar adopted?', ['Umar', 'Harun al-Rashid', 'Ali'], 0, 'Umar and the Companions chose the year of the Hijrah as its beginning.'),
    L('dynasties', 'From Damascus to Baghdad', 6, `**The Umayyads** (41–132 AH, 661–750 CE) ruled from Damascus. In their time Muslim rule reached from al-Andalus, in today’s Spain, to Central Asia. Arabic became the language of administration, and the Dome of the Rock was built in Jerusalem.

**The Abbasids** (from 132 AH, 750 CE) built Baghdad, which became one of the great cities of the world for learning and trade. A branch of the Umayyads continued in Cordoba. In 656 AH (1258 CE) the Mongols destroyed Baghdad, one of the hardest moments in Muslim history. Islam continued to spread afterwards, in many places through traders and teachers.

Rulers were a mixture: some just, some not. Islam is not judged by every ruler who was Muslim. The Quran’s own measure of honour is not family or power, but being mindful of Allah. [[q:49:13]]`, 'Which city did the Abbasids build and rule from?', ['Damascus', 'Baghdad', 'Cordoba'], 1, 'Baghdad was founded in the second century after the Hijrah.'),
    L('four-imams', 'The four imams', 6, `- **Abu Hanifa** (80–150 AH), a merchant in Kufa, was known for careful reasoning and for his generosity to students.
- **Malik** (93–179 AH) taught in Madinah all his life and gave weight to the practice of its people.
- **Al-Shafi’i** (150–204 AH) studied with Malik and with the students of Abu Hanifa, and wrote a famous work on how rulings are derived.
- **Ahmad ibn Hanbal** (164–241 AH) was a master of hadith who was imprisoned and beaten for refusing to say what he believed to be false.

They learned from one another’s circles and spoke of one another with respect. Each of them told people, in different words, to give priority to an authentic hadith over his own opinion.

Knowledge is lost when scholars pass away, and people then turn to leaders without knowledge. [[h:10118]] The schools survived because students wrote, checked and taught.`, 'Which imam studied with Malik and wrote about how rulings are derived?', ['Abu Hanifa', 'Al-Shafi’i', 'Al-Bukhari'], 1, 'His book is known as ar-Risalah.'),
    L('learning', 'A civilisation of learning', 6, `The first word revealed was “Recite”. [[q:96:1]] The Prophet ﷺ promised that the path of knowledge is a path to Paradise. [[h:6267]] Muslims took this seriously, in religious knowledge and in the study of the world.

- **Al-Khwarizmi**, in ninth-century Baghdad, wrote the book that gave algebra its name.
- **Ibn al-Haytham** (died about 1040 CE) studied light and vision by experiment.
- **Al-Zahrawi**, in al-Andalus, wrote a medical work with drawings of surgical instruments.
- **Al-Qarawiyyin** in Fez began as a mosque in the ninth century and is one of the oldest places of learning still in use. Tradition says that a woman, Fatima al-Fihri, founded it.

They built on Greek, Persian and Indian work, and many of their colleagues were Christians and Jews. The lesson is not pride in the past. Ask instead what you will learn, and who will benefit from it.`, 'What did al-Khwarizmi’s book give its name to?', ['Astronomy', 'Algebra', 'Surgery'], 1, 'The word comes from al-jabr in the title of his book.'),
  ] },
];
export const lessonCount = subjects.reduce((n, s) => n + s.lessons.length, 0);
