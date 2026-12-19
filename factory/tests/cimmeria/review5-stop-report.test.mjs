// AR5.3 (C31, D-FR46, Borrow): the stop report and the success guard. The report is pure: no file, no clock, no model
// call. `success` is true only for a completed run that was neither deferred, nor stopped mid-publication, nor halted.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OUTCOMES } from '../../lib/outcome.mjs';
import { RESUME_ACTIONS, STOP_WHERE, stopReport } from '../../cimmeria/stop-report.mjs';

const DEFERRED_CASES = [
  ['deferred: PAUSED factory is paused (FACTORY_PAUSED variable)', 'unpause'],
  ['deferred: API budget exhausted', 'wait'],
  ['deferred: generation 7 already completed', 'none'],
  ['deferred: claim 5 lost to 2', 'recover'],
  ['deferred: claim unreadable: GET /x -> 502: Bad Gateway', 'retry'],
  ['deferred: STALE_APPROVAL issue body changed', 'reapprove'],
  ['deferred: no execution claim', 'human'],
  ['deferred: offline run refused in triage mode', 'human'],
  ['deferred: UNAUTHORIZED_APPROVAL actor lacks permission', 'reapprove'],
  ['deferred: NOT_OPTED_IN repo', 'reapprove'],
  ['deferred: PAUSED pre-model check failed: GET /x -> 502: Bad Gateway', 'retry'],
  ["deferred: PAUSED pre-model check failed: Cannot read properties of undefined (reading 'id')", 'human'],
  ['deferred: claim unreadable: GET /x -> 502: Bad Gateway, token expired', 'retry'],
];

test('AR5.3 only a completed run succeeds', () => {
  for (const outcome of OUTCOMES) {
    assert.equal(stopReport({ outcome }).success, outcome === 'completed', outcome);
  }
});

test('AR5.3 a deferred run that finalized completed is not a success', () => {
  const report = stopReport({ outcome: 'completed', deferred: 'deferred: claim 5 expired', hasResult: true });
  assert.equal(report.success, false);
  assert.equal(report.what, 'completed (deferred)');
  assert.equal(report.where, 'publication');
  assert.equal(report.resume, 'recover');
  assert.equal(report.modelCall, false);
});

test('AR5.3 a publication stopped at completion is not a success', () => {
  const report = stopReport({
    outcome: 'completed',
    publication: { sent: 1, stoppedAt: 'completion', reason: 'execution claim expired before completion' },
    hasResult: true,
  });
  assert.equal(report.success, false);
  assert.equal(report.where, 'completion');
  assert.equal(report.resume, 'recover');
  assert.ok(report.evidence.includes('publication: sent 1, stopped at completion'));
});

test('AR5.3 exhausted fix rounds are never a success', () => {
  const report = stopReport({ outcome: 'completed', halted: true });
  assert.equal(report.success, false);
  assert.equal(report.resume, 'human');
});

test('AR5.3 a budget-exhausted checkpoint is not a success', () => {
  const report = stopReport({ outcome: 'blocked', stopReason: 'budget_exhausted: error_max_turns' });
  assert.equal(report.success, false);
  assert.equal(report.where, 'pre-model');
  assert.equal(report.resume, 'human');
});

test('AR5.3 an unknown outcome is not a success', () => {
  for (const outcome of ['done', '', undefined, 'COMPLETED']) {
    const report = stopReport({ outcome });
    assert.equal(report.success, false, String(outcome));
    assert.equal(report.what, 'unknown', String(outcome));
    assert.equal(report.resume, 'human', String(outcome));
    assert.equal(report.why, 'unknown outcome', String(outcome));
  }
});

test('AR5.3 deferred reasons map to resume actions', () => {
  for (const [reason, resume] of DEFERRED_CASES) {
    const report = stopReport({ outcome: 'blocked', deferred: reason, stopReason: reason });
    assert.equal(report.resume, resume, reason);
    assert.equal(report.where, 'pre-model', reason);
  }
  const budget = stopReport({ outcome: 'blocked', deferred: 'deferred: API budget exhausted', stopReason: 'deferred: API budget exhausted' });
  assert.equal(budget.automatic.by.cls, 'github_rate_limited');
  assert.equal(budget.automatic.by.action, 'hold');
  assert.equal(budget.automatic.recovery, false);
});

test('AR5.3 a claim read that failed after a possible write does not retry', () => {
  const reason = 'deferred: claim unreadable: GET /x -> 502: Bad Gateway';
  const unknownWrite = stopReport({ outcome: 'completed', deferred: reason });
  assert.equal(unknownWrite.resume, 'human');
  assert.equal(unknownWrite.automatic.recovery, false);

  const noWrite = stopReport({ outcome: 'completed', deferred: reason,
    publication: { sent: 0, stoppedAt: 'write', reason: 'x' } });
  assert.equal(noWrite.resume, 'retry');
});

