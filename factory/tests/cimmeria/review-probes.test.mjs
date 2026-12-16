// Review probes (FR-28 rule 4): each case asserts the desired behaviour of one finding from the
// independent review and carries a todo, so it runs and fails without failing the suite. The packet
// named in its todo deletes that todo as its first test step.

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

const DIR = fileURLToPath(new URL('../fixtures/cimmeria/traces/', import.meta.url));
const base = () => JSON.parse(readFileSync(join(DIR, 'triage-opted-in.json'), 'utf8'));
const labeled = (payload) => ({
  ...payload, action: 'labeled', label: { name: 'factory:opt-in' }, sender: { login: 'fixture-maintainer', type: 'User' },
});

test('P1: an opened event with no opt-in label wakes nothing; the labeled event wakes triage once', { todo: 'FR-29: admit reads the live issue' }, async () => {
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

test('P2: a paused triage guard refuses a comment before anything is sent', { todo: 'FR-31: guard refuses every write when paused' }, async () => {
  const fake = createFakeGitHub({ issues: { 12: { labels: ['factory:opt-in'] } } });
  const policy = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_PAUSED: '1', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' });
  const gh = guard(fake, policy, { subject: { type: 'issue', number: 12 } });
  await assert.rejects(gh.req('POST', '/repos/{repo}/issues/12/comments', { body: 'x' }), { code: 'PAUSED' });
  assert.equal(fake.log.writes.length, 0);
});

test('P3: a replayed publication forwards no writes', { todo: 'FR-33: replay does not re-send converged writes' }, async () => {
  const f = base();
  f.events = [{ name: f.event.name, payload: f.event.payload, result: f.result, replayApply: true }];
  const out = await runTrace(f);
  const replay = out.runs[0].steps.find((s) => s.step === 'replay');
  assert.equal(replay.writes.filter((w) => w.sent).length, 0);
});

test('P4: an unsupported kind forwards nothing and leaves kind:bug on the issue', { todo: 'FR-34: gateEffects checks the kind vocabulary' }, async () => {
  const f = base();
  f.state.issues['12'].labels = ['factory:opt-in', 'kind:bug'];
  f.events = [{ name: f.event.name, payload: f.event.payload, result: { ...f.result, kind: 'story' } }];
  const out = await runTrace(f);
  assert.equal(out.runs[0].summary.forwarded, 0);
  assert.ok(out.runs[0].steps.some((s) => s.step === 'gate' && s.rejected.some((r) => r.code === 'UNSUPPORTED_KIND')));
  assert.equal(out.runs[0].steps.some((s) => s.step === 'apply' && s.writes.some((w) => w.op === 'removeLabel' && w.sent)), false);
});

test('P5: a duplicate_of result forwards nothing and never closes the issue', { todo: 'FR-34: gateEffects refuses the close op' }, async () => {
  const f = base();
  f.events = [{ name: f.event.name, payload: f.event.payload, result: { ...f.result, duplicate_of: 3 } }];
  const out = await runTrace(f);
  assert.equal(out.runs[0].summary.forwarded, 0);
  assert.ok(out.runs[0].steps.some((s) => (s.step === 'gate' && s.rejected.some((r) => r.code === 'OP_NOT_ALLOWED')) || (s.step === 'apply' && s.error?.code === 'OP_NOT_ALLOWED')));
});

test('P6: the client sends nothing to an origin other than the API', { todo: 'FR-32: client refuses untrusted origins' }, async () => {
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

test('P7: checkPaths refuses the six prohibited paths', { todo: 'FR-36: path policy refuses factory-control and owner-gated files' }, () => {
  const policy = loadPolicy({ FACTORY_MODE: 'triage' });
  const files = ['CLAUDE.md', 'AGENTS.md', '.claude/hooks/x.ps1', 'package.json', 'tools/docs-gen/regen.py', 'crates/auth/src/lib.rs'];
  const r = checkPaths(files, policy);
  assert.equal(r.filter((x) => x.code === 'PROHIBITED_PATH').length, 6);
});
