// The plan-to-build chain, offline (R4-47). Planning runs its stages for real (runStage, then publishStage, which posts
// each record on the issue), then the build label admits the brief, and the coder, push, pull request, CI wait, reviewer
// and outcome run as in code-chain.test.mjs. Model answers are fixed JSON. GitHub is the in-memory stub; its clock is
// `db.clock`, moved between steps. A case that refuses names the guard it tests in its title.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { admitCode } from '../../cimmeria/code/admit.mjs';
import { codeClient } from '../../cimmeria/code/client.mjs';
import { LANE } from '../../cimmeria/code/lane.mjs';
import { prepare, collect, exportStep } from '../../cimmeria/code/workspace.mjs';
import { runModel } from '../../cimmeria/code/code-run.mjs';
import { runStep } from '../../cimmeria/code/push.mjs';
import { main as prMain } from '../../cimmeria/code/pr.mjs';
import { waitForCi } from '../../cimmeria/code/ci-wait.mjs';
import { finishRound } from '../../cimmeria/code/outcome.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { checkEnvelope } from '../../cimmeria/envelope.mjs';
import { setModelExecutor } from '../../cimmeria/executor.mjs';
import { renderRecord, stageComments } from '../../cimmeria/plan/record.mjs';
import { planAdmit } from '../../cimmeria/plan/plan-admit.mjs';
import { runStage } from '../../cimmeria/plan/stage-run.mjs';
import { modelRun, publishStage } from '../../cimmeria/plan/publish.mjs';
import { createCodeChainGitHub } from './code-chain-github.mjs';

const ENV = {
  FACTORY_CODE: 'on', FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0', GITHUB_RUN_ATTEMPT: '1',
  GITHUB_RUN_ID: '456', GITHUB_EVENT_NAME: 'issues', FACTORY_BOT_LOGIN: 'factory-bot', PATH: process.env.PATH ?? '',
};
const POLICY = loadPolicy(ENV, { optInLabel: 'factory:opt-in', approverRoles: ['admin'] });
const LANE_ON = { ...LANE, enabled: true };
const LANE_PLAN = { ...LANE, enabled: true, plan: { ...LANE.plan, enabled: true } };
const CI_WORKFLOW = '.github/workflows/test.yml';
const TITLE = 'Write the note';
const PLANNED = '2026-12-03T10:00:00Z'; // the planning run's posting time
const BUILT = '2026-12-04T10:00:00Z'; // the build label's time, after the plan
const NOW = Date.parse('2026-12-05T10:00:00Z'); // the admission clock
const PLAN_LABEL = { action: 'labeled', label: { name: 'factory:plan' }, sender: { login: 'ann', type: 'User' }, issue: { number: 5 } };
const BUILD_LABEL = { action: 'labeled', label: { name: 'factory:build' }, sender: { login: 'ann', type: 'User' }, issue: { number: 5 } };

// The packet's labels, each with a valid value. The steps and one criterion name actions/checkout@v4.
const PACKET = [
  ['Packet ID', 'IT-03'], ['Part of', '#1999'], ['Depends on', 'none'], ['Agent', 'packet-coder'], ['Host', 'windows'],
  ['Work kind', 'chore'], ['Description', 'Write the checkout pin into the fixture note for the chain test.'],
  ['Game systems impacted', 'Factory, CI and tooling'], ['Evidence and sources', 'Contract C3 in the campaign folder.'],
  ['Client impact', 'Free (server-side only)'], ['Escalation triggers', '- [ ] New opcode or wire message'],
  ['Lab usage', 'none'], ['Files touched (hint)', 'fixture/cimmeria/README.md'],
  ['Steps', '1. Pin `actions/checkout@v4` in the note.'], ['Expected behaviour', 'The note names the pin.'],
  ['Acceptance criteria', 'Keep `actions/checkout@v4` pinned in the note.'], ['How to verify', 'npm run test:factory'],
  ['Non-goals', 'none'], ['Open questions', 'none'], ['Size', 'Fits one packet (about 40k working tokens or less)'],
  ['Exit criteria', '- [ ] A guard test fails when the fix is reverted'],
];
const BODY = PACKET.map(([label, value]) => `### ${label}\n\n${value}\n\n`).join('');

