// Duas and adhkar. Arabic and English are cut from the verified records at build time:
// `ar` and `en` are [first words, last words] of the excerpt, so the text itself is never retyped.
// A dua from the Quran uses `q` and shows the whole verse(s). `translit` is ours, a simple reading aid.

export const duaGroups = [
  { id: 'morning-evening', title: 'Morning and evening', icon: 'sun', intro: 'After Fajr and in the late afternoon or evening.' },
  { id: 'prayer', title: 'Around prayer', icon: 'mosque', intro: 'The adhan, the mosque, and after salah.' },
  { id: 'daily', title: 'Through the day', icon: 'path', intro: 'Leaving home, eating, travelling, sneezing.' },
  { id: 'sleep', title: 'Before sleep', icon: 'moon', intro: 'End the day with remembrance.' },
  { id: 'hardship', title: 'Worry and hardship', icon: 'heart', intro: 'For distress, debt, illness and hard decisions.' },
  { id: 'forgiveness', title: 'Forgiveness and guidance', icon: 'star', intro: 'Turning back to Allah.' },
  { id: 'family', title: 'Family and others', icon: 'people', intro: 'For parents, children and those who have died.' },
];

export const duas = [
  { id: 'morning', group: 'morning-evening', title: 'In the morning', h: 5490, ar: ['اللهم بك أصبحنا', 'وإليك النشور'], en: ['O Allah, by You we have reached the morning', 'to You is the Resurrection.'], translit: 'Allahumma bika asbahna, wa bika amsayna, wa bika nahya, wa bika namutu, wa ilayka an-nushur' },
  { id: 'protection', group: 'morning-evening', title: 'For protection', times: 3, h: 6093, ar: ['بسم الله الذي', 'السميع العليم'], en: ['In the name of Allah, with Whose name', 'the All-Knowing'], translit: "Bismillahi alladhi la yadurru ma'a ismihi shay'un fil-ardi wa la fis-sama'i wa huwa as-sami'u al-alim", note: 'Three times in the morning and three times in the evening.' },
  { id: 'sayyid-istighfar', group: 'morning-evening', title: 'The best way to ask forgiveness', h: 5503, ar: ['اللهم أنت ربي', 'يغفر الذنوب إلا أنت'], en: ['O Allah, You are my Lord. You created me', 'none can forgive sins but You'], translit: "Allahumma anta rabbi la ilaha illa ant, khalaqtani wa ana abduk, wa ana ala ahdika wa wa'dika mastata't, a'udhu bika min sharri ma sana't, abu'u laka bi ni'matika alayya, wa abu'u laka bi dhanbi, faghfir li, fa innahu la yaghfiru adh-dhunuba illa ant" },
  { id: 'subhanallah-100', group: 'morning-evening', title: 'Glorifying Allah', times: 100, h: 5516, ar: ['سبحان الله وبحمده', 'وبحمده'], en: ['glory be to Allah', 'praise be to Him'], translit: 'Subhan Allahi wa bihamdih', note: 'One hundred times in a day.' },
  { id: 'raditu', group: 'morning-evening', title: 'Content with Allah as Lord', h: 65906, ar: ['رضيت بالله ربا', 'وبمحمد رسولا'], en: ['I am pleased with Allah as a Lord', 'Muhammad as a Messenger'], translit: 'Raditu billahi rabba, wa bil-islami dina, wa bi Muhammadin rasula' },
  { id: 'ayat-al-kursi', group: 'morning-evening', title: 'Ayat al-Kursi', q: ['2:255'], related: 10950, note: 'Also recited after each obligatory prayer.' },

  { id: 'adhan', group: 'prayer', title: 'After the adhan', h: 10635, ar: ['اللهم رب هذه الدعوة', 'الذي وعدته'], en: ['O Allah, Lord of this perfect call', 'You have promised him'], translit: "Allahumma rabba hadhihi ad-da'wati at-tammah, was-salati al-qa'imah, ati Muhammadan al-wasilata wal-fadilah, wab'ath-hu maqaman mahmudan alladhi wa'adtah" },
  { id: 'enter-mosque', group: 'prayer', title: 'Entering the mosque', h: 65092, ar: ['اللهم افتح لي', 'أبواب رحمتك'], en: ['O Allah, open for me', 'gates of Your mercy'], translit: 'Allahumma iftah li abwaba rahmatik' },
  { id: 'leave-mosque', group: 'prayer', title: 'Leaving the mosque', h: 65092, ar: ['اللهم إني أسألك من فضلك', 'فضلك'], en: ['O Allah, I ask You of', 'Your bounty'], translit: "Allahumma inni as'aluka min fadlik" },
  { id: 'after-salah-salam', group: 'prayer', title: 'After the salam', h: 10947, ar: ['اللهم أنت السلام', 'والإكرام'], en: ['O Allah, You are As-Sal', 'Glory and Honor'], translit: 'Allahumma anta as-salam, wa minka as-salam, tabarakta ya dhal-jalali wal-ikram', note: 'After saying Astaghfirullah three times.' },
  { id: 'tasbih', group: 'prayer', title: 'Tasbih after prayer', h: 10948, ar: ['لا إله إلا الله وحده', 'شيء قدير'], en: ['There is no god except Allah. He is One', 'Omnipotent over everything'], counter: [['Subhan Allah', 33], ['Alhamdulillah', 33], ['Allahu akbar', 33]], translit: "La ilaha illa Allahu wahdahu la sharika lah, lahu al-mulku wa lahu al-hamdu wa huwa ala kulli shay'in qadir", note: 'Subhan Allah 33, Alhamdulillah 33, Allahu akbar 33, then this once to complete one hundred.' },
  { id: 'la-mani', group: 'prayer', title: 'After every obligatory prayer', h: 65102, ar: ['لا إله إلا الله وحده', 'منك الجد'], en: ['There is no god but Allah, alone', 'against You'], translit: "La ilaha illa Allahu wahdahu la sharika lah, lahu al-mulku wa lahu al-hamdu wa huwa ala kulli shay'in qadir. Allahumma la mani'a lima a'tayt, wa la mu'tiya lima mana't, wa la yanfa'u dhal-jaddi minka al-jadd" },
  { id: 'ainni', group: 'prayer', title: 'For help in worship', h: 3518, ar: ['اللهم أعني', 'عبادتك'], en: ['O Allah, help me remember You', 'worship You'], translit: "Allahumma a'inni ala dhikrika wa shukrika wa husni ibadatik" },

  { id: 'leave-home', group: 'daily', title: 'Leaving home', h: 3504, ar: ['بسم الله توكلت', 'قوة إلا بالله'], en: ['In the name of Allah; I rely on Allah', 'power save in Allah'], translit: "Bismillah, tawakkaltu ala Allah, wa la hawla wa la quwwata illa billah" },
  { id: 'after-eating', group: 'daily', title: 'After eating', h: 5431, ar: ['الحمد لله الذي', 'ولا قوة'], en: ['Praise be to Allah who fed me', 'power on my part'], translit: "Alhamdu lillahi alladhi at'amani hadha wa razaqanihi min ghayri hawlin minni wa la quwwah", note: 'Before eating, say Bismillah.' },
  { id: 'travel', group: 'daily', title: 'Setting out on a journey', h: 6003, ar: ['سبحان الذي سخر', 'والأهل والولد'], en: ['Glory be to the One who subdued', 'turns in property and family.'], translit: 'Subhana alladhi sakhkhara lana hadha wa ma kunna lahu muqrinin, wa inna ila rabbina la munqalibun…', note: 'After saying Allahu akbar three times.' },
  { id: 'stopping', group: 'daily', title: 'Stopping somewhere new', h: 5932, ar: ['أعوذ بكلمات الله', 'ما خلق'], en: ['I seek refuge in the perfect words', 'what He has created'], translit: "A'udhu bi kalimati Allahi at-tammati min sharri ma khalaq" },
  { id: 'toilet', group: 'daily', title: 'Entering the bathroom', h: 3150, ar: ['اللهم إني أعوذ', 'والخبائث'], en: ['O Allah, I seek refuge in You', 'female devils'], translit: "Allahumma inni a'udhu bika min al-khubuthi wal-khaba'ith" },
  { id: 'sneezing', group: 'daily', title: 'When someone sneezes', h: 3433, lines: [
    { label: 'The one who sneezes', ar: ['الحمد لله', 'لله'], en: ['praise be to Allah', 'praise be to Allah'], translit: 'Alhamdulillah' },
    { label: 'Those who hear', ar: ['يرحمك الله', 'الله'], en: ['may Allah have mercy on you', 'may Allah have mercy on you'], translit: 'Yarhamuk Allah' },
    { label: 'The reply', ar: ['يهديكم الله', 'ويصلح بالكم'], en: ['may Allah guide you', 'grant you well being'], translit: 'Yahdikum Allahu wa yuslihu balakum' },
  ] },
  { id: 'wind', group: 'daily', title: 'When the wind is strong', h: 5976, ar: ['اللهم إنا نسألك', 'وشر ما أمرت به'], en: ['O Allah, we ask you for the good', 'the evil it has been commanded to bring'], translit: "Allahumma inna nas'aluka min khayri hadhihi ar-rih, wa khayri ma fiha, wa khayri ma umirat bih, wa na'udhu bika min sharri hadhihi ar-rih, wa sharri ma fiha, wa sharri ma umirat bih" },

  { id: 'three-quls', group: 'sleep', title: 'The last three surahs', times: 3, q: ['112:1-4', '113:1-5', '114:1-6'], related: 65060, note: 'Join the palms, blow lightly, recite all three, then wipe over the body. Three times.' },
  { id: 'sleep-shelter', group: 'sleep', title: 'Thanking Allah for food and shelter', h: 5882, ar: ['الحمد لله الذي أطعمنا', 'ولا مؤوي'], en: ['Praise be to Allah Who gave us', 'give them shelter.'], translit: "Alhamdu lillahi alladhi at'amana wa saqana, wa kafana wa awana, fa kam mimman la kafiya lahu wa la mu'wi" },
  { id: 'baqarah-end', group: 'sleep', title: 'The last two verses of al-Baqarah', q: ['2:285-286'] },

  { id: 'distress', group: 'hardship', title: 'In distress', h: 5141, ar: ['لا إله إلا الله العظيم', 'العرش الكريم'], en: ['There is no god but Allah, the Most Great', 'Lord of the Noble Throne.'], translit: 'La ilaha illa Allahu al-azimu al-halim, la ilaha illa Allahu rabbu al-arshi al-azim, la ilaha illa Allahu rabbu as-samawati wa rabbu al-ardi wa rabbu al-arshi al-karim' },
  { id: 'yunus', group: 'hardship', title: 'The dua of Yunus (Jonah)', q: ['21:87'] },
  { id: 'laziness-debt', group: 'hardship', title: 'From laziness and heavy debt', h: 5914, ar: ['اللهم إني أعوذ بك من العجز', 'المحيا والممات'], en: ['O Allah, I seek refuge with You from incapacity', 'trials of life and death.'], translit: "Allahumma inni a'udhu bika min al-ajzi wal-kasal, wal-jubni wal-harami wal-bukhl, wa a'udhu bika min adhabi al-qabr, wa a'udhu bika min fitnati al-mahya wal-mamat" },
  { id: 'istikhara', group: 'hardship', title: 'Istikharah: asking for guidance in a decision', h: 3293, ar: ['اللهم إني أستخيرك', 'ثم أرضني'], en: ['O Allah, I consult You', 'make me content'], translit: "Allahumma inni astakhiruka bi ilmik, wa astaqdiruka bi qudratik, wa as'aluka min fadlika al-azim…", note: 'Pray two voluntary rak\'ahs first. The words "or he said" mark the narrator\'s uncertainty and are not part of the dua. Name your need when you say "this matter".' },
  { id: 'sick', group: 'hardship', title: 'For someone who is ill', h: 5542, ar: ['أذهب الباس', 'لا يغادر سقما'], en: ['Remove the harm, Lord of the people', 'leaves behind no illness'], translit: "Adhhib al-ba'sa rabba an-nas, washfi anta ash-shafi, la shifa'a illa shifa'uk, shifa'an la yughadiru saqama" },

  { id: 'best-of-both', group: 'forgiveness', title: 'Good in this life and the next', q: ['2:201'], related: 5502, note: 'The Prophet ﷺ made this dua more than any other.' },
  { id: 'firm-heart', group: 'forgiveness', title: 'For a steady heart', h: 3142, ar: ['يا مقلب القلوب', 'على دينك'], en: ['O Turner of the hearts', 'upon Your religion.'], translit: 'Ya muqalliba al-qulub, thabbit qalbi ala dinik' },
  { id: 'guidance-piety', group: 'forgiveness', title: 'For guidance and self-sufficiency', h: 3596, ar: ['اللهم إني أسألك', 'والغنى'], en: ['O Allah, I ask You for guidance', 'self-sufficiency'], translit: "Allahumma inni as'aluka al-huda wat-tuqa wal-afafa wal-ghina" },
  { id: 'good-character', group: 'forgiveness', title: 'For good character', h: 5329, ar: ['اللهم إني أعوذ', 'والأهواء'], en: ['O Allah, I seek refuge with You from evil morals', 'desires'], translit: "Allahumma inni a'udhu bika min munkarati al-akhlaqi wal-a'mali wal-ahwa'" },
  { id: 'adam', group: 'forgiveness', title: 'The dua of Adam and Hawwa', q: ['7:23'] },
  { id: 'knowledge', group: 'forgiveness', title: 'For more knowledge', q: ['20:114'], note: 'The dua is the end of the verse: Rabbi zidni ilma.' },
  { id: 'two-phrases', group: 'forgiveness', title: 'Light on the tongue, heavy on the scale', h: 5507, lines: [
    { ar: ['سبحان الله العظيم', 'العظيم'], en: ['glory be to Allah, the Majestic', 'the Majestic'], translit: 'Subhan Allahi al-azim' },
    { ar: ['سبحان الله وبحمده', 'وبحمده'], en: ['glory and praise be to Allah', 'praise be to Allah'], translit: 'Subhan Allahi wa bihamdih' },
  ] },

  { id: 'parents', group: 'family', title: 'For your parents', q: ['17:24'], note: 'The dua is the end of the verse: Rabbi irhamhuma kama rabbayani saghira.' },
  { id: 'spouse-children', group: 'family', title: 'For your spouse and children', q: ['25:74'] },
  { id: 'ibrahim', group: 'family', title: 'To be steadfast in prayer, with your children', q: ['14:40-41'] },
  { id: 'deceased', group: 'family', title: 'For those who have died', h: 5021, ar: ['اللهم اغفر لحينا', 'تفتنا بعده'], en: ['O Allah, forgive those of us who are living', 'after his death.'], translit: "Allahumma ighfir li hayyina wa mayyitina, wa saghirina wa kabirina, wa dhakarina wa unthana, wa shahidina wa gha'ibina…" },
];
