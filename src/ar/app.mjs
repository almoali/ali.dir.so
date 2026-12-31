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
`;
export const words = Object.fromEntries(TEXT.split('\n').filter((l) => l.includes(' || ')).map((l) => l.split(' || ')));

const u = (one, two, few, many) => ({ zero: `{n} ${many}`, one, two, few: `{n} ${few}`, many: `{n} ${many}`, other: `{n} ${many}` });
export const units = {
  page: u('صفحة واحدة', 'صفحتان', 'صفحات', 'صفحة'), day: u('يوم واحد', 'يومان', 'أيام', 'يومًا'), verse: u('آية واحدة', 'آيتان', 'آيات', 'آية'), surah: u('سورة واحدة', 'سورتان', 'سور', 'سورة'), juz: u('جزء واحد', 'جزآن', 'أجزاء', 'جزءًا'), bookmark: u('علامة واحدة', 'علامتان', 'علامات', 'علامة'), fast: u('يوم صيام واحد', 'يوما صيام', 'أيام صيام', 'يوم صيام'), prayer: u('صلاة واحدة', 'صلاتان', 'صلوات', 'صلاة'), minute: u('دقيقة واحدة', 'دقيقتان', 'دقائق', 'دقيقة'), lesson: u('درس واحد', 'درسان', 'دروس', 'درسًا'), passage: u('مقطع واحد', 'مقطعان', 'مقاطع', 'مقطعًا'), device: u('جهاز واحد', 'جهازان', 'أجهزة', 'جهازًا'), task: u('مهمة واحدة', 'مهمتان', 'مهام', 'مهمة'), question: u('سؤال واحد', 'سؤالان', 'أسئلة', 'سؤالًا'),
};