// The planning answers: one author criterion (AC1) and one the refiner adds (AC2).
const ANSWER = {
  research: {
    verdict: 'go', summary: 'The note holds the pin.', findings: [{ text: 'The note is in the fixture.', source: 'fixture/cimmeria/README.md:1' }],
    files: [{ path: 'fixture/cimmeria/README.md', why: 'the note' }], docs: [], risks: [], questions: [],
  },
  refine: {
    verdict: 'go', summary: 'Two checks.', checks: [{ id: 'AC1', check: 'Read the note.' }],
    added: [{ text: 'The page says so', why: 'the page', check: 'Read the page.' }], out_of_scope: [], risk: 'low', questions: [],
  },
  plan: {
    verdict: 'go', approach: 'Edit the note.', parts: [{
      id: 'WP1', title: 'The note', depends_on: [], criteria: ['AC1', 'AC2'], files: ['fixture/cimmeria/README.md'],
      steps: ['Pin `actions/checkout@v4` in the note.'], tests: ['npm run test:factory'],
    }],
    verify: ['Read the note.'], docs: [], estimate: { files: 1, lines: 5 }, questions: [],
  },
};

const RESULT = {
  status: 'ready', title: 'Write the note', body_markdown: 'Done.', tests_run: ['npm run test:factory'],
  remaining_criteria: [], open_decisions: [], facts: [], blocked_reason: '',
  criteria: [], revert_proof: [], docs_checked: [],
};
const REVIEW_PASS = {
  verdict: 'pass', summary_markdown: 'Fine.',
  contract: [{ id: 'AC1', status: 'met', evidence: 'notes.md' }, { id: 'AC2', status: 'met', evidence: 'README.md' }], comments: [],
};
const REVIEW_AC2_NOT_MET = {
  verdict: 'changes', summary_markdown: 'One fix.',
  contract: [{ id: 'AC1', status: 'met', evidence: 'README.md' }, { id: 'AC2', status: 'not_met', evidence: 'the page lacks the line' }],
  comments: [{ path: 'fixture/cimmeria/README.md', line: 1, severity: 'blocking', body: 'Add the line.' }],
};
const REVIEW_NO_AC2 = {
  verdict: 'pass', summary_markdown: 'Fine.', contract: [{ id: 'AC1', status: 'met', evidence: 'README.md' }], comments: [],
};

/** The text of the data block `name` in a prompt, or '' when the prompt has none. */
const block = (prompt, name) => new RegExp(`<<<DATA ([0-9a-f]{16}) ${name}\\n([\\s\\S]*?)\\nDATA \\1>>>`).exec(prompt)?.[2] ?? '';

/** A `claude -p` stdout: one result event carrying the structured answer. */
const envelope = (structured) => JSON.stringify([{
  type: 'result', subtype: 'success', is_error: false, duration_ms: 1200, num_turns: 4, usage: { input_tokens: 10 },
  structured_output: structured, result: '',
}]);

/** git: one git command in `dir` with a fixed identity; returns stdout trimmed. */
function git(dir, args) {
  return execFileSync('git', args, {
    cwd: dir, encoding: 'utf8',
    env: { ...process.env, GIT_AUTHOR_NAME: 'fixture', GIT_AUTHOR_EMAIL: 'fixture@invalid', GIT_COMMITTER_NAME: 'fixture', GIT_COMMITTER_EMAIL: 'fixture@invalid' },
  }).trim();
}

/**
 * A fixture repository with one commit on main, the offline GitHub that knows it, and the issue with its plan label and
 * its opt-in. `w.replies` is the queue of model answers ({ edits, result } per model run); `w.prompts` keeps the prompt of
 * every model run in order: the three planning stages, then coder and reviewer per round.
 */
