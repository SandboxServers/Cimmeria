// Offline tests for the round outcome: the decision table, the round close-out, the stop note and
// the feedback. The stub raw client records every call; nothing here reaches the network or gh.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decide, finishRound, main, makeFeedback, readOptional, stopNote } from '../../cimmeria/code/outcome.mjs';
import { codeClient } from '../../cimmeria/code/client.mjs';
import { parseStatus } from '../../cimmeria/code/status.mjs';
import { withLive } from './live-vars.mjs';

const CRITERIA = [
  { id: 'AC1', text: 'Keep the old path.', origin: 'author' },
  { id: 'AC2', text: 'Add the new check.', origin: 'author' },
];
const BRIEF = { issue: 2404, generation: 900, run_id: 456, status_id: 777, criteria: CRITERIA };
const MET_ROWS = [
  { id: 'AC1', status: 'met', evidence: 'The old path is kept.' },
  { id: 'AC2', status: 'met', evidence: 'The check is added.' },
];
const PASS = { verdict: 'pass', summary_markdown: 'Looks right.', contract: MET_ROWS, comments: [] };
const NIT = { path: 'a.rs', line: 3, severity: 'nit', body: 'Rename it.' };
const BLOCK = { path: 'a.rs', line: 9, severity: 'blocking', body: 'Wrong behaviour.' };
const GREEN = { state: 'green', runs: [], failed: [] };
const PATCH_TEXT = 'diff --git a/a.rs b/a.rs\n--- a/a.rs\n+++ b/a.rs\n@@ -1 +1 @@\n-old\n+new\n';
const sha = (text) => createHash('sha256').update(text).digest('hex');

/**
 * The round's files on disk: the brief, the implementer's changes.patch and run.json, and the reviewer's run.json.
 * The hashes are those the programs write, so a review that read these files passes the handoff check.
 */
function roundFiles({ patchText = PATCH_TEXT, reviewPatch = sha(PATCH_TEXT), reviewBrief = sha(JSON.stringify(BRIEF)), codeBrief = sha(JSON.stringify(BRIEF)), codeRun = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'r4-46-round-'));
  const briefFile = join(root, 'brief.json');
  const codeDir = join(root, 'code-r0');
  const reviewDir = join(root, 'review-r0');
  mkdirSync(codeDir);
  mkdirSync(reviewDir);
  writeFileSync(briefFile, JSON.stringify(BRIEF));
  writeFileSync(join(codeDir, 'changes.patch'), patchText);
  const inputs = { brief: sha(JSON.stringify(BRIEF)), patch: null, result: null, feedback: null };
  if (codeRun) writeFileSync(join(codeDir, 'run.json'), JSON.stringify({ role: 'implementer', inputs: { ...inputs, brief: codeBrief }, outputs: { result: null } }));
  writeFileSync(join(reviewDir, 'run.json'), JSON.stringify({ role: 'reviewer', inputs: { ...inputs, brief: reviewBrief, patch: reviewPatch } }));
  return { briefFile, codeDir, reviewDir };
}
const FILES = roundFiles();
const finish = (args) => finishRound({ files: FILES, ...args });

/** A raw client over fixture/cimmeria that records each call it receives. */
function stubRaw() {
  const calls = [];
  const raw = {
    repo: 'fixture/cimmeria',
    req: async (method, path, body) => {
      calls.push({ method, path, body });
      return { ok: true };
    },
    paged: async (path) => {
      calls.push({ kind: 'paged', path });
      return [];
    },
    gql: async () => ({}),
  };
  return { calls, raw: withLive(raw) };
}

const writes = (calls) => calls.filter((c) => c.method && c.method !== 'GET');

