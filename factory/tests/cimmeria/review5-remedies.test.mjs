// AR5.11 (C36, FR-65): every rejection code has a fixed remedy. The module is read through a namespace so that a missing
// export fails its own test and not the whole file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as remediesModule from '../../cimmeria/remedies.mjs';
import { CODES } from '../../cimmeria/policy.mjs';
import { FORM_REFUSALS } from '../../cimmeria/form-check.mjs';

const { REMEDIES, remedyFor, LAST_RESORT } = remediesModule;
const SOURCE_PATH = new URL('../../cimmeria/remedies.mjs', import.meta.url);
const FORBIDDEN_TEXT = ['${', '`', '<', '@'];
const C36_TO_CLEAR = {
  MODE_OFF: 'The owner sets the factory mode and the bot login; activation is owner-only.',
  PAUSED: 'A maintainer clears the factory pause once its reason is fixed.',
  BOT_LOOP: 'A person acts on the thread; the factory never answers a bot or its own marker.',
  UNTRUSTED_ACTOR: 'A maintainer repeats the action from the base repository.',
  UNSUPPORTED_ROUTE: 'Use a supported event or the opt-in label.',
  NOT_OPTED_IN: 'A maintainer adds the opt-in label.',
  UNAUTHORIZED_APPROVAL: 'A person with an approver role re-applies the opt-in label.',
  STALE_APPROVAL: 'Reopen the issue if it is closed, then a person with an approver role re-applies the opt-in label to start a new generation.',
  INCOMPLETE_PACKET: 'Give the issue a title, a body of at least 20 characters and a kind that has allowed paths.',
  UNSUPPORTED_KIND: 'Keep exactly one kind label from the vocabulary.',
  UNSUPPORTED_COMMAND: 'Use a command the current mode allows.',
  MALFORMED_RESULT: 'Nothing was published; re-apply the opt-in label to run again.',
  OP_NOT_ALLOWED: 'Nothing was written; a maintainer checks the approved scope.',
  LABEL_NOT_ALLOWED: 'Nothing was written; the owner widens the label vocabulary if the label should be allowed.',
  PROHIBITED_PATH: 'Change only paths the kind allows; factory control and owner-gated paths need a person.',
  DUPLICATE_EFFECT: 'Nothing to clear: the effect was already applied.',
  DUPLICATE_EVENT: 'Nothing to clear: wait for the running claim to finish or expire.',
  UNSUPPORTED_CAPABILITY: 'The owner makes the capability available; that is a policy change.',
  PACKET_FORM_INCOMPLETE: 'Fill in each section the needs-info comment lists, then a person with an approver role re-applies the opt-in label.',
  RESEARCH_FORM_INCOMPLETE: 'Fill in each section the needs-info comment lists, then a person with an approver role re-applies the opt-in label.',
  DOCS_FORM_INCOMPLETE: 'Fill in each section the needs-info comment lists, then a person with an approver role re-applies the opt-in label.',
  CHORE_FORM_INCOMPLETE: 'Fill in each section the needs-info comment lists, then a person with an approver role re-applies the opt-in label.',
};

test('AR5.11 every rejection code has a remedy', () => {
  assert.deepEqual(Object.keys(REMEDIES).sort(), [...CODES].sort());
  for (const code of CODES) {
    assert.equal(remedyFor(code).code, code);
    const r = remedyFor(code);
    assert.equal(r.why, REMEDIES[code].why);
    assert.equal(r.toClear, REMEDIES[code].toClear);
    assert.equal(r.lastResort, LAST_RESORT);
  }
});

test('AR5.11 why text is the factory.md Raised-when cell', () => {
  const doc = readFileSync(new URL('../../../docs/architecture/factory.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const start = doc.indexOf('## Rejection codes');
  const section = doc.slice(start, doc.indexOf('\n## ', start + 1));
  const rows = [...section.matchAll(/^\| `([A-Z_]+)` \| (.+) \|$/gm)];
  assert.deepEqual(rows.map((row) => row[1]).sort(), [...CODES].sort());
  for (const [, code, text] of rows) {
    assert.equal(REMEDIES[code].why, text.replaceAll('`', ''), `${code} why`);
  }
});

test('AR5.11 toClear text is the C36 table in packets-w7-borrow.md', () => {
  // The literal copy of the C36 table. It is not read from the campaign packet file, which is archived when the campaign ends.
  assert.deepEqual(Object.keys(C36_TO_CLEAR).sort(), [...CODES].sort());
  for (const code of CODES) {
    assert.equal(REMEDIES[code].toClear, C36_TO_CLEAR[code], `${code} toClear`);
  }
});

test('IT-07 every form refusal code is a rejection code with a remedy', () => {
  for (const code of Object.values(FORM_REFUSALS)) {
    assert.ok(CODES.includes(code), `${code} is in CODES`);
    assert.equal(Object.hasOwn(REMEDIES, code), true, `${code} has a REMEDIES entry`);
  }
});

test('AR5.11 remedies are fixed text', () => {
  assert.equal(Object.isFrozen(REMEDIES), true);
  for (const code of CODES) {
    const entry = REMEDIES[code];
    assert.equal(Object.isFrozen(entry), true, `${code} entry is frozen`);
    for (const field of ['why', 'toClear']) {
      const text = entry[field];
      assert.equal(typeof text, 'string', `${code}.${field} is a string`);
      assert.ok(text.length > 0 && text.length <= 200, `${code}.${field} length`);
      for (const bad of FORBIDDEN_TEXT) {
        assert.equal(text.includes(bad), false, `${code}.${field} has no ${bad}`);
      }
    }
  }
});

test('AR5.11 an unknown code gets the maintainer remedy', () => {
  assert.equal(LAST_RESORT, 'Ask a maintainer on the thread.');
  for (const code of ['NOPE', undefined]) {
    const remedy = remedyFor(code);
    assert.equal(remedy.code, 'UNKNOWN');
    assert.equal(remedy.why, 'Unknown rejection code.');
    assert.equal(remedy.toClear, 'A maintainer reads the run log.');
    assert.equal(remedy.lastResort, LAST_RESORT);
  }
});

test('AR5.11 the module is pure', () => {
  const source = readFileSync(SOURCE_PATH, 'utf8');
  for (const banned of ['node:fs', 'node:child_process', 'fetch(', 'FACTORY_NOW', 'Date.now']) {
    assert.equal(source.includes(banned), false, `remedies.mjs must not use ${banned}`);
  }
});
