// Encrypts what is personal before it is written to the database: Guide conversations, progress and
// help requests. Someone who reads the database, or a stolen backup, sees none of it.
// AES-256-GCM. The key comes from the server's settings and is never stored beside the data.
import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from 'node:crypto';

/** `secrets`: the newest first. Older ones can still open what they sealed. */
export function createSeal(secrets) {
  const keys = secrets.map((s) => { const key = Buffer.from(hkdfSync('sha256', s, 'ads-islam', 'stored text', 32)); return { key, id: createHash('sha256').update(key).digest('base64url').slice(0, 6) }; });
  return {
    /** `about` ties the text to its owner, so a row copied to someone else cannot be opened there. */
    seal(value, about) {
      const iv = randomBytes(12); const c = createCipheriv('aes-256-gcm', keys[0].key, iv); c.setAAD(Buffer.from(about));
      return ['v1', keys[0].id, iv.toString('base64url'), Buffer.concat([c.update(JSON.stringify(value), 'utf8'), c.final(), c.getAuthTag()]).toString('base64url')].join('.');
    },
    open(text, about) {
      const [v, id, iv, body] = String(text).split('.'); const k = keys.find((x) => x.id === id); if (v !== 'v1' || !k) throw new Error('sealed with a key this server does not have');
      const b = Buffer.from(body, 'base64url'); const d = createDecipheriv('aes-256-gcm', k.key, Buffer.from(iv, 'base64url')); d.setAAD(Buffer.from(about)); d.setAuthTag(b.subarray(-16));
      return JSON.parse(Buffer.concat([d.update(b.subarray(0, -16)), d.final()]).toString('utf8'));
    },
  };
}