test('decide follows the table, first match wins', () => {
  const fix = 2;
  const criteria = CRITERIA;
  assert.deepEqual(decide({ review: PASS, ci: { state: 'timeout' }, round: 0, fixRounds: fix, criteria }), { outcome: 'stopped', code: 'CI_TIMEOUT' });
  assert.deepEqual(decide({ review: { ...PASS, comments: [BLOCK] }, ci: { state: 'timeout' }, round: 2, fixRounds: fix, criteria }), { outcome: 'stopped', code: 'CI_TIMEOUT' });
  assert.deepEqual(decide({ review: PASS, ci: { state: 'not_full' }, round: 0, fixRounds: fix, criteria }), { outcome: 'stopped', code: 'CI_NOT_FULL' });
  assert.deepEqual(decide({ review: PASS, ci: GREEN, round: 0, fixRounds: fix, criteria }), { outcome: 'ready' });
  assert.deepEqual(decide({ review: { ...PASS, comments: [NIT] }, ci: GREEN, round: 1, fixRounds: fix, criteria }), { outcome: 'ready' });
  assert.deepEqual(decide({ review: { ...PASS, comments: [BLOCK] }, ci: GREEN, round: 0, fixRounds: fix, criteria }), { outcome: 'changes' });
  assert.deepEqual(decide({ review: PASS, ci: { state: 'red' }, round: 1, fixRounds: fix, criteria }), { outcome: 'changes' });
  assert.deepEqual(decide({ review: PASS, ci: { state: 'red' }, round: 2, fixRounds: fix, criteria }), { outcome: 'stopped', code: 'ROUNDS_EXHAUSTED' });
  assert.deepEqual(decide({ review: { ...PASS, comments: [BLOCK] }, ci: GREEN, round: 2, fixRounds: fix, criteria }), { outcome: 'stopped', code: 'ROUNDS_EXHAUSTED' });
});

test('a missing review is a model failure, never ready', () => {
  assert.deepEqual(decide({ review: null, ci: GREEN, round: 0, fixRounds: 2, criteria: CRITERIA }), { outcome: 'stopped', code: 'MODEL_FAILED' });
  assert.deepEqual(decide({ review: undefined, ci: GREEN, round: 2, fixRounds: 2, criteria: CRITERIA }), { outcome: 'stopped', code: 'MODEL_FAILED' });
});

test('an unmet criterion is never ready', () => {
  const fix = 2;
  const notMet = { ...PASS, contract: [MET_ROWS[0], { id: 'AC2', status: 'not_met', evidence: 'Missing.' }] };
  assert.deepEqual(decide({ review: notMet, ci: GREEN, round: 0, fixRounds: fix, criteria: CRITERIA }), { outcome: 'changes' });
  assert.deepEqual(decide({ review: notMet, ci: GREEN, round: 2, fixRounds: fix, criteria: CRITERIA }), { outcome: 'stopped', code: 'ROUNDS_EXHAUSTED' });
  const left = { ...PASS, contract: [MET_ROWS[0]] };
  assert.deepEqual(decide({ review: left, ci: GREEN, round: 0, fixRounds: fix, criteria: CRITERIA }), { outcome: 'changes' });
  assert.deepEqual(decide({ review: { ...PASS, contract: [] }, ci: GREEN, round: 2, fixRounds: fix, criteria: CRITERIA }), { outcome: 'stopped', code: 'ROUNDS_EXHAUSTED' });
  const toCheck = { ...PASS, contract: [MET_ROWS[0], { id: 'AC2', status: 'cannot_check', evidence: 'Needs a live client.' }] };
  assert.deepEqual(decide({ review: toCheck, ci: GREEN, round: 0, fixRounds: fix, criteria: CRITERIA }), { outcome: 'ready' });
});

test('empty or missing criteria stop the build as a bad handoff', () => {
  for (const criteria of [undefined, null, []]) {
    assert.deepEqual(decide({ review: PASS, ci: GREEN, round: 0, fixRounds: 2, criteria }), { outcome: 'stopped', code: 'BAD_HANDOFF' });
  }
  assert.deepEqual(decide({ review: null, ci: GREEN, round: 0, fixRounds: 2, criteria: [] }), { outcome: 'stopped', code: 'MODEL_FAILED' });
});

