// The whole code lane, offline (R4-15). Each case runs the programs in job order, through files, as the workflow does:
// admit, prepare, the coder, collect, export, push (check, then push), the pull request, the reviewer, the CI wait and
// the round's outcome. GitHub is the in-memory stub; git objects are real, in a temp repository. The model is the test
// executor: it edits the workspace and returns a structured answer. Every write is checked against the R4-01b table.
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
import { finishRound, stopNote } from '../../cimmeria/code/outcome.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { checkEnvelope } from '../../cimmeria/envelope.mjs';
import { setModelExecutor } from '../../cimmeria/executor.mjs';
import { parseStatus } from '../../cimmeria/code/status.mjs';
import { createCodeChainGitHub } from './code-chain-github.mjs';
import { approvedComments } from './plan-fixture.mjs';

const ENV = {
  FACTORY_CODE: 'on', FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0', GITHUB_RUN_ATTEMPT: '1',
  GITHUB_RUN_ID: '456', GITHUB_EVENT_NAME: 'issues', FACTORY_BOT_LOGIN: 'factory-bot', PATH: process.env.PATH ?? '',
};
const POLICY = loadPolicy(ENV, { optInLabel: 'factory:opt-in', approverRoles: ['admin'] });
const LANE_ON = { ...LANE, enabled: true };
const CI_WORKFLOW = '.github/workflows/test.yml';

// The packet's labels, each with a valid value (the same shape the admit tests use).
const PACKET = [
  ['Packet ID', 'IT-03'], ['Part of', '#1999'], ['Depends on', 'none'], ['Agent', 'packet-coder'], ['Host', 'windows'],
  ['Work kind', 'chore'], ['Description', 'Validate the issue-form sections in the factory.'],
  ['Game systems impacted', 'Factory, CI and tooling'], ['Evidence and sources', 'Contract C3 in the campaign folder.'],
  ['Client impact', 'Free (server-side only)'], ['Escalation triggers', '- [ ] New opcode or wire message'],
  ['Lab usage', 'none'], ['Files touched (hint)', 'fixture/cimmeria/notes.md'],
  ['Steps', '1. Write the note.'], ['Expected behaviour', 'Forms validate.'],
  ['Acceptance criteria', 'Tests pass.'], ['How to verify', 'npm run test:factory'], ['Non-goals', 'none'],
  ['Open questions', 'none'], ['Size', 'Fits one packet (about 40k working tokens or less)'],
  ['Exit criteria', '- [ ] A guard test fails when the fix is reverted'],
];
const bodyOf = (rows) => rows.map(([label, value]) => `### ${label}\n\n${value}\n\n`).join('');

const RESULT = {
  status: 'ready', title: 'Write the note', body_markdown: 'Done.', tests_run: ['npm run test:factory'],
  remaining_criteria: [], open_decisions: [], facts: [], blocked_reason: '',
  criteria: [], revert_proof: [], docs_checked: [],
};
const REVIEW_PASS = {
  verdict: 'pass', summary_markdown: 'Fine.', contract: [{ id: 'AC1', status: 'met', evidence: 'notes.md' }], comments: [],
};
const REVIEW_CHANGES = {
  verdict: 'changes', summary_markdown: 'One fix.', contract: [{ id: 'AC1', status: 'not_met', evidence: 'none' }],
  comments: [{ path: 'fixture/cimmeria/notes.md', line: 1, severity: 'blocking', body: 'Add the line.' }],
};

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
 * A fixture repository with one commit on main, and the offline GitHub that knows it. `ctx.replies` is the queue of
 * model answers: { edits, result } per model run, in order. Model runs write their edits into the workspace they get.
 */
