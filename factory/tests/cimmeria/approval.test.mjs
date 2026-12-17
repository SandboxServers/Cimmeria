// FR-34.2 (C19): an approval holds only for the input, policy, approver and scope it covered. Each checkApproval
// branch is tested in the order of § C19, and the record is the one route stamps on the admitted subject.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inputHash, policyVersion, approvalRecord, checkApproval } from '../../cimmeria/approval.mjs';

const policy = JSON.parse(readFileSync(fileURLToPath(new URL('../../cimmeria/policy.json', import.meta.url)), 'utf8'));
const HEX16 = /^[0-9a-f]{16}$/;
const BODY = 'After dying and respawning, the ability bar keeps the old cooldown timers.';
const record = approvalRecord({ body: BODY }, 'triage', policy);
const base = { issue: { state: 'open', body: BODY }, generation: 7, current: 7, policy, approverHolds: true };
const addLabel = (labels) => ({ op: 'addLabels', method: 'POST', path: '/repos/{repo}/issues/12/labels', body: { labels } });
const removeLabel = (name) => ({ op: 'removeLabel', method: 'DELETE', path: `/repos/{repo}/issues/12/labels/${encodeURIComponent(name)}`, body: null });

test('inputHash ignores CRLF, trailing whitespace and trailing blank lines', () => {
  assert.equal(inputHash('line one  \r\nline two\t\r\n\r\n'), inputHash('line one\nline two'));
  assert.match(inputHash(BODY), HEX16);
});

test('inputHash changes when a word changes', () => {
  assert.notEqual(inputHash('the cooldown resets'), inputHash('the cooldown does not reset'));
});

test('policyVersion is a stable 16-hex digest of policy.json then paths.json', () => {
  assert.match(policyVersion(), HEX16);
  assert.equal(policyVersion(), policyVersion());
});

test('approvalRecord stamps the input hash, policy version and the triage scope', () => {
  assert.equal(record.inputHash, inputHash(BODY));
  assert.equal(record.policyVersion, policyVersion());
  assert.deepEqual(record.scope.ops, policy.triage.ops);
  assert.deepEqual(record.scope.addable, policy.vocabulary.addable);
  assert.deepEqual(record.scope.owned, policy.vocabulary.owned);
  assert.deepEqual(record.scope.paths, []);
});

test('C19 branch 1: a closed issue is STALE_APPROVAL, even when the generation also moved', () => {
  const r = checkApproval(record, { ...base, issue: { state: 'closed', body: BODY }, current: 8 });
  assert.deepEqual(r, { code: 'STALE_APPROVAL', reason: 'issue is closed' });
});

test('C19 branch 2: a generation that is not current is STALE_APPROVAL', () => {
  const r = checkApproval(record, { ...base, current: 8 });
  assert.deepEqual(r, { code: 'STALE_APPROVAL', reason: 'approval generation changed after route' });
});

test('C19 branch 2: a subject with no generation is STALE_APPROVAL, never a pass', () => {
  const r = checkApproval(record, { ...base, generation: null, current: null });
  assert.equal(r.code, 'STALE_APPROVAL');
  assert.equal(r.reason, 'no approval generation on the subject');
});

test('C19 branch 3: an issue body that changed after routing is STALE_APPROVAL', () => {
  const r = checkApproval(record, { ...base, issue: { state: 'open', body: `${BODY} Also the mount.` } });
  assert.deepEqual(r, { code: 'STALE_APPROVAL', reason: 'issue changed since approval' });
});

test('C19 branch 3: a body that differs only in CRLF and trailing spaces still passes', () => {
  const r = checkApproval(record, { ...base, issue: { state: 'open', body: `${BODY}  \r\n` } });
  assert.equal(r, null);
});

test('C19 branch 4: a policy that changed after approval is STALE_APPROVAL', () => {
  const r = checkApproval({ ...record, policyVersion: '0'.repeat(16) }, base);
  assert.deepEqual(r, { code: 'STALE_APPROVAL', reason: 'policy changed since approval' });
});

test('C19 branch 5: an approver who lost the role is UNAUTHORIZED_APPROVAL', () => {
  const r = checkApproval(record, { ...base, approverHolds: false });
  assert.equal(r.code, 'UNAUTHORIZED_APPROVAL');
});

test('C19 write checks: an op outside scope.ops is OP_NOT_ALLOWED', () => {
  const r = checkApproval(record, base, { op: 'close', method: 'PATCH', path: '/repos/{repo}/issues/12', body: { state: 'closed' } });
  assert.equal(r.code, 'OP_NOT_ALLOWED');
});

test('C19 write checks: an added label outside addable is LABEL_NOT_ALLOWED', () => {
  const r = checkApproval(record, base, addLabel(['kind:content']));
  assert.equal(r.code, 'LABEL_NOT_ALLOWED');
});

test('C19 write checks: a removed label outside owned is LABEL_NOT_ALLOWED', () => {
  const r = checkApproval(record, base, removeLabel('area:combat'));
  assert.equal(r.code, 'LABEL_NOT_ALLOWED');
});

test('C19 write checks: in-scope writes pass, and no write means only the approval is checked', () => {
  assert.equal(checkApproval(record, base, addLabel(['kind:bug'])), null);
  assert.equal(checkApproval(record, base, removeLabel('needs-spec')), null);
  assert.equal(checkApproval(record, base, null), null);
});

test('a missing approval record is STALE_APPROVAL, never a pass', () => {
  const r = checkApproval(undefined, base);
  assert.deepEqual(r, { code: 'STALE_APPROVAL', reason: 'no approval record on the subject' });
});
