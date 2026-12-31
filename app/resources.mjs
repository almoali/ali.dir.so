// Makes the soft tone and the silent file that alerts use. Both are computed here: no recording by anyone else is in them.
import { mkdir, writeFile } from 'node:fs/promises';
const RATE = 22050;
function wav(seconds, f) {
  const n = Math.round(seconds * RATE); const b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, f(i / RATE))) * 32767), 44 + i * 2); return b;
}
/** The same two notes as on the prayer page of the website, played twice. */
const note = (t, at, hz) => { const x = t - at; if (x < 0) return 0; return Math.min(1, x / 0.04) * Math.exp(-3.4 * x) * (Math.sin(2 * Math.PI * hz * x) + 0.25 * Math.sin(4 * Math.PI * hz * x)) * 0.42; };
await mkdir(new URL('./resources/', import.meta.url), { recursive: true });
await writeFile(new URL('./resources/soft_tone.wav', import.meta.url), wav(4.6, (t) => note(t, 0, 523.25) + note(t, 0.45, 659.25) + note(t, 2.2, 523.25) + note(t, 2.65, 659.25)));
await writeFile(new URL('./resources/silence.wav', import.meta.url), wav(0.2, () => 0));
