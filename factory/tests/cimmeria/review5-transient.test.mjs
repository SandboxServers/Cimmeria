// AR5.2 (C30, D-FR45, Borrow): the transient classifier. Every decision is deterministic and makes no model call. The
// signature rows are data (SIGNATURES); the write gate and the hold release rules are the Borrow amendments.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SIGNATURES, TRANSIENT_CLASSES, classifyFailure, mayHaveWritten, transientDecision } from '../../cimmeria/transient.mjs';

const RETRYABLE_OUTAGE = ['github_unavailable', 'claude_unavailable'];
const RETRYABLE_RUNNER = ['checkout_failed', 'dependency_install_failed', 'artifact_transfer_failed'];
const decide = (cls, attempt, written) => transientDecision(written === undefined ? { cls, attempt } : { cls, attempt, written });

test('AR5.2 each signature row classifies one sample', () => {
  const samples = [
    ['GET /x -> 403: API rate limit exceeded', 'github', 'github_rate_limited'],
    ['Not logged in · Please run /login', 'model', 'claude_auth_expired'],
    ['Claude usage limit reached', 'model', 'subscription_exhausted'],
    ['API Error: 529 overloaded', 'model', 'claude_unavailable'],
    ['POST /x -> 502: Bad Gateway', 'github', 'github_unavailable'],
    ['fatal: unable to access the remote', 'checkout', 'checkout_failed'],
    ['npm ERR! network ETIMEDOUT', 'install', 'dependency_install_failed'],
    ['Unable to download artifact', 'artifact', 'artifact_transfer_failed'],
    ['segmentation fault', 'model', 'unknown'],
  ];
  assert.ok(Object.isFrozen(SIGNATURES));
  assert.equal(SIGNATURES.length, 8);
  for (const [text, phase, cls] of samples) assert.equal(classifyFailure({ text, phase }), cls, text);
});

test('AR5.2 a model-phase network error is a Claude outage, not a GitHub one', () => {
  assert.equal(classifyFailure({ text: 'read ECONNRESET', phase: 'model' }), 'claude_unavailable');
  assert.equal(classifyFailure({ text: 'read ECONNRESET', phase: 'github' }), 'github_unavailable');
  assert.equal(classifyFailure({ text: 'x', status: 429, phase: 'model' }), 'github_rate_limited');
  assert.equal(classifyFailure({ text: 'x', status: 503, phase: 'github' }), 'github_unavailable');
  assert.equal(classifyFailure({ text: 'x', status: 500 }), 'github_unavailable');
  assert.equal(classifyFailure({ text: 'read ECONNRESET' }), 'github_unavailable');
  assert.equal(classifyFailure({ text: 'Not logged in', phase: 'github' }), 'unknown');
  assert.equal(classifyFailure({ text: 'usage limit reached', phase: 'github' }), 'unknown');
  assert.equal(classifyFailure({ text: 'npm ERR! network', phase: 'github' }), 'unknown');
  assert.equal(classifyFailure({ text: 'unable to upload artifact', phase: 'github' }), 'unknown');
  assert.equal(classifyFailure({ text: 'GET /x -> 429: rate limit; Not logged in', phase: 'model' }), 'github_rate_limited');
});

test('AR5.2 subscription exhaustion wins over an outage signature', () => {
  assert.equal(classifyFailure({ text: 'usage limit reached; API overloaded', phase: 'model' }), 'subscription_exhausted');
});

