import test from 'node:test';
import assert from 'node:assert/strict';
import { wakeRecord, pinsRecord, baseRecord, failureRecord, errorClass } from '../lib/recorded.mjs';

const WAKE = {
  agent: 'cpp-implementer', hop: 2, event: 'issues.labeled', start: 4411,
  subject: { type: 'issue', number: 88, headRef: null, headSha: null, title: 'not recorded' },
};

test('wake.json records the wake, its round and start comment, and nothing else', () => {
  const w = wakeRecord(WAKE, { agent: 'cpp-implementer', round: 3 });
  assert.deepEqual(w, {
    agent: 'cpp-implementer', hop: 2, round: 3, event: 'issues.labeled', start: 4411,
    subject: { type: 'issue', number: 88, headRef: null, headSha: null },
  });
});

test('wake.json defaults the round to 0 and drops values that are not integers', () => {
  const w = wakeRecord({ hop: '2', subject: { type: 'pr', number: '9' }, start: 'x' }, { agent: 'review-fixer' });
  assert.equal(w.round, 0);
  assert.equal(w.hop, null);
  assert.equal(w.start, null);
  assert.equal(w.subject.number, null);
});

test('wake.json carries a PR head so a later republish can tell whether the PR moved', () => {
  const w = wakeRecord({ hop: 1, subject: { type: 'pr', number: 12, headRef: 'factory/issue-88', headSha: 'abc123' } }, { agent: 'review-fixer', round: 1 });
  assert.equal(w.subject.headRef, 'factory/issue-88');
  assert.equal(w.subject.headSha, 'abc123');
});

test('pins.json is empty without a contract', () => {
  assert.deepEqual(pinsRecord(undefined), {});
  assert.deepEqual(pinsRecord(null), {});
});

test('pins.json records the hashes of the brief, plan and amendments as resolved, not their bodies', () => {
  const pins = pinsRecord({
    ok: true,
    brief: { id: 7001, sha256: 'b'.repeat(64), body: 'the brief text', author: 'human' },
    plan: { id: 7002, sha256: 'p'.repeat(64), body: 'the plan text', author: 'human' },
    amendments: [{ id: 7100, sha256: 'a'.repeat(64), body: 'an amendment', author: 'human' }],
  });
  assert.deepEqual(pins, {
    brief: { id: 7001, sha256: 'b'.repeat(64) },
    plan: { id: 7002, sha256: 'p'.repeat(64) },
    amendments: [{ id: 7100, sha256: 'a'.repeat(64) }],
  });
  assert.doesNotMatch(JSON.stringify(pins), /the brief text|the plan text|an amendment/);
});

test('pins.json keeps empty slots for a spec without a plan', () => {
  const pins = pinsRecord({ ok: true, brief: { id: 1, sha256: 'x' }, plan: null, amendments: [] });
  assert.equal(pins.plan, null);
  assert.deepEqual(pins.amendments, []);
});

test('base.json records the remote tip, or null for a branch origin does not have yet', () => {
  assert.deepEqual(baseRecord('factory/issue-88', 'f00d'), { remote: 'factory/issue-88', tip: 'f00d' });
  assert.deepEqual(baseRecord('factory/issue-88', undefined), { remote: 'factory/issue-88', tip: null });
  assert.deepEqual(baseRecord('factory/issue-88', ''), { remote: 'factory/issue-88', tip: null });
});

test('failure.json names the step, its exit code and a class, never the raw message', () => {
  const secret = 'https://x-access-token:ghs_abcdefghijklmnop@github.com/owner/repo.git';
  const e = Object.assign(new Error(`git push failed: remote: ${secret} fatal: unable to access the repository`), { status: 128 });
  const f = failureRecord('push', e);
  assert.equal(f.step, 'push');
  assert.equal(f.exit_code, 128);
  assert.equal(f.error_class, 'git');
  assert.ok(Date.parse(f.at) > 0);
  const text = JSON.stringify(f);
  assert.doesNotMatch(text, /ghs_|x-access-token|github\.com|unable to access/);
});

test('failure.json exit code defaults to 1 for errors without a status', () => {
  assert.equal(failureRecord('apply', new Error('boom')).exit_code, 1);
  assert.equal(failureRecord('apply', Object.assign(new Error('boom'), { status: 0 })).exit_code, 1);
});

test('error classes name the failure without its words', () => {
  assert.equal(errorClass(new Error('! [remote rejected] main (refusing to allow a GitHub App to create or update workflow `.github/workflows/factory.yml` without `workflows` permission)')), 'permission_denied');
  assert.equal(errorClass(new Error('HTTP 403 forbidden')), 'permission_denied');
  assert.equal(errorClass(new Error('git push failed: ! [rejected] (non-fast-forward)')), 'push_rejected');
  assert.equal(errorClass(new Error('git bundle verify failed: bad bundle')), 'bundle');
  assert.equal(errorClass(new Error('docs-keeper may only change docs/, CLAUDE.md and watermark; refused: src/x.cpp')), 'validation');
  assert.equal(errorClass(new Error('something odd happened')), 'error');
  assert.equal(errorClass(undefined), 'error');
});