test('AR5.3 an infrastructure failure retries only with a transient class', () => {
  const retried = stopReport({ outcome: 'infrastructure_failed', transient: { cls: 'github_unavailable', attempt: 1 } });
  assert.equal(retried.resume, 'retry');
  assert.equal(retried.automatic.recovery, true);
  assert.equal(retried.automatic.by.action, 'retry');
  assert.equal(retried.automatic.by.retryAfterSeconds, 60);

  const unclassified = stopReport({ outcome: 'infrastructure_failed', transient: null });
  assert.equal(unclassified.resume, 'human');
  assert.equal(unclassified.automatic.recovery, false);
  // C31 written (wave 7b ruling): a pre-model stop with writes on record never retries on its own.
  const transient = { cls: 'github_unavailable', attempt: 1 };
  const afterWrites = stopReport({ outcome: 'infrastructure_failed', transient,
    publication: { sent: 3, stoppedAt: 'finalize', reason: 'x' } });
  assert.equal(afterWrites.resume, 'human');
  assert.equal(afterWrites.automatic.recovery, false);
  assert.equal(afterWrites.automatic.by.action, 'human');
  const nothingSent = stopReport({ outcome: 'infrastructure_failed', transient,
    publication: { sent: 0, stoppedAt: 'finalize', reason: 'x' } });
  assert.equal(nothingSent.resume, 'retry');
});

test('AR5.3 a held Claude failure waits for a human, not a timer', () => {
  const held = (cls) => stopReport({ outcome: 'infrastructure_failed', transient: { cls, attempt: 1 } }).resume;
  assert.equal(held('subscription_exhausted'), 'human');
  assert.equal(held('claude_auth_expired'), 'human');
  assert.equal(held('github_rate_limited'), 'wait');
});

test('AR5.3 modelCall follows the resume action and the saved result', () => {
  assert.equal(stopReport({ outcome: 'agent_failed' }).modelCall, true);
  assert.equal(stopReport({ outcome: 'publication_failed', hasResult: true }).modelCall, false);
  assert.equal(stopReport({ outcome: 'blocked', deferred: 'deferred: PAUSED factory is paused', stopReason: 'x',
    hasResult: false }).modelCall, true);
  assert.deepEqual(stopReport({ outcome: 'blocked', stopReason: 'x', hasResult: true }).evidence,
    ['run.json', 'stop.json', 'result.json']);
  assert.deepEqual(stopReport({ outcome: 'agent_failed' }).evidence, ['run.json']);
  assert.equal(stopReport({ outcome: 'rejected' }).modelCall, true);
  assert.ok(stopReport({ outcome: 'agent_failed' }).why.startsWith('`agent_failed`:'));
});

test('AR5.3 every field is in its closed set', () => {
  const inputs = [
    ...OUTCOMES.map((outcome) => ({ outcome })),
    ...OUTCOMES.map((outcome) => ({ outcome, hasResult: true, halted: true })),
    ...DEFERRED_CASES.map(([reason]) => ({ outcome: 'blocked', deferred: reason, stopReason: reason })),
    { outcome: 'infrastructure_failed', transient: { cls: 'github_rate_limited', attempt: 1 } },
    { outcome: 'completed', publication: { sent: 1, stoppedAt: 'completion', reason: 'x' } },
    { outcome: 'completed', publication: { sent: 1, stoppedAt: 'write', reason: 'x' } },
  ];
  for (const input of inputs) {
    const report = stopReport(input);
    assert.ok(STOP_WHERE.includes(report.where), `where ${report.where}`);
    assert.ok(RESUME_ACTIONS.includes(report.resume), `resume ${report.resume}`);
  }

  const routes = [
    [{ outcome: 'completed', publication: { sent: 1, stoppedAt: 'write', reason: 'x' } }, 'publication', 'recover'],
    [{ outcome: 'completed', publication: { sent: 1, stoppedAt: 'completion', reason: 'execution claim expired before completion' } }, 'completion', 'recover'],
    [{ outcome: 'completed', publication: { sent: 1, stoppedAt: 'completion', reason: 'factory PAUSED' } }, 'completion', 'unpause'],
    [{ outcome: 'completed', publication: { sent: 1, stoppedAt: 'completion', reason: 'claim unreadable' } }, 'completion', 'wait'],
    [{ outcome: 'completed', publication: { sent: 1, stoppedAt: 'completion', reason: 'lease changed' } }, 'completion', 'reapprove'],
    [{ outcome: 'completed', halted: true }, 'admission', 'human'],
    [{ outcome: 'completed' }, 'finalize', 'none'],
    [{ outcome: 'blocked' }, 'model', 'human'],
    [{ outcome: 'rejected' }, 'admission', 'reapprove'],
    [{ outcome: 'stale' }, 'result', 'none'],
    [{ outcome: 'cancelled' }, 'model', 'rerun'],
    [{ outcome: 'agent_failed' }, 'model', 'rerun'],
    [{ outcome: 'validation_failed' }, 'result', 'human'],
    [{ outcome: 'publication_failed' }, 'publication', 'recover'],
    [{ outcome: 'permission_denied' }, 'publication', 'human'],
    [{ outcome: 'infrastructure_failed' }, 'pre-model', 'human'],
  ];
  for (const [input, where, resume] of routes) {
    const report = stopReport(input);
    assert.equal(report.where, where, JSON.stringify(input));
    assert.equal(report.resume, resume, JSON.stringify(input));
  }
  const halted = stopReport({ outcome: 'completed', halted: true });
  assert.equal(halted.why, 'fix rounds exhausted (factory:halted)');
});

test('AR5.3 the why text is sanitized', () => {
  const secret = `ghp_${'A'.repeat(36)}`;
  const report = stopReport({ outcome: 'blocked', deferred: `deferred: no execution claim token ${secret}` });
  assert.ok(report.why.includes('[token]'));
  assert.ok(!report.why.includes(secret));
});
