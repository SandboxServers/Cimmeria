import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OUTCOMES, PRESERVED, LEGACY, normalizeOutcome, isCompleted, isPreserved, permissionDenied, decideOutcome, sanitize, describe,
} from '../lib/outcome.mjs';

const WORKFLOW_REFUSAL = "! [remote rejected] factory/issue-59 -> factory/issue-59 (refusing to allow a GitHub App to create or update workflow `.github/workflows/factory.yml` without `workflows` permission)";

test('the vocabulary is exactly the ten outcomes, in the table order (infrastructure_failed last, #93)', () => {
  assert.deepEqual([...OUTCOMES], [
    'completed', 'blocked', 'rejected', 'stale', 'cancelled', 'agent_failed', 'validation_failed', 'publication_failed', 'permission_denied',
    'infrastructure_failed',
  ]);
  assert.equal(Object.isFrozen(OUTCOMES), true);
});

test('each of the ten outcomes is reached by decideOutcome from its own state', () => {
  const cases = {
    completed: { hasResult: true, resultValid: true, bundleValid: true },
    blocked: { stopped: true },
    rejected: { rejected: true, hasResult: true },
    stale: { hasResult: true, resultValid: true, bundleValid: true, stale: 'PR head moved from abc to def' },
    cancelled: { cancelled: true },
    agent_failed: { agent: 'failed' },
    validation_failed: { hasResult: true, resultValid: false },
    publication_failed: { hasResult: true, resultValid: true, bundleValid: true, publishFailed: true, errorText: 'fatal: unable to access the remote' },
    permission_denied: { hasResult: true, resultValid: true, bundleValid: true, publishFailed: true, errorText: WORKFLOW_REFUSAL },
    infrastructure_failed: { infra: 'workspace_corrupt', stopped: true, agent: 'failed' },
  };
  assert.deepEqual(Object.keys(cases).sort(), [...OUTCOMES].sort());
  for (const [want, state] of Object.entries(cases)) assert.equal(decideOutcome(state), want, want);
});

test('permission_denied beats publication_failed when the push was refused for the workflows permission', () => {
  const s = { hasResult: true, resultValid: true, bundleValid: true, publishFailed: true, errorText: WORKFLOW_REFUSAL };
  assert.equal(decideOutcome(s), 'permission_denied');
  assert.equal(decideOutcome({ ...s, errorText: 'network unreachable' }), 'publication_failed');
});

test('stale beats publication_failed: a moved head is the reason, not the failed push', () => {
  const s = { hasResult: true, resultValid: true, bundleValid: true, publishFailed: true, errorText: 'rejected' };
  assert.equal(decideOutcome({ ...s, stale: 'head moved' }), 'stale');
  assert.equal(decideOutcome(s), 'publication_failed');
});

test('cancelled and rejected come before anything else the run left behind', () => {
  assert.equal(decideOutcome({ cancelled: true, publishFailed: true, errorText: WORKFLOW_REFUSAL, hasResult: true }), 'cancelled');
  assert.equal(decideOutcome({ rejected: true, stopped: true }), 'rejected');
});

test('a stop before the model call is blocked, even though no result exists', () => {
  assert.equal(decideOutcome({ stopped: true, hasResult: false }), 'blocked');
});

test('an agent-reported blocker is blocked, and a failed agent is agent_failed even with a result on disk', () => {
  assert.equal(decideOutcome({ agentReport: 'blocked', hasResult: true, resultValid: true }), 'blocked');
  assert.equal(decideOutcome({ agent: 'failed', hasResult: true, resultValid: true }), 'agent_failed');
});

test('no result and no stop means no structured output: agent_failed', () => {
  assert.equal(decideOutcome({}), 'agent_failed');
  assert.equal(decideOutcome(undefined), 'agent_failed');
  assert.equal(decideOutcome(null), 'agent_failed');
});

test('an invalid result or bundle is validation_failed and wins over stale and publication', () => {
  assert.equal(decideOutcome({ hasResult: true, resultValid: true, bundleValid: false, stale: 'moved' }), 'validation_failed');
  assert.equal(decideOutcome({ hasResult: true, resultValid: false, publishFailed: true }), 'validation_failed');
});

test('a clean run with nothing failing is completed; unknown validity is not a failure', () => {
  assert.equal(decideOutcome({ hasResult: true }), 'completed');
  assert.equal(decideOutcome({ hasResult: true, agent: 'ok', publishFailed: false }), 'completed');
});

test('the legacy ledger values map to the new names: result, stopped, failed', () => {
  assert.deepEqual(LEGACY, { result: 'completed', stopped: 'blocked', failed: 'agent_failed' });
  assert.equal(normalizeOutcome('result'), 'completed');
  assert.equal(normalizeOutcome('stopped'), 'blocked');
  assert.equal(normalizeOutcome('failed'), 'agent_failed');
});

test('normalizeOutcome passes the ten through and returns null for anything else', () => {
  for (const o of OUTCOMES) assert.equal(normalizeOutcome(o), o);
  for (const v of ['error', 'ok', '', 'Completed', undefined, null, 42]) assert.equal(normalizeOutcome(v), null, String(v));
});

test('isCompleted and isPreserved read through the legacy names too', () => {
  assert.equal(isCompleted('result'), true);
  assert.equal(isCompleted('completed'), true);
  assert.equal(isCompleted('stopped'), false);
  assert.equal(isCompleted(undefined), false);
  assert.deepEqual(PRESERVED, ['publication_failed', 'permission_denied']);
  assert.equal(isPreserved('publication_failed'), true);
  assert.equal(isPreserved('permission_denied'), true);
  assert.equal(isPreserved('agent_failed'), false);
  assert.equal(isPreserved('result'), false);
});

