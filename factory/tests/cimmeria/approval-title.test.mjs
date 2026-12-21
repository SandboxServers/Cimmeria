// W4-03 (D-FW54): an approval covers the issue title too, so a title edit needs re-approval.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inputHash, approvalRecord, checkApproval } from '../../cimmeria/approval.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';

const policy = loadPolicy({ FACTORY_MODE: 'triage' });
const BODY = 'After dying and respawning, the ability bar keeps the old cooldown timers.';

test('inputHash changes when only the title changes', () => {
  assert.notEqual(inputHash('b', 'Title'), inputHash('b', 'Other'));
});

test('inputHash trims the title before hashing it', () => {
  assert.equal(inputHash('b', '  Title '), inputHash('b', 'Title'));
});

test('checkApproval refuses a record approved under an older title', () => {
  const record = approvalRecord({ body: 'b', title: 'Old' }, 'triage', policy);
  const refusal = checkApproval(record, { issue: { body: 'b', title: 'New', state: 'open' }, generation: 1, current: 1, policy, approverHolds: true });
  assert.equal(refusal?.code, 'STALE_APPROVAL');
});

test('checkApproval accepts a record whose title is unchanged', () => {
  const record = approvalRecord({ body: BODY, title: 'Old' }, 'triage', policy);
  const refusal = checkApproval(record, { issue: { body: BODY, title: 'Old', state: 'open' }, generation: 1, current: 1, policy, approverHolds: true });
  assert.equal(refusal, null);
});
