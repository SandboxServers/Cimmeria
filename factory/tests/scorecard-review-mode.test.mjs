// The review mode in the scorecard (#122, part 2b): each reviewer run records whether it was a full or an incremental
// review, the escalation triggers when the decision ran, and the files an incremental round covered. Old entries have none
// of these fields, so the metrics can show them as unknown rather than as zero.

import test from 'node:test';
import assert from 'node:assert/strict';
import { runEntry, REVIEW_MODES } from '../lib/scorecard.mjs';

const started = '2026-12-16T10:00:00.000Z';
const review = (over = {}) => runEntry({
  run_id: 11, agent: 'code-reviewer', model: 'm', effort: 'high', outcome: 'completed', started_at: started,
  cost_usd: 0.4, model_calls: 2, wall_ms: 3000, ...over,
});

test('the review modes are full and incremental', () => {
  assert.deepEqual(REVIEW_MODES, ['full', 'incremental']);
});

test('a full review records its mode and the trigger names, not the details', () => {
  const e = review({ review_mode: 'full', review_triggers: [{ trigger: 'no-record', detail: 'no review-round record on the PR' }, { trigger: 'size', detail: '300 lines' }] });
  assert.equal(e.review_mode, 'full');
  assert.deepEqual(e.review_triggers, ['no-record', 'size']);
  assert.equal('review_files' in e, false, 'a full review does not count the files it saw as a round');
});

test('an incremental review records its mode, no triggers, and the number of files it covered', () => {
  const e = review({ review_mode: 'incremental', review_triggers: [], review_changed: ['a.mjs', 'b.mjs'] });
  assert.equal(e.review_mode, 'incremental');
  assert.deepEqual(e.review_triggers, []);
  assert.equal(e.review_files, 2);
});

test('a review with the decision not run (switch off) records null triggers, so the metrics do not count it as escalated', () => {
  const e = review({ review_mode: 'full', review_triggers: null, review_changed: null, review_audit: null });
  assert.equal(e.review_mode, 'full');
  assert.equal(e.review_triggers, null);
});

test('a reviewer-request trigger is kept by name', () => {
  const e = review({ review_mode: 'full', review_triggers: [{ trigger: 'reviewer-request', detail: 'the contract row was not read' }] });
  assert.deepEqual(e.review_triggers, ['reviewer-request']);
});

test('a mode that is not known is not recorded', () => {
  const e = review({ review_mode: 'partial', review_triggers: [] });
  assert.equal('review_mode' in e, false);
  assert.equal('review_triggers' in e, false);
});

test('an entry from before review modes has none of the fields (unknown, not zero)', () => {
  const e = review();
  assert.equal('review_mode' in e, false);
  assert.equal('review_triggers' in e, false);
  assert.equal('review_files' in e, false);
});
