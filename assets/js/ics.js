// Calendar files. Alerts come from the phone's own calendar, so they work when this website is closed.
import { toast } from './ui.js';
import { t } from './i18n.js';
import { app, shareFile } from './native.js';
const z = (d) => `${d.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;
const text = (s) => String(s).replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
// A line may hold 75 bytes; longer ones continue on the next line after a space.
const fold = (line) => { const enc = new TextEncoder(); let out = ''; let n = 0; for (const c of line) { const b = enc.encode(c).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += c; n += b; } return out; };

/** events: { id, at: Date, title, minutes?, before?: minutes, note?, alert?: false }  or  { id, daily: 'HH:MM', title, days?: ['MO'] } */
export function calendarFile(name, events, now = new Date()) {
  const stamp = z(now); const pad = (n) => String(n).padStart(2, '0');
  const lines = events.flatMap((e) => {
    const [h, m] = e.daily ? e.daily.split(':').map(Number) : [];
    const day = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
    return ['BEGIN:VEVENT', `UID:${e.id}@ali.dir.so`, `DTSTAMP:${stamp}`,
      // Daily reminders have no time zone, so they follow the clock wherever the person travels.
      ...(e.daily ? [`DTSTART:${day}T${pad(h)}${pad(m)}00`, 'DURATION:PT15M', `RRULE:FREQ=${e.days ? `WEEKLY;BYDAY=${e.days.join(',')}` : 'DAILY'}`] : [`DTSTART:${z(e.at)}`, `DTEND:${z(new Date(+e.at + (e.minutes ?? 15) * 6e4))}`]),
      `SUMMARY:${text(e.title)}`, ...(e.note ? [`DESCRIPTION:${text(e.note)}`] : []), 'TRANSP:TRANSPARENT',
      ...(e.alert === false ? [] : ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text(e.title)}`, `TRIGGER:${e.before ? `-PT${e.before}M` : 'PT0M'}`, 'END:VALARM']), 'END:VEVENT'];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//A.D.S Islam//Reminders//EN', `X-WR-CALNAME:${text(name)}`, ...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
export function download(content, file, type) {
  if (app) { shareFile(content, file).catch(() => toast(t('The file could not be saved.'))); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type })); a.download = file; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function saveCalendar(name, file, events) { download(calendarFile(name, events), file, 'text/calendar'); if (!app) toast(t('Open the file to add it to your calendar')); }
