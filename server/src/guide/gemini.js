// The only file that talks to Google. The key stays on the server.
import { GoogleGenAI, ApiError } from '@google/genai';

const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const statusOf = (e) => (e instanceof ApiError ? e.status : e?.status ?? e?.statusCode ?? 0);

const REST = 5 * 60_000; // how long to leave a failing answer model alone

export function createGemini({ key, answerModel, plannerModel, fallbackModel }, client = key ? new GoogleGenAI({ apiKey: key }) : null, { planMs = 10_000, answerMs = 25_000, now = () => Date.now() } = {}) {
  if (!client) return null;
  let restUntil = 0;
  async function call({ model, system, input, schema, thinking, maxTokens, timeout, signal }) {
    const limit = AbortSignal.timeout(timeout); const stop = signal ? AbortSignal.any([signal, limit]) : limit;
    const request = client.interactions.create({
      model, system_instruction: system, input,
      generation_config: { thinking_level: thinking, max_output_tokens: maxTokens },
      response_format: { type: 'text', mime_type: 'application/json', schema },
      store: false, // Google is asked not to keep the exchange
    }, { signal: stop, retries: { strategy: 'none' } }); // By default the library repeats a call that ran out of time, which doubles the wait.
    // The limit holds even if the library does not react to the signal.
    const r = await Promise.race([request, new Promise((_, no) => { stop.addEventListener('abort', () => no(Object.assign(new Error('no answer in time'), { name: 'TimeoutError', status: 504 })), { once: true }); })]);
    if (!r.output_text) throw Object.assign(new Error(`empty response (${r.status ?? 'unknown'})`), { status: 502 });
    return { data: JSON.parse(r.output_text.replace(/^```(?:json)?\s*|\s*```$/g, '')), usage: r.usage, model };
  }
  return {
    plan: (o) => call({ ...o, model: plannerModel, thinking: 'low', maxTokens: 1500, timeout: planMs }),
    async answer(o) {
      const opts = { ...o, thinking: 'low', maxTokens: 6000, timeout: answerMs };
      if (now() >= restUntil || answerModel === fallbackModel) {
        try { return await call({ ...opts, model: answerModel }); } catch (e) {
          // A refused key or a bad request will not improve on a second try.
          if (o.signal?.aborted || [400, 401, 403].includes(statusOf(e))) throw e;
          restUntil = now() + REST; await wait(300);
        }
      }
      return call({ ...opts, model: fallbackModel });
    },
  };
}
