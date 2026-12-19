// AR5.11 (C36, FR-65): every rejection code has a fixed remedy. The module is read through a namespace so that a missing
// export fails its own test and not the whole file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as remediesModule from '../../cimmeria/remedies.mjs';
import { CODES } from '../../cimmeria/policy.mjs';

const { REMEDIES, remedyFor, LAST_RESORT } = remediesModule;
const SOURCE_PATH = new URL('../../cimmeria/remedies.mjs', import.meta.url);
const FORBIDDEN_TEXT = ['${', '`', '<', '@'];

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
  // The table is read from the packet file, not from REMEDIES, so a change to the module text alone fails here.
  const packet = readFileSync(new URL('../../../docs/analysis/factory-replacement/packets-w7-borrow.md', import.meta.url), 'utf8');
  const rows = [...packet.replace(/\r\n/g, '\n').matchAll(/^\| `([A-Z_]+)` \| (.+) \|$/gm)];
  assert.deepEqual(rows.map((row) => row[1]).sort(), [...CODES].sort());
  for (const [, code, text] of rows) {
    assert.equal(REMEDIES[code].toClear, text, `${code} toClear`);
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
