// AR5.9 (Borrow, FR-63): pins of the CI Doctor invariants. A doctor fix never marks a pull request ready, readiness still
// waits for CI after a fix, an unfixed diagnosis asks a human, and the doctor needs a Windows runner. These tests change no
// production file; a revert of the build-doctor effect must make the matching test fail. The one-run-per-fingerprint rule is
// pinned by dependency-55.test.mjs (lines 60 to 110) and is not repeated here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readyPlan } from '../../lib/ready.mjs';
import { planEffects } from '../../lib/effects.mjs';
import { LABELS, CI_WORKFLOW_NAME } from '../../lib/config.mjs';
import { checkCapability, loadPolicy } from '../../cimmeria/policy.mjs';

// ---- fixtures copied from review5-loop-end.test.mjs (readyBase) and dependency-55.test.mjs (the doctor context) ----------

const ok = (context) => ({ context, state: 'success', description: 'ok' });
const ci = { name: CI_WORKFLOW_NAME, conclusion: 'success', html_url: 'https://ci/1' };
const readyBase = () => ({
  pr: { number: 9, state: 'open', draft: false, head: { ref: 'factory/issue-9', sha: 'abc123def4567890' }, labels: [] },
  statuses: [ok('factory/code-review'), ok('factory/perf'), ok('factory/verify')],
  files: ['Source/x.cpp'],
  comments: [],
  reviewers: ['fixture-maintainer'],
  ci,
});

const doctorCtx = {
  subject: { type: 'pr', number: 55, headSha: 'h1', headRef: 'factory/issue-55' },
  data: { fingerprint: 'fp1' },
  hop: 1,
  round: 0,
  runUrl: 'https://ci/1',
  dependency: null,
};

const labelsOf = (fx) => fx.filter((e) => e.op === 'addLabels').flatMap((e) => e.labels ?? []);

test('AR5.9 a doctor fix never marks a pull request ready', () => {
  const fx = planEffects('build-doctor', { fixed: true, diagnosis_markdown: 'd' }, doctorCtx);
  assert.ok(!labelsOf(fx).includes(LABELS.ready), JSON.stringify(fx));
  assert.ok(!fx.some((e) => e.op === 'status' && e.state === 'success'), JSON.stringify(fx));
  assert.ok(!fx.some((e) => e.op === 'dispatch'), JSON.stringify(fx));
});

test('AR5.9 readiness after a doctor fix still waits for ci', () => {
  const fx = planEffects('build-doctor', { fixed: true, diagnosis_markdown: 'd' }, doctorCtx);
  const fixPushed = fx.find((e) => e.op === 'comment');
  assert.ok(fixPushed, 'the doctor posts its fix-pushed comment');
  assert.match(fixPushed.body, /## Build doctor: fix pushed/);
  const base = readyBase();
  base.ci = { ...base.ci, conclusion: 'failure' };
  base.comments = [fixPushed.body];
  const plan = readyPlan(base);
  assert.equal(plan.ready, false, JSON.stringify(plan));
});

test('AR5.9 an unfixed diagnosis sets blocker and asks a human', () => {
  const fx = planEffects('build-doctor', { fixed: false, diagnosis_markdown: 'd' }, doctorCtx);
  assert.ok(labelsOf(fx).includes(LABELS.blocker), JSON.stringify(fx));
  assert.ok(fx.some((e) => e.op === 'comment' && e.body.includes('**Needs you:**')), JSON.stringify(fx));
});

test('AR5.9 the doctor cannot run without a Windows runner', () => {
  const r = checkCapability('build-doctor', loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' }));
  assert.equal(r.code, 'UNSUPPORTED_CAPABILITY');
  assert.match(r.reason, /windows-runner/);
});
