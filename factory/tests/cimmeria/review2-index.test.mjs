// Regression index (FR-35): every test name in the N1-N5 column of worknotes/astra-review-2.md
// must appear exactly once across the review-2 probe files and paths.test.mjs. The review's own
// offline probes were not supplied, so this index is the substitute: a renamed or dropped test
// fails here with the finding id.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TESTS = fileURLToPath(new URL('.', import.meta.url));
const SELF = 'review2-index.test.mjs';

const INDEX = [
  ['N1', 'N1 fresh triage: route and apply stay within the fresh budget'],
  ['N1', 'N1 conflicting kind: route and apply stay within the conflict budget'],
  ['N1', 'N1 completed replay forwards 0 writes'],
  ['N1', 'N1 unrelated label is rejected from the payload with 0 requests'],
  ['N1', 'N1 paused publication forwards 0 writes'],
  ['N1', 'N1 one apply reads the approval at the start and before completion, and the pause variable before every write'],
  ['N1', 'N1 rate-limited run makes 0 model calls'],
  ['N2', 'N2 paused variable at route: 0 wakes'],
  ['N2', 'N2 pause after route: run stops before the model (0 model calls)'],
  ['N2', 'N2 pause at publication: 0 writes, result preserved'],
  ['N2', 'N2 pilot start comment refused: no wake'],
  ['N2', 'N2 unpause and redelivery wakes once'],
  ['N2', 'N2 pause after the claim: redelivery is a duplicate until the claim expires'],
  ['N2', 'N2 pause after the claim: after the claim TTL a redelivery wakes once and reaches the model once'],
  ['N2', 'N2 pause after the claim: a re-applied opt-in label wakes at once'],
  ['N2', 'N2 shadow: pause after route stops the run before the model'],
  ['N3', 'N3 two deliveries before the first result: one claim owns, one model call'],
  ['N3', 'N3 completed claim gives DUPLICATE_EVENT'],
  ['N3', 'N3 expired claim without completion is interrupted, not duplicate'],
  ['N4', 'N4 publication order: labels before the completion marker'],
  ['N4', 'N4 interrupted after the model result: recovery publishes the preserved result, 0 model calls'],
  ['N4', 'N4 interrupted after the first label removal: recovery finishes the rest'],
  ['N4', 'N4 interrupted after the label addition: recovery publishes the marker only'],
  ['N4', 'N4 interrupted after the marker: recovery writes nothing'],
  ['N4', 'N4 ambiguous write response: state is read before any retry'],
  ['N4', 'N4 pause before labels, unpause, redelivery: the issue is not stranded'],
  ['N5', 'N5 closed issue: no wake and no publication'],
  ['N5', 'N5 body changed after routing: STALE_APPROVAL at publication'],
  ['N5', 'N5 approver lost the role: UNAUTHORIZED_APPROVAL at publication'],
  ['N5', 'N5 policy changed after approval: STALE_APPROVAL'],
  ['N5', 'N5 write outside the approved scope is refused'],
  ['N5', 'N5 run refuses a closed, edited or demoted approval before the model'],
  ['N5', 'scopeFor bounds the approved paths'],
];

const SCANNED = readdirSync(TESTS).filter((f) => f !== SELF
  && (f === 'paths.test.mjs' || /^review2-.*\.test\.mjs$/.test(f)));
const TEXT = SCANNED.map((f) => readFileSync(join(TESTS, f), 'utf8')).join('\n');

test('the review-2 probe files and paths.test.mjs are present', () => {
  assert.ok(SCANNED.includes('review2-probes.test.mjs'));
  assert.ok(SCANNED.includes('paths.test.mjs'));
});

test('every N1-N5 finding test name appears exactly once', () => {
  for (const [id, name] of INDEX) {
    const count = TEXT.split(name).length - 1;
    assert.equal(count, 1, `${id}: "${name}" appears ${count} times across the review-2 probes`);
  }
});
