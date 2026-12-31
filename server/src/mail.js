// Sends mail through Resend (https://resend.com/docs/api-reference/emails/send-email).
const oneLine = (s) => String(s).replace(/[\r\n\t]+/g, ' ').trim();

export function createMailer({ key, from, to }, fetcher = fetch) {
  if (!key || !from) return null;
  return {
    async send({ to: recipient = to, subject, text, html, replyTo }) {
      const res = await fetcher('https://api.resend.com/emails', {
        method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body: JSON.stringify({ from, to: [recipient], subject: oneLine(subject).slice(0, 150), text, ...(html ? { html } : {}), ...(replyTo ? { reply_to: oneLine(replyTo) } : {}) }),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw Object.assign(new Error('mail was not accepted'), { status: res.status });
      return true;
    },
  };
}
