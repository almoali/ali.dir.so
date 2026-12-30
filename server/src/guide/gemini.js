// The only file that talks to Google. The key stays on the server.
import { GoogleGenAI, ApiError } from '@google/genai';

const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const statusOf = (e) => (e instanceof ApiError ? e.status : e?.status ?? e?.statusCode ?? 0);

const REST = 5 * 60_000; // how long to leave a failing answer model alone
const QUICK = 6_000; // a refusal faster than this is worth one more try

export function createGemini({ key, answerModel, plannerModel, fallbackModel }, client = key ? new GoogleGenAI({ apiKey: key }) : null, { planMs = 10_000, answerMs = 25_000, retryAfter = 800, now = () => Date.now() } = {}) {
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
  /** "Overloaded" usually passes in a moment, so a call refused quickly is tried once more. A slow one is not. */
  async function patiently(o) {
    const began = now();
    try { return await call(o); } catch (e) {
      if (o.signal?.aborted || ![500, 502, 503].includes(statusOf(e)) || now() - began > QUICK) throw e;
      await wait(retryAfter); return call(o);
    }
  }
  return {
    plan: (o) => patiently({ ...o, model: plannerModel, thinking: 'low', maxTokens: 1500, timeout: planMs }),
    async answer(o) {
      const opts = { ...o, thinking: 'low', maxTokens: 6000, timeout: answerMs };
      if (now() >= restUntil && answerModel !== fallbackModel) {
        try { return await call({ ...opts, model: answerModel }); } catch (e) {
          // A refused key or a bad request will not improve on a second try.
          if (o.signal?.aborted || [400, 401, 403].includes(statusOf(e))) throw e;
          restUntil = now() + REST; await wait(300);
        }
      }
      return patiently({ ...opts, model: fallbackModel });
    },
  };
}