function world() {
  const dir = mkdtempSync(join(tmpdir(), 'cim-chain-repo-'));
  git(dir, ['init', '-q', '-b', 'main']);
  mkdirSync(join(dir, 'fixture', 'cimmeria'), { recursive: true });
  writeFileSync(join(dir, 'fixture', 'cimmeria', 'README.md'), 'Fixture.\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '-m', 'fixture base']);
  const base = git(dir, ['rev-parse', 'HEAD']);
  const gh = createCodeChainGitHub({ repoDir: dir });
  gh.db.refs.set('heads/main', base);
  gh.db.roles.set('ann', 'admin');
  gh.db.issues.set(5, {
    number: 5, state: 'open', title: 'Write the note', labels: [{ name: 'factory:build' }, { name: 'factory:opt-in' }],
    body: bodyOf(PACKET),
  });
  gh.db.events.set(5, [
    { id: 11, event: 'labeled', label: { name: 'factory:opt-in' }, created_at: '2026-12-01T10:00:00Z', actor: { login: 'ann' } },
    { id: 12, event: 'labeled', label: { name: 'factory:build' }, created_at: '2026-12-02T10:00:00Z', actor: { login: 'ann' } },
  ]);
  const criteria = [{ id: 'AC1', text: 'Tests pass.', origin: 'author', check: 'Run the tests' }];
  gh.db.comments.set(5, approvedComments({ issue: 5, title: 'Write the note', body: bodyOf(PACKET), botLogin: 'factory-bot', criteria }));
  const replies = [];
  const exec = (key, args, opts) => {
    const reply = replies.shift() ?? { edits: {}, result: RESULT };
    for (const [path, text] of Object.entries(reply.edits ?? {})) {
      mkdirSync(dirname(join(opts.cwd, path)), { recursive: true });
      writeFileSync(join(opts.cwd, path), text);
    }
    return checkEnvelope({ status: 0, stdout: envelope(reply.result), stderr: '' }, { allowDenials: opts.allowDenials });
  };
  const root = mkdtempSync(join(tmpdir(), 'cim-chain-root-'));
  const roots = [root];
  return {
    dir, base, gh, replies, root, exec,
    // A new run gets a new root, as a new workflow run does, so its exports do not meet the earlier run's folders.
    newRun() {
      this.root = mkdtempSync(join(tmpdir(), 'cim-chain-root-'));
      roots.push(this.root);
    },
    close: () => {
      gh.close();
      rmSync(dir, { recursive: true, force: true });
      for (const each of roots) rmSync(each, { recursive: true, force: true });
    },
  };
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

/** Runs `body` with the test executor installed, then restores the previous one. */
async function withModel(exec, body) {
  const prev = setModelExecutor(exec);
  try {
    return await body();
  } finally {
    setModelExecutor(prev);
  }
}

/** Runs one job's program and tags the writes it made with the job, for the R4-01b check. */
async function inJob(w, job, body) {
  const from = w.gh.db.writes.length;
  try {
    return await body();
  } finally {
    for (const write of w.gh.db.writes.slice(from)) write.job = job;
  }
}

/** admit: the event for the build label, through admitCode. Writes the brief the rest of the chain reads. */
async function admit(w, { event, env = {} } = {}) {
  const raw = w.gh.raw;
  const policy = POLICY;
  const out = await inJob(w, 'admit', () => admitCode({
    gh: codeClient(raw, 'admit', { issue: 5 }), raw,
    event: event ?? { action: 'labeled', label: { name: 'factory:build' }, sender: { login: 'ann', type: 'User' }, issue: { number: 5 } },
    env: { ...ENV, ...env }, policy, lane: LANE_ON, baseSha: w.base, nowMs: Date.parse('2026-12-05T10:00:00Z'),
  }));
  if (out.state === 'start') writeJson(join(w.root, 'code-brief', 'brief.json'), out.brief);
  return out;
}

/** One coder round: prepare, the model, collect, export. Returns the export outcome. */
async function codeRound(w, round, brief, { patchFile = null, feedback = null } = {}) {
  const work = join(w.root, `work-r${round}`);
  prepare({ repoDir: w.dir, baseSha: w.base, patchFile, priorHead: round === 0 ? (brief.prior?.head_sha ?? null) : null, out: work });
  const { conflicts } = JSON.parse(readFileSync(join(work, 'conflicts.json'), 'utf8'));
  const done = await withModel(w.exec, () => runModel({
    role: 'implementer', brief, feedback, workspace: w.dir, out: work, env: ENV, lane: LANE_ON, conflicts,
    inputs: { brief: sha256File(join(w.root, 'code-brief', 'brief.json')) },
  }));
  collect({ repoDir: w.dir, baseSha: w.base, out: work });
  resetTree(w.dir);
  const exported = exportStep({ from: work, to: join(w.root, `code-r${round}`), role: 'implementer' });
  assert.deepEqual(exported, { state: 'done', code: '' });
  return { done, exported };
}

/** The SHA-256 of a file's bytes as hex: the hash a run.json records for that input. */
function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

/** The reviewer's run over the round's patch, through its files: prepare, the model, export. Returns the run's state and the review. */
async function reviewRound(w, round, brief) {
  const patch = readFileSync(join(w.root, `code-r${round}`, 'changes.patch'), 'utf8');
  const coderResult = JSON.parse(readFileSync(join(w.root, `code-r${round}`, 'result.json'), 'utf8'));
  const work = join(w.root, `work-review-r${round}`);
  prepare({ repoDir: w.dir, baseSha: w.base, patchFile: join(w.root, `code-r${round}`, 'changes.patch'), out: work });
  // The input hashes are the bytes the reviewer read, as the CLI's readHandoff records them.
  const inputs = {
    brief: sha256File(join(w.root, 'code-brief', 'brief.json')),
    patch: sha256File(join(w.root, `code-r${round}`, 'changes.patch')),
    result: sha256File(join(w.root, `code-r${round}`, 'result.json')),
  };
  const done = await withModel(w.exec, () => runModel({
    role: 'reviewer', brief, patch, coderResult, workspace: w.dir, out: work, env: ENV, lane: LANE_ON, inputs,
  }));
  resetTree(w.dir);
  const to = join(w.root, `review-r${round}`);
  assert.deepEqual(exportStep({ from: work, to, role: 'reviewer' }), { state: 'done', code: '' });
  return { state: done.state, result: JSON.parse(readFileSync(join(to, 'review.json'), 'utf8')) };
}

/** The push: check the issue, then push the round's patch. */
async function push(w, round, brief) {
  return inJob(w, 'push', async () => {
    const check = await runStep({ mode: 'check', raw: w.gh.raw, env: ENV, root: w.root, round, repoDir: w.dir, lane: LANE_ON });
    if (check.state !== 'done') return check;
    return runStep({ mode: 'push', raw: w.gh.raw, env: ENV, root: w.root, round, repoDir: w.dir, lane: LANE_ON });
  });
}

/** The pull request step; returns the outputs it set. */
async function pullRequest(w, round) {
  const outputs = {};
  await inJob(w, 'pr', () => prMain({ raw: w.gh.raw, env: ENV, dir: w.root, round, emit: (k, v) => { outputs[k] = v; }, lane: LANE_ON }));
  return outputs;
}

/** Seeds a completed, green test run for a head sha, the way GitHub reports one. */
function greenCi(w, sha, id = 777) {
  w.gh.db.runs.set(id, { id, path: CI_WORKFLOW, head_sha: sha, status: 'completed', conclusion: 'success', run_number: id, run_attempt: 1 });
}

/** The CI wait with a fake clock, so the poll loop runs without real time. The result goes through its file, as the workflow writes it. */
async function ciWait(w, round, headSha) {
  let clock = 0;
  const ci = await waitForCi({
    gh: w.gh.raw, headSha, changedPaths: [], minutes: 30, now: () => clock, sleep: async (ms) => { clock += ms; },
  });
  const file = join(w.root, `ci-r${round}`, 'ci.json');
  writeJson(file, ci);
  return JSON.parse(readFileSync(file, 'utf8'));
}

/** The round's outcome: the pull request comment, the status edit and feedback. */
async function outcome(w, round, brief, prNumber, review, ci) {
  const gh = codeClient(w.gh.raw, 'outcome', { issue: 5, statusId: brief.status_id, pr: prNumber });
  return inJob(w, 'outcome', () => finishRound({
    gh, brief, round, pr: prNumber, review, ci, log: '', outDir: join(w.root, `feedback-r${round}`), runUrl: 'https://stub.invalid/run',
    files: { briefFile: join(w.root, 'code-brief', 'brief.json'), codeDir: join(w.root, `code-r${round}`), reviewDir: join(w.root, `review-r${round}`) },
  }));
}

/** The R4-01b table: the writes each job may make, written out here so the check does not lean on the client. */
const COMMENT = /^POST \/repos\/\{repo\}\/issues\/\d+\/comments$/;
const STATUS = /^PATCH \/repos\/\{repo\}\/issues\/comments\/\d+$/;
const TABLE = {
  admit: [COMMENT, STATUS, /^DELETE \/repos\/\{repo\}\/issues\/comments\/\d+$/],
  outcome: [COMMENT, STATUS],
  push: [
    /^POST \/repos\/\{repo\}\/git\/(blobs|trees|commits|refs)$/,
    /^PATCH \/repos\/\{repo\}\/git\/refs\/heads\/factory\/\d+-\d+$/,
  ],
  pr: [
    /^POST \/repos\/\{repo\}\/pulls$/,
    /^PATCH \/repos\/\{repo\}\/pulls\/\d+$/,
    /^POST \/repos\/\{repo\}\/issues\/\d+\/labels$/,
  ],
};
/** Every write belongs to a job (the model and CI steps write nothing) and is in that job's rows. */
function assertWritesAllowed(w) {
  for (const { job, method, path } of w.gh.db.writes) {
    const pair = `${method} ${path}`;
    assert.ok((TABLE[job] ?? []).some((re) => re.test(pair)), `write outside the R4-01b table for ${job}: ${pair}`);
  }
}

test('R4-15 case 1: the happy path ends ready, with one status comment, one pull request and one commit', async () => {
  const w = world();
  try {
    const admitted = await admit(w);
    assert.equal(admitted.state, 'start');
    const brief = admitted.brief;
    w.replies.push({ edits: { 'fixture/cimmeria/notes.md': 'The note.\n' }, result: RESULT }, { result: REVIEW_PASS });
    const coded = await codeRound(w, 0, brief);
    assert.deepEqual(coded.exported, { state: 'done', code: '' });
    const pushed = await push(w, 0, brief);
    assert.equal(pushed.state, 'done', JSON.stringify(pushed));
    const pr = await pullRequest(w, 0);
    assert.equal(Number(pr.pr), w.gh.db.pulls[0]?.number, 'the step reports the pull request');
    assert.equal(w.gh.db.pulls.length, 1);
    greenCi(w, pushed.head_sha);
    const ci = await ciWait(w, 0, pushed.head_sha);
    assert.equal(ci.state, 'green');
    const review = await reviewRound(w, 0, brief);
    assert.equal(review.state, 'done');
    const decision = await outcome(w, 0, brief, w.gh.db.pulls[0].number, review.result, ci);
    assert.equal(decision.outcome, 'ready');
    assert.equal(w.gh.db.refs.get('heads/main'), w.base, 'main is untouched');
    const statuses = w.gh.db.comments.get(5).map((c) => parseStatus(c.body)).filter(Boolean);
    assert.deepEqual(statuses.map((x) => x.state), ['ready'], 'one status comment, edited to ready');
    assert.equal(w.gh.db.refs.get(`heads/${brief.branch}`), pushed.head_sha);
    assert.equal(git(w.dir, ['rev-list', '--count', `${w.base}..${pushed.head_sha}`]), '1', 'one commit');
    assertWritesAllowed(w);
  } finally {
    w.close();
  }
});

test('R4-15 case 2: one fix round, the second commit has the first as parent and the second review passes', async () => {
  const w = world();
  try {
    const brief = (await admit(w)).brief;
    w.replies.push(
      { edits: { 'fixture/cimmeria/notes.md': 'The note.\n' }, result: RESULT }, { result: REVIEW_CHANGES },
      { edits: { 'fixture/cimmeria/notes.md': 'The note.\nA second line.\n' }, result: RESULT }, { result: REVIEW_PASS },
    );
    await codeRound(w, 0, brief);
    const first = await push(w, 0, brief);
    assert.equal(first.state, 'done', JSON.stringify(first));
    await pullRequest(w, 0);
    greenCi(w, first.head_sha);
    const ci0 = await ciWait(w, 0, first.head_sha);
    const review0 = await reviewRound(w, 0, brief);
    const decision0 = await outcome(w, 0, brief, w.gh.db.pulls[0].number, review0.result, ci0);
    assert.equal(decision0.outcome, 'changes');
    const feedback = JSON.parse(readFileSync(join(w.root, 'feedback-r0', 'feedback.json'), 'utf8'));

    await codeRound(w, 1, brief, { patchFile: join(w.root, 'code-r0', 'changes.patch'), feedback });
    const second = await push(w, 1, brief);
    assert.equal(second.state, 'done', JSON.stringify(second));
    assert.equal(git(w.dir, ['rev-list', '--parents', '-n', '1', second.head_sha]), `${second.head_sha} ${first.head_sha}`, 'the second commit is on the first');
    await pullRequest(w, 1);
    assert.equal(w.gh.db.pulls.length, 1, 'the same pull request');
    greenCi(w, second.head_sha, 778);
    const ci1 = await ciWait(w, 1, second.head_sha);
    const review1 = await reviewRound(w, 1, brief);
    const decision1 = await outcome(w, 1, brief, w.gh.db.pulls[0].number, review1.result, ci1);
    assert.equal(decision1.outcome, 'ready');
    assert.equal(w.gh.db.refs.get('heads/main'), w.base, 'main is untouched');
    assertWritesAllowed(w);
  } finally {
    w.close();
  }
});

/**
 * One round end to end: the coder (round 0 from the base, later rounds from the previous patch and its feedback), the
 * push, the pull request, the CI wait, the reviewer and the round's outcome. Returns the push and the decision.
 */
async function fullRound(w, brief, round) {
  const prior = round > 0 ? {
    patchFile: join(w.root, `code-r${round - 1}`, 'changes.patch'),
    feedback: JSON.parse(readFileSync(join(w.root, `feedback-r${round - 1}`, 'feedback.json'), 'utf8')),
  } : {};
  await codeRound(w, round, brief, prior);
  const pushed = await push(w, round, brief);
  if (pushed.state !== 'done') return { pushed, decision: null };
  await pullRequest(w, round);
  greenCi(w, pushed.head_sha, 700 + round);
  const ci = await ciWait(w, round, pushed.head_sha);
  const review = await reviewRound(w, round, brief);
  const decision = await outcome(w, round, brief, w.gh.db.pulls[0].number, review.result, ci);
  return { pushed, decision };
}

test('R4-15 case 3: three rounds of changes end in ROUNDS_EXHAUSTED, with the pull request open', async () => {
  const w = world();
  try {
    const brief = (await admit(w)).brief;
    for (let round = 0; round < 3; round += 1) {
      w.replies.push({ edits: { 'fixture/cimmeria/notes.md': `The note.\n${'line\n'.repeat(round + 1)}` }, result: RESULT }, { result: REVIEW_CHANGES });
    }
    const outcomes = [];
    for (let round = 0; round < 3; round += 1) {
      const { pushed, decision } = await fullRound(w, brief, round);
      assert.equal(pushed.state, 'done', JSON.stringify(pushed));
      outcomes.push(decision);
    }
    assert.deepEqual(outcomes.map((d) => d.outcome), ['changes', 'changes', 'stopped']);
    assert.equal(outcomes[2].code, 'ROUNDS_EXHAUSTED');
    assert.equal(w.gh.db.pulls.length, 1);
    assert.equal(w.gh.db.pulls[0].state, 'open', 'the pull request stays open');
    assert.equal(w.gh.db.refs.get('heads/main'), w.base, 'main is untouched');
    assertWritesAllowed(w);
  } finally {
    w.close();
  }
});

test('R4-15 case 4: a protected path stops the push, with no ref and no pull request, and the stop note names the path', async () => {
  const w = world();
  try {
    const brief = (await admit(w)).brief;
    w.replies.push({ edits: { 'factory/x.mjs': 'export const x = 1;\n' }, result: RESULT });
    await codeRound(w, 0, brief);
    const pushed = await push(w, 0, brief);
    assert.equal(pushed.state, 'stop');
    assert.equal(pushed.code, 'PROTECTED_PATH');
    assert.equal(w.gh.db.refs.has(`heads/${brief.branch}`), false, 'no branch ref');
    assert.equal(w.gh.db.pulls.length, 0, 'no pull request');
    const stop = JSON.parse(readFileSync(join(w.root, 'push-r0', 'stop.json'), 'utf8'));
    await inJob(w, 'outcome', () => stopNote({
      gh: codeClient(w.gh.raw, 'outcome', { issue: 5, statusId: brief.status_id }), brief, round: 0, pr: null, code: stop.code, detail: stop,
    }));
    const notes = w.gh.db.comments.get(5).map((c) => c.body);
    assert.ok(notes.some((body) => body.includes('factory/x.mjs')), 'the stop note names the path');
    assert.equal(w.gh.db.refs.get('heads/main'), w.base, 'main is untouched');
    assertWritesAllowed(w);
  } finally {
    w.close();
  }
});

test('R4-15 case 5: after a stop, main moves and the label is added again: the same pull request, a two-parent commit, no force', async () => {
  const w = world();
  try {
    const brief = (await admit(w)).brief;
    for (let round = 0; round < 3; round += 1) {
      w.replies.push({ edits: { 'fixture/cimmeria/notes.md': `The note.\n${'line\n'.repeat(round + 1)}` }, result: RESULT }, { result: REVIEW_CHANGES });
    }
    for (let round = 0; round < 3; round += 1) await fullRound(w, brief, round);
    const prNumber = w.gh.db.pulls[0].number;
    const priorHead = w.gh.db.refs.get(`heads/${brief.branch}`);

    // main moves on, and the factory:build label is added again.
    writeFileSync(join(w.dir, 'fixture', 'cimmeria', 'other.md'), 'Other.\n');
    git(w.dir, ['add', '-A']);
    git(w.dir, ['commit', '-q', '-m', 'main moves']);
    const newMain = git(w.dir, ['rev-parse', 'HEAD']);
    w.gh.db.refs.set('heads/main', newMain);
    w.base = newMain;
    w.gh.db.events.get(5).push({ id: 13, event: 'labeled', label: { name: 'factory:build' }, created_at: '2026-12-03T10:00:00Z', actor: { login: 'ann' } });

    w.newRun();
    const again = await admit(w);
    assert.equal(again.state, 'start', JSON.stringify(again));
    const brief2 = again.brief;
    assert.deepEqual([brief2.prior?.pr, brief2.prior?.head_sha], [prNumber, priorHead]);
    w.replies.push({ edits: { 'fixture/cimmeria/more.md': 'Continued.\n' }, result: RESULT });
    await codeRound(w, 0, brief2);
    const pushed = await push(w, 0, brief2);
    assert.equal(pushed.state, 'done', JSON.stringify(pushed));
    const parents = git(w.dir, ['rev-list', '--parents', '-n', '1', pushed.head_sha]).split(' ').slice(1).sort();
    assert.deepEqual(parents, [newMain, priorHead].sort(), 'the commit has the branch head and the new main as parents');
    assert.equal(git(w.dir, ['show', `${pushed.head_sha}:fixture/cimmeria/notes.md`]), 'The note.\nline\nline\nline');
    assert.equal(git(w.dir, ['show', `${pushed.head_sha}:fixture/cimmeria/more.md`]), 'Continued.');
    await pullRequest(w, 0);
    assert.equal(w.gh.db.pulls.length, 1, 'still one pull request');
    assert.equal(w.gh.db.pulls[0].number, prNumber, 'the same pull request');
    assert.equal(w.gh.db.refs.get(`heads/${brief2.branch}`), pushed.head_sha);
    assertWritesAllowed(w);
  } finally {
    w.close();
  }
});

test('R4-15 case 6: a second and third label while the run is live give ALREADY_RUNNING, and the first run still finishes', async () => {
  const w = world();
  try {
    const brief = (await admit(w)).brief;
    // The first run (456) is in progress on GitHub; each new label comes from its own run.
    w.gh.db.runs.set(456, { id: 456, path: CI_WORKFLOW, head_sha: w.base, status: 'in_progress', conclusion: null, run_number: 456, run_attempt: 1 });
    for (const id of [13, 14]) {
      w.gh.db.events.get(5).push({ id, event: 'labeled', label: { name: 'factory:build' }, created_at: `2026-12-0${id - 10}T10:00:00Z`, actor: { login: 'ann' } });
      const again = await admit(w, { env: { GITHUB_RUN_ID: String(id + 444) } });
      assert.deepEqual([again.state, again.code], ['stop', 'ALREADY_RUNNING']);
    }
    w.replies.push({ edits: { 'fixture/cimmeria/notes.md': 'The note.\n' }, result: RESULT }, { result: REVIEW_PASS });
    await codeRound(w, 0, brief);
    const pushed = await push(w, 0, brief);
    assert.equal(pushed.state, 'done', JSON.stringify(pushed));
    await pullRequest(w, 0);
    greenCi(w, pushed.head_sha);
    const ci = await ciWait(w, 0, pushed.head_sha);
    const review = await reviewRound(w, 0, brief);
    const decision = await outcome(w, 0, brief, w.gh.db.pulls[0].number, review.result, ci);
    assert.equal(decision.outcome, 'ready');
    assert.equal(w.gh.db.pulls.length, 1);
    assertWritesAllowed(w);
  } finally {
    w.close();
  }
});

test('R4-15 case 7: a lost push, with no pull request step, is picked up by a new label, which opens the pull request', async () => {
  const w = world();
  try {
    const brief = (await admit(w)).brief;
    w.replies.push({ edits: { 'fixture/cimmeria/notes.md': 'The note.\n' }, result: RESULT });
    await codeRound(w, 0, brief);
    const pushed = await push(w, 0, brief);
    assert.equal(pushed.state, 'done', JSON.stringify(pushed));
    assert.equal(w.gh.db.pulls.length, 0, 'no pull request yet: the step was lost');

    w.gh.db.events.get(5).push({ id: 13, event: 'labeled', label: { name: 'factory:build' }, created_at: '2026-12-03T10:00:00Z', actor: { login: 'ann' } });
    // The lost run (456) is over: a new label is a new run (457), which must read the old one and find it finished.
    w.gh.db.runs.set(456, { id: 456, path: CI_WORKFLOW, head_sha: w.base, status: 'completed', conclusion: 'failure', run_number: 456, run_attempt: 1 });
    w.newRun();
    const again = await admit(w, { env: { GITHUB_RUN_ID: '457' } });
    assert.equal(again.state, 'start', JSON.stringify(again));
    const brief2 = again.brief;
    assert.deepEqual([brief2.prior?.pr, brief2.prior?.head_sha], [null, pushed.head_sha]);
    w.replies.push({ edits: { 'fixture/cimmeria/more.md': 'Again.\n' }, result: RESULT });
    await codeRound(w, 0, brief2);
    const second = await push(w, 0, brief2);
    assert.equal(second.state, 'done', JSON.stringify(second));
    assert.equal(git(w.dir, ['merge-base', pushed.head_sha, second.head_sha]), pushed.head_sha, 'the lost commit is kept');
    assert.equal(git(w.dir, ['show', `${second.head_sha}:fixture/cimmeria/notes.md`]), 'The note.');
    assert.equal(git(w.dir, ['show', `${second.head_sha}:fixture/cimmeria/more.md`]), 'Again.');
    await pullRequest(w, 0);
    assert.equal(w.gh.db.pulls.length, 1, 'one pull request is opened');
    assert.equal(w.gh.db.pulls[0].head.ref, brief2.branch);
    assertWritesAllowed(w);
  } finally {
    w.close();
  }
});

test('R4-15 case 8: with FACTORY_CODE unset no write follows, and with the pause set before the push no write follows', async () => {
  const w = world();
  try {
    const off = await admit(w, { env: { FACTORY_CODE: undefined } });
    assert.equal(off.state, 'stop');
    assert.equal(off.code, 'LANE_OFF');
    assert.equal(w.gh.db.writes.length, 0, 'no write with the switch off');

    const brief = (await admit(w)).brief;
    w.replies.push({ edits: { 'fixture/cimmeria/notes.md': 'The note.\n' }, result: RESULT });
    await codeRound(w, 0, brief);
    const before = w.gh.db.writes.length;
    const paused = await inJob(w, 'push', () => runStep({
      mode: 'push', raw: w.gh.raw, env: { ...ENV, FACTORY_PAUSED_SNAPSHOT: '1' }, root: w.root, round: 0, repoDir: w.dir, lane: LANE_ON,
    }));
    assert.deepEqual([paused.state, paused.code], ['stop', 'PAUSED']);
    assert.equal(w.gh.db.writes.length, before, 'no write after the pause');
    assert.equal(w.gh.db.refs.has(`heads/${brief.branch}`), false, 'no branch ref');
    assertWritesAllowed(w);
  } finally {
    w.close();
  }
});

for (const [name, value, code] of [['FACTORY_PAUSED', '1', 'PAUSED'], ['FACTORY_CODE', 'off', 'LANE_OFF']]) {
  test(`B4: ${name}=${value} set after the coder stops the push, although the run still carries the old values`, async () => {
    const w = world();
    try {
      const brief = (await admit(w)).brief;
      w.replies.push({ edits: { 'fixture/cimmeria/notes.md': 'The note.\n' }, result: RESULT });
      await codeRound(w, 0, brief);
      const before = w.gh.db.writes.length;
      w.gh.raw.vars[name] = value;
      const out = await push(w, 0, brief);
      assert.deepEqual([out.state, out.code], ['stop', code]);
      assert.equal(w.gh.db.writes.length, before, 'no write');
      assert.equal(w.gh.db.refs.has(`heads/${brief.branch}`), false, 'no branch');
    } finally {
      w.close();
    }
  });
}

test('B4: a pause set between the commit and the ref stops the push, and no branch exists', async () => {
  const w = world();
  try {
    const brief = (await admit(w)).brief;
    w.replies.push({ edits: { 'fixture/cimmeria/notes.md': 'The note.\n' }, result: RESULT });
    await codeRound(w, 0, brief);
    const post = w.gh.raw.req;
    w.gh.raw.req = async (method, path, body) => {
      const answer = await post.call(w.gh.raw, method, path, body);
      if (method === 'POST' && /\/git\/commits$/.test(String(path))) w.gh.raw.vars.FACTORY_PAUSED = '1';
      return answer;
    };
    const out = await push(w, 0, brief);
    assert.deepEqual([out.state, out.code], ['stop', 'PAUSED']);
    assert.equal(w.gh.db.refs.has(`heads/${brief.branch}`), false, 'no branch');
  } finally {
    w.close();
  }
});

test('B4: a pause set between push and pr stops the pull request, and none is opened', async () => {
  const w = world();
  try {
    const brief = (await admit(w)).brief;
    w.replies.push({ edits: { 'fixture/cimmeria/notes.md': 'The note.\n' }, result: RESULT });
    await codeRound(w, 0, brief);
    assert.equal((await push(w, 0, brief)).state, 'done');
    w.gh.raw.vars.FACTORY_PAUSED = '1';
    const outputs = await pullRequest(w, 0);
    assert.deepEqual([outputs.state, outputs.code], ['stop', 'PAUSED']);
    assert.equal(w.gh.db.pulls.length, 0, 'no pull request');
  } finally {
    w.close();
  }
});

test('R4-15 case 9: every write of a run with a fix round and an exhausted round is in the R4-01b table', async () => {
  const w = world();
  try {
    const brief = (await admit(w)).brief;
    for (let round = 0; round < 3; round += 1) {
      w.replies.push({ edits: { 'fixture/cimmeria/notes.md': `The note.\n${'line\n'.repeat(round + 1)}` }, result: RESULT }, { result: REVIEW_CHANGES });
    }
    for (let round = 0; round < 3; round += 1) await fullRound(w, brief, round);
    assert.ok(w.gh.db.writes.length > 0, 'the run wrote');
    assert.deepEqual([...new Set(w.gh.db.writes.map((write) => write.job))].sort(), ['admit', 'outcome', 'pr', 'push']);
    assertWritesAllowed(w);
  } finally {
    w.close();
  }
});
