// The only file that talks to Google. The key stays on the server.
import { GoogleGenAI, ApiError } from '@google/genai';

const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const statusOf = (e) => (e instanceof ApiError ? e.status : e?.status ?? e?.statusCode ?? 0);

export function createGemini({ key, answerModel, plannerModel, fallbackModel }, client = key ? new GoogleGenAI({ apiKey: key }) : null) {
  if (!client) return null;
  async function call({ model, system, input, schema, thinking, maxTokens, timeout, signal }) {
    const limit = AbortSignal.timeout(timeout);
    const r = await client.interactions.create({
      model, system_instruction: system, input,
      generation_config: { thinking_level: thinking, max_output_tokens: maxTokens },
      response_format: { type: 'text', mime_type: 'application/json', schema },
      store: false, // Google is asked not to keep the exchange
    }, { signal: signal ? AbortSignal.any([signal, limit]) : limit });
    if (!r.output_text) throw Object.assign(new Error(`empty response (${r.status ?? 'unknown'})`), { status: 502 });
    return { data: JSON.parse(r.output_text.replace(/^```(?:json)?\s*|\s*```$/g, '')), usage: r.usage, model };
  }
  return {
    plan: (o) => call({ ...o, model: plannerModel, thinking: 'low', maxTokens: 1500, timeout: 15000 }),
    async answer(o) {
      const opts = { ...o, thinking: 'low', maxTokens: 6000, timeout: 45000 };
      try { return await call({ ...opts, model: answerModel }); } catch (e) {
        // A refused key or a bad request will not improve on a second try.
        if (o.signal?.aborted || [400, 401, 403].includes(statusOf(e))) throw e;
        await wait(700); return call({ ...opts, model: fallbackModel });
      }
    },
  };
}
