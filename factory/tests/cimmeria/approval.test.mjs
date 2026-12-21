// FR-34.2 (C19): an approval holds only for the input, policy, approver and scope it covered. Each checkApproval
// branch is tested in the order of § C19, and the record is the one route stamps on the admitted subject.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inputHash, policyVersion, approvalRecord, checkApproval, approvalEvidence } from '../../cimmeria/approval.mjs';

const policy = JSON.parse(readFileSync(fileURLToPath(new URL('../../cimmeria/policy.json', import.meta.url)), 'utf8'));
const HEX16 = /^[0-9a-f]{16}$/;
const BODY = 'After dying and respawning, the ability bar keeps the old cooldown timers.';
const TITLE = 'Cooldown timers reset on respawn';
const record = approvalRecord({ body: BODY, title: TITLE }, 'triage', policy);
const base = { issue: { state: 'open', title: TITLE, body: BODY }, generation: 7, current: 7, policy, approverHolds: true };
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
  assert.equal(record.inputHash, inputHash(BODY, TITLE));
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
  const r = checkApproval(record, { ...base, issue: { state: 'open', title: TITLE, body: `${BODY}  \r\n` } });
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

// C26 (FR-48, D-FR30): approval-time evidence. The earliest bot claim wins, then a labeled opt-in body, then an opened
// payload carrying the label; anything else is null, which admit refuses as UNAUTHORIZED_APPROVAL.
const OPT_IN = policy.optInLabel;
const CLAIM_INPUT = 'a1b2c3d4e5f60718';
const labeledPayload = (name, body = BODY) => ({ action: 'labeled', label: { name }, issue: { title: TITLE, body, labels: [{ name: OPT_IN }] } });

test('approvalEvidence picks the earliest claim (lowest id first) over the payload', () => {
  const claims = [{ id: 5, input: CLAIM_INPUT }, { id: 9, input: 'ffffffffffffffff' }];
  assert.deepEqual(approvalEvidence({ event: 'issues', payload: labeledPayload(OPT_IN, 'other body'), claims, policy }), { inputHash: CLAIM_INPUT, source: 'claim' });
});

test('approvalEvidence skips a claim whose input is not 16 lowercase hex', () => {
  const claims = [{ id: 1, input: 'NOT-HEX' }, { id: 2, input: CLAIM_INPUT }];
  assert.deepEqual(approvalEvidence({ event: 'issues', payload: labeledPayload(OPT_IN), claims, policy }), { inputHash: CLAIM_INPUT, source: 'claim' });
});

test('approvalEvidence uses a labeled opt-in payload body without a claim', () => {
  assert.deepEqual(approvalEvidence({ event: 'issues', payload: labeledPayload(OPT_IN), claims: [], policy }), { inputHash: inputHash(BODY, TITLE), source: 'labeled' });
});

test('approvalEvidence uses an opened payload that carries the opt-in label', () => {
  const payload = { action: 'opened', issue: { title: TITLE, body: BODY, labels: [{ name: OPT_IN }] } };
  assert.deepEqual(approvalEvidence({ event: 'issues', payload, claims: [], policy }), { inputHash: inputHash(BODY, TITLE), source: 'opened' });
});

test('approvalEvidence is null for edited and reopened deliveries without a claim', () => {
  const issue = { body: BODY, labels: [{ name: OPT_IN }] };
  assert.equal(approvalEvidence({ event: 'issues', payload: { action: 'edited', changes: { title: {} }, issue }, claims: [], policy }), null);
  assert.equal(approvalEvidence({ event: 'issues', payload: { action: 'reopened', issue }, claims: [], policy }), null);
});

test('approvalEvidence is null for an opened payload without the label, and for a labeled delivery of another label', () => {
  assert.equal(approvalEvidence({ event: 'issues', payload: { action: 'opened', issue: { body: BODY, labels: [] } }, claims: [], policy }), null);
  assert.equal(approvalEvidence({ event: 'issues', payload: labeledPayload('needs-spec'), claims: [], policy }), null);
});

// D-FW60: a labeled or opened delivery vouches only for the generation its sender created.
test('approvalEvidence refuses a labeled delivery whose sender is not the generation actor', () => {
  const payload = { ...labeledPayload(OPT_IN), sender: { login: 'someone-else' } };
  assert.equal(approvalEvidence({ event: 'issues', payload, claims: [], policy, actor: 'approver-a' }), null);
});

test('approvalEvidence accepts the actor in another case, for labeled and opened deliveries', () => {
  const labeled = { ...labeledPayload(OPT_IN), sender: { login: 'Approver-A' } };
  assert.deepEqual(approvalEvidence({ event: 'issues', payload: labeled, claims: [], policy, actor: 'approver-a' }), { inputHash: inputHash(BODY, TITLE), source: 'labeled' });
  const opened = { action: 'opened', sender: { login: 'APPROVER-A' }, issue: { title: TITLE, body: BODY, labels: [{ name: OPT_IN }] } };
  assert.deepEqual(approvalEvidence({ event: 'issues', payload: opened, claims: [], policy, actor: 'approver-a' }), { inputHash: inputHash(BODY, TITLE), source: 'opened' });
});

test('approvalEvidence lets a claim input win whatever the sender', () => {
  const payload = { ...labeledPayload(OPT_IN), sender: { login: 'someone-else' } };
  assert.deepEqual(approvalEvidence({ event: 'issues', payload, claims: [{ id: 1, input: CLAIM_INPUT }], policy, actor: 'approver-a' }), { inputHash: CLAIM_INPUT, source: 'claim' });
});
