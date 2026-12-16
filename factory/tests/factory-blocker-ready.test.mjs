// Issue #80: `blocker` clears on re-approval; `factory:ready` marks a PR waiting on a human.
// Pure plans and routes only (no GitHub): every effect is checked as data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { route } from '../lib/routes.mjs';
import { planEffects, allowedLabels, readyOffEffect } from '../lib/effects.mjs';
import { readyPlan, readyMarker, clearIfMoved } from '../lib/ready.mjs';
import { startBody } from '../lib/progress.mjs';
import { execute } from '../lib/github.mjs';
import { LABELS, AGENT_LABEL_ALLOW, CI_WORKFLOW_NAME } from '../lib/config.mjs';
import { LABEL_SPECS } from '../lib/labels.mjs';

const env = { FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' };
const human = { login: 'rhea-dev', type: 'User' };
const issue = (n, labels = []) => ({ number: n, labels: labels.map((name) => ({ name })) });
const full = { brief: { id: 1 }, plan: { id: 2 } };
const approve = (labels, spec = full) => route('issues', { action: 'labeled', sender: human, label: { name: LABELS.specApproved }, issue: issue(9, labels) }, { env, spec });

// The effect list only ever holds these ops for the label work.
const LABEL_OPS = new Set(['addLabels', 'removeLabel']);

// ---- blocker -------------------------------------------------------------

test('blocker: a blocked implementer still adds the label, and its next steps say re-approval clears it', () => {
  const subject = { type: 'issue', number: 9 };
  const fx = planEffects('cpp-implementer', { status: 'blocked', branch: 'factory/issue-9', title: 'T', body_markdown: 'Need the spec.' }, { hop: 2, subject });
  assert.deepEqual(fx.filter((e) => e.op === 'addLabels'), [{ op: 'addLabels', issue: 9, labels: [LABELS.blocker] }]);
  const body = fx.find((e) => e.op === 'comment').body;
  assert.doesNotMatch(body, /remove `blocker`/);
  assert.match(body, /re-adding it clears `blocker`/);
});

test('blocker: the no-commits block says the same, with no hand removal', () => {
  const subject = { type: 'issue', number: 9 };
  const fx = planEffects('content-builder', { status: 'ready', branch: 'factory/issue-9', title: 'T', body_markdown: 'Saved only binaries.' }, { hop: 2, subject, pushed: false });
  const body = fx.find((e) => e.op === 'comment').body;
  assert.doesNotMatch(body, /remove `blocker`/);
  assert.match(body, /re-adding it clears `blocker`/);
  assert.deepEqual(fx.find((e) => e.op === 'addLabels').labels, [LABELS.blocker]);
});

test('blocker: re-approval with a brief and a kind is the retry: it wakes the implementer and plans the removal', () => {
  const r = approve(['kind:story', LABELS.blocker]);
  assert.equal(r.wake.length, 1);
  assert.equal(r.wake[0].agent, 'story-writer');
  assert.equal(r.wake[0].clearedBlocker, true);
  assert.deepEqual(r.clearBlocker, { issue: 9 });
  assert.equal(r.notice, undefined);
  assert.equal(r.ignore, undefined);
});

test('blocker: a refused approval keeps the label and plans no removal', () => {
  for (const [labels, spec, why] of [
    [['kind:story', LABELS.blocker], {}, /brief/],
    [[LABELS.blocker], full, /no kind label/],
    [['kind:systems', LABELS.blocker], { brief: { id: 1 } }, /plan/],
  ]) {
    const r = approve(labels, spec);
    assert.equal(r.wake.length, 0, String(labels));
    assert.equal(r.clearBlocker, undefined, String(labels));
    assert.match(r.notice, why);
    assert.equal(r.wake[0]?.clearedBlocker, undefined);
  }
});

test('blocker: a start comment for the retry says so, and one for an ordinary run is unchanged', () => {
  const base = { agent: 'story-writer', model: 'sonnet', effort: 'medium', lane: 'hosted', event: 'issues.labeled', hop: 1 };
  const cleared = startBody({ ...base, clearedBlocker: true }, 'https://x/run');
  assert.match(cleared, /Cleared `blocker`: this run is the retry\. It is set again if the run blocks\./);
  // byte-for-byte what the start comment said before this change
  const legacy = '⏳ **story-writer** started · [watch the run](https://x/run)\n\n'
    + '| | |\n|---|---|\n| Model | sonnet |\n| Reasoning | medium |\n| Lane | hosted |\n| Triggered by | `issues.labeled` |\n| Hop | 1 |\n\n'
    + '<sub>cimmeria-factory · this comment is replaced with the result</sub>';
  assert.equal(startBody(base, 'https://x/run'), legacy);
  assert.equal(startBody({ ...base, clearedBlocker: false }, 'https://x/run'), legacy);
});

test('blocker: an issue labelled blocker or factory:ready wakes no one', () => {
  for (const name of [LABELS.blocker, LABELS.ready]) {
    const r = route('issues', { action: 'labeled', sender: human, label: { name }, issue: issue(9, [name]) }, { env });
    assert.deepEqual(r.wake, [], name);
    assert.equal(r.readyOff, undefined, name);
  }
});

test('labels: pull_request labeled and unlabeled never wake an agent', () => {
  for (const action of ['labeled', 'unlabeled']) {
    const pr = { number: 9, state: 'open', head: { ref: 'factory/issue-9', sha: 'abc' }, labels: [{ name: LABELS.ready }] };
    const r = route('pull_request', { action, sender: human, label: { name: LABELS.ready }, pull_request: pr }, { env });
    assert.deepEqual(r.wake, [], action);
  }
});

// ---- factory:ready: the label and its lifecycle ---------------------------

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

test('ready: a ping adds factory:ready after the review request and the comment', () => {
  const plan = readyPlan(readyBase());
  assert.equal(plan.ready, true);
  assert.deepEqual(plan.effects.map((e) => e.op), ['requestReviewers', 'comment', 'addLabels']);
  assert.deepEqual(plan.effects[2], { op: 'addLabels', issue: 9, labels: [LABELS.ready] });
  assert.ok(plan.effects[1].body.includes(readyMarker('abc123def4567890')));
});

test('ready: no condition met means no factory:ready addLabels', () => {
  const cases = {
    'a status pending': (b) => ({ ...b, statuses: [ok('factory/code-review'), { context: 'factory/perf', state: 'pending' }, ok('factory/verify')] }),
    'a status failing': (b) => ({ ...b, statuses: [{ context: 'factory/code-review', state: 'failure' }, ok('factory/perf'), ok('factory/verify')] }),
    'Factory CI not success': (b) => ({ ...b, ci: { ...ci, conclusion: 'failure' } }),
    'Factory CI not finished': (b) => ({ ...b, ci: { ...ci, conclusion: null, status: 'in_progress' } }),
    'a blocking thread open': (b) => ({ ...b, threads: [{ id: 't1', factory: true, blocking: true, resolved: false, path: 'a.cpp', line: 3 }] }),
    'a draft': (b) => ({ ...b, pr: { ...b.pr, draft: true } }),
    'halted': (b) => ({ ...b, pr: { ...b.pr, labels: [{ name: 'factory:halted' }] } }),
  };
  for (const [why, make] of Object.entries(cases)) {
    const plan = readyPlan(make(readyBase()));
    assert.equal(plan.ready, false, why);
    assert.ok(!(plan.effects ?? []).some((e) => e.op === 'addLabels'), why);
  }
});

test('ready: red signals plan removeLabel factory:ready in the same effect list', () => {
  const subject = { type: 'pr', number: 9, headRef: 'factory/issue-9', headSha: 'abc' };
  const perf = (state) => planEffects('perf-sentinel', { budget_ms: 6.5, report_markdown: 'r', within_budget: false, frame_ms: null }, { hop: 1, subject, perf: { status: 'ok', sha: 'abc', budget_ms: 8, frame: { p95: state === 'failure' ? 9.2 : 5 } } });
  const red = perf('failure');
  assert.equal(red.find((e) => e.op === 'status').state, 'failure');
  assert.deepEqual(red.at(-1), readyOffEffect(9));
  // green: no removal
  assert.ok(!perf('success').some((e) => e.op === 'removeLabel'));
  // the same status on an issue subject touches no PR label
  const issueSubject = { type: 'issue', number: 9 };
  assert.ok(!planEffects('cpp-implementer', { status: 'blocked', branch: 'factory/issue-9', title: 'T', body_markdown: 'b' }, { hop: 2, subject: issueSubject }).some((e) => e.op === 'removeLabel'));
});

test('ready: a changes request (review.changes) takes the label off in the same plan', () => {
  // a factory PR whose reviewer blocks: the blocking status is red and the fixer is dispatched
  const subject = { type: 'pr', number: 9, headRef: 'factory/issue-9', headSha: 'abc', autofix: false };
  const out = { summary_markdown: 'Blocking issue.', comments: [{ path: 'Source/x.cpp', line: 3, severity: 'blocking', body: 'leak', blocking_reason: 'correctness-bug', evidence: 'the buffer is never freed' }] };
  const fx = planEffects('code-reviewer', out, { hop: 1, subject, threads: [], round: 0, runUrl: 'https://r' });
  assert.ok(fx.some((e) => e.op === 'status' && e.state === 'failure'), JSON.stringify(fx.map((e) => e.op)));
  assert.ok(fx.some((e) => e.op === 'dispatch' && e.type === 'review.changes'), JSON.stringify(fx.map((e) => e.op)));
  assert.deepEqual(fx.at(-1), readyOffEffect(9));
});

test('ready: a new head, a closed PR and a red Factory CI run each take the label off (route, no wake)', () => {
  const pr = { number: 9, state: 'open', head: { ref: 'factory/issue-9', sha: 'newsha' }, labels: [] };
  const sync = route('pull_request', { action: 'synchronize', sender: human, pull_request: pr }, { env });
  assert.deepEqual(sync.readyOff, { pr: 9 });
  const closed = route('pull_request', { action: 'closed', sender: human, pull_request: { ...pr, state: 'closed' } }, { env });
  assert.deepEqual(closed.readyOff, { pr: 9 });
  const run = (conclusion, name = CI_WORKFLOW_NAME) => ({
    action: 'completed', sender: { login: 'github-actions[bot]', type: 'Bot' },
    workflow_run: { name, conclusion, head_sha: 'newsha', head_branch: 'factory/issue-9', head_repository: { full_name: 'o/r' }, pull_requests: [{ number: 9 }] },
    repository: { full_name: 'o/r' },
  });
  const red = route('workflow_run', run('failure'), { env });
  assert.deepEqual(red.readyOff, { pr: 9 });
  assert.deepEqual(red.wake, []);
  assert.equal(route('workflow_run', run('success'), { env }).readyOff, undefined);
  assert.equal(route('workflow_run', run('failure', 'Some Other Workflow'), { env }).readyOff, undefined);
});

test('ready: a label-only re-add on the same head posts no comment and no ping marker', () => {
  const b = readyBase();
  const first = readyPlan(b);
  const marker = first.effects.find((e) => e.op === 'comment').body;
  const again = readyPlan({ ...b, comments: [marker] });
  assert.equal(again.ready, true);
  assert.equal(again.labelOnly, true);
  assert.deepEqual(again.effects, [{ op: 'addLabels', issue: 9, labels: [LABELS.ready] }]);
  // the marker count for this SHA stays at one: nothing new was written
  assert.equal(again.effects.filter((e) => e.op === 'comment').length, 0);
  // already labelled and announced: nothing to do
  const done = readyPlan({ ...b, pr: { ...b.pr, labels: [{ name: LABELS.ready }] }, comments: [marker] });
  assert.equal(done.ready, false);
  assert.match(done.reason, /already announced/);
});

test('ready: the head moved while the label was written, so the label comes off again', async () => {
  const calls = [];
  const gh = {
    req: async (method, path) => {
      calls.push([method, path]);
      if (method === 'GET') return { head: { sha: 'newer' } };
      return null;
    },
  };
  await clearIfMoved(gh, 9, 'judged', (g, effects) => execute(g, effects));
  assert.deepEqual(calls, [['GET', '/repos/{repo}/pulls/9'], ['DELETE', '/repos/{repo}/issues/9/labels/factory%3Aready']]);
});

test('ready: the head unchanged means the label stays', async () => {
  const calls = [];
  const gh = { req: async (method, path) => { calls.push([method, path]); return method === 'GET' ? { head: { sha: 'judged' } } : null; } };
  await clearIfMoved(gh, 9, 'judged', (g, effects) => execute(g, effects));
  assert.deepEqual(calls, [['GET', '/repos/{repo}/pulls/9']]);
});

test('ready: removing a label that is already absent (404) does not fail the apply', async () => {
  const gh = { req: async () => { throw new Error('req DELETE /repos/{repo}/issues/9/labels/factory%3Aready: 404 Not Found'); } };
  await execute(gh, [readyOffEffect(9)]);
});

test('ready: every effect the label logic produces is addLabels or removeLabel, never a comment, update or dispatch', () => {
  const b = readyBase();
  const ping = readyPlan(b).effects;
  const label = readyPlan({ ...b, comments: [ping.find((e) => e.op === 'comment').body] }).effects;
  for (const e of [...label, readyOffEffect(9)]) assert.ok(LABEL_OPS.has(e.op) || e.op === 'requestReviewers', e.op);
  assert.deepEqual(readyOffEffect(9), { op: 'removeLabel', issue: 9, label: LABELS.ready });
});

// ---- agents and the allowlist --------------------------------------------

test('agents: factory:ready is never allowed through an agent result', () => {
  assert.deepEqual(allowedLabels([LABELS.ready, 'kind:bug']), ['kind:bug']);
  assert.deepEqual(allowedLabels([LABELS.ready]), []);
  // a triage result naming it produces no addLabels containing it
  const fx = planEffects('triage', { kind: 'bug', labels: [LABELS.ready], comment_markdown: 'ok' }, { hop: 1, subject: { type: 'issue', number: 9 } });
  for (const e of fx) if (e.op === 'addLabels') assert.ok(!e.labels.includes(LABELS.ready), JSON.stringify(e));
});

test('agents: AGENT_LABEL_ALLOW is unchanged and matches no factory:ready pattern', () => {
  assert.deepEqual(AGENT_LABEL_ALLOW.map(String), ['/^kind:/', '/^area:/', '/^priority:/', '/^severity:/', '/^blocker$/', '/^playtest$/']);
  assert.equal(AGENT_LABEL_ALLOW.some((re) => re.test(LABELS.ready)), false);
  assert.equal(LABELS.ready, 'factory:ready');
});

test('labels: LABEL_SPECS creates factory:ready with a non-red colour', () => {
  const spec = LABEL_SPECS.find((l) => l.name === 'factory:ready');
  assert.ok(spec, 'factory:ready has a spec');
  assert.notEqual(spec.color.toLowerCase(), 'b60205');
  assert.notEqual(spec.color.toLowerCase(), 'd73a4a');
  assert.match(spec.description, /set and removed by the factory only/i);
});
