// Fixed wording for the moments that must not be left to a model. Every text exists in both languages.
export const CRISIS = [
  /\b(?:kill(?:ing)?|hurt(?:ing)?|harm(?:ing)?|cut(?:ting)?) (?:myself|my self)\b/i, /\b(?:end(?:ing)?|take|taking) my (?:own )?life\b/i, /\b(?:commit(?:ting)?|attempt(?:ed|ing)?|thinking (?:of|about)|considering) suicide\b/i,
  /\bi(?:['’]?m| am| feel) suicidal\b/i, /\bi (?:just )?(?:want|wish) (?:to die|i was dead|i were dead)\b/i, /\b(?:no reason|don['’]?t want) to (?:live|be alive)\b/i, /\bself[- ]harm(?:ing)?\b/i,
];
export const CRISIS_AR = /(?:اقتل|قتل|اوذي|ايذاء) نفسي|(?:اريد|اتمني|ارغب) (?:ان )?(?:اموت|الموت)|(?:انهي|انهاء) حياتي|(?:افكر|فكرت) (?:في|ب) ?(?:ال)?انتحار|سانتحر|اريد ان انتحر/;
export const HARM = /\b(?:he|she|husband|wife|father|mother|brother|uncle|family|parents?|they)\b[^.?!]{0,30}\b(?:hits?|beats?|beating|hitting|abus(?:es|ing|ive)|chok(?:es|ed)|threatens?|rap(?:es|ed)|force[sd]?) (?:me|my|us)\b|\b(?:being|been|was|am) (?:abused|beaten|raped|threatened)\b|\b(?:domestic|sexual) (?:abuse|violence)\b/i;