function world() {
  const dir = mkdtempSync(join(tmpdir(), 'cim-plan-repo-'));
  git(dir, ['init', '-q', '-b', 'main']);
  mkdirSync(join(dir, 'fixture', 'cimmeria'), { recursive: true });
  writeFileSync(join(dir, 'fixture', 'cimmeria', 'README.md'), 'Fixture.\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '-m', 'fixture base']);
  const base = git(dir, ['rev-parse', 'HEAD']);
  const gh = createCodeChainGitHub({ repoDir: dir });
  gh.db.refs.set('heads/main', base);
  gh.db.roles.set('ann', 'admin');
  gh.db.clock = PLANNED;
  gh.db.issues.set(5, {
    number: 5, state: 'open', title: TITLE, labels: [{ name: 'factory:plan' }, { name: 'factory:opt-in' }], body: BODY,
  });
  gh.db.events.set(5, [
    { id: 11, event: 'labeled', label: { name: 'factory:opt-in' }, created_at: '2026-12-01T10:00:00Z', actor: { login: 'ann' } },
    { id: 12, event: 'labeled', label: { name: 'factory:plan' }, created_at: '2026-12-03T09:00:00Z', actor: { login: 'ann' } },
  ]);
  const replies = [];
  const prompts = [];
  const exec = (key, args, opts) => {
    prompts.push(opts.input ?? '');
    const reply = replies.shift() ?? { edits: {}, result: RESULT };
    for (const [path, text] of Object.entries(reply.edits ?? {})) {
      mkdirSync(dirname(join(opts.cwd, path)), { recursive: true });
      writeFileSync(join(opts.cwd, path), text);
    }
    return checkEnvelope({ status: 0, stdout: envelope(reply.result), stderr: '' }, { allowDenials: opts.allowDenials });
  };
  const roots = [];
  const root = mkdtempSync(join(tmpdir(), 'cim-plan-root-'));
  roots.push(root);
  return {
    dir, base, gh, replies, prompts, exec, root,
    close: () => {
      gh.close();
      rmSync(dir, { recursive: true, force: true });
      for (const each of roots) rmSync(each, { recursive: true, force: true });
    },
  };
}

/** Runs `body` with the test executor installed, then restores the previous one. */
async function withModel(exec, body) {
  const prev = setModelExecutor(exec);
  try {
    return await body();
  } finally {
    setModelExecutor(prev);
  }
}

/** Puts the working tree back at HEAD, so the next prepare sees a clean tree. The model's edits do not persist here. */
function resetTree(dir) {
  git(dir, ['reset', '-q', '--hard']);
  git(dir, ['clean', '-fdq']);
}

/** Writes a JSON file under the root, creating its folder. */
function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

/** The SHA-256 of a file's bytes as hex: the hash a run.json records for that input. */
function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

/** The planning run: admit the plan label, then research, refine and plan, each run and then posted. */
async function planRun(w, { answers = ANSWER } = {}) {
  const adm = await planAdmit({
    gh: codeClient(w.gh.raw, 'plan', { issue: 5 }), raw: w.gh.raw, event: PLAN_LABEL, env: ENV, policy: POLICY,
    lane: LANE_PLAN, baseSha: w.base,
  });
  assert.equal(adm.ok, true, JSON.stringify(adm));
  const statusId = adm.status_id;
  const records = { intake: adm.record };
  const gh = codeClient(w.gh.raw, 'plan', { issue: 5 }).bind({ statusId });
  for (const stage of ['research', 'refine', 'plan']) {
    const out = join(w.root, `plan-model-${stage}`);
    const outDir = join(w.root, `plan-posted-${stage}`);
    mkdirSync(outDir, { recursive: true });
    w.replies.push({ result: answers[stage] });
    const ran = await withModel(w.exec, () => runStage({ stage, records, out, env: ENV, lane: LANE_PLAN, workspace: w.dir }));
    const done = ran.state === 'done';
    const outcome = await publishStage({
      gh, stage, records, output: done ? ran.result : null, run: modelRun(out), statusId, workspace: w.dir, outDir,
      lane: LANE_PLAN, env: ENV, botLogin: 'factory-bot', runUrl: 'https://stub.invalid/run',
    });
    if (!done || outcome.verdict !== 'go') return { records, stopped: outcome.code ?? ran.code };
    records[stage] = JSON.parse(readFileSync(join(outDir, `${stage}.json`), 'utf8'));
  }
  return { records, stopped: null };
}

/** The build label: admit it through admitCode, and write the brief the rest of the chain reads. */
async function build(w, { at = BUILT, lane = LANE_ON } = {}) {
  w.gh.db.clock = at;
  w.gh.db.events.get(5).push({ id: 13, event: 'labeled', label: { name: 'factory:build' }, created_at: at, actor: { login: 'ann' } });
  w.gh.db.issues.get(5).labels.push({ name: 'factory:build' });
  const out = await admitCode({
    gh: codeClient(w.gh.raw, 'admit', { issue: 5 }), raw: w.gh.raw, event: BUILD_LABEL, env: ENV, policy: POLICY, lane,
    baseSha: w.base, nowMs: NOW,
  });
  if (out.state === 'start') writeJson(join(w.root, 'code-brief', 'brief.json'), out.brief);
  return out;
}

/** One coder round: prepare, the model, collect, export. */
async function codeRound(w, round, brief, { patchFile = null, feedback = null } = {}) {
  const work = join(w.root, `work-r${round}`);
  prepare({ repoDir: w.dir, baseSha: w.base, patchFile, priorHead: null, out: work });
  const { conflicts } = JSON.parse(readFileSync(join(work, 'conflicts.json'), 'utf8'));
  await withModel(w.exec, () => runModel({
    role: 'implementer', brief, feedback, workspace: w.dir, out: work, env: ENV, lane: LANE_ON, conflicts,
    inputs: { brief: sha256File(join(w.root, 'code-brief', 'brief.json')) },
  }));
  collect({ repoDir: w.dir, baseSha: w.base, out: work });
  resetTree(w.dir);
  assert.deepEqual(exportStep({ from: work, to: join(w.root, `code-r${round}`), role: 'implementer' }), { state: 'done', code: '' });
}

/** The reviewer's run over the round's patch, through its files. `feedback` is the last round's, as the coder gets it. Returns the review. */
async function reviewRound(w, round, brief, feedback = null) {
  const patch = readFileSync(join(w.root, `code-r${round}`, 'changes.patch'), 'utf8');
  const coderResult = JSON.parse(readFileSync(join(w.root, `code-r${round}`, 'result.json'), 'utf8'));
  const work = join(w.root, `work-review-r${round}`);
  prepare({ repoDir: w.dir, baseSha: w.base, patchFile: join(w.root, `code-r${round}`, 'changes.patch'), out: work });
  const inputs = {
    brief: sha256File(join(w.root, 'code-brief', 'brief.json')),
    patch: sha256File(join(w.root, `code-r${round}`, 'changes.patch')),
    result: sha256File(join(w.root, `code-r${round}`, 'result.json')),
  };
  await withModel(w.exec, () => runModel({
    role: 'reviewer', brief, feedback, patch, coderResult, workspace: w.dir, out: work, env: ENV, lane: LANE_ON, inputs,
  }));
  resetTree(w.dir);
  const to = join(w.root, `review-r${round}`);
  assert.deepEqual(exportStep({ from: work, to, role: 'reviewer' }), { state: 'done', code: '' });
  return JSON.parse(readFileSync(join(to, 'review.json'), 'utf8'));
}

/** The push: check the issue, then push the round's patch. */
async function push(w, round, brief) {
  const check = await runStep({ mode: 'check', raw: w.gh.raw, env: ENV, root: w.root, round, repoDir: w.dir, lane: LANE_ON });
  if (check.state !== 'done') return check;
  return runStep({ mode: 'push', raw: w.gh.raw, env: ENV, root: w.root, round, repoDir: w.dir, lane: LANE_ON });
}

/** One round end to end: the coder (later rounds from the previous patch and feedback), push, pull request, CI, review, outcome. */
async function fullRound(w, brief, round) {
  const prior = round > 0 ? {
    patchFile: join(w.root, `code-r${round - 1}`, 'changes.patch'),
    feedback: JSON.parse(readFileSync(join(w.root, `feedback-r${round - 1}`, 'feedback.json'), 'utf8')),
  } : {};
  await codeRound(w, round, brief, prior);
  const pushed = await push(w, round, brief);
  assert.equal(pushed.state, 'done', JSON.stringify(pushed));
  await prMain({ raw: w.gh.raw, env: ENV, dir: w.root, round, emit: () => {}, lane: LANE_ON });
  w.gh.db.runs.set(700 + round, { id: 700 + round, path: CI_WORKFLOW, head_sha: pushed.head_sha, status: 'completed', conclusion: 'success', run_number: 700 + round, run_attempt: 1 });
  let clock = 0;
  const ci = await waitForCi({ gh: w.gh.raw, headSha: pushed.head_sha, changedPaths: [], minutes: 30, now: () => clock, sleep: async (ms) => { clock += ms; } });
  writeJson(join(w.root, `ci-r${round}`, 'ci.json'), ci);
  const review = await reviewRound(w, round, brief, prior.feedback ?? null);
  const gh = codeClient(w.gh.raw, 'outcome', { issue: 5, statusId: brief.status_id, pr: w.gh.db.pulls[0].number });
  return finishRound({
    gh, brief, round, pr: w.gh.db.pulls[0].number, review, ci, log: '', outDir: join(w.root, `feedback-r${round}`), runUrl: 'https://stub.invalid/run',
    files: { briefFile: join(w.root, 'code-brief', 'brief.json'), codeDir: join(w.root, `code-r${round}`), reviewDir: join(w.root, `review-r${round}`) },
  });
}

/** A coder answer that edits the note, with a line no earlier round wrote. */
const editNote = (round) => ({ edits: { 'fixture/cimmeria/README.md': `Fixture.\nLine ${round}.\n` }, result: RESULT });

// Guards: the Refs line of the pull request body (pr.mjs line 150, a reference and never a closing keyword) and the
// plan's pinned text reaching the coder prompt with no U+200B in it.
test('plan to build, case 1: the posted records admit the build, the prompts carry the pin with no U+200B, and the pull request has Refs and no closing keyword', async () => {
  const w = world();
  try {
    const plan = await planRun(w);
    assert.equal(plan.stopped, null, JSON.stringify(plan));
    const posted = stageComments(w.gh.db.comments.get(5), 'factory-bot');
    assert.ok(posted.research?.record && posted.refine?.record && posted.plan?.record, 'three records are posted');
    const admitted = await build(w);
    assert.equal(admitted.state, 'start', JSON.stringify(admitted));
    assert.equal(admitted.brief.research.sha, posted.research.sha, 'the brief has the posted research hash');
    assert.equal(admitted.brief.plan.sha, posted.plan.sha, 'the brief has the posted plan hash');
    assert.equal(admitted.brief.plan.comment_id, posted.plan.id, 'the brief names the posted plan comment');
    w.replies.push(editNote(0), { result: REVIEW_PASS });
    const decision = await fullRound(w, admitted.brief, 0);
    assert.equal(decision.outcome, 'ready', JSON.stringify(decision));
    const coderPrompt = w.prompts[3];
    assert.ok(block(coderPrompt, 'criteria').includes('actions/checkout@v4'), 'the criterion reaches the coder');
    assert.ok(block(coderPrompt, 'plan').includes('actions/checkout@v4'), 'the step reaches the coder');
    assert.equal(coderPrompt.includes('\u200B'), false, 'no U+200B in the coder prompt');
    const body = w.gh.db.pulls[0].body;
    assert.match(body, /Refs #5/, 'the pull request refers to the issue');
    assert.ok(body.includes(`(https://github.com/fixture/cimmeria/issues/5#issuecomment-${posted.plan.id})`), 'the pull request links the plan');
    assert.doesNotMatch(body, /\b(close[sd]?|fix(e[sd])?|resolve[sd]?):? #5\b/i, 'no closing keyword');
  } finally {
    w.close();
  }
});

// Guards: decide() in outcome.mjs (line 101, `round < fixRounds` gives changes) and the feedback that reaches the next
// round's coder and reviewer prompts (finishRound writes feedback.json, read by fullRound).
test('plan to build, case 2: AC2 not_met in round 0 runs round 1, whose prompt has AC2 and the reviewer evidence, and the reviewer of round 1 gets the last findings', async () => {
  const w = world();
  try {
    assert.equal((await planRun(w)).stopped, null);
    const admitted = await build(w);
    assert.equal(admitted.state, 'start', JSON.stringify(admitted));
    w.replies.push(editNote(0), { result: REVIEW_AC2_NOT_MET }, editNote(1), { result: REVIEW_PASS });
    assert.equal((await fullRound(w, admitted.brief, 0)).outcome, 'changes');
    assert.equal((await fullRound(w, admitted.brief, 1)).outcome, 'ready');
    // Prompts: three planning runs, then coder 0, reviewer 0, coder 1, reviewer 1.
    assert.ok(w.prompts[5].includes('AC2 [not_met]'), 'the round 1 coder prompt names AC2 as not met');
    assert.ok(w.prompts[5].includes('the page lacks the line'), 'the round 1 coder prompt has the reviewer evidence');
    assert.ok(w.prompts[6].includes('Add the line.'), 'the round 1 reviewer gets the last findings');
  } finally {
    w.close();
  }
});

// Guard: the contract check in decide() (outcome.mjs line 100, `grade.ok` in the ready rule). With it removed, the
// round with AC2 missing comes out ready and this case fails.
test('plan to build, case 3: AC2 left out of the review in every round ends ROUNDS_EXHAUSTED, never ready (the contract check in outcome.mjs)', async () => {
  const w = world();
  try {
    assert.equal((await planRun(w)).stopped, null);
    const admitted = await build(w);
    assert.equal(admitted.state, 'start', JSON.stringify(admitted));
    const outcomes = [];
    for (let round = 0; round <= LANE.fixRounds; round += 1) {
      w.replies.push(editNote(round), { result: REVIEW_NO_AC2 });
      const decision = await fullRound(w, admitted.brief, round);
      // A stop names its code: the last round's stop is ROUNDS_EXHAUSTED (outcome.mjs decide).
      outcomes.push(decision.code ?? decision.outcome);
      if (decision.outcome !== 'changes') break;
    }
    assert.equal(outcomes.at(-1), 'ROUNDS_EXHAUSTED', JSON.stringify(outcomes));
    assert.equal(outcomes.includes('ready'), false, 'never ready');
  } finally {
    w.close();
  }
});

// Guards: approved.mjs line 20 (an edited stage comment is PLAN_MISSING) and line 80 (an issue text whose hash differs
// from the plan's is PLAN_CHANGED). Removing either lets the build start.
test('plan to build, case 4: a plan comment edited before the build is refused PLAN_MISSING (approved.mjs stageRefusal, entry.edited), and an edited issue body PLAN_CHANGED (approved.mjs line 80)', async () => {
  const w1 = world();
  try {
    await planRun(w1);
    const planRecord = [...w1.gh.db.comments.get(5)].find((c) => c.body === renderRecord(JSON.parse(readFileSync(join(w1.root, 'plan-posted-plan', 'plan.json'), 'utf8'))));
    assert.ok(planRecord, 'the plan comment is found');
    // Trailing whitespace only: the record still reads back, so the edited flag (updated_at) is the one guard that refuses it.
    planRecord.body = `${planRecord.body}\n\n`;
    planRecord.updated_at = '2026-12-04T09:00:00Z';
    const refused = await build(w1);
    assert.notEqual(refused.state, 'start', 'the edited plan comment is refused');
    assert.equal(refused.code, 'PLAN_MISSING', JSON.stringify(refused));
  } finally {
    w1.close();
  }
  const w2 = world();
  try {
    await planRun(w2);
    w2.gh.db.issues.get(5).body = `${BODY}An edit by a person.\n`;
    w2.gh.db.edited = '2026-12-04T09:00:00Z';
    const refused = await build(w2);
    assert.notEqual(refused.state, 'start', 'the edited issue body is refused');
    assert.equal(refused.code, 'PLAN_CHANGED', JSON.stringify(refused));
  } finally {
    w2.close();
  }
});

// Guard: approved.mjs line 18 (a stage with no comment is PLAN_MISSING): the refiner's question stops planning before the plan stage posts.
test('plan to build, case 5: a refiner question stops planning and the build is refused PLAN_MISSING; a planning run with no question lets the build start', async () => {
  const w = world();
  try {
    const asked = { ...ANSWER, refine: { ...ANSWER.refine, questions: ['Which file holds the note?'] } };
    const stopped = await planRun(w, { answers: asked });
    assert.equal(stopped.stopped, 'PLAN_QUESTIONS', 'planning stops on the question');
    const refused = await build(w);
    assert.equal(refused.code, 'PLAN_MISSING', JSON.stringify(refused));
    // A new planning run with no question, then the build label again.
    w.gh.db.clock = '2026-12-04T10:30:00Z';
    w.gh.db.events.get(5).push({ id: 14, event: 'labeled', label: { name: 'factory:plan' }, created_at: '2026-12-04T10:30:00Z', actor: { login: 'ann' } });
    assert.equal((await planRun(w)).stopped, null, 'the new planning run posts with no question');
    const started = await build(w, { at: '2026-12-04T11:00:00Z' });
    assert.equal(started.state, 'start', JSON.stringify(started));
  } finally {
    w.close();
  }
});

// Guard: the approver comments read at admission (admit.mjs, approverComments) and carried into the brief's comments.
test('plan to build, case 6: a comment from an approver between plan and build is in the coder and the reviewer prompts', async () => {
  const w = world();
  try {
    assert.equal((await planRun(w)).stopped, null);
    const note = 'Also keep the footer line.';
    w.gh.db.comments.set(5, [...w.gh.db.comments.get(5), {
      id: 7001, body: note, user: { login: 'ann' }, created_at: '2026-12-03T12:00:00Z', updated_at: '2026-12-03T12:00:00Z',
    }]);
    const admitted = await build(w);
    assert.equal(admitted.state, 'start', JSON.stringify(admitted));
    w.replies.push(editNote(0), { result: REVIEW_PASS });
    await fullRound(w, admitted.brief, 0);
    assert.ok(w.prompts[3].includes(note), 'the coder prompt has the approver comment');
    assert.ok(w.prompts[4].includes(note), 'the reviewer prompt has the approver comment');
  } finally {
    w.close();
  }
});

// Guards: the lane refusal in code/admit.mjs (line 58) and plan/plan-admit.mjs (line 69), which return before any request while the lane is off.
test('plan to build, case 7: with the lane switched off neither label causes a request to GitHub', async () => {
  const OFF = { ...LANE, enabled: false, plan: { ...LANE.plan, enabled: false } };
  const w = world();
  try {
    let requests = 0;
    for (const name of ['req', 'paged', 'gql']) {
      const real = w.gh.raw[name];
      w.gh.raw[name] = (...args) => {
        requests += 1;
        return real(...args);
      };
    }
    const plan = await planAdmit({
      gh: codeClient(w.gh.raw, 'plan', { issue: 5 }), raw: w.gh.raw, event: PLAN_LABEL, env: ENV, policy: POLICY, lane: OFF, baseSha: w.base,
    });
    const admitted = await build(w, { lane: OFF });
    assert.notEqual(plan.state, 'start', 'planning does not start');
    assert.notEqual(admitted.state, 'start', 'the build does not start');
    assert.equal(requests, 0, 'no request is made');
  } finally {
    w.close();
  }
});
