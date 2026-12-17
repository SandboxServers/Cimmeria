// L1 defaults (FR-35): with the shipped config and no flags, a code-reviewer wake is a full review,
// never an incremental round, and autofix stays off for a human's pull request (D-FR6, D-FR7).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reviewRoundPlan } from '../../lib/review-wiring.mjs';
import { autofixOn, INCREMENTAL_REVIEW_ENABLED } from '../../lib/config.mjs';
import { runArgs } from '../../commands/run.mjs';

test('the shipped default switches incremental review off', () => {
  assert.equal(INCREMENTAL_REVIEW_ENABLED, false);
});

test('a review wake with no flags plans a full review and no incremental round', async () => {
  // gh is never read: the switched-off plan returns before any GitHub call.
  const plan = await reviewRoundPlan({ gh: null, pr: 7, head: 'abc123' });
  assert.equal(plan.incremental, undefined);
  assert.equal(plan.review.review_mode, 'full');
});

test('a review wake with no flags runs the code reviewer without an incremental switch', () => {
  const args = runArgs('code-reviewer', { subject: { kind: 'pr', number: 7 } }, {}, '{}');
  assert.ok(args.includes('cimmeria-factory:code-reviewer'));
  assert.ok(!args.some((x) => /incremental/.test(x)), 'no incremental flag on the default command line');
});

test('autofix is off for a human pull request with no label and no authorized author', () => {
  assert.equal(autofixOn({ labels: [], author: 'some-human' }, {}), false);
  assert.equal(autofixOn({ labels: [], author: undefined }, {}), false);
});
