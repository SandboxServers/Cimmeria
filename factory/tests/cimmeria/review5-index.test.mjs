// Review-5 index (FR-58): every AR5.* test name that the review-5 test files declare (84 in all, grouped
// by contract id) must appear exactly once across the review-5 test files. The names come from the files
// as they stand at the wave 7 tip: the packet specs give 81, and the 3 extra names came from later tests. A
// renamed, duplicated or dropped test fails here with its name, and so does an AR5 test declared in those
// files that the index does not list. Mirrors review3-index.test.mjs.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TESTS = fileURLToPath(new URL('.', import.meta.url));
const SELF = 'review5-index.test.mjs';

// AR5.1 (lease)
const AR51 = [
  'AR5.1 a lease that expires during the approval read refuses completion',
  'AR5.1 a lease that expires during the pause read refuses the completing PATCH',
  'AR5.1 an unexpired lease still completes',
];

// AR5.2 (transient)
const AR52 = [
  'AR5.2 each signature row classifies one sample',
  'AR5.2 a model-phase network error is a Claude outage, not a GitHub one',
  'AR5.2 subscription exhaustion wins over an outage signature',
  'AR5.2 retryable classes retry twice, then hold or go to a human',
  'AR5.2 rate limits and exhausted subscriptions hold with no retry',
  'AR5.2 an expired Claude login holds until a human',
  'AR5.2 no automatic retry after a possible write',
  'AR5.2 a write is assumed unless nothing was sent',
  'AR5.2 unknown goes to a human',
  'AR5.2 no decision spends a model call',
  'AR5.2 a bad class or attempt throws',
  'AR5.2 the module is pure',
];

// AR5.3 (stop-report)
const AR53 = [
  'AR5.3 only a completed run succeeds',
  'AR5.3 a deferred run that finalized completed is not a success',
  'AR5.3 a publication stopped at completion is not a success',
  'AR5.3 exhausted fix rounds are never a success',
  'AR5.3 a budget-exhausted checkpoint is not a success',
  'AR5.3 an unknown outcome is not a success',
  'AR5.3 deferred reasons map to resume actions',
  'AR5.3 a claim read that failed after a possible write does not retry',
  'AR5.3 an infrastructure failure retries only with a transient class',
  'AR5.3 a held Claude failure waits for a human, not a timer',
  'AR5.3 modelCall follows the resume action and the saved result',
  'AR5.3 every field is in its closed set',
  'AR5.3 the why text is sanitized',
];

// AR5.4 (reassess)
const AR54 = [
  'AR5.4 pilot requests are unsupported',
  'AR5.4 an unknown request is unsupported',
  'AR5.4 a completed generation needs nothing, even when paused',
  'AR5.4 a pause comes before a stale approval',
  'AR5.4 a stale approval or a revoked generation needs reapproval and a model call',
  'AR5.4 a running owner means wait until its lease ends',
  'AR5.4 interrupted work with an accepted result republishes with no model call',
  'AR5.4 interrupted work without a result reruns the model, and so does an approved generation',
  'AR5.4 interrupted work without a result is never rerun automatically (dispatch uncertain)',
  'AR5.4 reassessFacts reads 5 times and writes 0',
  'AR5.4 reassessFacts sees a pause',
  'AR5.4 reassessFacts sees an expired claim as interrupted',
];

// AR5.5 (finalize)
const AR55 = [
  'AR5.5 finalize after a completed publication reports success',
  'AR5.5 finalize after a deferred publication reports failure while the outcome reads completed',
  'AR5.5 finalize after a completion refusal reports reapprove',
  'AR5.5 finalize after a paused run reports unpause and a model call',
];

// AR5.6 (hold), including the three edge, malformed and absent input names the fix passes added
const AR56 = [
  'AR5.6 only a hold decision makes a hold',
  "AR5.6 a Claude hold is released by a newer person's command with the upstream clear",
  'AR5.6 time alone never releases a Claude hold',
  'AR5.6 a command older than the hold does not release it',
  'AR5.6 a bot command or one for another generation does not release it',
  'AR5.6 a command does not release a hold while the upstream is not clear',
  'AR5.6 a rate-limit hold releases when the limit clears, with no command',
  'AR5.6 edge inputs keep a human hold closed',
  'AR5.6 malformed inputs fail closed',
  'AR5.6 absent input is tolerated',
  'AR5.6 the hold marker round-trips and the module is pure',
];

