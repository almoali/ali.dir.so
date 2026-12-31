// The emails about an account, in English and Arabic. Each is a list of short paragraphs, and at most
// one code and one link. Nothing in them says what someone reads, asks or records here.
const SITE = 'https://ali.dir.so';
const TEXT = {
  en: {
    code: (v) => ({ subject: `${v.code} is your A.D.S Islam code`, lines: ['Your code is:', { code: v.code }, 'It works for ten minutes. Never share it: we will not ask you for it.', v.exists ? 'There is already an account with this address, so the code signs you in to it.' : null, 'If you did not ask for it, you can ignore this email.'] }),
    reset: (v) => ({ subject: 'Choose a new A.D.S Islam password', lines: ['You asked for a new password. Open this link to choose one:', { link: v.link, label: 'Choose a new password' }, 'Or type this code where you asked for it:', { code: v.code }, 'The link works for 30 minutes and the code for ten. If you did not ask for this, ignore this email. Your password stays as it is.'] }),
    noAccount: (v) => ({ subject: 'About your A.D.S Islam request', lines: ['Someone, perhaps you, asked for a new password for this address. There is no A.D.S Islam account with it.', 'You may have used another address. You can also open an account:', { link: v.link, label: 'Create an account' }, 'If it was not you, there is nothing to do.'] }),
    changed: () => ({ subject: 'Your A.D.S Islam password was changed', lines: ['The password of your account was just changed, and other devices were signed out.', 'If this was not you, choose “Forgot your password?” on the sign-in page to take your account back.'] }),
    move: (v) => ({ subject: 'Confirm your new A.D.S Islam address', lines: ['You asked to use this address for your account. Open this link on the device where you are signed in:', { link: v.link, label: 'Use this address' }, 'Or type this code there:', { code: v.code }, 'Both work for 30 minutes. If you did not ask for this, ignore this email.'] }),
    moveTaken: () => ({ subject: 'About your A.D.S Islam request', lines: ['Someone, perhaps you, tried to use this address for another A.D.S Islam account. It already belongs to an account, so nothing was changed.', 'If it was you, sign in with this address instead.'] }),
    moved: (v) => ({ subject: 'Your A.D.S Islam address was changed', lines: [`Your account now uses this address: ${v.masked}`, 'Other devices were signed out. If this was not you, reply to this email straight away.'] }),
    linked: (v) => ({ subject: `${v.provider} was connected to your A.D.S Islam account`, lines: [`You can now sign in with ${v.provider}.`, 'If this was not you, open Account and settings, disconnect it, and sign out other devices.'] }),
    invite: (v) => ({ subject: 'An invitation to A.D.S Family', lines: [`${v.from} invited you to join their A.D.S Family membership.`, 'You keep an account of your own. They can see your name and email address, and nothing you read, ask, save or record.', { link: v.link, label: 'See the invitation' }, 'The link works for 14 days. If you do not know this person, ignore this email.'] }),
  },
  ar: {
    code: (v) => ({ subject: `${v.code} هو رمزك في A.D.S Islam`, lines: ['رمزك هو:', { code: v.code }, 'يعمل عشر دقائق. لا تشاركه مع أحد، فلن نطلبه منك أبدًا.', v.exists ? 'يوجد حساب بهذا العنوان من قبل، ولذلك يُدخلك الرمز إليه.' : null, 'إن لم تطلب هذا الرمز فتجاهل هذه الرسالة.'] }),
    reset: (v) => ({ subject: 'اختر كلمة مرور جديدة في A.D.S Islam', lines: ['طلبت كلمة مرور جديدة. افتح هذا الرابط لاختيارها:', { link: v.link, label: 'اختيار كلمة مرور جديدة' }, 'أو اكتب هذا الرمز حيث طلبته:', { code: v.code }, 'يعمل الرابط ٣٠ دقيقة والرمز عشر دقائق. إن لم تطلب ذلك فتجاهل هذه الرسالة، وتبقى كلمة مرورك كما هي.'] }),
    noAccount: (v) => ({ subject: 'بخصوص طلبك في A.D.S Islam', lines: ['طلب شخص، وقد يكون أنت، كلمة مرور جديدة لهذا العنوان. لا يوجد حساب به في A.D.S Islam.', 'ربما استعملت عنوانًا آخر. ويمكنك أيضًا فتح حساب:', { link: v.link, label: 'إنشاء حساب' }, 'إن لم يكن الطلب منك فلا يلزمك شيء.'] }),
    changed: () => ({ subject: 'تغيّرت كلمة مرورك في A.D.S Islam', lines: ['تغيّرت كلمة مرور حسابك الآن، وسُجّل الخروج من الأجهزة الأخرى.', 'إن لم تكن أنت من غيّرها، فاختر «نسيت كلمة المرور؟» في صفحة تسجيل الدخول لتستعيد حسابك.'] }),
    move: (v) => ({ subject: 'أكّد عنوانك الجديد في A.D.S Islam', lines: ['طلبت استعمال هذا العنوان لحسابك. افتح هذا الرابط على الجهاز الذي سجّلت الدخول فيه:', { link: v.link, label: 'استعمال هذا العنوان' }, 'أو اكتب هذا الرمز هناك:', { code: v.code }, 'يعمل كلاهما ٣٠ دقيقة. إن لم تطلب ذلك فتجاهل هذه الرسالة.'] }),
    moveTaken: () => ({ subject: 'بخصوص طلبك في A.D.S Islam', lines: ['حاول شخص، وقد يكون أنت، استعمال هذا العنوان لحساب آخر في A.D.S Islam. العنوان مرتبط بحساب من قبل، ولذلك لم يتغيّر شيء.', 'إن كنت أنت، فسجّل الدخول بهذا العنوان.'] }),
    moved: (v) => ({ subject: 'تغيّر عنوان بريدك في A.D.S Islam', lines: [`يستعمل حسابك الآن هذا العنوان: ${v.masked}`, 'سُجّل الخروج من الأجهزة الأخرى. إن لم تكن أنت من غيّره، فردّ على هذه الرسالة فورًا.'] }),
    linked: (v) => ({ subject: `رُبط ${v.provider} بحسابك في A.D.S Islam`, lines: [`يمكنك الآن تسجيل الدخول باستخدام ${v.provider}.`, 'إن لم تكن أنت من فعل ذلك، فافتح «الحساب والإعدادات» وافصله، ثم سجّل الخروج من الأجهزة الأخرى.'] }),
    invite: (v) => ({ subject: 'دعوة إلى عضوية A.D.S Family', lines: [`دعاك ${v.from} إلى الانضمام إلى عضوية A.D.S Family.`, 'يبقى لك حسابك الخاص. ويرى صاحب الدعوة اسمك وعنوان بريدك فقط، ولا يرى شيئًا مما تقرؤه أو تسأل عنه أو تحفظه أو تسجّله.', { link: v.link, label: 'عرض الدعوة' }, 'يعمل الرابط ١٤ يومًا. إن كنت لا تعرف هذا الشخص فتجاهل هذه الرسالة.'] }),
  },
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function letter(kind, lang, values = {}) {
  const l = lang === 'ar' ? 'ar' : 'en'; const { subject, lines } = TEXT[l][kind](values); const list = lines.filter(Boolean);
  const text = `${list.map((x) => (typeof x === 'string' ? x : x.code ? `    ${x.code}` : x.link)).join('\n\n')}\n\nA.D.S Islam\n${SITE}`;
  const part = (x) => (typeof x === 'string' ? `<p style="margin:0 0 16px">${esc(x)}</p>` : x.code ? `<p dir="ltr" style="margin:0 0 16px;font-size:30px;letter-spacing:6px;font-weight:bold;color:#022c22;text-align:${l === 'ar' ? 'right' : 'left'}">${esc(x.code)}</p>` : `<p style="margin:0 0 16px"><a href="${esc(x.link)}" style="display:inline-block;padding:12px 20px;border-radius:24px;background:#064e3b;color:#ffffff;text-decoration:none;font-weight:bold">${esc(x.label)}</a></p>`);
  const html = `<!DOCTYPE html><html lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${esc(subject)}</title></head><body style="margin:0;padding:24px;background:#fafaf7;font:16px/1.7 Arial,Tahoma,sans-serif;color:#1c1917"><div style="max-width:520px;margin:0 auto;padding:28px;background:#ffffff;border:1px solid #e7e5e4;border-radius:14px">${list.map(part).join('')}<p style="margin:24px 0 0;color:#57534e;font-size:14px">A.D.S Islam<br><a href="${SITE}" style="color:#064e3b">ali.dir.so</a></p></div></body></html>`;
  return { subject, text, html };
}