test('permissionDenied recognises the workflows refusal and HTTP 403, and nothing else', () => {
  assert.equal(permissionDenied(WORKFLOW_REFUSAL), true);
  assert.equal(permissionDenied('without workflows permission'), true);
  assert.equal(permissionDenied('remote: Permission to x denied. HTTP 403'), true);
  assert.equal(permissionDenied('request failed with status: 403'), true);
  assert.equal(permissionDenied('403 Forbidden'), true);
  assert.equal(permissionDenied('error at line 403 of factory.mjs'), false);
  assert.equal(permissionDenied('fatal: could not resolve host'), false);
  assert.equal(permissionDenied(''), false);
  assert.equal(permissionDenied(undefined), false);
});

test('sanitize removes links, tokens, markup and mentions, and cuts long text', () => {
  const raw = 'failed at https://github.com/o/r/actions/runs/1 with ghs_abcdefghijklmnop1234 and <!-- cimmeria-factory:hop=1 --> cc @someone, key 0123456789abcdef0123456789abcdef0123';
  const s = sanitize(raw);
  assert.doesNotMatch(s, /https?:/);
  assert.doesNotMatch(s, /ghs_/);
  assert.doesNotMatch(s, /<!--|-->/);
  assert.doesNotMatch(s, /@someone/);
  assert.match(s, /\[link\]/);
  assert.match(s, /\[token\]/);
  assert.equal(sanitize('word '.repeat(100)).length, 240);
  assert.equal(sanitize('x'.repeat(500)), '[token]', 'an unbroken opaque string is a token, not text');
  assert.equal(sanitize('a\n\n  b\tc'), 'a b c');
  assert.equal(sanitize(null), '');
});

test('sanitize removes Bearer tokens and github_pat_ tokens', () => {
  assert.doesNotMatch(sanitize('Authorization: Bearer abc.def.ghi'), /abc\.def/);
  assert.doesNotMatch(sanitize('token github_pat_11AAAAAA_secret'), /github_pat_11/);
});

test('describe gives the head line, the next step and the preserved flag for each outcome', () => {
  for (const o of OUTCOMES) {
    const d = describe(o, { agent: 'cpp-implementer' });
    assert.equal(d.outcome, o);
    assert.equal(d.preserved, isPreserved(o));
    assert.match(d.head, new RegExp(`^\\S+ \\*\\*cpp-implementer\\*\\* \`${o}\`: `));
    if (o === 'completed') assert.equal(d.next, null);
    else assert.match(d.next, /^\*\*Next step:\*\* /);
  }
});

test('describe names the republish step and the expiry date for a publication failure', () => {
  const d = describe('publication_failed', { agent: 'cpp-implementer', detail: 'push refused at https://github.com/o/r', expires: '2026-12-29' });
  assert.match(d.head, /GitHub refused a write/);
  assert.match(d.head, /\[link\]/);
  assert.doesNotMatch(d.head, /github\.com/);
  assert.match(d.next, /republish --run <run-id>/);
  assert.match(d.next, /expires 2026-12-29/);
});

test('describe for permission_denied says which permission, and can point at the issue that tracks it', () => {
  const d = describe('permission_denied', { agent: 'cpp-implementer', see: '#60' });
  assert.match(d.head, /`workflows` permission/);
  assert.match(d.next, /\(see #60\)/);
  assert.match(d.next, /republish --run/);
});

test('describe rejects an unknown outcome rather than inventing one', () => {
  assert.throws(() => describe('result'), /unknown outcome/);
  assert.throws(() => describe('error'), /unknown outcome/);
});

test('describe sanitizes the detail before it reaches the page, and caps it', () => {
  const raw = `${WORKFLOW_REFUSAL} see https://example.com/x <!-- hidden --> @maintainer ghs_abcdefghijklmnop1234`;
  const d = describe('permission_denied', { agent: 'cpp-implementer', detail: raw });
  assert.doesNotMatch(d.head, /example\.com/);
  assert.doesNotMatch(d.head, /<!--/);
  assert.doesNotMatch(d.head, /@maintainer/);
  assert.doesNotMatch(d.head, /ghs_/);
  assert.match(d.head, /\[link\]/);
  const long = describe('publication_failed', { agent: 'cpp-implementer', detail: 'word '.repeat(200) });
  assert.ok(long.head.length < 400, 'the detail is capped at the sanitize limit');
});

test('an infrastructure failure is never agent_failed, blocked or validation_failed (#93)', () => {
  assert.equal(decideOutcome({ infra: 'disk_low', stopped: true }), 'infrastructure_failed');
  assert.equal(decideOutcome({ infra: 'stale_process', agent: 'failed', hasResult: false }), 'infrastructure_failed');
  assert.equal(decideOutcome({ infra: 'port_conflict', agentReport: 'blocked', hasResult: true, resultValid: true }), 'infrastructure_failed');
  assert.equal(decideOutcome({ infra: 'lore_behind', resultValid: false, hasResult: true }), 'infrastructure_failed');
  assert.equal(decideOutcome({ cancelled: true, infra: 'disk_low' }), 'cancelled');
});

test('infrastructure_failed is not preserved and has its own plain-words copy (#93)', () => {
  assert.equal(isPreserved('infrastructure_failed'), false);
  const fx = describe('infrastructure_failed', { agent: 'content-builder' });
  assert.match(fx.head, /`infrastructure_failed`/);
  assert.match(fx.next, /retries once on another runner/);
});