// AR5.7 (loop-end)
const AR57 = [
  'AR5.7 a halted pull request is never ready',
  'AR5.7 an unavailable or failed code review is never ready',
  'AR5.7 a failed repair is never ready',
  'AR5.7 an open blocking thread is never ready with everything else green',
  'AR5.7 exhausted fix rounds wake nobody',
  'AR5.7 a blocked repair asks a human and dispatches nothing',
  'AR5.7 verify is never requested on a halted pull request',
];

// AR5.8 (halt-audit)
const AR58 = [
  'AR5.8 every halt or blocker label comes with a why and a resume step',
  'AR5.8 a stop before starting says how to resume',
];

// AR5.9 (doctor)
const AR59 = [
  'AR5.9 a doctor fix never marks a pull request ready',
  'AR5.9 readiness after a doctor fix still waits for ci',
  'AR5.9 an unfixed diagnosis sets blocker and asks a human',
  'AR5.9 the doctor cannot run without a Windows runner',
];

// AR5.10 (forbidden)
const AR510 = [
  'AR5.10 a forbidden variable counts as bound even when empty',
  'AR5.10 assertNoForbidden stops on an empty token variable',
  'AR5.10 agentEnv strips an empty token variable',
];

// AR5.11 (remedies)
const AR511 = [
  'AR5.11 every rejection code has a remedy',
  'AR5.11 why text is the factory.md Raised-when cell',
  'AR5.11 toClear text is the C36 table in packets-w7-borrow.md',
  'AR5.11 remedies are fixed text',
  'AR5.11 an unknown code gets the maintainer remedy',
  'AR5.11 the module is pure',
];

// AR5.12 (status)
const AR512 = [
  'AR5.12 the first line carries the marker and a digest of the rest',
  'AR5.12 a changed report changes the digest',
  'AR5.12 an unchanged status is not rewritten',
  'AR5.12 free text never reaches the status',
  'AR5.12 a value outside its closed set throws',
  'AR5.12 every resume action has a fixed next step, and the module is pure',
  'AR5.12 lines 3 to 6 carry what, where, the fixed next step and the model-call flag; the marker is read on line 1 only',
];

const INDEX = [...AR51, ...AR52, ...AR53, ...AR54, ...AR55, ...AR56, ...AR57, ...AR58, ...AR59, ...AR510, ...AR511, ...AR512];

const SCANNED = readdirSync(TESTS).filter((f) => f !== SELF && /^review5-.*\.test\.mjs$/.test(f));
const TEXT = SCANNED.map((f) => readFileSync(join(TESTS, f), 'utf8')).join('\n');

test('the review-5 test files are present', () => {
  assert.equal(SCANNED.length, 12);
  assert.ok(SCANNED.includes('review5-lease.test.mjs'));
  assert.ok(SCANNED.includes('review5-stop-report.test.mjs'));
  assert.ok(SCANNED.includes('review5-status.test.mjs'));
});

test('the index lists 84 names once each, grouped by contract id', () => {
  assert.equal(INDEX.length, 84);
  assert.equal(new Set(INDEX).size, INDEX.length, 'the index lists a name twice');
});

test('every AR5 test name appears exactly once across the review-5 test files', () => {
  for (const name of INDEX) {
    const count = TEXT.split(name).length - 1;
    assert.equal(count, 1, `"${name}" appears ${count} times across the review-5 test files`);
  }
});

// Reverse check: every AR5 test declaration in those files must be in the index.
const DECLARED = [...TEXT.matchAll(/\b(?:test|it)(?:\.(?:skip|todo|only))?\(\s*(['"`])(AR5\..*?)\1/g)].map((m) => m[2]);

test('every AR5 test declaration is in the index', () => {
  assert.ok(DECLARED.length > 0, 'no AR5 test declarations were found');
  for (const name of DECLARED) {
    assert.ok(INDEX.includes(name), `"${name}" is declared but not listed in the index`);
  }
});
