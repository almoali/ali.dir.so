// Every sentence the server can show a visitor or a member exists in Arabic.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { words } from '../../src/ar/app.mjs';

const SRC = new URL('../../server/src/', import.meta.url); const read = (f) => readFileSync(new URL(f, SRC), 'utf8');
// Only administrators can meet these, and everything in admin.js, rules.js and content.js. Their page is in English.
const ADMIN = [/^That is not a (role|plan)\.$/, /^That member was not found\.$/, /^This administrator is set/, /^Type a price/, /^That product/, /^The payment provider does not know/, /^The product “/, /^At the payment provider/];
// And these answer only another server: the payment provider, or a page that is not ours.
const MACHINE = [/^The signature is not right\.$/];

test('the server says nothing to people that has no Arabic', () => {
  const said = new Set(); const files = readdirSync(SRC, { recursive: true }).map(String).filter((f) => f.endsWith('.js') && !['admin.js', 'rules.js', 'content.js'].includes(f)); assert.ok(files.length > 15);
  for (const f of files) for (const m of read(f).matchAll(/(?:new PublicError\(\d+, '\w+', |invalid\(|unavailable\()(['"`])((?:\\.|(?!\1).)*)\1/g)) said.add(m[2].replace(/\\'/g, '’'));
  for (const m of read('trial.js').match(/const no = \{(.*?)\};/)[1].matchAll(/: '([^']+)'/g)) said.add(m[1]);
  const min = read('passwords.js').match(/MIN = (\d+)/)[1]; const max = read('passwords.js').match(/MAX = (\d+)/)[1]; const plain = [...said].map((s) => s.replace('${MIN}', min).replace('${MAX}', max)).filter((s) => !s.includes('${'));
  for (const [, name, lo, hi] of read('app.js').matchAll(/str\(b\.\w+, '([a-z ]+)', \{(?: min: (\d+),)? max: (\d+) \}/g)) { plain.push(`The ${name} is too long. The limit is ${Number(hi).toLocaleString('en-GB')} characters.`); if (lo) plain.push(`Please fill in the ${name}.`); if (Number(lo) > 1) plain.push(`The ${name} is too short.`); }
  assert.ok(plain.length > 60, `${plain.length} messages found`); assert.deepEqual(plain.filter((s) => !words[s] && ![...ADMIN, ...MACHINE].some((re) => re.test(s))), []);
});
