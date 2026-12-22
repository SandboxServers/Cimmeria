// Offline tests for the round outcome: the decision table, the round close-out, the stop note and
// the feedback. The stub raw client records every call; nothing here reaches the network or gh.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decide, finishRound, makeFeedback, readOptional, stopNote } from '../../cimmeria/code/outcome.mjs';
import { codeClient } from '../../cimmeria/code/client.mjs';
import { parseStatus } from '../../cimmeria/code/status.mjs';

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
  return { calls, raw };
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
    const decision = await finishRound({ gh, brief: BRIEF, round: c.round, pr: 12, review: c.review, ci: c.ci, log: 'log', outDir, fixRounds: 2, runUrl: 'run-link' });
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
  const contract = Array.from({ length: 20 }, (_, i) => ({ criterion: `c${i} ${'x'.repeat(500)}`, met: true, evidence: 'e'.repeat(500) }));
  const review = { verdict: 'pass', summary_markdown: 's'.repeat(5000), contract, comments: [] };
  const outDir = join(mkdtempSync(join(tmpdir(), 'r4-14-long-')), 'round');
  const ci = { state: 'green', runs: [{ id: 5, conclusion: 'success' }] };
  await finishRound({ gh, brief: BRIEF, round: 0, pr: 12, review, ci, log: '', outDir, fixRounds: 2, runUrl: 'run-link' });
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
    contract: [{ criterion: bad, met: false, evidence: bad }],
    comments: [{ path: bad, line: 1, severity: 'blocking', body: bad }],
  };
  await finishRound({ gh, brief: BRIEF, round: 0, pr: 12, review, ci: { state: 'red', failed: [] }, log: '', outDir: dir, fixRounds: 2, runUrl: 'run-link' });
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
  const decision = await finishRound({ gh, brief: BRIEF, round: 0, pr: 12, review: { ...PASS, contract }, ci: GREEN, log: '', outDir, fixRounds: 2 });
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
  const decision = await finishRound({ gh, brief, round: 0, pr: 12, review, ci: GREEN, log: '', outDir, fixRounds: 2 });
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
  const decision = await finishRound({ gh, brief: BRIEF, round: 0, pr: 12, review: { ...PASS, contract }, ci: GREEN, log: '', outDir, fixRounds: 2 });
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
  await finishRound({ gh, brief: BRIEF, round: 0, pr: 12, review: { ...PASS, contract }, ci: GREEN, log: '', outDir, fixRounds: 2 });
  const body = writes(calls)[0].body.body;
  assert.match(body, /\| AC2 \| Add the new check\. \| a person must check \| a \\\| b /);
  assert.doesNotMatch(body, /@someone/);
  assert.doesNotMatch(body, /<!--/);
  assert.doesNotMatch(body, /Fixes #1/);
  assert.doesNotMatch(body, /`code`/);
});
