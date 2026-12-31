// Every setting comes from environment variables. Nothing secret has a default.
const int = (v, d) => { const n = Number.parseInt(v ?? '', 10); return Number.isFinite(n) && n >= 0 ? n : d; };
const num = (v, d) => { const n = Number.parseFloat(v ?? ''); return Number.isFinite(n) && n >= 0 ? n : d; };
const text = (v) => (v ?? '').trim() || null;

export function readConfig(env = process.env) {
  const rate = num(env.USD_TO_GBP, 0.78); const origins = (text(env.ALLOWED_ORIGINS) ?? 'https://ali.dir.so,https://www.ali.dir.so').split(',').map((s) => s.trim()).filter(Boolean);
  return {
    port: int(env.PORT, 3000),
    onRender: !!env.RENDER,
    version: text(env.RENDER_GIT_COMMIT)?.slice(0, 7) ?? null, // which commit is running, shown at /api/health
    origins,
    appOrigins: ['https://app.ali.dir.so', 'capacitor://app.ali.dir.so'], // how the pages inside the Android and the iPhone app name themselves
    site: origins[0], // where links in emails lead
    base: (text(env.PUBLIC_URL) ?? text(env.RENDER_EXTERNAL_URL))?.replace(/\/$/, '') ?? null, // this server's own address, as Google and Apple know it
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
      perMemberDay: int(env.GUIDE_DAILY_PER_MEMBER, 60), // A.D.S Plus and Family
      membersDay: int(env.GUIDE_DAILY_MEMBERS, 300), // all members together, counted apart from everyone else
      concurrent: int(env.GUIDE_CONCURRENT, 8),
    },
    mail: { key: text(env.RESEND_API_KEY), from: text(env.MAIL_FROM), to: text(env.MAIL_TO) ?? 'admin@ali.dir.so' },
    accounts: { databaseUrl: text(env.DATABASE_URL), secret: text(env.ACCOUNT_SECRET), dataKeys: (text(env.DATA_KEY) ?? '').split(',').map((s) => s.trim()).filter((s) => s.length >= 32), admins: (text(env.ADMIN_EMAILS) ?? '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean) },
    google: { clientId: text(env.GOOGLE_CLIENT_ID), clientSecret: text(env.GOOGLE_CLIENT_SECRET) },
    apple: { clientId: text(env.APPLE_CLIENT_ID), teamId: text(env.APPLE_TEAM_ID), keyId: text(env.APPLE_KEY_ID), privateKey: text(env.APPLE_PRIVATE_KEY) },
    // Selling needs all three: the token, the webhook secret, and PAYMENTS_OPEN=yes. Test mode is the default.
    payments: { token: text(env.POLAR_ACCESS_TOKEN), webhookSecret: text(env.POLAR_WEBHOOK_SECRET), sandbox: text(env.POLAR_SERVER) !== 'production', open: text(env.PAYMENTS_OPEN) === 'yes' },
    // Pounds per million tokens, for the cost estimate on the admin page. Google lists its prices in dollars.
    prices: { in: num(env.GEMINI_PRICE_IN, 0.3) * rate, out: num(env.GEMINI_PRICE_OUT, 2.5) * rate, rate },
  };
}
