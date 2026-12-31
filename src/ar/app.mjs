// Arabic for what the scripts say. The build joins this with pages.mjs, keeps what the scripts use,
// and writes assets/js/ar.js. {n:g} asks for the form after a preposition: يومان becomes يومين.
const TEXT = String.raw`
My Life Map || خريطة حياتي
Prayers logged in the last 30 days: {n} || الصلوات المسجّلة في آخر ٣٠ يومًا: {n}
Fasts logged this Hijri year: {n} || أيام الصيام المسجّلة هذه السنة الهجرية: {n}
Times I finished the Quran here: {n} || عدد ختماتي هنا: {n}
Passages I am memorising: {n} || المقاطع التي أحفظها: {n}
Introduction: {a} of {b} days || المدخل: {a} من {b} يومًا
Foundations: {a} of {b} lessons || الأساسيات: {a} من {b} درسًا
My 30 days are in progress || الثلاثون يومًا جارية
Finished: {x} || تم: {x}
Finished reading the Quran || ختمتُ القرآن
Finished the 30-day introduction || أتممتُ مدخل الثلاثين يومًا
Finished the Foundations lessons || أتممتُ دروس الأساسيات
Kept in your record. What is next? || حُفظت في سجلك. ما الخطوة التالية؟
Copied || تم النسخ
Your browser did not allow copying || لم يسمح متصفحك بالنسخ
The server could not complete that. || لم يتمكن الخادم من إتمام ذلك.
See grading note || انظر الحكم

Email || البريد الإلكتروني
Show password || إظهار كلمة المرور
One moment… || لحظة من فضلك…
The server could not be reached. Please try again in a minute. || تعذّر الوصول إلى الخادم. حاول مرة أخرى بعد دقيقة.
Your account is ready. || حسابك جاهز.
You are signed in. || تم تسجيل الدخول.
You are signed in, but syncing did not work yet. Your progress is safe on this device. || تم تسجيل الدخول، لكن المزامنة لم تنجح بعد. تقدّمك محفوظ على هذا الجهاز.
Sign in || تسجيل الدخول
Password || كلمة المرور
Email me a code instead || أرسلوا لي رمزًا بدلًا من ذلك
Forgot your password? || نسيت كلمة المرور؟
Create an account || إنشاء حساب
Type your password, or ask for a code. || اكتب كلمة المرور أو اطلب رمزًا.
Choose a new password || اختر كلمة مرور جديدة
Email me a code || أرسلوا لي رمزًا
Back || رجوع
At least 10 characters. Without one, we email you a code each time you sign in. || ١٠ أحرف على الأقل. وإن لم تخترها أرسلنا إليك رمزًا بالبريد في كل مرة تسجّل فيها الدخول.
I am 18 or over, and I agree that my email address and the progress I sync are stored in my account. || عمري ١٨ سنة أو أكثر، وأوافق على حفظ بريدي الإلكتروني والتقدّم الذي أزامنه في حسابي.
What we store || ما الذي نحفظه
I have an account || لديّ حساب
Choose a password with at least 10 characters, or leave it empty. || اختر كلمة مرور من ١٠ أحرف على الأقل، أو اترك الخانة فارغة.
Please tick the box first. || ضع علامة في المربع أولًا.
If that address is right, a six-digit code is on its way. It works for ten minutes. || إن كان العنوان صحيحًا فسيصلك رمز من ستة أرقام، صالح لعشر دقائق.
Check your email || راجع بريدك الإلكتروني
Six-digit code || الرمز المكوّن من ستة أرقام
New password || كلمة المرور الجديدة
At least 10 characters. Other devices will be signed out. || ١٠ أحرف على الأقل. وسيُسجَّل الخروج من الأجهزة الأخرى.
Create my account || أنشئ حسابي
Save the new password || احفظ كلمة المرور الجديدة
Nothing arrived after a minute? Look in the spam folder, or go back and ask again. || لم يصلك شيء بعد دقيقة؟ راجع مجلد الرسائل غير المرغوبة، أو ارجع واطلب رمزًا آخر.
Choose a password with at least 10 characters. || اختر كلمة مرور من ١٠ أحرف على الأقل.
There is no account with this address yet. You can create one here. || لا يوجد حساب بهذا العنوان بعد. يمكنك إنشاء حساب هنا.
There is no account with this address yet. You can create one. || لا يوجد حساب بهذا العنوان بعد. يمكنك إنشاء حساب.
My fasting record || سجل صيامي
My prayer record || سجل صلواتي
My intentions and 30-day goals || نواياي وأهداف الثلاثين يومًا
Last synced {time}. || آخر مزامنة: {time}.
Not synced yet. || لم تتم المزامنة بعد.
Please sign in again. || سجّل الدخول مرة أخرى من فضلك.
Free || المجانية
Member since {date} || عضو منذ {date}
The server cannot be reached right now. || تعذّر الوصول إلى الخادم الآن.
Administration || الإدارة
Your progress || تقدّمك
While you are signed in, changes are saved to your account by themselves. Your location, reminders and Guide conversations stay on this device. || ما دمت مسجّل الدخول تُحفظ التغييرات في حسابك تلقائيًا. أما موقعك وتذكيراتك ومحادثاتك مع المرشد فتبقى على هذا الجهاز.
Sync now || زامن الآن
Save in my account || احفظ في حسابي
Anything you untick stays on this device and is removed from your account. || ما تزيل علامته يبقى على هذا الجهاز ويُحذف من حسابك.
Membership || العضوية
Your plan: {plan}. Nothing is for sale at the moment, and worship tools stay free. || خطتك: {plan}. لا شيء معروض للبيع حاليًا، وتبقى أدوات العبادة مجانية.
Sign-in and security || الدخول والأمان
Signed in on {n}. || مسجّل الدخول على {n:g}.
Change password || تغيير كلمة المرور
Add a password || إضافة كلمة مرور
Sign out other devices || تسجيل الخروج من الأجهزة الأخرى
Sign out || تسجيل الخروج
Download everything || تنزيل كل بياناتي
Delete account || حذف الحساب
Synced just now. || تمت المزامنة الآن.
Signed out. Your progress is still on this device. || تم تسجيل الخروج. ما زال تقدّمك على هذا الجهاز.
Other devices were signed out. || تم تسجيل الخروج من الأجهزة الأخرى.
A copy was saved to your downloads. || حُفظت نسخة في التنزيلات.
Will be saved in your account || سيُحفظ في حسابك
Stays on this device || يبقى على هذا الجهاز
Your account and everything stored in it were deleted. || حُذف حسابك وكل ما كان محفوظًا فيه.
The account could not be deleted. Please try again. || تعذّر حذف الحساب. حاول مرة أخرى.
Accounts are not open yet. Everything on this website works without one, and your progress is kept in this browser. || الحسابات غير متاحة بعد. كل ما في الموقع يعمل دون حساب، وتقدّمك محفوظ في هذا المتصفح.
The account service cannot be reached right now. Everything else works without it, and your progress is kept in this browser. || تعذّر الوصول إلى خدمة الحسابات الآن. كل شيء آخر يعمل دونها، وتقدّمك محفوظ في هذا المتصفح.

This browser does not include the Islamic calendar. Please try a newer one. || لا يدعم هذا المتصفح التقويم الهجري. جرّب متصفحًا أحدث.
{a} to {b} {year} || من {a} إلى {b} {year}
fast logged || سُجّل صيامه
this Hijri year || هذه السنة الهجرية
in Ramadan || في رمضان
You can log a fast once the day has come. || يمكنك تسجيل الصيام عندما يحلّ اليوم.
Fasting is not allowed on the two Eids, and the days of Tashriq (11 to 13 Dhul-Hijjah) are days of eating and drinking. || لا يجوز صيام العيدين، وأيام التشريق (١١ إلى ١٣ ذي الحجة) أيام أكل وشرب.
Fast removed. || أُزيل اليوم من السجل.
Fast logged. May Allah accept it. || سُجّل الصيام. تقبّل الله منك.
Tomorrow || غدًا
In {n} || بعد {n:g}
in {n} || بعد {n:g}
today || اليوم
Today is day {d} of Ramadan {y}. || اليوم {d} من رمضان {y}.
These are the last ten nights. || هذه هي العشر الأواخر.
May Allah accept your fast. || تقبّل الله صيامك.
Ramadan {y} is expected to begin around {date}, in {n}. || يُتوقّع أن يبدأ رمضان {y} نحو {date}، بعد {n:g}.

Save my goals || حفظ أهدافي
Choose at least one goal. || اختر هدفًا واحدًا على الأقل.
Four goals is the most. Leave some for later. || أربعة أهداف هي الحد الأقصى. اترك بعضها لوقت لاحق.
Delete this programme and your reviews from this device? || حذف هذا البرنامج ومراجعاتك من هذا الجهاز؟
Week {n} || الأسبوع {n}
Day {a} of {b} || اليوم {a} من {b}
You have taken a step on {n}. || خطوتَ خطوة في {n:g}.
Begin with one thing. That is enough. || ابدأ بأمر واحد، فهذا يكفي.
{a} of {b} days with a step taken || {a} من {b} يومًا خطوتَ فيها خطوة
Done today: {x} || أنجزته اليوم: {x}
My own goal || هدفي الخاص
Make it lighter || خفّف الهدف
Do a little more || زِد قليلًا
Review of week {n} || مراجعة الأسبوع {n}
A good moment to look back. Write as much or as little as you like. It stays private. || وقت مناسب للنظر فيما مضى. اكتب ما شئت قلّ أو كثر، فهو خاص بك.
Open at the end of the week, or whenever it helps. || افتحها في آخر الأسبوع أو متى احتجت إليها.
Saved. You can change your goals below if you need to. || تم الحفظ. يمكنك تغيير أهدافك أدناه إن احتجت.
Saved to your intentions || حُفظت في نواياك

Sending… || جارٍ الإرسال…
Something is wrong with this answer: || في هذه الإجابة خطأ:
Enter an email address, for example name@example.com. || اكتب بريدًا إلكترونيًا مثل name@example.com.
Write a short message first. || اكتب رسالة قصيرة أولًا.
Your message was not sent. || لم تُرسل رسالتك.
Send it by email instead || أرسلها بالبريد الإلكتروني
Thank you. Your message was sent. || شكرًا لك. أُرسلت رسالتك.
The Guide conversation shown above || المحادثة مع المرشد الظاهرة أعلاه
Your reply email: {email} || بريدك للرد: {email}
Write your question first, in a sentence or two. || اكتب سؤالك أولًا في جملة أو جملتين.
Check the email address, or leave it empty. || راجع البريد الإلكتروني أو اترك الخانة فارغة.
Please tick the box so we know you agree to send this. || ضع علامة في المربع لنعرف أنك موافق على الإرسال.
Your question was emailed to the A.D.S Islam administration. || أُرسل سؤالك بالبريد الإلكتروني إلى إدارة A.D.S Islam.
If they are able to reply, it will come to the address you gave. || وإن تمكّنوا من الرد فسيصلك على العنوان الذي كتبته.
Your question was not sent, and nothing was shared. You can try again later. || لم يُرسل سؤالك ولم تُشارَك أي معلومات. يمكنك المحاولة لاحقًا.
Send it from your own email instead || أرسله من بريدك
. Finished. Tap to start again || . انتهى العدّ. اضغط للبدء من جديد
Dua copied || نُسخ الدعاء

This day || هذا اليوم
I fasted || صمت
I did not fast || لم أصم
Nothing recorded || لا شيء مسجّل
Private note || ملاحظة خاصة
Saved on this device, and in your account if you are signed in. You never need to give a reason. || تُحفظ على هذا الجهاز، وفي حسابك إن كنت مسجّل الدخول. ولا تحتاج أبدًا إلى ذكر السبب.
This makes up a day I missed in Ramadan || هذا قضاء ليوم من رمضان
Add it to my days to make up || أضفه إلى أيام القضاء

The sources and the main schools broadly agree on this. || المصادر والمذاهب الرئيسية متفقة على هذا إجمالًا.
This is the majority view. Some scholars hold another. || هذا قول الجمهور، ولبعض العلماء قول آخر.
Scholars differ on this. || اختلف العلماء في هذا.
We could not confirm from our sources how widely this is agreed. || لم نتمكن من التأكد من مصادرنا من مدى الاتفاق على هذا.
Grading note: {x} || الحكم: {x}
Open here || افتح هنا
Verify at {site} || تحقّق في {site}
Not verified. || غير موثّق.
You can also write to us || يمكنك أيضًا أن تكتب إلينا
This may need a scholar || قد يحتاج هذا إلى عالم
Closest sources in our library || أقرب المصادر في مكتبتنا
Sources || المصادر
Copy with sources || نسخ مع المصادر
Saved || محفوظة
Report a problem || الإبلاغ عن مشكلة
Working out what you are asking || أحاول فهم سؤالك
Searching the Quran, hadith and articles || أبحث في القرآن والحديث والمقالات
Writing an answer from the sources || أكتب إجابة من المصادر
Checking every reference || أراجع كل إحالة
Sending your question || جارٍ إرسال سؤالك
The server may be waking up. The first question can take up to a minute. || ربما كان الخادم في وضع السكون. قد يستغرق السؤال الأول نحو دقيقة.
{n} left today. || الباقي اليوم: {n}.
The Guide cannot be reached right now, so no answer was written. These are the closest hadiths in our library. They may not answer your question directly. || تعذّر الوصول إلى المرشد الآن، فلم تُكتب إجابة. هذه أقرب الأحاديث في مكتبتنا، وقد لا تجيب عن سؤالك مباشرة.
The Guide cannot be reached right now. Please check your connection and try again in a minute. || تعذّر الوصول إلى المرشد الآن. تحقّق من اتصالك وحاول بعد دقيقة.
From A.D.S Guide, an AI assistant. Check the sources. || من مرشد A.D.S، وهو مساعد يعمل بالذكاء الاصطناعي. تحقّق من المصادر.
Saved on this device || حُفظت على هذا الجهاز
Removed from saved answers || أُزيلت من الإجابات المحفوظة
Question || السؤال
Answer from A.D.S Guide || إجابة مرشد A.D.S
Your browser did not keep the conversation || لم يحتفظ متصفحك بالمحادثة
Delete: {x} || حذف: {x}
Your conversations will be listed here. They are kept in this browser only. || ستظهر محادثاتك هنا، وتُحفظ في هذا المتصفح فقط.
Nothing here matches those words. || لا شيء هنا يطابق هذه الكلمات.
Saved answers || الإجابات المحفوظة
Saved answer || إجابة محفوظة
Conversations || المحادثات
Delete all conversations from this browser? Saved answers stay. || حذف كل المحادثات من هذا المتصفح؟ ستبقى الإجابات المحفوظة.

In {time}, {place} || بعد {time}، {place}
in {time}, {place} || بعد {time}، {place}
in {time} || بعد {time}
Page {a} || الصفحة {a}
Pages {a} to {b} || الصفحات {a} إلى {b}
Verse {a} || الآية {a}
verse {a} || الآية {a}
Verse {a} of {b} || الآية {a} من {b}
{n} of 30 days done || أتممت {n} من ٣٠ يومًا
Pick up where you left off || أكمل من حيث توقفت
Open the file to add it to your calendar || افتح الملف لإضافته إلى تقويمك

Assalamu alaikum, {name} || السلام عليكم، {name}
Assalamu alaikum || السلام عليكم
Set your location || حدّد موقعك
Continue {name}, verse {n} || تابع سورة {name}، الآية {n}
Continue at page {n} || تابع من الصفحة {n}
Finished || اكتملت
Done for today || أتممت ورد اليوم
{p} of {q} pages read || قرأت {p} من {q} صفحة
Open my plan || افتح خطتي
surahs opened and read from || السور التي قرأت منها
Make a reading plan || أنشئ خطة قراءة
Your aim: {n} minutes, {d} days a week. This week: {a}. || هدفك: {n} دقيقة، {d} أيام في الأسبوع. هذا الأسبوع: {a}.
Foundations lessons || دروس الأساسيات
Open Foundations || افتح الأساسيات
days of the introduction done || أيام المدخل المكتملة
Begin day 1 || ابدأ اليوم الأول
Day {n}: {title} || اليوم {n}: {title}
the introduction || من المدخل
Look back over it || راجع ما قرأت
Change my path || غيّر مساري
Find my path || اعرف مساري
Choose a few goals and take one small step a day. || اختر بضعة أهداف واخطُ خطوة صغيرة كل يوم.
Choose my goals || اختر أهدافي
Your weekly review is ready || مراجعتك الأسبوعية جاهزة
Open my 30 days || افتح أيامي الثلاثين
to revise today || للمراجعة اليوم
Nothing to revise today || لا شيء للمراجعة اليوم
Open memorisation || افتح الحفظ
Keep track of what you memorise, and when to revise it. || سجّل ما تحفظه ومتى تراجعه.
Add a first passage || أضف أول مقطع
Monday or Thursday || الاثنين أو الخميس
White days || الأيام البيض
Six of Shawwal || ست من شوال
Arafah || عرفة
logged this Hijri year || يومًا مسجّلًا هذه السنة الهجرية
To make up: {n} || للقضاء: {n}
Fasting today || صائم اليوم
Today is recorded || سُجّل اليوم
Record today || سجّل اليوم
Next voluntary fast: {name}, {date} || صيام التطوع القادم: {name}، {date}
Ramadan and fasting || رمضان والصيام
{level}: best {n} of 10 || {level}: أفضل نتيجة {n} من ١٠
Beginner || المبتدئ
Morning and evening duas || أدعية الصباح والمساء
Duas || الأدعية
The best way to ask || سيد الاستغفار
Intermediate || المتوسط
Advanced || المتقدم
No rounds yet. || لا محاولات بعد.
Open the quiz || افتح الاختبار
Dates can move by a day or two with the moon. || قد تتغير التواريخ يومًا أو يومين بحسب الهلال.
This morning || هذا الصباح
This evening || هذا المساء
More duas || المزيد من الأدعية
{n} in the last week || في الأسبوع الأخير: {n}
Remove: {x} || إزالة: {x}
Eight is plenty. Remove one first. || ثمانٍ تكفي. أزل واحدة أولًا.
Your copy was restored. || استُعيدت نسختك.
That file is not a copy from this page. || هذا الملف ليس نسخة من هذه الصفحة.
Delete your progress, prayers, bookmarks, settings and Guide conversations from this browser? This cannot be undone. || حذف تقدّمك وصلواتك وعلاماتك وإعداداتك ومحادثاتك مع المرشد من هذا المتصفح؟ لا يمكن التراجع عن ذلك.
Everything on this device was deleted, and you were signed out here. Your account keeps its copy. || حُذف كل شيء على هذا الجهاز وسُجّل خروجك منه. ويحتفظ حسابك بنسخته.
Everything on this device was deleted. || حُذف كل شيء على هذا الجهاز.
Signed in as {email}. Changes are saved to your account. || مسجّل الدخول باسم {email}. تُحفظ التغييرات في حسابك.
Account || الحساب
An account keeps your progress on more than one device. You do not need one. || يحفظ الحساب تقدّمك على أكثر من جهاز، ولست مضطرًا إليه.
Sign in or create an account || تسجيل الدخول أو إنشاء حساب
Could not sync. Your progress is still safe on this device. || تعذّرت المزامنة. تقدّمك ما زال محفوظًا على هذا الجهاز.

verses {a} to {b} || الآيات {a} إلى {b}
Verses {a} to {b} || الآيات {a} إلى {b}
{n} ready. || جاهز للمراجعة: {n}.
Nothing is waiting. The next revision is on {date}. || لا شيء ينتظر. المراجعة القادمة في {date}.
Add a passage you know, and it will appear here when it is time to revise it. || أضف مقطعًا تحفظه، وسيظهر هنا عندما يحين وقت مراجعته.
Practise || تدرّب
{a} of {b} new verses today. || {a} من {b} آيات جديدة اليوم.
No daily aim. Revising what you know is enough. || لا هدف يوميًا. تكفي مراجعة ما تحفظه.
{a} of {b} verses || {a} من {b} آية
Ready to revise || حان وقت المراجعة
Next revision {date} || المراجعة القادمة {date}
Remove {x} || إزالة {x}
Nothing here yet. Many people begin with the short surahs at the end of the Quran. || لا شيء هنا بعد. يبدأ كثيرون بالسور القصيرة في آخر المصحف.
This surah has {n}. Check the numbers. || عدد آيات هذه السورة: {n}. راجع الأرقام.
That is the most this list can hold. Remove a passage first. || هذا أقصى ما تتسع له القائمة. أزل مقطعًا أولًا.
That passage is already in your list. || هذا المقطع موجود في قائمتك.
Added. It will be ready to revise tomorrow. || أُضيف، وسيكون جاهزًا للمراجعة غدًا.
Quran revision || مراجعة القرآن
Revise the Quran you know || راجع ما تحفظه من القرآن
Verse {a}, hidden. Tap to show it. || الآية {a} مخفية. اضغط لإظهارها.
The verses could not be loaded. Check your connection. || تعذّر تحميل الآيات. تحقّق من اتصالك.
Hidden. Tap to show it. || مخفية. اضغط لإظهارها.
Memorised || حُفظ
Knew it well || أتقنته
Needed practice || احتاج إلى مراجعة
Remove this passage and its history? || إزالة هذا المقطع وسجلّه؟
Record again || سجّل مرة أخرى
The microphone was not allowed, so nothing was recorded. || لم يُسمح باستخدام الميكروفون، فلم يُسجَّل شيء.
Stop recording || إيقاف التسجيل

This page could not be loaded. Check your connection, or save the Quran for offline reading while you are online. || تعذّر تحميل هذه الصفحة. تحقّق من اتصالك، أو احفظ القرآن للقراءة دون اتصال عندما تكون متصلًا.
You have finished. Alhamdulillah. || ختمت القرآن. الحمد لله.
Today: {left} to go, up to page {b} || الباقي اليوم: {left}، حتى الصفحة {b}
I have read up to here || قرأت حتى هنا
This browser cannot keep pages offline. || لا يستطيع هذا المتصفح حفظ الصفحات للقراءة دون اتصال.
Saving: {p}% || جارٍ الحفظ: {p}٪
Saved. You can now read all 604 pages without a connection. || تم الحفظ. يمكنك الآن قراءة الصفحات الـ٦٠٤ كلها دون اتصال.
Some pages could not be saved. Check your connection and free space, then try again. || تعذّر حفظ بعض الصفحات. تحقّق من الاتصال والمساحة المتاحة ثم حاول مرة أخرى.

About {pages} on each reading day. That is {each} after each of the five prayers. || نحو {pages:g} في كل يوم قراءة، أي {each} بعد كل صلاة من الصلوات الخمس.
About {pages} on each reading day. || نحو {pages:g} في كل يوم قراءة.
Save the plan || حفظ الخطة
The finish date must be on or after the start date. || يجب أن يكون موعد الختم في يوم البداية أو بعده.
Choose at least one reading day before the finish date. || اختر يوم قراءة واحدًا على الأقل قبل موعد الختم.
Choose a page from 1 to 604. || اختر صفحة من ١ إلى ٦٠٤.
Your plan begins on {date} || تبدأ خطتك في {date}
May Allah accept it from you and make the Quran a light for you. || تقبّل الله منك وجعل القرآن نورًا لك.
on each reading day || في كل يوم قراءة
{done} read today, {left} to go. || قرأت اليوم {done:g}، والباقي {left}.
{pages}, or about {each} after each prayer. || {pages}، أو نحو {each:g} بعد كل صلاة.
A day off || يوم راحة
Your next portion begins on page {a}. || يبدأ وردك القادم من الصفحة {a}.
{a} of {b} || {a} من {b}
finished || مكتمل
in progress || قيد القراءة
not in this plan || ليس في هذه الخطة
to read || لم يُقرأ بعد
The date you chose has passed, and {left} are left. That is fine. You can keep your daily amount and finish a little later. || مضى الموعد الذي اخترته والباقي {left}. لا بأس، يمكنك أن تبقي على وردك اليومي وتختم بعده بقليل.
Remove this plan? The pages you marked as read in it will be forgotten. || حذف هذه الخطة؟ ستُنسى الصفحات التي سجّلت قراءتها فيها.
Read today’s Quran portion || اقرأ ورد اليوم من القرآن

{h} h {m} min || {h} س {m} د
{m} min || {m} د
Muslim World League || رابطة العالم الإسلامي
Moonsighting Committee || لجنة رؤية الهلال (Moonsighting Committee)
North America (ISNA) || أمريكا الشمالية (ISNA)
Egyptian General Authority || الهيئة المصرية العامة للمساحة
Umm al-Qura, Makkah || أم القرى، مكة المكرمة
University of Islamic Sciences, Karachi || جامعة العلوم الإسلامية، كراتشي
Diyanet, Turkey || رئاسة الشؤون الدينية، تركيا
Dubai || دبي
Kuwait || الكويت
Qatar || قطر
Singapore, Malaysia, Indonesia || سنغافورة وماليزيا وإندونيسيا
Institute of Geophysics, Tehran || معهد الجيوفيزياء، طهران
This browser cannot share a location. Search for your city instead. || لا يستطيع هذا المتصفح تحديد الموقع. ابحث عن مدينتك بدلًا من ذلك.
Finding your location… || جارٍ تحديد موقعك…
Your location || موقعك
We could not get your location. Search for your city instead. || تعذّر تحديد موقعك. ابحث عن مدينتك بدلًا من ذلك.
No city found. Try the nearest large one. || لم نجد هذه المدينة. جرّب كتابة اسم أقرب مدينة كبيرة، بالعربية أو الإنجليزية.
The city list could not be loaded. Check your connection. || تعذّر تحميل قائمة المدن. تحقّق من اتصالك.
Method: {method}. || الطريقة: {method}.
Asr: Hanafi. || العصر: الحنفي.
Your changes in minutes: {list}. || تعديلاتك بالدقائق: {list}.
Prayed || صلّيت
Log || سجّل
{n} of 5 logged today. Kept on this device, and in your account if you have one. || سجّلت {n} من ٥ اليوم. تُحفظ على هذا الجهاز، وفي حسابك إن كان لديك حساب.
Next, tomorrow || القادمة غدًا
Date || التاريخ
Choose at least one reminder. || اختر تذكيرًا واحدًا على الأقل.
A.D.S Islam reminders || تذكيرات A.D.S Islam
On, for as long as this page stays open. || التنبيه مفعّل ما دامت هذه الصفحة مفتوحة.
On, as a message on this page. Your browser has not allowed notifications. || التنبيه مفعّل كرسالة في هذه الصفحة. لم يسمح متصفحك بالإشعارات.
{prayer} is at {time} || {prayer} الساعة {time}
It is time for {prayer} || حان وقت صلاة {prayer}
From {place}, the Ka’aba is at {deg}° from true north, towards the {wind}. || من {place}، الكعبة على زاوية {deg}° من الشمال الحقيقي، نحو {wind}.
north || الشمال
north-east || الشمال الشرقي
east || الشرق
south-east || الجنوب الشرقي
south || الجنوب
south-west || الجنوب الغربي
west || الغرب
north-west || الشمال الغربي
The compass was not allowed. Use the direction in degrees instead. || لم يُسمح باستخدام البوصلة. استعن بالاتجاه بالدرجات.
The reading is not reliable right now. Move the phone in a figure of eight, away from metal. || القراءة غير دقيقة الآن. حرّك الهاتف على شكل الرقم 8 بعيدًا عن المعادن.
Accurate to about {n}°. || الدقة نحو {n}°.
Hold your phone flat and turn until the arrow points straight up. || أمسك هاتفك مستويًا واستدر حتى يشير السهم إلى الأعلى تمامًا.
This device does not provide a compass reading. Use the direction in degrees instead. || لا يوفّر هذا الجهاز بوصلة. استعن بالاتجاه بالدرجات.

Day {n} || اليوم {n}
The last ten nights. May Allah let us reach Laylat al-Qadr. || العشر الأواخر. بلّغنا الله ليلة القدر.
Tomorrow, if the moon is seen || غدًا إن ثبتت رؤية الهلال
Expected to begin around {date}. || يُتوقّع أن يبدأ نحو {date}.
Today in {place}, calculated with the method of {method}. || اليوم في {place}، بطريقة حساب {method}.
{time} until Fajr || الباقي على الفجر: {time}
{time} until iftar || الباقي على الإفطار: {time}
The sun has set. The next fast begins at Fajr, {time}. || غربت الشمس. يبدأ الصيام القادم عند الفجر، {time}.
fasted || صيم
not fasted || لم يُصَم
nothing recorded || لا شيء مسجّل
has a note || عليه ملاحظة
{place}. Method: {method}. || {place}. الطريقة: {method}.
Day || اليوم
Set your location to see the timetable. || حدّد موقعك لترى الإمساكية.
Set your location first || حدّد موقعك أولًا
Suhur, until {time} || السحور، حتى {time}
Today: pages {a} to {b}. You have read {p} of {q}. || اليوم: الصفحات {a} إلى {b}. قرأت {p} من {q}.
You have read {p} of {q} pages. || قرأت {p} من {q} صفحة.
Mark as read || سجّل كمقروء
Today’s lesson is open. The others are here whenever you want them. || درس اليوم مفتوح، والبقية هنا متى أردتها.
{a} of 6 || {a} من ٦
this Shawwal || في شوال هذا

Something went wrong on our side. Please try again. || حدث خطأ لدينا. حاول مرة أخرى.
That is a lot of questions at once. Please wait a minute and try again. || هذه أسئلة كثيرة دفعة واحدة. انتظر دقيقة ثم حاول مرة أخرى.
That is too long to send. || هذا أطول من أن يُرسل.
The Guide could not answer just now. || لم يتمكن المرشد من الإجابة الآن.
The Guide has reached its limit for today. Please try again tomorrow. The library and search are still open. || بلغ المرشد حدّه لهذا اليوم. حاول غدًا، والمكتبة والبحث متاحان.
The Guide is busy. Please try again in a moment. || المرشد مشغول. حاول بعد لحظات.
The Guide is not switched on yet. || لم يُفعَّل المرشد بعد.
The Guide is resting for now. The library and search are still open. || المرشد متوقف مؤقتًا، والمكتبة والبحث متاحان.
The code could not be sent just now. Please try again later. || تعذّر إرسال الرمز الآن. حاول لاحقًا.
The contact form is not switched on yet. || لم يُفعَّل نموذج التواصل بعد.
Private questions are not switched on yet. || لم تُفعَّل الأسئلة الخاصة بعد.
The message could not be sent just now. || تعذّر إرسال الرسالة الآن.
The request could not be read. || تعذّرت قراءة الطلب.
Too many attempts. Please wait a few minutes. || محاولات كثيرة. انتظر بضع دقائق.
Too many codes were requested. Please try again in an hour. || طُلبت رموز كثيرة. حاول بعد ساعة.
We could not accept that. Please reload the page and try again. || لم نتمكن من قبول ذلك. أعد تحميل الصفحة وحاول مرة أخرى.
You have reached today’s limit for the Guide. Please come back tomorrow. The library and search are still open. || بلغت حدّك اليومي مع المرشد. عد غدًا، والمكتبة والبحث متاحان.
You have sent several messages in a short time. Please try again in an hour. || أرسلت عدة رسائل في وقت قصير. حاول بعد ساعة.
Please wait a moment. || انتظر لحظة من فضلك.
Please wait a moment before syncing again. || انتظر لحظة قبل المزامنة مرة أخرى.
Please wait before asking for another copy. || انتظر قبل طلب نسخة أخرى.
Please confirm that you are 18 or over. || أكّد أن عمرك ١٨ سنة أو أكثر.
Please confirm that you are 18 or over before using the Guide. || أكّد أن عمرك ١٨ سنة أو أكثر قبل استخدام المرشد.
Many people are signing in. Please try again in a moment. || عدد كبير يسجّل الدخول الآن. حاول بعد لحظات.
There were too many attempts with a password. Please sign in with an emailed code. || محاولات كثيرة بكلمة المرور. سجّل الدخول برمز يصلك بالبريد.
That password is easy to guess. A few unrelated words make a good one. || كلمة المرور هذه سهلة التخمين. بضع كلمات لا رابط بينها تصنع كلمة مرور جيدة.
That is more progress than an account can hold. || هذا التقدّم أكبر مما يتسع له الحساب.
Change my password || تغيير كلمة المرور
Welcome || أهلًا بك
Payments || المدفوعات
No name yet || لا اسم بعد
You have a password. You can always sign in with an emailed code as well. || لديك كلمة مرور. ويمكنك دائمًا الدخول برمز يصلك بالبريد أيضًا.
You have no password. You sign in with an emailed code, or with a connected account. || ليست لديك كلمة مرور. تسجّل الدخول برمز يصلك بالبريد، أو بحساب مرتبط.
Connected || مرتبط
Not connected || غير مرتبط
Disconnect || إلغاء الربط
Connect || ربط
A browser || متصفح
This device || هذا الجهاز
Last used {date} || آخر استخدام {date}
Signed in {date} || سُجّل الدخول {date}
Here || هنا
Last saved {time}. || آخر حفظ {time}.
Not saved yet. || لم يُحفظ بعد.
Please type your name. || اكتب اسمك من فضلك.
Saved. || تم الحفظ.
We sent a code to the new address. It works for thirty minutes. || أرسلنا رمزًا إلى العنوان الجديد، وهو صالح لثلاثين دقيقة.
Your new address is confirmed. Other devices were signed out. || تأكّد عنوانك الجديد. وسُجّل الخروج من الأجهزة الأخرى.
Type the six digits from the email. || اكتب الأرقام الستة التي في الرسالة.
We sent a code to your email address. || أرسلنا رمزًا إلى بريدك الإلكتروني.
Your new password is saved. Other devices were signed out. || حُفظت كلمة مرورك الجديدة. وسُجّل الخروج من الأجهزة الأخرى.
That device was signed out || سُجّل الخروج من ذلك الجهاز
Disconnected || أُلغي الربط
From now on, conversations stay on this device. The ones already in your account stay there until you delete them. || من الآن تبقى المحادثات على هذا الجهاز. وتبقى المحادثات الموجودة في حسابك فيه حتى تحذفها.
Also move the {n} on this device to your account? || هل تريد أيضًا نقل ما على هذا الجهاز إلى حسابك؟ ({n})
Moved to your account || نُقلت إلى حسابك
Active || نشطة
Payment not received || لم يصل الدفع
Ended || منتهية
Paused || متوقفة مؤقتًا
Waiting for the first payment || بانتظار الدفعة الأولى
Not completed || لم تكتمل
Paid || مدفوعة
Waiting || قيد الانتظار
Refunded || مستردة
Partly refunded || مستردة جزئيًا
Cancelled || ملغاة
First payment || الدفعة الأولى
Renewal || تجديد
Change of plan || تغيير الباقة
Your paid plan has ended. Nothing you saved was deleted, and everything free keeps working. || انتهت باقتك المدفوعة. لم يُحذف شيء مما حفظته، ويستمر كل ما هو مجاني.
Everything for worship and learning is included. || تشمل كل ما يلزم للعبادة والتعلّم.
You have a seat in a family plan. The person who pays for it cannot see your progress, library or conversations. || لديك مقعد في باقة عائلية. ومن يدفع ثمنها لا يرى تقدّمك ولا مكتبتك ولا محادثاتك.
Given to you by A.D.S Islam until {date}. Nothing is charged. || منحك إياها A.D.S Islam حتى {date}. لا يُخصم شيء.
Given to you by A.D.S Islam. Nothing is charged. || منحك إياها A.D.S Islam. لا يُخصم شيء.
Your last payment did not go through. Please check your card before {date}, when the plan ends. || لم تنجح دفعتك الأخيرة. راجع بطاقتك قبل {date}، موعد انتهاء الباقة.
Your plan ends on {date}. Nothing more will be charged. || تنتهي باقتك في {date}. ولن يُخصم شيء بعد ذلك.
Renews on {date}. || تتجدد في {date}.
Ending || تنتهي قريبًا
Changes to {plan} on {date}. || تتغير إلى {plan} في {date}.
Change plan || تغيير الباقة
See the plans || عرض الباقات
Change my card || تغيير بطاقتي
Keep my plan || الإبقاء على باقتي
Cancel my plan || إلغاء باقتي
For || مقابل
Amount || المبلغ
Status || الحالة
Payment || دفعة
{n} returned || استُرد {n}
Receipt || الإيصال
Your family plan || باقتك العائلية
Your seat comes from {name}. || مقعدك من {name}.
Leave this family plan || مغادرة الباقة العائلية
Your family || عائلتك
{a} of {b} seats used. Everyone has their own private account. || استُخدم {a} من {b} مقاعد. ولكل شخص حسابه الخاص.
Joined || انضم
The invitation has expired || انتهت مدة الدعوة
Invited, waiting for an answer || أُرسلت الدعوة، بانتظار الرد
Remove || إزالة
Email address of the person to invite || البريد الإلكتروني لمن تدعوه
Invite || دعوة
Cancel your plan? You keep it until {date}, and nothing more is charged. || إلغاء باقتك؟ تبقى لك حتى {date}، ولا يُخصم شيء بعدها.
Your plan is cancelled. You keep it until {date}. || أُلغيت باقتك. وتبقى لك حتى {date}.
Your plan continues. || تستمر باقتك.
Leave this family plan? You go back to the free plan, and nothing you saved is deleted. || مغادرة الباقة العائلية؟ تعود إلى الباقة المجانية، ولا يُحذف شيء مما حفظته.
The invitation was sent. It works for fourteen days. || أُرسلت الدعوة، وهي صالحة لأربعة عشر يومًا.
Waiting for the payment to be confirmed… || بانتظار تأكيد الدفع…
Your payment is confirmed. {plan} is active. || تأكّد الدفع. باقة {plan} نشطة الآن.
The payment is not confirmed yet. If you completed it, your plan starts by itself as soon as it is. You do not need to pay again. || لم يتأكّد الدفع بعد. إن كنت أتممته فستبدأ باقتك تلقائيًا فور تأكيده، ولا حاجة إلى الدفع مرة أخرى.
{n} in your account || في حسابك: {n}
Delete every Guide conversation in your account? This cannot be undone. || حذف كل محادثاتك مع المرشد من حسابك؟ لا يمكن التراجع عن ذلك.
Your Guide conversations were deleted. || حُذفت محادثاتك مع المرشد.
Delete everything in your library, with your notes? This cannot be undone. || حذف كل ما في مكتبتك مع ملاحظاتك؟ لا يمكن التراجع عن ذلك.
Your library is empty now. || مكتبتك فارغة الآن.
That is not the address of this account. || هذا ليس عنوان هذا الحساب.
Please write a few more words. || اكتب بضع كلمات أخرى من فضلك.
Your message was sent. We answer by email. || أُرسلت رسالتك. سنجيبك بالبريد الإلكتروني.
To accept the invitation to a family plan, sign in or create an account with the address it was sent to. || لقبول الدعوة إلى الباقة العائلية، سجّل الدخول أو أنشئ حسابًا بالعنوان الذي أُرسلت إليه.
{name} ({email}) has a seat for you in A.D.S Family. || لدى {name} ({email}) مقعد لك في باقة A.D.S Family.
You now have a seat in the family plan. || أصبح لك مقعد في الباقة العائلية.
You were signed out. Please sign in again. || سُجّل خروجك. سجّل الدخول من جديد.
Connected. You can use it to sign in from now on. || تم الربط. يمكنك استخدامه لتسجيل الدخول من الآن.
Connecting did not work. Please try again. || لم ينجح الربط. حاول مرة أخرى.
Sign in on this device first, and then open the link in the email again. || سجّل الدخول من هذا الجهاز أولًا، ثم افتح الرابط الذي في الرسالة مرة أخرى.
You never need an account to pray, read or learn here. It keeps your progress, library and conversations on every device. || لا تحتاج إلى حساب لتصلي أو تقرأ أو تتعلّم هنا. الحساب يحفظ تقدّمك ومكتبتك ومحادثاتك على كل أجهزتك.
Your library is full. Take something out first. || مكتبتك ممتلئة. أخرج منها شيئًا أولًا.
Saved to your library || حُفظ في مكتبتك
Taken out of your library || أُخرج من مكتبتك
Saved in your account, encrypted. No one else can open them here. || محفوظة في حسابك ومشفّرة. لا يستطيع أحد غيرك فتحها هنا.
Kept on this device only, as you chose. || محفوظة على هذا الجهاز فقط، كما اخترت.
Kept in this browser only, up to 30. Clearing its data deletes them. || محفوظة في هذا المتصفح فقط، حتى ٣٠ محادثة. ومسح بياناته يحذفها.
Rename, archive or delete: {x} || إعادة تسمية أو أرشفة أو حذف: {x}
Rename || إعادة تسمية
Bring back || إعادة
Archive || أرشفة
Delete || حذف
Your conversations will be listed here. || ستظهر محادثاتك هنا.
Back to all conversations || العودة إلى كل المحادثات
Archived ({n}) || المؤرشفة ({n})
A new title for this conversation || عنوان جديد لهذه المحادثة
Moved back || أُعيدت
Archived || أُرشفت
Delete “{x}”? This cannot be undone. || حذف «{x}»؟ لا يمكن التراجع عن ذلك.
Deleted || تم الحذف
Delete all conversations from this browser? This cannot be undone. || حذف كل المحادثات من هذا المتصفح؟ لا يمكن التراجع عن ذلك.
This conversation is kept in this browser only. || هذه المحادثة محفوظة في هذا المتصفح فقط.
Create a free account to save it || أنشئ حسابًا مجانيًا لحفظها
Your browser is blocking storage, so it cannot keep you signed in. Allow storage for this website and try again. || يمنع متصفحك التخزين، فلا يمكن إبقاؤك مسجّل الدخول. اسمح بالتخزين لهذا الموقع وحاول مرة أخرى.
Article || مقال
{n} to revise today || للمراجعة اليوم: {n}
Your progress is saved in your account, and a copy stays in this browser. What you marked as private stays here only. || يُحفظ تقدّمك في حسابك، وتبقى نسخة منه في هذا المتصفح. أما ما جعلته خاصًا فيبقى هنا فقط.
Signed in as {email}. Your plan: {plan}. || مسجّل الدخول باسم {email}. باقتك: {plan}.
Signed in as {email}. || مسجّل الدخول باسم {email}.
In your library: {n}. || في مكتبتك: {n}.
Verse || آية
Tafsir || تفسير
Dua || دعاء
Lesson || درس
Guide answer || إجابة من المرشد
All collections || كل المجموعات
Saved {date} || حُفظ {date}
Note and collection: {x} || الملاحظة والمجموعة: {x}
Take out: {x} || إخراج: {x}
Nothing here matches. || لا شيء هنا يطابق بحثك.
Saved in your account, on every device where you sign in. || محفوظة في حسابك، على كل جهاز تسجّل الدخول منه.
Saved in your account, except answers from the Guide, which stay on this device as you chose. || محفوظة في حسابك، إلا إجابات المرشد فتبقى على هذا الجهاز كما اخترت.
Kept in this browser only. Clearing its data deletes your library. || محفوظة في هذا المتصفح فقط. ومسح بياناته يحذف مكتبتك.
Create an account to keep it || أنشئ حسابًا لتحفظها
Sign out? || تسجيل الخروج؟
Your progress stays in your account. A copy also stays on this device unless you remove it. || يبقى تقدّمك في حسابك. وتبقى نسخة على هذا الجهاز أيضًا ما لم تحذفها.
This is a shared device: remove my progress from it || هذا جهاز مشترك: احذف تقدّمي منه
Stay signed in || البقاء مسجّل الدخول
For everyone, for good. || للجميع، دائمًا.
For regular study with the Guide. || لمن يدرس مع المرشد بانتظام.
For a household, with a private account each. || للأسرة، مع حساب خاص لكل فرد.
The Quran, hadith, duas and every lesson || القرآن والحديث والأدعية وكل الدروس
Prayer times, qibla, calendar and Ramadan tools || مواقيت الصلاة والقبلة والتقويم وأدوات رمضان
Plans, memorisation, your library and an account || الخطط والحفظ ومكتبتك وحسابك
{n} questions to the Guide a day || أسئلة المرشد في اليوم: {n}
Everything in Free || كل ما في الباقة المجانية
{n} questions a day for each person || أسئلة المرشد لكل فرد في اليوم: {n}
Seats for you and {n} more adults || مقعد لك ومقاعد لبالغين آخرين، وعددها {n}
Private accounts: nobody sees anyone else’s activity || حسابات خاصة: لا يرى أحد نشاط غيره
Create a free account || أنشئ حسابًا مجانيًا
Your plan || باقتك
Manage my plan || إدارة باقتي
Change to this plan || التغيير إلى هذه الباقة
Choose {plan} || اختر {plan}
Create an account to begin || أنشئ حسابًا للبدء
a year || في السنة
a month || في الشهر
Included || مشمول
Not included || غير مشمول
Quran, hadith, duas, lessons || القرآن والحديث والأدعية والدروس
Prayer, calendar and Ramadan tools || أدوات الصلاة والتقويم ورمضان
Account, plans and library || الحساب والخطط والمكتبة
Saved Guide conversations || حفظ المحادثات مع المرشد
Questions to the Guide a day || أسئلة المرشد في اليوم
{n} each || {n} لكل فرد
People || عدد الأفراد
Up to {n} || حتى {n}
Seats with private accounts || مقاعد بحسابات خاصة
Change to {plan} for {price}? It starts now, and the difference for the rest of this period is charged today. || التغيير إلى {plan} مقابل {price}؟ يبدأ الآن، ويُخصم اليوم فرق ما بقي من هذه المدة.
Change to {plan} for {price}? It starts on {date}. Until then you keep what you have. || التغيير إلى {plan} مقابل {price}؟ يبدأ في {date}. وحتى ذلك الحين تبقى باقتك الحالية.
Your plan was changed. || تغيّرت باقتك.
Your plan changes on {date}. || تتغير باقتك في {date}.
Test mode: you see the buttons because you are an administrator. No real money is taken. || وضع الاختبار: تظهر لك الأزرار لأنك مشرف. ولا تُؤخذ أموال حقيقية.
Prices include VAT. You can cancel at any time. || الأسعار شاملة ضريبة القيمة المضافة. ويمكنك الإلغاء في أي وقت.
Paid plans are not open yet, so nothing can be bought. Everything in Free is available now. || الباقات المدفوعة غير متاحة بعد، فلا يمكن شراء شيء. وكل ما في الباقة المجانية متاح الآن.
Paid plans are not open at the moment, and nothing is charged. Everything on this website is free to use. || الباقات المدفوعة غير متاحة حاليًا، ولا يُخصم شيء. وكل ما في هذا الموقع مجاني.
Welcome, {name} || أهلًا بك يا {name}
Welcome back || أهلًا بعودتك
Also move the {n} on this device to my account || انقل أيضًا ما على هذا الجهاز إلى حسابي ({n})
The two passwords are not the same. || كلمتا المرور غير متطابقتين.
Please agree to the Terms of Service and the Privacy Policy. || نرجو الموافقة على شروط الخدمة وسياسة الخصوصية.
This address already had an account, so you were signed in to it. Its password was not changed. || لهذا العنوان حساب سابق، فسُجّل دخولك إليه. ولم تتغير كلمة مروره.
Nothing was changed. You can try again, or use your email address. || لم يتغير شيء. يمكنك المحاولة مرة أخرى، أو استخدام بريدك الإلكتروني.
That sign-in took too long or was already used. Please try again. || استغرق تسجيل الدخول وقتًا طويلًا أو استُخدم من قبل. حاول مرة أخرى.
Signing in that way did not work. Please try again, or use your email address. || لم ينجح تسجيل الدخول بهذه الطريقة. حاول مرة أخرى، أو استخدم بريدك الإلكتروني.
That account has no confirmed email address, so it cannot be used here. || ليس لذلك الحساب بريد مؤكّد، فلا يمكن استخدامه هنا.
There is already an account with this address. Sign in to it first, and then connect Google or Apple in your settings. || يوجد حساب بهذا العنوان. سجّل الدخول إليه أولًا، ثم اربط Google أو Apple من إعداداتك.
Please choose one of the two. || اختر واحدًا من الاثنين من فضلك.
That code is not right or has expired. Please ask for a new one. || الرمز غير صحيح أو انتهت مدته. اطلب رمزًا جديدًا.
That email address or password is not right. You can also sign in with a code. || البريد الإلكتروني أو كلمة المرور غير صحيحة. يمكنك أيضًا الدخول برمز.
This link has expired or was already used. Please ask for a new one. || انتهت مدة هذا الرابط أو استُخدم من قبل. اطلب رابطًا جديدًا.
That language is not available. || تلك اللغة غير متاحة.
That is already your address. || هذا عنوانك بالفعل.
Please wait a minute before asking for another code. || انتظر دقيقة قبل طلب رمز آخر.
That sign-in is already connected to another account. || هذا الدخول مرتبط بحساب آخر.
That progress could not be read. || تعذّرت قراءة هذا التقدّم.
Another device saved something in the meantime. || حفظ جهاز آخر شيئًا في هذه الأثناء.
This website is not allowed to use this service. || لا يُسمح لهذا الموقع باستخدام هذه الخدمة.
The conversation could not be read. || تعذّرت قراءة المحادثة.
This answer could not be saved in your account. || تعذّر حفظ هذه الإجابة في حسابك.
There is nothing at this address. || لا شيء في هذا العنوان.
You have no membership to change. || ليست لديك عضوية لتغييرها.
That plan is not available. || تلك الباقة غير متاحة.
You already have a membership. You can change it in your account. || لديك عضوية بالفعل. يمكنك تغييرها من حسابك.
You already have this plan. || لديك هذه الباقة بالفعل.
Your membership is set to end. Keep it first, and then change the plan. || عضويتك في طريقها إلى الانتهاء. أبقِ عليها أولًا، ثم غيّر الباقة.
That payment was not found. || لم يُعثر على تلك الدفعة.
That conversation was not found. || لم يُعثر على تلك المحادثة.
Your account holds 200 conversations, which is the most it can keep. Delete a few to save new ones. || في حسابك ٢٠٠ محادثة، وهو أقصى ما يتسع له. احذف بعضها لتحفظ غيرها.
This conversation has reached its longest length. Please start a new one. || بلغت هذه المحادثة أقصى طول لها. ابدأ محادثة جديدة.
Please type a title. || اكتب عنوانًا من فضلك.
This invitation has expired or was withdrawn. Ask for a new one. || انتهت مدة هذه الدعوة أو سُحبت. اطلب دعوة جديدة.
Seats for your family are part of A.D.S Family. || مقاعد العائلة جزء من باقة A.D.S Family.
That is your own address. || هذا عنوانك أنت.
This person already has a seat. || لهذا الشخص مقعد بالفعل.
All seats are taken. Remove one first. || كل المقاعد مشغولة. أزل واحدًا أولًا.
That is your own invitation. || هذه دعوتك أنت.
This invitation was sent to another email address. Sign in with that one, or ask for a new invitation. || أُرسلت هذه الدعوة إلى بريد آخر. سجّل الدخول به، أو اطلب دعوة جديدة.
You already have a seat in a family. Leave it first. || لديك مقعد في باقة عائلية أخرى. غادرها أولًا.
This way to sign in is not switched on. || هذه الطريقة لتسجيل الدخول غير مفعّلة.
That password is too long. The limit is 200 characters. || كلمة المرور هذه أطول من اللازم. الحد ٢٠٠ حرف.
That device was not found. || لم يُعثر على ذلك الجهاز.
Memberships cannot be bought yet. || لا يمكن شراء العضويات بعد.
The payment service could not complete that. Nothing was changed. Please try again in a moment. || لم تتمكن خدمة الدفع من إتمام ذلك، ولم يتغير شيء. حاول مرة أخرى بعد قليل.
The payment page could not be opened. || تعذّر فتح صفحة الدفع.
The receipt could not be opened. || تعذّر فتح الإيصال.
New accounts cannot be opened at the moment. You can still sign in. || لا يمكن فتح حسابات جديدة في الوقت الحالي. ما زال بإمكانك تسجيل الدخول.
The invitation could not be sent just now. Please try again later. || تعذّر إرسال الدعوة الآن. حاول مرة أخرى لاحقًا.
Please fill in the question. || اكتب سؤالك من فضلك.
Please fill in the message. || اكتب رسالتك من فضلك.
Please fill in the email address. || اكتب بريدك الإلكتروني من فضلك.
The question is too short. || السؤال قصير جدًا.
The message is too short. || الرسالة قصيرة جدًا.
The email address is too short. || البريد الإلكتروني قصير جدًا.
The question is too long. The limit is 1,000 characters. || السؤال أطول من اللازم. الحد ١٠٠٠ حرف.
The question is too long. The limit is 4,000 characters. || السؤال أطول من اللازم. الحد ٤٠٠٠ حرف.
The message is too long. The limit is 5,000 characters. || الرسالة أطول من اللازم. الحد ٥٠٠٠ حرف.
The conversation is too long. The limit is 8,000 characters. || المحادثة أطول من اللازم. الحد ٨٠٠٠ حرف.
The name is too long. The limit is 100 characters. || الاسم أطول من اللازم. الحد ١٠٠ حرف.
The email address is too long. The limit is 200 characters. || البريد الإلكتروني أطول من اللازم. الحد ٢٠٠ حرف.
Your membership could not be ended just now, so your account was not deleted. Please try again in a few minutes. || تعذّر إنهاء عضويتك الآن، ولذلك لم يُحذف حسابك. حاول بعد دقائق.
Please choose a topic. || اختر موضوعًا من فضلك.
There is no database to keep this in. || لا توجد قاعدة بيانات لحفظ هذا.
Please confirm that you have read how the trial works. || أكّد من فضلك أنك قرأت كيف تعمل التجربة.
There is no trial to end. || لا توجد تجربة لإنهائها.
This part is not switched on. || هذا الجزء غير مفعّل.
This is part of A.D.S Plus. || هذا من مزايا A.D.S Plus.
That date could not be read. || تعذّرت قراءة هذا التاريخ.
That setting could not be read. || تعذّرت قراءة هذا الإعداد.
The free trial is not offered at the moment. || التجربة المجانية غير متاحة في الوقت الحالي.
You already have a membership, so there is nothing to try. || لديك عضوية بالفعل، فلا حاجة إلى التجربة.
The free trial can be used once, and it was already used with this address. || يمكن استعمال التجربة المجانية مرة واحدة، وقد استُعملت بهذا العنوان من قبل.
The free trial is for people who have not had a paid membership yet. || التجربة المجانية لمن لم تكن لديه عضوية مدفوعة من قبل.
You are trying A.D.S Plus. || أنت الآن في تجربة A.D.S Plus.
Courses || دورات
Lessons || دروس
Articles || مقالات
Resources || موارد
Questions and answers || أسئلة وأجوبة
About the Quran || عن القرآن
For this Ramadan || لرمضان هذا العام
New lessons || دروس جديدة
Nothing has been published here yet. || لم يُنشر شيء هنا بعد.
This is not published any more. || لم يعد هذا منشورًا.
This could not be loaded. Please check your connection and try again. || تعذّر التحميل. تحقق من اتصالك وحاول مرة أخرى.
All lessons || كل الدروس
Last changed {date}. || آخر تعديل: {date}.
This is the copy kept on your device. || هذه النسخة المحفوظة على جهازك.
Report a mistake || الإبلاغ عن خطأ
Private progress report || تقرير تقدّم خاص
Every pair of similar verses || كل أزواج الآيات المتشابهة
Your free trial || تجربتك المجانية
Your trial has started. Enjoy it. || بدأت تجربتك. نرجو أن تنتفع بها.
Read by {name}, {what}, on {date}. || راجعه {name}، {what}، بتاريخ {date}.
Not yet reviewed by a qualified scholar. || لم يراجعه عالم مؤهل بعد.
Read more || اقرأ المزيد
New here || جديد هنا
A private progress report made from your own records || تقرير تقدّم خاص بك من سجلاتك أنت
Every pair of similar verses, to practise with || كل أزواج الآيات المتشابهة للتدرّب عليها
Email me {days} before it ends, and when it has ended || أرسلوا إليّ بريدًا قبل انتهائها بـ {days:g}، وعند انتهائها
Email me {days} before it ends || أرسلوا إليّ بريدًا قبل انتهائها بـ {days:g}
Email me when it has ended || أرسلوا إليّ بريدًا عند انتهائها
Begins || تبدأ
At once, when you press the button || فورًا عند الضغط على الزر
Ends || تنتهي
{days} after you start || بعد {days:g} من بدئها
Price || السعر
{price}. We do not ask for a card. || {price}. لا نطلب بطاقة دفع.
At the end || عند الانتهاء
You go back to Free by yourself. Nothing renews, nothing is charged, and nothing you saved is deleted. || تعود إلى الباقة المجانية تلقائيًا. لا تجديد ولا خصم، ولا يُحذف شيء مما حفظته.
To keep it || للاستمرار بعدها
A.D.S Plus costs {price} a month. You would have to choose it and pay for it yourself. || سعر A.D.S Plus هو {price} في الشهر. ولن تشترك فيها إلا إذا اخترتها ودفعت بنفسك.
A.D.S Plus cannot be bought yet. || لا يمكن شراء A.D.S Plus بعد.
How often || عدد المرات
Once for each person || مرة واحدة لكل شخص
Try A.D.S Plus free for {days} || جرّب A.D.S Plus مجانًا لمدة {days:g}
I have read this, and I want to start the trial now. || قرأت ما سبق، وأريد بدء التجربة الآن.
Start the free trial || ابدأ التجربة المجانية
Create a free account to try it || أنشئ حسابًا مجانيًا لتجربتها
Your free trial ends on {date}. Then you go back to Free by yourself, and nothing is charged. || تنتهي تجربتك المجانية في {date}. بعدها تعود إلى الباقة المجانية تلقائيًا، ولا يُخصم شيء.
Remind me by email before it ends || ذكّروني بالبريد قبل انتهائها
End the trial now || إنهاء التجربة الآن
End the trial now? It cannot be started again. Nothing you saved is deleted. || هل تريد إنهاء التجربة الآن؟ لا يمكن بدؤها مرة أخرى. ولن يُحذف شيء مما حفظته.
Your trial has ended. You have the free plan. || انتهت تجربتك. لديك الآن الباقة المجانية.
A verse || آية
Read the tafsir of Ibn Kathir on Quran.com || اقرأ تفسير ابن كثير على Quran.com
Open the counter || افتح العدّاد
The short meaning is ours and has not been reviewed by a scholar yet. || المعنى المختصر من إعدادنا، ولم يراجعه عالم بعد.
New cards come at {prayer}. || تأتي بطاقات جديدة عند صلاة {prayer}.
New cards come later today. || تأتي بطاقات جديدة لاحقًا اليوم.
Card {a} of {b} || البطاقة {a} من {b}
Show me less of this || أقلّ من هذا النوع
That is all for now || هذا كل شيء الآن
You turned every kind of card off || أوقفت كل أنواع البطاقات
You can turn them on again below. || يمكنك تشغيلها من جديد أدناه.
You will see these less often. || سترى هذا النوع أقل من قبل.
You will not see these any more. || لن ترى هذا النوع بعد الآن.
The cards could not be loaded. Check your connection. || تعذر تحميل البطاقات. تحقق من اتصالك.
Our suggestion: ten times. The hadith gives no number. || اقتراحنا: عشر مرات. لم يحدد الحديث عددًا.
One hundred times in a day, as the hadith says. || مئة مرة في اليوم كما في الحديث.
A dua to say once, slowly. || دعاء تقوله مرة واحدة بتمهّل.
Prayed some of them || صلّيت بعض الصلوات
Not sure about the prayers || لست متأكدًا من الصلوات
Read Quran || قرأت القرآن
No Quran that day || لم أقرأ القرآن ذلك اليوم
Your Quran plan has {pages} for this day. || في خطتك للقرآن {pages} لهذا اليوم.
Change: {what} || تعديل: {what}
Delete: {what} || حذف: {what}
Fajr is at {time}. || الفجر عند {time}.
Kept on this device. || حُفظ على هذا الجهاز.
Nothing to keep. That is fine. || لا شيء لحفظه، ولا بأس بذلك.
That is fine. Sleep well. || لا بأس. نومًا هانئًا.
Delete all your evening answers? This cannot be undone. || هل تريد حذف كل إجاباتك المسائية؟ لا يمكن التراجع عن ذلك.
Deleted. || حُذف.
Focus for {prayer} || التفرغ لصلاة {prayer}
{time} left of its time. || بقي من وقتها {time}.
Time for {prayer} || حان وقت {prayer}
Kept. || حُفظ.
Add one to my missed prayers || إضافة صلاة إلى صلواتي الفائتة
Kept, for you only. You can change it below. || حُفظ لك وحدك. يمكنك تعديله أدناه.
Thank you. Nothing was kept, because no place is set. || شكرًا لك. لم يُحفظ شيء لأنك لم تحدد مكانك.
That was not clear to this page. Please choose one of the four buttons. || لم تفهم الصفحة ذلك. من فضلك اختر أحد الأزرار الأربعة.
Added. You find it under Missed prayers. || أُضيفت. تجدها في صفحة الصلوات الفائتة.
{time} left for {prayer} || بقي {time} على خروج وقت {prayer}
Surah {name} || سورة {name}
Add a surah to your list first. || أضف سورة إلى قائمتك أولًا.
Pause || إيقاف مؤقت
There is no connection. Your place is kept. || لا يوجد اتصال. موضعك محفوظ.
The recitation could not be loaded. Your place is kept, so you can try again. || تعذر تحميل التلاوة. موضعك محفوظ، ويمكنك المحاولة مرة أخرى.
The list is finished. || انتهت القائمة.
Stopped at the time you chose. Your place is kept. || توقفت في الوقت الذي اخترته. موضعك محفوظ.
Move up: {what} || نقل لأعلى: {what}
Take out: {what} || إخراج: {what}
Added || أُضيفت
The list of surahs could not be loaded. Check your connection. || تعذر تحميل قائمة السور. تحقق من اتصالك.
{a} to {b} || من {a} إلى {b}
{n} left || بقي {n}
Take one back: {prayer} || إنقاص واحدة: {prayer}
I made up one: {prayer} || قضيت واحدة: {prayer}
By your own estimate, nothing is left. May Allah accept it. || بحسب تقديرك لم يبقَ شيء. تقبّل الله منك.
Go on with the plan || متابعة الخطة
Pause the plan || إيقاف الخطة مؤقتًا
The plan is paused. Nothing is lost, and you can go on whenever you like. || الخطة متوقفة مؤقتًا. لم يضع شيء، ويمكنك المتابعة متى شئت.
At this pace it would take longer than can be worked out. A shorter estimate or a quicker pace may help. || بهذا القدر ستطول المدة أكثر مما يمكن حسابه. قد يفيد تقدير أقل أو قدر أكبر.
At this pace, and by your own estimate, you would finish on {date}. || بهذا القدر وبحسب تقديرك تنتهي في {date}.
At this pace, and by your own estimate, you would finish between {a} and {b}. || بهذا القدر وبحسب تقديرك تنتهي بين {a} و{b}.
Altogether || المجموع
Nothing yet. || لا شيء بعد.
How many a day || كم صلاة في اليوم
For {prayer}, the lowest number is higher than the highest. || في صلاة {prayer}، العدد الأقل أكبر من العدد الأكثر.
Write a number for at least one prayer. || اكتب عددًا لصلاة واحدة على الأقل.
Choose at least one day of the week. || اختر يومًا واحدًا على الأقل من الأسبوع.
Saved. You can change it at any time. || حُفظت. يمكنك تعديلها متى شئت.
Enter a length of time first. || أدخل المدة أولًا.
Filled in. Change any number you like, then save. || تمت التعبئة. عدّل أي عدد تشاء ثم احفظ.
{prayer}: {n} today || {prayer}: {n} اليوم
Start counting again from your estimate? The days below are deleted. || هل تريد بدء العدّ من جديد من تقديرك؟ ستُحذف الأيام أدناه.
Delete your estimate, plan and everything you counted here? This cannot be undone. || هل تريد حذف تقديرك وخطتك وكل ما عددته هنا؟ لا يمكن التراجع عن ذلك.
You know {n} of 99 || تعرف {n} من ٩٩
The middle of the night has passed. Many scholars still allow Isha until Fajr for someone who had a reason to wait. || مضى نصف الليل. ويجيز كثير من العلماء أداء العشاء إلى الفجر لمن كان له عذر في التأخير.
Counted to the middle of the night, at {time}. Many scholars allow until Fajr when there is a reason. || محسوب إلى نصف الليل، عند {time}. ويجيز كثير من العلماء إلى الفجر عند العذر.
Better before the sun turns yellow, which is some time before sunset. || والأفضل قبل اصفرار الشمس، وهو قبل الغروب بوقت.
Your device is on another time than {place}. If you have travelled, choose where you are now. || توقيت جهازك يختلف عن توقيت {place}. إن كنت قد سافرت فاختر مكانك الحالي.
As a table || عرض كجدول
Week of {date} || أسبوع {date}
Reading || القراءة
Pages read each week || الصفحات المقروءة كل أسبوع
Week || الأسبوع
Pages || الصفحات
Pages you log in a Quran plan appear here. || تظهر هنا الصفحات التي تسجلها في خطة القرآن.
Make a plan || أنشئ خطة
Pages logged altogether || مجموع الصفحات المسجلة
Times finished || عدد الختمات
Your pace over the last four weeks || معدلك في الأسابيع الأربعة الأخيرة
{n} pages a day || {n} صفحة في اليوم
At that pace the plan ends || بهذا المعدل تنتهي الخطة في
The day you read most || أكثر يوم تقرأ فيه
Memorising || الحفظ
Verses to revise in the next two weeks || آيات للمراجعة في الأسبوعين القادمين
Verses || الآيات
Passages you memorise appear here. || تظهر هنا المقاطع التي تحفظها.
Add a passage || أضف مقطعًا
Passages you know || المقاطع التي تحفظها
Verses in them || عدد آياتها
Revisions in the last four weeks || المراجعات في الأسابيع الأربعة الأخيرة
Went well || كانت جيدة
Worth another look || تستحق مراجعة أخرى
repeated {n} || أُعيدت {n}
Prayers you logged || الصلوات التي سجلتها
Prayers logged each week || الصلوات المسجلة كل أسبوع
Prayers || الصلوات
This counts only what you marked. An empty week can simply mean that you did not use the tracker. || يُحسب هنا ما سجلته فقط. وقد يعني الأسبوع الفارغ أنك لم تستخدم السجل.
Prayers you mark appear here, if you sync them. || تظهر هنا الصلوات التي تسجلها إن كانت مزامنتها مفعّلة.
Learning || التعلم
Ramadan lessons || دروس رمضان
Lessons you finish appear here. || تظهر هنا الدروس التي تنهيها.
Worked out from what you sync, when you opened this page. It is not kept, and nobody else can see it. If you stop A.D.S Plus, your records stay. || حُسب هذا مما تزامنه عند فتح الصفحة. لا يُحفظ، ولا يراه غيرك. وإذا أوقفت A.D.S Plus بقيت سجلاتك.
Switched off at the moment || متوقف حاليًا
The report is not available just now. Your records are not affected. || التقرير غير متاح الآن. ولم تتأثر سجلاتك.
Part of A.D.S Plus || جزء من A.D.S Plus
The report is made from the record in your account, so it needs one. Everything on your journey page stays free. || يُعدّ التقرير من السجل المحفوظ في حسابك، ولذلك يحتاج إلى حساب. ويبقى كل ما في صفحة رحلتي مجانيًا.
Your own record, tracker and plans stay free, with or without it. || يبقى سجلك وخططك وتتبعك مجانيًا، سواء اشتركت أم لا.
Please sign in again || سجّل الدخول من جديد
This device was signed out. || تم تسجيل الخروج من هذا الجهاز.
The report could not be made || تعذر إعداد التقرير
Kept for later || محفوظة للمراجعة
Keep this pair || احتفظ بهاتين الآيتين
Question {a} of {b} || السؤال {a} من {b}
How does {verse} go on? || كيف تكمل {verse}؟
Choose the ending || اختر التتمة
That is right || إجابة صحيحة
That ending belongs to {verse} || هذه التتمة في {verse}
The words that differ are marked. || الكلمات المختلفة مظللة.
Next question || السؤال التالي
Finish || إنهاء
That is all for today || هذا كل شيء لليوم
{a} of {b} the first time. What you missed comes back another day. || {a} من {b} من المرة الأولى. وما فاتك يعود في يوم آخر.
Five more || خمسة أسئلة أخرى
You have {n} of the {all} pairs we found. || لديك {n} من أصل {all} من المتشابهات التي وجدناها.
Text: {source}. List number {v}. || النص: {source}. رقم القائمة {v}.
A Quran teacher has not reviewed the list yet. || لم يراجع معلم قرآن هذه القائمة بعد.
All {all} pairs are part of A.D.S Plus. || القائمة الكاملة ({all}) جزء من A.D.S Plus.
of {n} || من {n}
Delete the totals || حذف المجاميع
Nothing counted yet. || لم يُعدّ شيء بعد.
Finished: {n} || اكتمل العدد: {n}
Tasbih, 99 Names, evening check and other daily tools || التسبيح والأسماء الحسنى ووقفة المساء وسائر أدوات اليوم
Open the app to keep your prayer alerts || افتح التطبيق لتستمر تنبيهات الصلاة
Your phone holds alerts for a limited number of days. Opening the app sets the next ones. || يحتفظ هاتفك بالتنبيهات لعدد محدود من الأيام. فتح التطبيق يضبط ما بعدها.
Reminders || التذكيرات
Alerts for this prayer || تنبيهات هذه الصلاة
Your phone does not allow this app to send notifications. Open the phone’s settings, choose A.D.S Islam, and allow notifications. || لا يسمح هاتفك لهذا التطبيق بإرسال الإشعارات. افتح إعدادات الهاتف، واختر A.D.S Islam، ثم اسمح بالإشعارات.
Set your location first. Then the alerts can be set. || حدد موقعك أولًا، ثم يمكن ضبط التنبيهات.
{n} alerts are set, up to {date}. Open the app before then and it sets the next ones. || ضُبط {n} تنبيهًا حتى {date}. افتح التطبيق قبل ذلك ليضبط ما بعدها.
Your alerts are set. || ضُبطت تنبيهاتك.
The alerts could not be set. Please try again. || تعذر ضبط التنبيهات. حاول مرة أخرى.
This is a test || هذه تجربة
A test alert comes in a few seconds. You can close the app to see it. || يصلك تنبيه تجريبي بعد ثوانٍ. يمكنك إغلاق التطبيق لتراه.
Update the app || حدّث التطبيق
This version of the app is too old for your account and the Guide. Everything on your phone keeps working. Please update when you can. || هذا الإصدار من التطبيق قديم، فلا يعمل معه حسابك ولا المرشد. وكل ما على هاتفك يبقى يعمل. حدّثه متى استطعت.
A new version of the app is ready. || يتوفر إصدار جديد من التطبيق.
The file could not be saved. || تعذر حفظ الملف.
A.D.S Plus cannot be bought in the app. Your own record, tracker and plans stay free. || لا يمكن شراء A.D.S Plus من داخل التطبيق. سجلك ومتابعتك وخططك تبقى مجانية.
All {all} pairs are part of A.D.S Plus, which cannot be bought in the app. || الأزواج كلها، وعددها {all}، ضمن A.D.S Plus، ولا يمكن شراؤها من داخل التطبيق.
`;
export const words = Object.fromEntries(TEXT.split('\n').filter((l) => l.includes(' || ')).map((l) => l.split(' || ')));

