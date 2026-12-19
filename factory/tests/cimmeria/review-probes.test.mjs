// Review probes (FR-28 rule 4): each case asserts the desired behaviour of one finding from the
// independent review. Every probe runs as a normal test and none carries a todo; skip-registry.test.mjs
// asserts the todo count is 0 across this file and every review2-*.test.mjs.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runTrace } from '../../cimmeria/trace.mjs';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';
import { guard } from '../../cimmeria/guard.mjs';
import { loadPolicy, checkPaths } from '../../cimmeria/policy.mjs';
import { client } from '../../lib/github.mjs';
import { seedUnpaused } from './pause-seed.mjs';

const DIR = fileURLToPath(new URL('../fixtures/cimmeria/traces/', import.meta.url));
const base = () => JSON.parse(readFileSync(join(DIR, 'triage-opted-in.json'), 'utf8'));
const labeled = (payload) => ({
  ...payload, action: 'labeled', label: { name: 'factory:opt-in' }, sender: { login: 'fixture-maintainer', type: 'User' },
});

test('P1: an opened event with no opt-in label wakes nothing; the labeled event wakes triage once', async () => {
  const f = base();
  f.state.issues['12'].labels = [];
  const opened = structuredClone(f.event.payload);
  opened.issue.labels = [];
  f.events = [
    { name: 'issues', payload: opened },
    {
      name: 'issues', payload: labeled(f.event.payload),
      before: [{ op: 'label', issue: 12, name: 'factory:opt-in', actor: 'fixture-maintainer' }],
    },
  ];
  const out = await runTrace(f);
  assert.equal(out.runs[0].summary.wakes, 0);
  assert.equal(out.runs[1].summary.wakes, 1);
  assert.deepEqual(out.runs[1].steps.find((s) => s.step === 'route').wake.map((w) => w.agent), ['triage']);
});

test('P2: a paused triage guard refuses a comment before anything is sent', async () => {
  const fake = createFakeGitHub({ issues: { 12: { labels: ['factory:opt-in'] } } });
  const policy = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_PAUSED: '1', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' });
  const gh = guard(fake, policy, { subject: { type: 'issue', number: 12 } });
  await assert.rejects(gh.req('POST', '/repos/{repo}/issues/12/comments', { body: 'x' }), { code: 'PAUSED' });
  assert.equal(fake.log.writes.length, 0);
});

test('P3: a replayed publication forwards no writes', async () => {
  const f = base();
  f.events = [{ name: f.event.name, payload: f.event.payload, result: f.result, replayApply: true }];
  const out = await runTrace(f);
  const replay = out.runs[0].steps.find((s) => s.step === 'replay');
  assert.equal(replay.writes.filter((w) => w.sent).length, 0);
});

// The claim POST and its withheld PATCH are the only sent writes of a gate-withheld run (FR-33.4).
const sentOps = (run) => run.steps.flatMap((s) => [...(s.writes ?? []), ...(s.claim?.writes ?? [])]).filter((w) => w.sent).map((w) => [w.method, w.op]);

test('P4: an unsupported kind forwards the claim and its withheld PATCH, and leaves kind:bug on the issue', async () => {
  const f = base();
  f.state.issues['12'].labels = ['factory:opt-in', 'kind:bug'];
  f.events = [{ name: f.event.name, payload: f.event.payload, result: { ...f.result, kind: 'story' } }];
  const out = await runTrace(f);
  assert.equal(out.runs[0].summary.forwarded, 2, 'the claim and its withheld PATCH');
  assert.deepEqual(sentOps(out.runs[0]), [['POST', 'comment'], ['PATCH', 'updateComment']]);
  assert.ok(out.runs[0].steps.some((s) => s.step === 'gate' && s.rejected.some((r) => r.code === 'UNSUPPORTED_KIND')));
  assert.equal(out.runs[0].steps.some((s) => s.step === 'apply' && s.writes.some((w) => w.op === 'removeLabel' && w.sent)), false);
});

test('P5: a duplicate_of result forwards the claim and its withheld PATCH, and never closes the issue', async () => {
  const f = base();
  f.events = [{ name: f.event.name, payload: f.event.payload, result: { ...f.result, duplicate_of: 3 } }];
  const out = await runTrace(f);
  assert.equal(out.runs[0].summary.forwarded, 2, 'the claim and its withheld PATCH');
  assert.deepEqual(sentOps(out.runs[0]), [['POST', 'comment'], ['PATCH', 'updateComment']]);
  assert.ok(out.runs[0].steps.some((s) => (s.step === 'gate' && s.rejected.some((r) => r.code === 'OP_NOT_ALLOWED')) || (s.step === 'apply' && s.error?.code === 'OP_NOT_ALLOWED')));
});

const PUBLISH = fileURLToPath(new URL('../fixtures/cimmeria/publish/', import.meta.url));
const publishFixture = (name) => seedUnpaused(JSON.parse(readFileSync(join(PUBLISH, `${name}.json`), 'utf8')), `publish/${name}`);

test('FR-34: two kind labels on the live issue refuse admission and forward nothing', async () => {
  const out = await runTrace(publishFixture('conflicting-kinds'));
  assert.equal(out.summary.forwarded, 0);
  assert.equal(out.runs[0].steps.find((s) => s.step === 'admit').ok, false);
});

test('FR-34: an invalid last effect withholds the whole plan and forwards the claim and its withheld PATCH', async () => {
  const out = await runTrace(publishFixture('late-invalid'));
  const gate = out.runs[0].steps.find((s) => s.step === 'gate');
  assert.deepEqual(gate.kept, []);
  assert.ok(gate.rejected.some((r) => r.code === 'LABEL_NOT_ALLOWED'));
  assert.equal(out.summary.forwarded, 2, 'the claim and its withheld PATCH');
});

test('P6: the client sends nothing to an origin other than the API', async () => {
  const real = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls += 1; return new Response('{}'); };
  try {
    await assert.rejects(client({ token: 't', repo: 'o/r' }).req('GET', 'https://untrusted.example/x'), /untrusted origin/);
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = real;
  }
});

test('P7: checkPaths refuses the six prohibited paths', () => {
  const policy = loadPolicy({ FACTORY_MODE: 'triage' });
  const files = ['CLAUDE.md', 'AGENTS.md', '.claude/hooks/x.ps1', 'package.json', 'tools/docs-gen/regen.py', 'crates/auth/src/lib.rs'];
  const r = checkPaths(files, policy);
  assert.equal(r.filter((x) => x.code === 'PROHIBITED_PATH').length, 6);
});
