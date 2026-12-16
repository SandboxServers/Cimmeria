// Replay of #55: the same failing check, again and again, while a Lore asset is unsubmitted.
// Must produce one doctor diagnosis, one dependency comment, and no further doctor runs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { route } from '../lib/routes.mjs';
import { planEffects } from '../lib/effects.mjs';
import { dependencyState } from '../lib/dependency.mjs';
import { diagnosesOf, fingerprint } from '../lib/fingerprint.mjs';

const BOT = 'cimmeria-factory[bot]';
const here = path.dirname(fileURLToPath(import.meta.url));
const seq = JSON.parse(readFileSync(path.join(here, 'fixtures/dependency-55/sequence.json'), 'utf8'));

// A minimal applier for the effect ops planEffects and route produce. Comments are bot-authored, as the factory posts them.
function newState() {
  return { labels: new Set(), comments: [], statuses: [], nextId: 1, wakes: [] };
}

function apply(state, effects) {
  for (const e of effects) {
    if (e.op === 'comment') state.comments.push({ id: state.nextId++, author: BOT, authorType: 'Bot', body: e.body });
    else if (e.op === 'updateComment') {
      const c = state.comments.find((x) => x.id === e.id);
      assert.ok(c, `updateComment on unknown comment ${e.id}`);
      c.body = e.body;
    } else if (e.op === 'addLabels') for (const l of e.labels) state.labels.add(l);
    else if (e.op === 'removeLabel') state.labels.delete(e.label);
    else if (e.op === 'status') state.statuses.push(e);
  }
}

const prInfo = (headSha) => ({ fork: false, open: true, halted: false, headRef: seq.head_ref, headSha });

function ctxFor(state, headSha, changed) {
  return {
    pr: prInfo(headSha),
    dependency: dependencyState({ labels: [...state.labels], comments: state.comments, bot: BOT }),
    diagnoses: diagnosesOf(state.comments, BOT),
    changedShas: changed,
    files: changed.map((c) => c.path),
    env: {},
  };
}

// Runs the doctor the way cli.mjs does: planEffects on its result, with the fingerprint the route computed.
function runDoctor(state, wake, headSha, runUrl, { awaiting = true } = {}) {
  state.wakes.push(wake.agent);
  const out = { fixed: seq.doctor.fixed, diagnosis_markdown: seq.doctor.diagnosis_markdown, ...(awaiting ? { awaiting: seq.awaiting } : {}) };
  const ctx = {
    subject: { type: 'pr', number: seq.pr, headSha, headRef: seq.head_ref },
    data: { ...wake.data, fingerprint: wake.data?.fingerprint },
    hop: 1,
    round: 0,
    runUrl,
    dependency: dependencyState({ labels: [...state.labels], comments: state.comments, bot: BOT }),
  };
  apply(state, planEffects('build-doctor', out, ctx));
}

function failed(state, step) {
  const headSha = step.head_sha;
  const r = route('repository_dispatch', {
    action: 'build.failed',
    client_payload: { pr: seq.pr, stage: step.stage, head_sha: headSha, head_ref: seq.head_ref, log_tail: step.log_tail, run_url: step.run },
  }, ctxFor(state, headSha, step.changed));
  return { r, headSha };
}