test('finishRound posts one pull request comment and sets the status for each outcome', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'r4-14-round-'));
  const cases = [
    { name: 'ready', review: PASS, ci: GREEN, round: 0, state: 'ready', next: 0 },
    { name: 'changes', review: { ...PASS, comments: [BLOCK] }, ci: GREEN, round: 0, state: 'running', next: 1 },
    { name: 'stopped', review: PASS, ci: { state: 'red', failed: [7] }, round: 2, state: 'stopped', next: 2 },
  ];
  for (const c of cases) {
    const { calls, raw } = stubRaw();
    const gh = codeClient(raw, 'outcome', { issue: BRIEF.issue, statusId: BRIEF.status_id, pr: 12 });
    const outDir = join(dir, c.name);
    const decision = await finish({ gh, brief: BRIEF, round: c.round, pr: 12, review: c.review, ci: c.ci, log: 'log', outDir, fixRounds: 2, runUrl: 'run-link' });
    const w = writes(calls);
    assert.equal(w.length, 2, c.name);
    assert.equal(w[0].method, 'POST');
    assert.equal(w[0].path, '/repos/{repo}/issues/12/comments');
    assert.match(w[0].body.body, /round/);
    assert.equal(w[1].method, 'PATCH');
    assert.equal(w[1].path, '/repos/{repo}/issues/comments/777');
    const fields = parseStatus(w[1].body.body);
    assert.equal(fields.state, c.state, c.name);
    assert.equal(fields.gen, 900);
    assert.equal(fields.run, 456);
    assert.equal(fields.pr, 12);
    assert.equal(fields.round, c.next, c.name);
    assert.equal(decision.outcome, c.state === 'running' ? 'changes' : c.state);
    assert.ok(existsSync(join(outDir, 'feedback.json')), c.name);
  }
});

test('stopNote makes exactly two writes: the status first, then the note with no marker', async () => {
  const { calls, raw } = stubRaw();
  const gh = codeClient(raw, 'outcome', { issue: BRIEF.issue, statusId: BRIEF.status_id, pr: null });
  await stopNote({ gh, brief: BRIEF, round: 0, pr: null, code: 'MODEL_BLOCKED', result: { blocked_reason: 'Needs a decision.', open_decisions: ['Which field?'] } });
  const w = writes(calls);
  assert.equal(w.length, 2);
  assert.equal(w[0].method, 'PATCH');
  assert.equal(w[0].path, '/repos/{repo}/issues/comments/777');
  const fields = parseStatus(w[0].body.body);
  assert.deepEqual({ state: fields.state, gen: fields.gen, run: fields.run, round: fields.round, pr: fields.pr }, { state: 'stopped', gen: 900, run: 456, round: 0, pr: 0 });
  assert.equal(w[1].method, 'POST');
  assert.equal(w[1].path, '/repos/{repo}/issues/2404/comments');
  assert.equal(parseStatus(w[1].body.body), null);
  assert.match(w[1].body.body, /Needs a decision/);
  assert.match(w[1].body.body, /Which field/);
  assert.match(w[1].body.body, /factory:build/);
});

test('stopNote for a gate stop with a pull request writes its number into the status', async () => {
  const { calls, raw } = stubRaw();
  const gh = codeClient(raw, 'outcome', { issue: BRIEF.issue, statusId: BRIEF.status_id, pr: 12 });
  await stopNote({ gh, brief: BRIEF, round: 1, pr: 12, code: 'PROTECTED_PATH', detail: ['PROTECTED_PATH src/x.rs'] });
  const w = writes(calls);
  assert.equal(w.length, 2);
  const fields = parseStatus(w[0].body.body);
  assert.equal(fields.state, 'stopped');
  assert.equal(fields.round, 1);
  assert.equal(fields.pr, 12);
  assert.match(w[1].body.body, /src\/x\.rs/);
});