const u = (one, two, few, many) => ({ zero: `{n} ${many}`, one, two, few: `{n} ${few}`, many: `{n} ${many}`, other: `{n} ${many}` });
export const units = {
  part: u('جزء واحد', 'جزءان', 'أجزاء', 'جزءًا'), page: u('صفحة واحدة', 'صفحتان', 'صفحات', 'صفحة'), day: u('يوم واحد', 'يومان', 'أيام', 'يومًا'), verse: u('آية واحدة', 'آيتان', 'آيات', 'آية'), surah: u('سورة واحدة', 'سورتان', 'سور', 'سورة'), juz: u('جزء واحد', 'جزآن', 'أجزاء', 'جزءًا'), bookmark: u('علامة واحدة', 'علامتان', 'علامات', 'علامة'), fast: u('يوم صيام واحد', 'يوما صيام', 'أيام صيام', 'يوم صيام'), prayer: u('صلاة واحدة', 'صلاتان', 'صلوات', 'صلاة'), minute: u('دقيقة واحدة', 'دقيقتان', 'دقائق', 'دقيقة'), lesson: u('درس واحد', 'درسان', 'دروس', 'درسًا'), passage: u('مقطع واحد', 'مقطعان', 'مقاطع', 'مقطعًا'), device: u('جهاز واحد', 'جهازان', 'أجهزة', 'جهازًا'), task: u('مهمة واحدة', 'مهمتان', 'مهام', 'مهمة'), conversation: u('محادثة واحدة', 'محادثتان', 'محادثات', 'محادثة'), item: u('عنصر واحد', 'عنصران', 'عناصر', 'عنصرًا'), question: u('سؤال واحد', 'سؤالان', 'أسئلة', 'سؤالًا'),
};