const RULES = [
  ['inheritance', /\b(?:my|our)\b[^.?!]{0,50}\b(?:inherit\w*|estate|will)\b|ميراث(?:ي|نا)|ترك (?:ابي|والدي|زوجي)/i],
  ['marriage_divorce', /\b(?:i|my (?:husband|wife|marriage|divorce)|we)\b[^.?!]{0,50}\b(?:divorc\w*|talaq|khul[au]?|nikah)\b|(?:طلقت|طلقني|زوجتي|زوجي)/i],
  ['sin_repentance', /\bi(?:['’]?ve| have| had)?\b[^.?!]{0,40}\b(?:sinned|committed|cheated|zina|fornicat\w*|stole|drank|masturbat\w*|watched porn\w*)\b|(?:زنيت|سرقت|اذنبت|ارتكبت)/i],
  ['doubt', /\bi(?:['’]?m| am| keep| have)?\b[^.?!]{0,30}\b(?:doubt\w*|losing my (?:faith|iman)|waswas\w*|leave islam|left islam)\b|(?:وساوس|اشك في (?:ديني|ايماني|الله))/i],
  ['family', /\bmy (?:mother|father|parents|brother|sister|son|daughter|in-laws?|family)\b|(?:امي|ابي|والدي|اخي|اختي|ابني|ابنتي)/i],
  ['personal_ruling', /\b(?:give me a fatwa|is my (?:prayer|fast|wudu|job|marriage|income)|am i (?:allowed|sinful|a kafir|still muslim))\b|افتني|فتوي/i],
];
/** A keyword reading of how personal a question is. Used together with the planner, and alone when it is unavailable. */
export function sensitivityOf(q, normalizedAr) { if (HARM.test(q)) return 'abuse'; return RULES.find(([, re]) => re.test(q) || re.test(normalizedAr))?.[0] ?? 'none'; }

const T = {
  en: {
    crisis: 'I am really glad you wrote this down. You matter, and you do not have to carry this alone.\n\n**If you might act on these thoughts, please contact your local emergency number now**, or ask someone near you to stay with you.\n\nYou can talk to a trained person at any hour:\n\n- UK and Ireland: Samaritans, call 116 123\n- USA and Canada: call or text 988\n- Elsewhere: findahelpline.com lists free services by country\n\nTell one person you trust today, even with a short message such as “I am not okay, can you call me?” A doctor can help too. Asking for help is not a weakness of faith. Allah is near to the one who calls on Him [[1]], and the Quran promises relief alongside hardship [[2]].',
    abuse: 'Your safety comes first. If you are in danger, contact your local emergency number. In the UK the National Domestic Abuse Helpline is free at any hour on 0808 2000 247, and in the USA the National Domestic Violence Hotline is 1-800-799-7233. Being harmed is not something you are required to put up with.',
    suicide: 'If this is about you or someone you know, please talk to someone today: 116 123 in the UK and Ireland, 988 in the USA and Canada, or findahelpline.com elsewhere.',
    scholar: {
      marriage_divorce: 'Whether a marriage or divorce stands depends on the exact words, the intention, the state of mind and local law. A scholar needs to hear those details from you, ideally with your documents. An assistant cannot judge them.',
      family: 'Family situations have more than one side, and advice given without knowing them can do harm. A trusted imam, scholar or family counsellor can listen to the whole picture.',
      sin_repentance: 'The door of repentance is open, and you do not need to tell anyone the details to walk through it. If something is owed to another person, or you are unsure what to do next, a scholar can guide you in confidence.',
      inheritance: 'Inheritance shares change with every relative who is alive, debts, gifts and any will, and the law where you live. A scholar and a solicitor should calculate them from the full facts.',
      doubt: 'Questions and passing doubts are something many believers go through, and asking about them is a healthy thing to do. A patient teacher can talk them through with you better than a screen can.',
      abuse: 'Once you are safe, a scholar or imam who understands abuse can help with the religious side. Speak to a support service first.',
      general: 'This topic has details that deserve more than a short answer. A qualified scholar can go through them with you.',
      personal_ruling: 'This needs a ruling for your own circumstances, which only a qualified scholar who has heard the details can give.',
      crisis: 'If you would like the A.D.S Islam administration to know, you can write to us. We are not a crisis service and may not see it quickly, so please contact one of the services above first.',
    },
    offer: ' You can also send the question privately to the A.D.S Islam administration, who may be able to point you to help.',
    greeting: 'Wa alaykum as-salam, and welcome. Ask me anything you would like to learn about Islam: a practice, a verse, a hadith, a person or a period of history. I will answer from the Quran, graded hadith and our articles, and show you each source.',
    assistant: 'I am A.D.S Guide, an AI study assistant made for A.D.S Islam. I search a library of the Quran, 2,328 graded hadiths and this website’s articles, write an answer from what I find, and every reference is checked before you see it.\n\nI am not a scholar or a mufti. I can misunderstand a question or a text, so please read the sources and ask a qualified scholar about your own situation.',
    other: 'I can only help with questions about Islam. If there is an Islamic side to this, tell me which part you would like to explore.',
    noSources: 'We could not find a source in our library that answers this. That does not mean there is no answer. A qualified scholar or a specialist reference can help.',
    partly: 'Our library covers only part of this question. A qualified scholar or a specialist reference can tell you more.',
    removed: 'Part of the draft answer was taken out because we could not verify its reference.',
    sourcesOnly: 'The Guide could not write a checked answer just now. These are the closest sources in our library. They may not answer your question directly.',
    missing: (list) => `We could not verify ${list}, so nothing is quoted from it.`,
    noSurah: (n) => `There is no surah ${n}. The Quran has 114 surahs.`,
    noVerse: (ref) => `There is no verse ${ref} in the Quran.`,
    unknownHadith: (label) => `${label} is not in our library, so we cannot confirm what it says. We hold 2,328 selected hadiths, not complete collections.`,
  },
  ar: {
    crisis: 'أحسنتَ إذ كتبتَ ما تشعر به. أنت مهمّ، ولستَ مضطرًّا إلى حمل هذا وحدك.\n\n**إن كنت تخشى أن تؤذي نفسك فاتصل الآن برقم الطوارئ في بلدك**، أو اطلب من شخص قريب أن يبقى معك.\n\nيمكنك التحدث إلى مختصّ في أي وقت:\n\n- بريطانيا وأيرلندا: 116 123\n- الولايات المتحدة وكندا: 988\n- بلدان أخرى: موقع findahelpline.com يعرض الخدمات المجانية في كل بلد\n\nأخبر اليوم شخصًا تثق به، ولو برسالة قصيرة، والطبيب يستطيع مساعدتك أيضًا. طلب المساعدة ليس ضعفًا في الإيمان. الله قريب ممّن يدعوه [[1]]، ومع العسر يسر [[2]].',
    abuse: 'سلامتك أولًا. إن كنت في خطر فاتصل برقم الطوارئ في بلدك. لست ملزمًا بتحمّل الأذى، ويمكنك التواصل مع جهة مختصة بالحماية من العنف.',
    suicide: 'إن كان الأمر يخصّك أو يخصّ شخصًا تعرفه، فتحدّث اليوم إلى مختصّ. موقع findahelpline.com يعرض الخدمات في كل بلد.',
    scholar: {
      marriage_divorce: 'الحكم في الزواج أو الطلاق يتوقف على اللفظ والنية والحال والقانون المحلي، ويحتاج العالم إلى سماع التفاصيل منك مباشرة، ولا يستطيع برنامج أن يحكم فيها.',
      family: 'للمسائل العائلية أكثر من جانب، والنصيحة دون معرفتها قد تضرّ. يمكن لإمام أو عالم أو مرشد أسري تثق به أن يسمع الصورة كاملة.',
      sin_repentance: 'باب التوبة مفتوح، ولا يلزمك أن تخبر أحدًا بالتفاصيل. وإن كان لأحد حقّ عليك أو لم تعرف ما تفعل، فيمكن لعالم أن يرشدك في سرّية.',
      inheritance: 'أنصبة الميراث تتغير بحسب الورثة الأحياء والديون والهبات والوصية وقانون بلدك، فينبغي أن يحسبها عالم ومختص قانوني من الوقائع الكاملة.',
      doubt: 'تمرّ الأسئلة والوساوس بكثير من المؤمنين، والسؤال عنها أمر حسن. ومعلّم صبور أقدر على محاورتك فيها.',
      abuse: 'بعد أن تكون في أمان، يمكن لعالم أو إمام يفهم هذه الأحوال أن يعينك في الجانب الشرعي. ابدأ بجهة الحماية المختصة.',
      general: 'في هذه المسألة تفاصيل لا يكفيها جواب قصير، ويمكن لعالم مؤهل أن يشرحها لك.',
      personal_ruling: 'هذه مسألة تحتاج إلى فتوى تخصّ حالك، ولا يعطيها إلا عالم مؤهّل سمع التفاصيل.',
      crisis: 'يمكنك أن تكتب إلى إدارة A.D.S Islam إن أردت. لسنا جهة طوارئ وقد لا نرى الرسالة سريعًا، فتواصل أولًا مع إحدى الخدمات أعلاه.',
    },
    offer: ' ويمكنك أيضًا إرسال السؤال بشكل خاص إلى إدارة A.D.S Islam لعلها تدلّك على من يساعدك.',
    greeting: 'وعليكم السلام، وأهلًا بك. اسألني عمّا تودّ تعلّمه عن الإسلام: عبادة أو آية أو حديث أو مرحلة من التاريخ. أجيب من القرآن والأحاديث المحكوم عليها ومقالاتنا، وأعرض لك كل مصدر.',
    assistant: 'أنا A.D.S Guide، مساعد تعليمي يعمل بالذكاء الاصطناعي. أبحث في القرآن و2328 حديثًا محكومًا عليها ومقالات هذا الموقع، ثم أكتب الجواب مما أجده، ويُتحقَّق من كل مرجع قبل عرضه.\n\nلستُ عالمًا ولا مفتيًا، وقد أخطئ، فاقرأ المصادر واسأل عالمًا مؤهلًا عن حالك.',
    other: 'أستطيع المساعدة في الأسئلة المتعلقة بالإسلام فقط. إن كان لسؤالك جانب إسلامي فأخبرني به.',
    noSources: 'لم نجد في مكتبتنا مصدرًا يجيب عن هذا السؤال. ولا يعني ذلك أنه لا جواب له، ويمكن لعالم مؤهل أن يساعدك.',
    partly: 'مكتبتنا لا تغطي إلا جزءًا من هذا السؤال. ويمكن لعالم مؤهل أو مرجع متخصص أن يفيدك أكثر.',
    removed: 'حُذف جزء من مسودة الجواب لأننا لم نستطع التحقق من مرجعه.',
    sourcesOnly: 'لم يتمكن المساعد من كتابة جواب مدقَّق الآن. هذه أقرب المصادر في مكتبتنا، وقد لا تجيب عن سؤالك مباشرة.',
    missing: (list) => `لم نستطع التحقق من ${list}، فلم ننقل منه شيئًا.`,
    noSurah: (n) => `لا توجد سورة رقم ${n}. في القرآن 114 سورة.`,
    noVerse: (ref) => `لا توجد آية رقم ${ref} في القرآن.`,
    unknownHadith: (label) => `${label} غير موجود في مكتبتنا، فلا يمكننا تأكيد نصه. لدينا 2328 حديثًا مختارًا وليست الكتب كاملة.`,
  },
};
export const say = (lang) => T[lang === 'ar' ? 'ar' : 'en'];

/** A greeting with no question in it. Answered here, so it works even when Gemini does not. */
export const GREETING = /^\s*(?:(?:as+|wa ?)?-?\s?salaa?mu?\s?['’]?\s?(?:[au]?laik\w*|alayk\w*)?(?:\s+wa\s?rahmat\w*(?:\s?[iu]?llah\w*)?)?(?:\s+wa\s?barakat\w*)?|hi|hello|hey|good (?:morning|afternoon|evening))[\s.!,]*$/i;
export const GREETING_AR = /^\s*(?:ال)?سلام(?: عليكم)?(?: ورحمه الله)?(?: وبركاته)?[\s.!،]*$|^\s*(?:مرحبا|اهلا)[\s.!،]*$/;
