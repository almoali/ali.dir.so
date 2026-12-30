// Copied from server/src/lib/concepts.js by scripts/build.mjs. Edit the original.
// Spelling variants and equivalents, so "wudhu", "ablution" and "وضوء" all find the same sources.
import { foldLatin, normalizeArabic } from './text.js';

const GROUPS = [
  'wudu wudhu wuzu wudoo ablution وضوء توضأ أتوضأ يتوضأ', 'ghusl gusl ritual bath غسل جنابة', 'tayammum dry ablution تيمم',
  'salah salat solah namaz prayer pray صلاة يصلي', 'fajr dawn prayer الفجر الصبح', 'dhuhr zuhr duhr noon prayer الظهر', 'asr afternoon prayer العصر',
  'maghrib sunset prayer المغرب', 'isha night prayer العشاء', 'witr الوتر', 'tahajjud qiyam night prayer قيام الليل', 'jumuah jummah jumah friday الجمعة',
  'adhan azan call to prayer الأذان', 'iqamah الإقامة', 'sajdah sujud prostration prostrate السجود', 'ruku bowing الركوع', 'fatiha fatihah opening الفاتحة',
  'qibla qiblah direction القبلة', 'zakat zakah almsgiving alms الزكاة', 'sadaqah sadaqa charity الصدقة', 'sawm siyam roza fast fasting الصيام الصوم',
  'ramadan ramzan رمضان', 'iftar breaking fast الإفطار', 'suhoor suhur sahur pre-dawn meal السحور', 'itikaf seclusion mosque الاعتكاف', 'laylat al-qadr night of decree power ليلة القدر',
  'hajj haj pilgrimage الحج', 'umrah العمرة', 'tawaf circumambulation الطواف', 'kaaba kabah kaba sacred house الكعبة البيت', 'ihram الإحرام',
  'shahada shahadah testimony of faith الشهادة', 'tawhid tawheed oneness monotheism التوحيد', 'shirk polytheism associating partners الشرك',
  'iman faith belief الإيمان', 'ihsan excellence الإحسان', 'taqwa piety fear of allah التقوى', 'tawakkul reliance trust in allah التوكل',
  'qadr qadar decree predestination destiny القدر', 'akhirah hereafter afterlife الآخرة', 'qiyamah judgement judgment resurrection القيامة',
  'jannah paradise heaven الجنة', 'jahannam hell hellfire fire النار جهنم', 'malaikah angels angel الملائكة', 'jinn الجن', 'shaytan satan devil iblis الشيطان إبليس',
  'tawbah tawba repentance repent التوبة', 'istighfar seeking forgiveness الاستغفار', 'dhikr zikr remembrance الذكر', 'dua duaa supplication supplicate الدعاء',
  'sabr patience patient الصبر', 'shukr gratitude thankful الشكر', 'niyyah niyah intention النية', 'riba usury interest الربا', 'halal lawful permissible حلال', 'haram unlawful forbidden prohibited حرام',
  'fard fardh wajib obligatory obligation الفرض الواجب', 'sunnah sunna recommended mustahabb السنة المستحب', 'makruh disliked مكروه', 'bidah bida innovation البدعة',
  'nikah marriage marry wedding النكاح الزواج', 'talaq divorce الطلاق', 'mahr dowry المهر', 'mirath inheritance heirs الميراث الفرائض', 'parents mother father kindness بر الوالدين', 'neighbour neighbor الجار',
  'hijab veil khimar modesty الحجاب الخمار', 'gheebah ghibah backbiting الغيبة', 'namimah talebearing gossip النميمة', 'hasad envy الحسد', 'riya showing off الرياء', 'kibr arrogance pride الكبر',
  'khamr alcohol wine intoxicant الخمر', 'khinzir pork swine الخنزير', 'zina adultery fornication الزنا', 'music singing instruments الغناء المعازف',
  'isa jesus عيسى', 'musa moses موسى', 'ibrahim abraham إبراهيم', 'nuh noah نوح', 'yusuf joseph يوسف', 'maryam mary مريم', 'dawud david داود', 'sulayman solomon سليمان', 'yunus jonah يونس', 'adam آدم', 'ismail ishmael إسماعيل',
  'muhammad messenger محمد', 'hijrah hijra migration الهجرة', 'jihad striving الجهاد', 'janazah funeral burial الجنازة', 'eid festival العيد', 'udhiyah qurbani sacrifice الأضحية', 'aqiqah عقيقة',
  'hayd menstruation menses period الحيض', 'miswak siwak tooth stick السواك', 'khushu humility concentration الخشوع', 'mosque masjid المسجد', 'tafsir exegesis التفسير', 'seerah sirah biography السيرة',
  'knowledge ilm العلم', 'anger angry الغضب', 'truthfulness honesty الصدق', 'anxiety worry sadness grief distress الهم الحزن الكرب', 'orphan orphans اليتيم', 'debt loan الدين القرض',
];
const table = new Map();
for (const g of GROUPS) {
  const words = g.split(' ');
  for (const w of words) {
    const k = /[a-z]/i.test(w) ? foldLatin(w) : normalizeArabic(w).replace(/^ال/, '');
    // First group wins, so a general word such as "prayer" does not pull in every named prayer.
    if (k.length > 2 && !table.has(k)) table.set(k, [words]);
  }
}
// Words too general to trigger a whole group on their own.
for (const w of ['call', 'to', 'of', 'the', 'in', 'on', 'meal', 'house', 'off', 'associating', 'partners', 'seeking', 'trust', 'opening', 'direction', 'night', 'noon', 'dawn', 'dry', 'bath', 'ritual', 'fear', 'power', 'stick', 'tooth', 'period', 'sacred', 'breaking', 'pre-dawn', 'father', 'mother', 'fire', 'showing']) table.delete(w);

export function expandConcepts(query) {
  const keys = [
    ...(foldLatin(query).match(/[a-z]{3,}/g) ?? []),
    ...normalizeArabic(query).split(' ').map((w) => w.replace(/^(وال|بال|ال|لل)/, '')),
  ];
  const out = new Set();
  for (const k of keys) for (const words of table.get(k) ?? table.get(k.replace(/s$/, '')) ?? []) words.forEach((w) => out.add(w));
  return [...out];
}
