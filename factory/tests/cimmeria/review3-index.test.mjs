// Review-3 index (FR-51): every AR3.* test name that packets-w6.md gives, plus the seven names that
// wave6b-ruling.md (D3) and fr-50-ruling.md add, plus the five that astra-review-4.md adds (49 in all),
// must appear exactly once across the review-3 test files, meter.test.mjs, reference-scan.test.mjs and
// ownership.test.mjs. A renamed, duplicated or dropped test fails here with its name, and so does an
// AR3 test declared in those files that the index does not list. Mirrors review2-index.test.mjs.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TESTS = fileURLToPath(new URL('.', import.meta.url));
const SELF = 'review3-index.test.mjs';

// Names from packets-w6.md (37), grouped by the packet's contract id.
const SPEC = [
  // FR-43 (C21)
  'AR3.1 the test capability profile lets cpp-implementer reach the claude spawn',
  'AR3.1 the default policy refuses cpp-implementer with zero spawns',
  'AR3.1 withCapabilities restores the default after the callback throws',
  'AR3.1 reference scan refuses withCapabilities outside tests',
  // FR-46, FR-47 (C24, C25)
  'AR3.2 a claim-less triage run stops before the model',
  'AR3.2 an offline run in triage mode stops before the model',
  'AR3.2 an apply after the claim expired writes 0',
  'AR3.2 a claim-less triage apply writes 0',
  'AR3.2 a completed generation writes 0 for a different result',
  "AR3.2 takeover: B recovers after expiry and A's late apply writes 0",
  "AR3.2 a lost claim's withheld PATCH is not sent",
  'AR3.2 the ambiguous retry re-reads ownership',
  // FR-48 (C26)
  'AR3.3 a late labeled delivery after a live body change wakes nothing',
  'AR3.3 a late edited delivery after a live body change wakes nothing',
  'AR3.3 a reopened delivery without a claim is refused until the opt-in is re-applied',
  'AR3.3 an interrupted recovery is refused when the body differs from the earliest claim',
  "AR3.3 a title-only edit of an interrupted generation recovers with the claim's input",
  "AR3.3 a reordered opened delivery after a claim uses the claim's input",
  'AR3.3 remove and re-add uses the new labeled payload',
  // FR-50 (C28)
  'AR3.4 an issue closed after the label write gets no completion PATCH',
  'AR3.4 opt-out between writes: no completion PATCH',
  'AR3.4 demotion between writes: no completion PATCH',
  'AR3.4 pause between writes: no completion PATCH',
  'AR3.4 takeover between writes: terminalCheck refuses an expired own claim',
  'AR3.4 the ambiguous retry re-reads the approval',
  // FR-49 (C27)
  "AR3.5 a deferred stop's apply writes 0 and records disposition deferred",
  'AR3.5 pause, stop, unpause, apply, TTL, recovery publishes one summary and one completed claim',
  'AR3.5 an existing notice marker does not suppress the summary',
  'AR3.5 a non-deferred stop notice carries the notice key',
  'AR3.5 a claim-less non-deferred stop in triage writes 0',
  // FR-44, FR-45 (C22, C23)
  'AR3.6 a multi-page comment list counts one read per page',
  'AR3.6 a rate limit on page 2 defers the run with 0 model calls',
  'AR3.6 exhausted comment history refuses admission',
  "AR3.6 exhausted history in the run's claim check stops deferred",
  'AR3.6 full flow fresh triage stays within the full-flow budget',
  'AR3.6 full flow conflicting kind stays within the full-flow budget',
  'AR3.6 the request notice names its counts and token source',
];

// Names added by wave6b-ruling.md (D3) and fr-50-ruling.md (two AR3.4 names among them).
const ADDED = [
  'AR3.4 an ambiguous retry with no own claim still re-plans',
  'AR3.4 a retry after a write that did not land re-reads the approval before it re-plans',
  'AR3.4 an own claim that expires between writes gets no completion PATCH',
  'AR3.5 a non-deferred stop notice, then recovery after the TTL, still publishes the summary',
  'AR3.5 finalize after a deferred stop writes 0',
  'AR3.5 finalize after a deferred publication writes 0',
  'AR3.5 finalize outside pilot writes nothing after a stop notice',
];

// Names that wave 6a and 6b added, listed by astra-review-4.md (FR-51 amendment).
const ADDED_W6 = [
  'AR3.2 a claim-less triage wake is refused before the comments are read',
  'AR3.2 an offline run is refused in shadow, triage and pilot and allowed in mode off',
  'AR3.2 an ambiguous retry whose own claim completed returns published with no more writes',
  'AR3.3 a late opened delivery after a live body change wakes nothing',
  'AR3.5 finalize straight after a deferred run, with no apply, reports deferred and writes 0',
];

const INDEX = [...SPEC, ...ADDED, ...ADDED_W6];

const SCANNED = readdirSync(TESTS).filter((f) => f !== SELF
  && (/^review3-.*\.test\.mjs$/.test(f) || f === 'meter.test.mjs'
    || f === 'reference-scan.test.mjs' || f === 'ownership.test.mjs'));
const TEXT = SCANNED.map((f) => readFileSync(join(TESTS, f), 'utf8')).join('\n');

test('the review-3 test files, meter, reference-scan and ownership are present', () => {
  assert.ok(SCANNED.includes('review3-terminal.test.mjs'));
  assert.ok(SCANNED.includes('review3-checkpoint.test.mjs'));
  assert.ok(SCANNED.includes('meter.test.mjs'));
  assert.ok(SCANNED.includes('reference-scan.test.mjs'));
  assert.ok(SCANNED.includes('ownership.test.mjs'));
});

test('the index lists the 37 packets-w6.md names, the 7 added names and the 5 review-4 names once each', () => {
  assert.equal(SPEC.length, 37);
  assert.equal(ADDED.length, 7);
  assert.equal(ADDED_W6.length, 5);
  assert.equal(INDEX.length, 49);
  assert.equal(new Set(INDEX).size, INDEX.length, 'the index lists a name twice');
});

test('every AR3 test name appears exactly once across the review-3 test files', () => {
  for (const name of INDEX) {
    const count = TEXT.split(name).length - 1;
    assert.equal(count, 1, `"${name}" appears ${count} times across the review-3 test files`);
  }
});

// Reverse check (FR-51 amendment): every AR3 test declaration in those files must be in the index.
const DECLARED = [...TEXT.matchAll(/\b(?:test|it)(?:\.(?:skip|todo|only))?\(\s*(['"`])(AR3\..*?)\1/g)].map((m) => m[2]);

test('every AR3 test declaration is in the index', () => {
  assert.ok(DECLARED.length > 0, 'no AR3 test declarations were found');
  for (const name of DECLARED) {
    assert.ok(INDEX.includes(name), `"${name}" is declared but not listed in the index`);
  }
});
