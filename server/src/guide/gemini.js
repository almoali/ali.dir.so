// The only file that talks to Google. The key stays on the server.
import { GoogleGenAI, ApiError } from '@google/genai';

const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const statusOf = (e) => (e instanceof ApiError ? e.status : e?.status ?? e?.statusCode ?? 0);

const REST = 5 * 60_000; // how long to leave an answer model alone after it kept someone waiting
const QUICK = 6_000; // a failure faster than this leaves time for a second try

export function createGemini({ key, answerModel, plannerModel, fallbackModel }, client = key ? new GoogleGenAI({ apiKey: key }) : null, { planMs = 10_000, answerMs = 25_000, retryAfter = 500, now = () => Date.now() } = {}) {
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
  /**
   * Asks the backup model when the main one refuses or fails. Without a separate backup, a quick
   * "overloaded" is tried once more. A refused key or a bad request will not improve on a second try.
   */
  async function patiently(o, { slowToo = false } = {}) {
    const began = now(); const spare = fallbackModel && fallbackModel !== o.model ? fallbackModel : null;
    try { return await call(o); } catch (e) {
      const status = statusOf(e); const quick = now() - began <= QUICK && e?.name !== 'TimeoutError';
      if (o.signal?.aborted || [400, 401, 403].includes(status)) throw e;
      if (spare ? !quick && !slowToo : !quick || ![500, 502, 503].includes(status)) throw e;
      if (!quick) restUntil = now() + REST; // so that others do not wait for it as well
      await wait(retryAfter); return call({ ...o, model: spare ?? o.model });
    }
  }
  return {
    plan: (o) => patiently({ ...o, model: plannerModel, thinking: 'low', maxTokens: 1500, timeout: planMs }),
    answer: (o) => patiently({ ...o, model: now() >= restUntil ? answerModel : fallbackModel, thinking: 'low', maxTokens: 6000, timeout: answerMs }, { slowToo: true }),
  };
}
