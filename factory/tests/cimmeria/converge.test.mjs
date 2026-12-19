// Convergence (C13, FR-33): the effect key, converge against the live issue, and the replay, conflict and
// failed-write cases run through runTrace.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { effectKey, effectMarker, converge } from '../../cimmeria/converge.mjs';
import { completedBody } from '../../cimmeria/claim.mjs';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { runTrace } from '../../cimmeria/trace.mjs';
import { seedUnpaused } from './pause-seed.mjs';

const TRACES = fileURLToPath(new URL('../fixtures/cimmeria/traces/', import.meta.url));
const PUBLISH = fileURLToPath(new URL('../fixtures/cimmeria/publish/', import.meta.url));
const load = (dir, name) => seedUnpaused(JSON.parse(readFileSync(join(dir, name), 'utf8')), `${dir === PUBLISH ? 'publish' : 'traces'}/${name.replace(/\.json$/, '')}`);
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

test('converge-conflict: an issue carrying kind:chore forwards 4 writes (claim, removeLabel, addLabels, the claim PATCH)', async () => {
  const out = await runTrace(load(PUBLISH, 'converge-conflict.json'));
  assert.equal(out.summary.forwarded, 4);
  const apply = out.runs[0].steps.find((s) => s.step === 'apply');
  assert.deepEqual(apply.writes.map((w) => w.op), ['removeLabel', 'addLabels', 'updateComment']);
});

test('converge-replay: a second run of the same generation forwards no writes', async () => {
  const out = await runTrace(load(PUBLISH, 'converge-replay.json'));
  assert.equal(out.runs[0].steps.find((s) => s.step === 'apply').writes.filter((w) => w.sent).length, 2);
  assert.equal(out.runs[0].steps.find((s) => s.step === 'replay').writes.filter((w) => w.sent).length, 0);
});

test('failwrite-recovery: after the failed addLabels, the same run re-plans and sends the addLabels and the claim PATCH', async () => {
  const out = await runTrace(load(PUBLISH, 'failwrite-recovery.json'));
  // FR-33.5: a non-rejection write failure re-runs converge once, so the apply step sends what is still missing.
  const apply = out.runs[0].steps.find((s) => s.step === 'apply');
  assert.equal(apply.error, undefined);
  assert.deepEqual(apply.writes.filter((w) => w.sent).map((w) => w.op).slice(-2), ['addLabels', 'updateComment']);
  // The replay has nothing left to send (FR-33.4: the claim completes after the labels).
  const replay = out.runs[0].steps.find((s) => s.step === 'replay');
  assert.deepEqual(replay.writes.filter((w) => w.sent).map((w) => w.op), []);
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

// FR-33.4 (C20): labels first, the comment last, and the own claim completed by a PATCH of its comment.
const claimed = { ...subject, approval: { inputHash: 'abc123' }, claim: { id: 1000, attempt: 1 } };

test('N4 converge sends labels, then completes the claim by PATCH (FR-33.4)', async () => {
  const fake = createFakeGitHub({ issues: { 12: { labels: ['factory:opt-in', 'kind:chore'], comments: [] } } });
  await fake.req('POST', '/repos/{repo}/issues/12/comments', { body: 'Factory execution claimed.' });
  const plan = [{ op: 'comment', issue: 12, body: 'Triage' }, { op: 'removeLabel', issue: 12, label: 'kind:chore' }, { op: 'addLabels', issue: 12, labels: ['kind:bug'] }];
  const out = await converge(fake, plan, { subject: claimed, policy, agent: 'triage' });
  assert.deepEqual(out.send.map((e) => e.op), ['removeLabel', 'addLabels']);
  assert.equal(out.terminal.op, 'updateComment');
  assert.equal(out.terminal.id, 1000);
  assert.ok(out.terminal.body.includes(effectMarker(effectKey({ ...base, repo: fake.repo }))), 'the claim carries the triage effect marker');
  assert.match(out.terminal.body, /state=completed/);
});

test('N4 a plan with no claim posts its comment last', async () => {
  const fake = createFakeGitHub({ issues: { 12: { labels: ['factory:opt-in'], comments: [] } } });
  const out = await converge(fake, [{ op: 'comment', issue: 12, body: 'Triage' }, { op: 'addLabels', issue: 12, labels: ['kind:bug'] }], { subject, policy, agent: 'triage' });
  assert.deepEqual(out.send.map((e) => e.op), ['addLabels', 'comment']);
});

test('N4 a completed claim makes a replay forward 0', async () => {
  const fake = createFakeGitHub({ botLogin: policy.botLogin, issues: { 12: { labels: ['factory:opt-in'], comments: [] } } });
  const key = effectKey({ ...base, repo: fake.repo });
  const body = completedBody(claimed, 'triage', policy, `Triage\n${effectMarker(key)}`);
  await fake.req('POST', '/repos/{repo}/issues/12/comments', { body });
  const out = await converge(fake, [{ op: 'comment', issue: 12, body: 'Triage' }], { subject: claimed, policy, agent: 'triage' });
  assert.deepEqual(out.send, []);
  assert.deepEqual(out.dropped.map((d) => d.reason), ['already published']);
});

test('N4 a duplicate comment still completes the claim with "already published"', async () => {
  const fake = createFakeGitHub({ botLogin: policy.botLogin, issues: { 12: { labels: ['factory:opt-in'], comments: [] } } });
  await fake.req('POST', '/repos/{repo}/issues/12/comments', { body: 'Factory execution claimed.' });
  const key = effectKey({ ...base, repo: fake.repo });
  await fake.req('POST', '/repos/{repo}/issues/12/comments', { body: `Looks done\n${effectMarker(key)}` });
  const out = await converge(fake, [{ op: 'comment', issue: 12, body: 'Triage' }], { subject: claimed, policy, agent: 'triage' });
  assert.deepEqual(out.send, []);
  assert.equal(out.terminal.op, 'updateComment');
  assert.match(out.terminal.body, /^Factory execution already published\./);
  assert.match(out.terminal.body, /state=completed/);
});

test('a label not in vocabulary.owned is never removed', async () => {
  const fake = createFakeGitHub({ issues: { 12: { labels: ['area:combat'], comments: [] } } });
  const out = await converge(fake, [{ op: 'removeLabel', issue: 12, label: 'area:combat' }], { subject, policy, agent: 'triage' });
  assert.deepEqual(out.send, []);
  assert.deepEqual(out.dropped.map((d) => d.reason), ['not factory-owned']);
});