const diagnosisComments = (state) => state.comments.filter((c) => c.author === BOT && /## Build doctor/.test(c.body));
const dependencyComments = (state) => state.comments.filter((c) => c.author === BOT && /## Waiting on an external dependency/.test(c.body));

test('#55 replay: one diagnosis, one doctor run, and the dependency is respected throughout', () => {
  const state = newState();
  const [s1, s2, s3, s4, s5] = seq.steps;

  // 1. The first unreal failure, with no wait yet: the doctor runs once and records the wait.
  const first = failed(state, s1);
  assert.equal(first.r.wake.length, 1, JSON.stringify(first.r));
  assert.equal(first.r.wake[0].agent, 'build-doctor');
  assert.ok(first.r.wake[0].data.fingerprint, 'the doctor wake carries a fingerprint');
  runDoctor(state, first.r.wake[0], first.headSha, s1.run);

  // The doctor's result sets the wait: the label, one dependency comment, and the pending status.
  assert.ok(state.labels.has('awaiting:lore'));
  assert.equal(dependencyComments(state).length, 1);
  assert.equal(diagnosisComments(state).length, 1);
  const pendingBefore = state.statuses.filter((s) => s.state === 'pending').length;
  assert.ok(pendingBefore >= 1);

  // 2. The test-engineer pushes a C++ change; the dependency stays set and must not be reset.
  const pushed = route('pull_request', {
    action: 'synchronize',
    pull_request: { number: seq.pr, state: 'open', draft: false, head: { ref: seq.head_ref, sha: s2.head_sha }, labels: [], user: { login: 'factory' } },
  }, ctxFor(state, s2.head_sha, s2.changed));
  assert.ok(pushed.wake.some((w) => w.agent === 'code-reviewer'), JSON.stringify(pushed));
  assert.ok(!pushed.wake.some((w) => w.agent === 'build-doctor'));
  assert.equal(dependencyState({ labels: [...state.labels], comments: state.comments, bot: BOT }).set, true);

  // 3 and 4. Further unreal failures on the old map: the integrated stage is ignored as waiting, never routed.
  for (const step of [s3, s4]) {
    const { r } = failed(state, step);
    assert.deepEqual(r.wake, [], JSON.stringify(r));
    assert.match(r.ignore, /waiting on/);
  }

  // The outcome: one diagnosis, one doctor run, one dependency comment, and the wait still holds.
  assert.equal(state.wakes.filter((a) => a === 'build-doctor').length, 1, 'at most one doctor run');
  assert.equal(diagnosisComments(state).length, 1, 'exactly one diagnosis comment');
  assert.equal(dependencyComments(state).length, 1, 'the dependency comment is edited, not re-posted');
  const dep = dependencyState({ labels: [...state.labels], comments: state.comments, bot: BOT });
  assert.equal(dep.set, true);
  assert.equal(dep.generic, false);
  assert.match(dep.waitingFor, /MI_Course_Bend\.umap/);
  assert.match(dep.whoActs, /submits/);
  assert.ok(s5 === undefined || s5.kind === 'build.failed');
});

test('#55 replay: a failure in the harness stage still reaches the doctor while the wait is set', () => {
  const state = newState();
  const first = failed(state, seq.steps[0]);
  runDoctor(state, first.r.wake[0], first.headSha, seq.steps[0].run);

  const harness = route('repository_dispatch', {
    action: 'build.failed',
    client_payload: { pr: seq.pr, stage: 'harness', head_sha: seq.steps[1].head_sha, head_ref: seq.head_ref, log_tail: 'npm test: 1 failing test in tests/harness.test.mjs\n', run_url: 'run-h1' },
  }, ctxFor(state, seq.steps[1].head_sha, seq.steps[1].changed));
  assert.ok(harness.wake.some((w) => w.agent === 'build-doctor'), JSON.stringify(harness));
});

test('#55 replay: the fingerprint of the diagnosed failure is stable across repeat runs', () => {
  // Different timestamps, run ids and the same map defect: the same fingerprint, so a repeat is not new work.
  const a = fingerprint({ check: 'unreal', firstStep: 'unreal', logTail: seq.steps[0].log_tail, changed: [], dependency: null });
  const b = fingerprint({ check: 'unreal', firstStep: 'unreal', logTail: seq.steps[2].log_tail, changed: [], dependency: null });
  assert.equal(a, b);
});

test('#55-style replay with a harness failure: the repeat is one "Same failure", a different error reaches the doctor', () => {
  // The harness is source-only, so a wait is not set here: the doctor's diagnosis records no dependency.
  const state = newState();
  const harnessRun = (n, error, stamp) => ({
    stage: 'harness',
    head_sha: String(n).repeat(40),
    changed: [],
    run: `run-h${n}`,
    log_tail: `[${stamp}] harness run ${n} started in /home/runner/work/skid/skid\nnot ok 1 - story validate\n  error: ${error}\n`,
  });

  // 1. The first harness failure: the doctor runs once and diagnoses it (fixed: false, nothing to wait for).
  const h1 = harnessRun(1, 'row 12 has no faction', '2026-05-01T10:00:00.123Z');
  const first = failed(state, h1);
  assert.equal(first.r.wake.length, 1, JSON.stringify(first.r));
  assert.equal(first.r.wake[0].agent, 'build-doctor');
  runDoctor(state, first.r.wake[0], first.headSha, h1.run, { awaiting: false });
  assert.equal(diagnosisComments(state).length, 1);

  // 2. The same harness failure on a later run (new timestamp and run id): one "Same failure", no doctor run.
  const h2 = harnessRun(2, 'row 12 has no faction', '2026-07-09T08:30:00.000Z');
  const repeat = failed(state, h2);
  assert.deepEqual(repeat.r.wake, [], JSON.stringify(repeat.r));
  assert.ok(repeat.r.sameFailure, 'the repeat is recognised as the same failure');
  assert.equal(repeat.r.sameFailure.diagnosis.commentId, diagnosisComments(state)[0].id);

  // 3. A different error in the same stage is a new failure and reaches the doctor.
  const h3 = harnessRun(3, 'unknown column Faction in story_factions.csv', '2026-07-09T09:00:00.000Z');
  const different = failed(state, h3);
  assert.equal(different.r.wake.length, 1, JSON.stringify(different.r));
  assert.equal(different.r.wake[0].agent, 'build-doctor');
  runDoctor(state, different.r.wake[0], different.headSha, h3.run, { awaiting: false });

  assert.equal(state.wakes.filter((a) => a === 'build-doctor').length, 2, 'two doctor runs: the first failure and the new one');
  assert.equal(diagnosisComments(state).length, 2, 'one diagnosis per distinct failure');
});
