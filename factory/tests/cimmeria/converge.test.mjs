// Convergence (C13, FR-33): the effect key, converge against the live issue, and the replay, conflict and
// failed-write cases run through runTrace.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { effectKey, effectMarker, converge } from '../../cimmeria/converge.mjs';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { runTrace } from '../../cimmeria/trace.mjs';

const TRACES = fileURLToPath(new URL('../fixtures/cimmeria/traces/', import.meta.url));
const PUBLISH = fileURLToPath(new URL('../fixtures/cimmeria/publish/', import.meta.url));
const load = (dir, name) => JSON.parse(readFileSync(join(dir, name), 'utf8'));
const policy = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' });
const subject = { type: 'issue', number: 12, generation: { id: 1 } };
const base = { repo: 'fixture/cimmeria', subject, agent: 'triage', op: 'comment', ordinal: 0 };

test('effectKey is a stable 16-hex key that changes with the approval generation', () => {
  const key = effectKey(base);
  assert.match(key, /^[0-9a-f]{16}$/);
  assert.equal(effectKey({ ...base }), key);
  assert.notEqual(effectKey({ ...base, subject: { ...subject, generation: { id: 2 } } }), key);
  assert.notEqual(effectKey({ ...base, ordinal: 1 }), key);
});

test('a fresh bug issue forwards 3 writes: the claim, the comment and addLabels', async () => {
  const out = await runTrace(load(TRACES, 'triage-opted-in.json'));
  assert.equal(out.summary.forwarded, 3);
});

test('converge-conflict: an issue carrying kind:chore forwards 4 writes (claim, comment, removeLabel, addLabels)', async () => {
  const out = await runTrace(load(PUBLISH, 'converge-conflict.json'));
  assert.equal(out.summary.forwarded, 4);
  const apply = out.runs[0].steps.find((s) => s.step === 'apply');
  assert.deepEqual(apply.writes.map((w) => w.op), ['comment', 'removeLabel', 'addLabels']);
});

test('converge-replay: a second run of the same generation forwards no writes', async () => {
  const out = await runTrace(load(PUBLISH, 'converge-replay.json'));
  assert.equal(out.runs[0].steps.find((s) => s.step === 'apply').writes.filter((w) => w.sent).length, 2);
  assert.equal(out.runs[0].steps.find((s) => s.step === 'replay').writes.filter((w) => w.sent).length, 0);
});

test('failwrite-recovery: after the failed addLabels, the replay sends only that write', async () => {
  const out = await runTrace(load(PUBLISH, 'failwrite-recovery.json'));
  const replay = out.runs[0].steps.find((s) => s.step === 'replay');
  assert.deepEqual(replay.writes.filter((w) => w.sent).map((w) => w.op), ['addLabels']);
});

test('a marker comment by fixture-outsider does not suppress the comment', async () => {
  const fake = createFakeGitHub({
    issues: { 12: { labels: ['factory:opt-in'], comments: [] } },
  });
  const key = effectKey({ ...base, repo: fake.repo });
  fake.state.issues[12].comments.push({ id: 1, user: { login: 'fixture-outsider', type: 'User' }, body: `Looks done\n${effectMarker(key)}` });
  const out = await converge(fake, [{ op: 'comment', issue: 12, body: 'Triage' }], { subject, policy, agent: 'triage' });
  assert.equal(out.send.length, 1);
  assert.ok(out.send[0].body.endsWith(effectMarker(key)));
});

test('a label not in vocabulary.owned is never removed', async () => {
  const fake = createFakeGitHub({ issues: { 12: { labels: ['area:combat'], comments: [] } } });
  const out = await converge(fake, [{ op: 'removeLabel', issue: 12, label: 'area:combat' }], { subject, policy, agent: 'triage' });
  assert.deepEqual(out.send, []);
  assert.deepEqual(out.dropped.map((d) => d.reason), ['not factory-owned']);
});
