import { readConfig } from './config.js';
import { createApp } from './app.js';
import { createGuide } from './guide/guide.js';
import { createGemini } from './guide/gemini.js';
import { createMailer } from './mail.js';
import { createAccounts } from './accounts.js';
import { createPolar } from './billing/polar.js';
import { createUsage } from './usage.js';

const config = readConfig();
// One JSON line per event. Questions, answers and addresses are never logged.
const log = (o) => console.log(JSON.stringify({ at: new Date().toISOString(), ...o }));

const mailer = createMailer(config.mail);
let accounts = null; let usage = null;
if (config.accounts.databaseUrl && mailer && (config.accounts.secret?.length ?? 0) >= 32) {
  try {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({ connectionString: config.accounts.databaseUrl, max: 5, connectionTimeoutMillis: 8000 });
    pool.on('error', (e) => log({ error: 'database', name: e.name }));
    accounts = await createAccounts({ db: pool, mailer, secret: config.accounts.secret, dataKeys: config.accounts.dataKeys, admins: config.accounts.admins, site: config.site, contact: config.mail.to }); usage = await createUsage({ db: pool, prices: config.prices, log });
  } catch (e) { log({ error: 'accounts are off: the database could not be reached', name: e.name, code: e.code }); }
}
const guide = createGuide({ gemini: createGemini(config.gemini), log });
const app = await createApp({ config, guide, mailer, accounts, usage, payments: createPolar(config.payments), log });
const server = app.listen(config.port, () => log({ listening: config.port, guide: guide.enabled, mail: !!mailer, accounts: !!accounts, payments: accounts && config.payments.open ? (config.payments.sandbox ? 'test mode' : 'on') : 'off' }));
// Reminders that people asked for. Safe on several servers at once: each one is claimed before it is sent.
const chores = () => Promise.resolve(app.locals.jobs.reminders()).catch((e) => log({ error: 'reminders', name: e?.name })); chores(); setInterval(chores, 5 * 60_000).unref();
process.on('SIGTERM', () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 8000).unref(); });