test('AR5.2 retryable classes retry twice, then hold or go to a human', () => {
  for (const cls of RETRYABLE_OUTAGE) {
    assert.deepEqual(decide(cls, 1, false), { cls, action: 'retry', attempt: 1, maxAttempts: 3, retryAfterSeconds: 60, release: null, modelCalls: 0 });
    assert.equal(decide(cls, 2, false).retryAfterSeconds, 300);
    assert.deepEqual(decide(cls, 3, false), { cls, action: 'hold', attempt: 3, maxAttempts: 3, retryAfterSeconds: null, release: 'human', modelCalls: 0 });
  }
  for (const cls of RETRYABLE_RUNNER) {
    assert.equal(decide(cls, 1, false).action, 'retry');
    assert.equal(decide(cls, 1, false).retryAfterSeconds, 60);
    assert.equal(decide(cls, 2, false).retryAfterSeconds, 300);
    assert.deepEqual(decide(cls, 3, false), { cls, action: 'human', attempt: 3, maxAttempts: 3, retryAfterSeconds: null, release: null, modelCalls: 0 });
  }
});

test('AR5.2 rate limits and exhausted subscriptions hold with no retry', () => {
  for (const attempt of [1, 5]) {
    assert.deepEqual(decide('github_rate_limited', attempt), { cls: 'github_rate_limited', action: 'hold', attempt, maxAttempts: 3, retryAfterSeconds: null, release: 'time', modelCalls: 0 });
    assert.deepEqual(decide('subscription_exhausted', attempt), { cls: 'subscription_exhausted', action: 'hold', attempt, maxAttempts: 3, retryAfterSeconds: null, release: 'human', modelCalls: 0 });
  }
});

test('AR5.2 an expired Claude login holds until a human', () => {
  for (const attempt of [1, 5]) {
    assert.deepEqual(decide('claude_auth_expired', attempt, false), { cls: 'claude_auth_expired', action: 'hold', attempt, maxAttempts: 3, retryAfterSeconds: null, release: 'human', modelCalls: 0 });
  }
  assert.equal(classifyFailure({ text: 'Not logged in · Please run /login; usage limit reached', phase: 'model' }), 'claude_auth_expired');
});

test('AR5.2 no automatic retry after a possible write', () => {
  for (const written of [undefined, true]) {
    assert.deepEqual(decide('github_unavailable', 1, written), { cls: 'github_unavailable', action: 'human', attempt: 1, maxAttempts: 3, retryAfterSeconds: null, release: null, modelCalls: 0 });
  }
});

test('AR5.2 a write is assumed unless nothing was sent', () => {
  assert.equal(mayHaveWritten(), true);
  assert.equal(mayHaveWritten({}), true);
  assert.equal(mayHaveWritten({ writes: [] }), false);
  assert.equal(mayHaveWritten({ writes: [{ op: 'comment' }] }), true);
  assert.equal(mayHaveWritten({ publication: { sent: 0, stoppedAt: 'write', reason: 'x' } }), false);
  assert.equal(mayHaveWritten({ publication: { sent: 2, stoppedAt: 'completion', reason: 'x' } }), true);
});

test('AR5.2 unknown goes to a human', () => {
  assert.equal(classifyFailure({ text: '', phase: null }), 'unknown');
  for (const attempt of [1, 3]) {
    assert.deepEqual(decide('unknown', attempt, false), { cls: 'unknown', action: 'human', attempt, maxAttempts: 3, retryAfterSeconds: null, release: null, modelCalls: 0 });
  }
});

test('AR5.2 no decision spends a model call', () => {
  for (const cls of TRANSIENT_CLASSES) {
    for (const attempt of [1, 2, 3, 4]) {
      const d = decide(cls, attempt, false);
      assert.equal(d.modelCalls, 0, `${cls} ${attempt}`);
      assert.equal(d.maxAttempts, 3);
    }
  }
});

test('AR5.2 a bad class or attempt throws', () => {
  assert.throws(() => decide('nope', 1), TypeError);
  for (const attempt of [0, 1.5, '2']) assert.throws(() => decide('github_unavailable', attempt), TypeError, String(attempt));
});

test('AR5.2 the module is pure', () => {
  const src = readFileSync(new URL('../../cimmeria/transient.mjs', import.meta.url), 'utf8');
  for (const token of ['node:fs', 'node:child_process', 'fetch(', 'FACTORY_NOW', 'Date.now']) {
    assert.equal(src.includes(token), false, token);
  }
});
