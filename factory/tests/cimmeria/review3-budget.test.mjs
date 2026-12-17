// Review-3 full-flow budget checks (FR-44, C22, D-FR35): route, run and apply counted by the loopback fake. The budgets and
// the measured counts live in budgets.mjs. These pass at the base by design (R3-b); they are the instrument that later
// packets move against, and a count that changes fails here until MEASURED changes.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUDGET, MEASURED } from './budgets.mjs';
import { fixture, freshState, session } from './review2-helpers.mjs';

/** One full flow (route, run, apply) on a fresh session; returns the request counts after the apply. */
async function fullFlow(mutate) {
  const s = await session(freshState(mutate), {});
  try {
    await s.route();
    await s.run();
    await s.apply(fixture.result);
    return { reads: s.fake.log.reads.length, writes: s.fake.log.writes.length };
  } finally {
    await s.close();
  }
}

test('AR3.6 full flow fresh triage stays within the full-flow budget', async () => {
  const { reads, writes } = await fullFlow();
  console.log(`N1 full-flow fresh triage reads=${reads} writes=${writes}`);
  assert.ok(reads + writes <= BUDGET.fullFlow.fresh, `fresh full flow made ${reads + writes} requests (reads ${reads}, writes ${writes}); budget ${BUDGET.fullFlow.fresh}`);
  assert.deepEqual({ reads, writes }, MEASURED.fullFlow.fresh);
});

test('AR3.6 full flow conflicting kind stays within the full-flow budget', async () => {
  // The issue already carries kind:chore; the result says bug, so triage must correct the label (a conflict).
  const { reads, writes } = await fullFlow((s) => { s.issues['12'].labels = ['factory:opt-in', 'kind:chore']; });
  console.log(`N1 full-flow conflicting kind reads=${reads} writes=${writes}`);
  assert.ok(reads + writes <= BUDGET.fullFlow.conflict, `conflicting full flow made ${reads + writes} requests (reads ${reads}, writes ${writes}); budget ${BUDGET.fullFlow.conflict}`);
  assert.deepEqual({ reads, writes }, MEASURED.fullFlow.conflict);
});
