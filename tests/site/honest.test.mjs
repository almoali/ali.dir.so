// What the pages say about themselves: texts that nobody has reviewed say so, and nothing offers an account before there is a server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ACCOUNTS_OPEN } from '../../src/layout.mjs';

const page = (f) => readFileSync(new URL(`../../${f}.html`, import.meta.url), 'utf8');
test('pages with our own texts or selections say that no scholar has reviewed them, in both languages', () => {
  for (const p of ['between-prayers', 'tasbih', 'similar-verses', 'missed-prayers', 'prayer', 'names']) { assert.match(page(p), /(?:Not yet|not been) reviewed by a qualified scholar/, p); assert.match(page(`ar/${p}`), /عالم مؤهل/, `ar/${p}`); }
});
test('the header offers to sign in only when accounts are open', () => {
  for (const p of ['index', 'prayer', 'surahs/1', 'ar/index', 'ar/prayer']) assert.equal(/sign-link|start-link|menu-join/.test(page(p)), ACCOUNTS_OPEN, p);
});
