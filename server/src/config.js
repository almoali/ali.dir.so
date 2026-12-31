// Every setting comes from environment variables. Nothing secret has a default.
const int = (v, d) => { const n = Number.parseInt(v ?? '', 10); return Number.isFinite(n) && n >= 0 ? n : d; };
const num = (v, d) => { const n = Number.parseFloat(v ?? ''); return Number.isFinite(n) && n >= 0 ? n : d; };
const text = (v) => (v ?? '').trim() || null;

export function readConfig(env = process.env) {
  const rate = num(env.USD_TO_GBP, 0.78);
  return {
    port: int(env.PORT, 3000),
    onRender: !!env.RENDER,
    origins: (text(env.ALLOWED_ORIGINS) ?? 'https://ali.dir.so,https://www.ali.dir.so').split(',').map((s) => s.trim()).filter(Boolean),
    gemini: {
      key: text(env.GEMINI_API_KEY),
      answerModel: text(env.GEMINI_ANSWER_MODEL) ?? 'gemini-3.5-flash-lite',
      plannerModel: text(env.GEMINI_PLANNER_MODEL) ?? 'gemini-3.5-flash-lite',
      fallbackModel: text(env.GEMINI_FALLBACK_MODEL) ?? 'gemini-3.1-flash-lite',
    },
    limits: {
      perMinute: int(env.GUIDE_PER_MINUTE, 6),
      perVisitorDay: int(env.GUIDE_DAILY_PER_VISITOR, 30),
      totalDay: int(env.GUIDE_DAILY_TOTAL, 500),
      concurrent: int(env.GUIDE_CONCURRENT, 8),
    },
    mail: { key: text(env.RESEND_API_KEY), from: text(env.MAIL_FROM), to: text(env.MAIL_TO) ?? 'admin@ali.dir.so' },
    accounts: { databaseUrl: text(env.DATABASE_URL), secret: text(env.ACCOUNT_SECRET), admins: (text(env.ADMIN_EMAILS) ?? '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean) },
    // Pounds per million tokens, for the cost estimate on the admin page. Google lists its prices in dollars.
    prices: { in: num(env.GEMINI_PRICE_IN, 0.3) * rate, out: num(env.GEMINI_PRICE_OUT, 2.5) * rate, rate },
  };
}