/** cliFiles: a fresh folder with the brief and the CI state, for main's command line. Removed when the test ends. */
function cliFiles(t) {
  const dir = mkdtempSync(join(tmpdir(), 'r4-62-outcome-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, 'brief.json'), JSON.stringify(BRIEF));
  writeFileSync(join(dir, 'ci.json'), JSON.stringify(GREEN));
  return dir;
}

/** liveOutcome: main on `raw` with the run's own environment still on and not paused; returns the outputs. */
async function liveOutcome(argv, raw) {
  const outputs = {};
  const env = { FACTORY_CODE: 'on', FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0', GITHUB_RUN_ATTEMPT: '1' };
  await main(argv, { raw, env, emit: (k, v) => { outputs[k] = v; } });
  return outputs;
}

test('a live pause ends stop and finish as state=stop with PAUSED: no call and no feedback.json', async (t) => {
  const dir = cliFiles(t);
  const brief = join(dir, 'brief.json');
  const out = join(dir, 'out');
  const argvs = [
    ['stop', '--brief', brief, '--round', '0', '--code', 'MODEL_BLOCKED'],
    ['finish', '--brief', brief, '--round', '0', '--pr', '12', '--ci', join(dir, 'ci.json'), '--out', out],
  ];
  for (const argv of argvs) {
    const { calls, raw } = stubRaw();
    raw.vars.FACTORY_PAUSED = '1';
    assert.deepEqual(await liveOutcome(argv, raw), { state: 'stop', code: 'PAUSED' });
    assert.equal(calls.length, 0);
    assert.equal(existsSync(join(out, 'feedback.json')), false);
  }
});

test('an unpaused stop makes one status edit and one note, and ends stopped', async (t) => {
  const dir = cliFiles(t);
  const { calls, raw } = stubRaw();
  const argv = ['stop', '--brief', join(dir, 'brief.json'), '--round', '0', '--code', 'MODEL_BLOCKED'];
  assert.deepEqual(await liveOutcome(argv, raw), { state: 'stopped', code: 'MODEL_BLOCKED' });
  assert.deepEqual(writes(calls).map((c) => `${c.method} ${c.path}`), [
    'PATCH /repos/{repo}/issues/comments/777',
    'POST /repos/{repo}/issues/2404/comments',
  ]);
});

test('a stop note cannot write to another issue or status', async () => {
  const { raw } = stubRaw();
  const gh = codeClient(raw, 'outcome', { issue: BRIEF.issue, statusId: BRIEF.status_id, pr: null });
  await assert.rejects(
    stopNote({ gh, brief: { ...BRIEF, status_id: 778 }, round: 0, pr: null, code: 'MODEL_FAILED' }),
    /write refused:/,
  );
});

test('feedback leaves out nits and keeps the end of the log', () => {
  const log = `${'a'.repeat(70000)}END`;
  const fb = makeFeedback({ round: 0, review: { verdict: 'changes', summary_markdown: 'Fix it.', comments: [NIT, BLOCK] }, ci: { state: 'red', failed: [7] }, log });
  assert.equal(fb.round, 0);
  assert.deepEqual(fb.review.comments, [BLOCK]);
  assert.equal(fb.ci.state, 'red');
  assert.deepEqual(fb.ci.failed_jobs, ['7']);
  assert.equal(fb.ci.log.length, 60000);
  assert.ok(fb.ci.log.endsWith('END'));
  assert.equal(makeFeedback({ round: 1, review: null, ci: null, log: '' }).review, null);
});

test('readOptional gives the fallback for a missing path or a flag, and the file value otherwise', () => {
  const dir = mkdtempSync(join(tmpdir(), 'r4-14-optional-'));
  const file = join(dir, 'review.json');
  assert.equal(readOptional(join(dir, 'absent.json'), null), null);
  assert.equal(readOptional(true, 'fallback'), 'fallback');
  assert.equal(readOptional(undefined, 'fallback'), 'fallback');
  writeFileSync(file, JSON.stringify({ verdict: 'pass' }));
  assert.deepEqual(readOptional(file, null), { verdict: 'pass' });
});

test('a gate stop note lists the codes and paths from push.mjs stop.json', async () => {
  const { calls, raw } = stubRaw();
  const gh = codeClient(raw, 'outcome', { issue: BRIEF.issue, statusId: BRIEF.status_id, pr: 12 });
  const detail = { code: 'PROTECTED_PATH', detail: 'PROTECTED_PATH: .github/a.yml\nBAD_PATH: b?c' };
  await stopNote({ gh, brief: BRIEF, round: 0, pr: 12, code: 'PROTECTED_PATH', detail });
  const body = writes(calls)[1].body.body;
  assert.match(body, /- PROTECTED_PATH: \.github\/a\.yml/);
  assert.match(body, /- BAD_PATH: b\?c/);
});

test('a long round comment keeps its CI lines and run link', async () => {
  const { calls, raw } = stubRaw();
  const gh = codeClient(raw, 'outcome', { issue: BRIEF.issue, statusId: BRIEF.status_id, pr: 12 });
  const review = {
    verdict: 'pass',
    summary_markdown: 's'.repeat(5000),
    contract: MET_ROWS,
    comments: Array.from({ length: 20 }, () => ({ path: 'a.rs', line: 1, severity: 'blocking', body: 'f'.repeat(1000) })),
  };
  const outDir = join(mkdtempSync(join(tmpdir(), 'r4-14-long-')), 'round');
  const ci = { state: 'green', runs: [{ id: 5, conclusion: 'success' }] };
  await finish({ gh, brief: BRIEF, round: 0, pr: 12, review, ci, log: '', outDir, fixRounds: 2, runUrl: 'run-link' });
  const body = writes(calls)[0].body.body;
  assert.match(body, /actions\/runs\/5/);
  assert.match(body, /run-link/);
});

test('a stop note keeps its last line when the open decisions are long', async () => {
  const { calls, raw } = stubRaw();
  const gh = codeClient(raw, 'outcome', { issue: BRIEF.issue, statusId: BRIEF.status_id, pr: null });
  const open_decisions = Array.from({ length: 20 }, (_, i) => `${i} ${'d'.repeat(1000)}`);
  await stopNote({ gh, brief: BRIEF, round: 0, pr: null, code: 'MODEL_BLOCKED', result: { blocked_reason: 'Needs a decision.', open_decisions } });
  assert.ok(writes(calls)[1].body.body.endsWith('then remove and add `factory:build`.'));
});

test('model text is cleaned before it is posted', async () => {
  const bad = '@someone <!-- x --> Fixes #1';
  const dir = join(mkdtempSync(join(tmpdir(), 'r4-14-clean-')), 'round');
  const round = stubRaw();
  const gh = codeClient(round.raw, 'outcome', { issue: BRIEF.issue, statusId: BRIEF.status_id, pr: 12 });
  const review = {
    verdict: bad,
    summary_markdown: bad,
    contract: [{ id: 'AC1', status: 'not_met', evidence: bad }],
    comments: [{ path: bad, line: 1, severity: 'blocking', body: bad }],
  };
  await finish({ gh, brief: BRIEF, round: 0, pr: 12, review, ci: { state: 'red', failed: [] }, log: '', outDir: dir, fixRounds: 2, runUrl: 'run-link' });
  const pr = writes(round.calls)[0].body.body;
  const note = stubRaw();
  const noteGh = codeClient(note.raw, 'outcome', { issue: BRIEF.issue, statusId: BRIEF.status_id, pr: null });
  await stopNote({ gh: noteGh, brief: BRIEF, round: 0, pr: null, code: 'MODEL_BLOCKED', detail: [bad], result: { blocked_reason: bad, open_decisions: [bad] } });
  const stopBody = writes(note.calls)[1].body.body;
  for (const body of [pr, stopBody]) {
    assert.doesNotMatch(body, /@(?!\u200B)/);
    assert.doesNotMatch(body, /<!--/);
    assert.doesNotMatch(body, /Fixes #1/);
  }
});

test('the feedback names the failed workflow', () => {
  const ci = { state: 'red', failed: [7], runs: [{ id: 7, path: '.github/workflows/test.yml' }] };
  assert.deepEqual(makeFeedback({ round: 0, ci }).ci.failed_jobs, ['.github/workflows/test.yml (run 7)']);
});

test('the feedback holds only the unmet criteria, with their text', () => {
  const contract = [
    { id: 'AC1', status: 'met', evidence: 'Kept.' },
    { id: 'AC2', status: 'not_met', evidence: 'Not added.' },
  ];
  const fb = makeFeedback({ round: 0, review: { verdict: 'changes', contract, comments: [] }, ci: GREEN, criteria: CRITERIA });
  assert.deepEqual(fb.criteria, [{ id: 'AC2', text: 'Add the new check.', status: 'not_met', evidence: 'Not added.' }]);
  const none = makeFeedback({ round: 0, review: null, ci: null, log: '', criteria: CRITERIA });
  assert.deepEqual(none.criteria.map((row) => [row.id, row.status]), [['AC1', 'missing'], ['AC2', 'missing']]);
  assert.equal(none.criteria[0].evidence, 'The reviewer gave no answer for this one. Check it yourself and say how.');
});

test('the round comment grades each criterion and lists the ones a person must check', async () => {
  const { calls, raw } = stubRaw();
  const gh = codeClient(raw, 'outcome', { issue: BRIEF.issue, statusId: BRIEF.status_id, pr: 12 });
  const contract = [MET_ROWS[0], { id: 'AC2', status: 'cannot_check', evidence: 'Needs a live client.' }];
  const outDir = join(mkdtempSync(join(tmpdir(), 'r4-27-check-')), 'round');
  const decision = await finish({ gh, brief: BRIEF, round: 0, pr: 12, review: { ...PASS, contract }, ci: GREEN, log: '', outDir, fixRounds: 2 });
  assert.equal(decision.outcome, 'ready');
  const body = writes(calls)[0].body.body;
  assert.match(body, /\| No\. \| Criterion \| Result \| Evidence \|/);
  assert.match(body, /\| AC1 \| Keep the old path\. \| met \| The old path is kept\. \|/);
  assert.match(body, /\| AC2 \| Add the new check\. \| a person must check \| Needs a live client\. \|/);
  assert.match(body, /\*\*A person must check before merging:\*\*\n- AC2: Add the new check\./);
  assert.match(body, /When this is merged and every item is checked, close this issue by hand\./);
});

test('a ready comment keeps the person-check list and the closing line when the review is long', async () => {
  const { calls, raw } = stubRaw();
  const gh = codeClient(raw, 'outcome', { issue: BRIEF.issue, statusId: BRIEF.status_id, pr: 12 });
  const criteria = Array.from({ length: 30 }, (_, i) => ({ id: `AC${i + 1}`, text: 't'.repeat(500), origin: 'author' }));
  const contract = criteria.map((c, i) => (
    i === 29 ? { id: c.id, status: 'cannot_check', evidence: 'e'.repeat(500) } : { id: c.id, status: 'met', evidence: 'e'.repeat(500) }
  ));
  const brief = { ...BRIEF, criteria };
  const outDir = join(mkdtempSync(join(tmpdir(), 'r4-27-long-')), 'round');
  const review = { ...PASS, summary_markdown: 's'.repeat(4000), contract };
  const decision = await finish({ gh, brief, round: 0, pr: 12, review, ci: GREEN, log: '', outDir, fixRounds: 2 });
  assert.equal(decision.outcome, 'ready');
  const body = writes(calls)[0].body.body;
  assert.match(body, /\*\*A person must check before merging:\*\*\n- AC30: /);
  assert.match(body, /\| AC30 \| t+ \| a person must check \|/);
  assert.match(body, /close this issue by hand\./);
  assert.ok(body.length < 65536);
});

test('the round comment words an unmet and an unanswered criterion', async () => {
  const { calls, raw } = stubRaw();
  const gh = codeClient(raw, 'outcome', { issue: BRIEF.issue, statusId: BRIEF.status_id, pr: 12 });
  const contract = [{ id: 'AC1', status: 'not_met', evidence: 'Gone.' }];
  const outDir = join(mkdtempSync(join(tmpdir(), 'r4-27-words-')), 'round');
  const decision = await finish({ gh, brief: BRIEF, round: 0, pr: 12, review: { ...PASS, contract }, ci: GREEN, log: '', outDir, fixRounds: 2 });
  assert.equal(decision.outcome, 'changes');
  const written = JSON.parse(readFileSync(join(outDir, 'feedback.json'), 'utf8'));
  assert.deepEqual(written.criteria.map((row) => [row.id, row.status]), [['AC1', 'not_met'], ['AC2', 'missing']]);
  const body = writes(calls)[0].body.body;
  assert.match(body, /will fix the unmet criteria, the findings and the failed checks\./);
  assert.match(body, /\| AC1 \| Keep the old path\. \| not met \| Gone\. \|/);
  assert.match(body, /\| AC2 \| Add the new check\. \| no answer \| The reviewer gave no answer for this one\. Check it yourself and say how\. \|/);
  assert.doesNotMatch(body, /close this issue by hand/);
  assert.doesNotMatch(body, /must check before merging/);
});

test('hostile evidence is defused in the round comment table', async () => {
  const { calls, raw } = stubRaw();
  const gh = codeClient(raw, 'outcome', { issue: BRIEF.issue, statusId: BRIEF.status_id, pr: 12 });
  const evil = 'a | b @someone <!-- x --> Fixes #1 `code`';
  const contract = [MET_ROWS[0], { id: 'AC2', status: 'cannot_check', evidence: evil }];
  const outDir = join(mkdtempSync(join(tmpdir(), 'r4-27-hostile-')), 'round');
  await finish({ gh, brief: BRIEF, round: 0, pr: 12, review: { ...PASS, contract }, ci: GREEN, log: '', outDir, fixRounds: 2 });
  const body = writes(calls)[0].body.body;
  assert.match(body, /\| AC2 \| Add the new check\. \| a person must check \| a \\\| b /);
  assert.doesNotMatch(body, /@someone/);
  assert.doesNotMatch(body, /<!--/);
  assert.doesNotMatch(body, /Fixes #1/);
  assert.doesNotMatch(body, /`code`/);
});

test('a review of another patch or brief, or with no hash, is a bad handoff even when it passes', async (t) => {
  const cases = [
    ['another patch', roundFiles({ reviewPatch: sha('other patch') }), 'patch hash of the reviewer'],
    ['no patch hash', roundFiles({ reviewPatch: null }), 'patch hash of the reviewer'],
    ['another brief', roundFiles({ reviewBrief: sha('other brief') }), 'brief hash of the reviewer'],
    ['no brief hash', roundFiles({ reviewBrief: null }), 'brief hash of the reviewer'],
    ['another implementer brief', roundFiles({ codeBrief: sha('other brief') }), 'brief hash of the implementer'],
    ['no implementer run.json', roundFiles({ codeRun: false }), 'brief hash of the implementer'],
  ];
  const logged = t.mock.method(console, 'error', () => {});
  for (const [name, files, reason] of cases) {
    logged.mock.resetCalls();
    const { calls, raw } = stubRaw();
    const gh = codeClient(raw, 'outcome', { issue: BRIEF.issue, statusId: BRIEF.status_id, pr: 12 });
    const outDir = join(mkdtempSync(join(tmpdir(), 'r4-46-bad-')), 'round');
    const decision = await finishRound({ gh, brief: BRIEF, round: 0, pr: 12, review: PASS, ci: GREEN, log: '', outDir, fixRounds: 2, files });
    assert.deepEqual(decision, { outcome: 'stopped', code: 'BAD_HANDOFF' }, name);
    assert.deepEqual(logged.mock.calls.map((c) => c.arguments), [[`factory: outcome: handoff check failed: the ${reason} differs or is missing`]], name);
    assert.equal(writes(calls)[0].method, 'POST', name);
  }
});

test('the round comment ends with the plan-less build line and the patch hashes of a good round', async () => {
  const { calls, raw } = stubRaw();
  const gh = codeClient(raw, 'outcome', { issue: BRIEF.issue, statusId: BRIEF.status_id, pr: 12 });
  const outDir = join(mkdtempSync(join(tmpdir(), 'r4-46-built-')), 'round');
  const decision = await finish({ gh, brief: BRIEF, round: 0, pr: 12, review: PASS, ci: GREEN, log: '', outDir, fixRounds: 2 });
  assert.equal(decision.outcome, 'ready');
  const body = writes(calls)[0].body.body;
  const patch = sha(PATCH_TEXT).slice(0, 12);
  assert.match(body, new RegExp(`Built from patch ${patch}, reviewed patch ${patch}\\.$`));
  assert.doesNotMatch(body, /plan /);
});

test('a plan in the brief adds its short hash to the build line', async () => {
  const { calls, raw } = stubRaw();
  const gh = codeClient(raw, 'outcome', { issue: BRIEF.issue, statusId: BRIEF.status_id, pr: 12 });
  const outDir = join(mkdtempSync(join(tmpdir(), 'r4-46-plan-')), 'round');
  const plan = { sha: sha('the posted plan record'), data: { approach: 'Keep the path.' }, base_sha: 'b'.repeat(40), comment_id: 9, checks: [] };
  await finish({ gh, brief: { ...BRIEF, plan }, round: 0, pr: 12, review: PASS, ci: GREEN, log: '', outDir, fixRounds: 2 });
  await finish({ gh, brief: { ...BRIEF, plan: { ...plan, sha: 'not a hash' } }, round: 0, pr: 12, review: PASS, ci: GREEN, log: '', outDir, fixRounds: 2 });
  const [first, second] = writes(calls).filter((c) => c.method === 'POST').map((c) => c.body.body);
  assert.match(first, new RegExp(`Built from plan ${plan.sha.slice(0, 12)}, patch `));
  assert.match(second, /Built from plan none, patch /);
});
