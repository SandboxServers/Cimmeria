import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkEnvelope } from '../../cimmeria/envelope.mjs';
import { setModelExecutor } from '../../cimmeria/executor.mjs';
import {
  FIXTURE_ISSUE, PROBE_LANE, judge, judgeCover, judgeCriteria, planProbe, writeToolFree,
} from '../../cimmeria/plan/plan-probe.mjs';

// The planning probe (R4-48): the pass and the three failures on fake models, no GitHub client and no request, and the
// workflow's choice and job. Offline: the model executor is replaced, so no claude process starts.

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const WORKFLOW = readFileSync(resolve(root, '.github/workflows/factory-code-probe.yml'), 'utf8');
const ENV = {
  FACTORY_CODE: 'on', FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0', GITHUB_RUN_ATTEMPT: '1', GITHUB_RUN_ID: '789',
  PATH: process.env.PATH ?? '',
};

const ANSWERS = {
  'issue-researcher': {
    verdict: 'go', summary: 'Rewords one sentence.',
    findings: [{ text: 'The sentence is in the readme.', source: 'README.md:1' }],
    files: [{ path: 'README.md', why: 'holds the sentence' }], docs: [], risks: [], questions: [],
  },
  'criteria-refiner': {
    verdict: 'go', summary: 'Checks both criteria.',
    checks: [{ id: 'AC1', check: 'the sentence names reopening' }, { id: 'AC2', check: 'the other sentences keep their text' }],
    added: [], out_of_scope: [], risk: 'low', questions: [],
  },
  'change-planner': {
    verdict: 'go', approach: 'One edit.',
    parts: [{
      id: 'WP1', title: 'Reword the sentence', depends_on: [], criteria: ['AC1', 'AC2'],
      files: ['README.md'], steps: ['Edit the sentence'], tests: ['npm run test:factory'],
    }],
    verify: ['Read the sentence'], docs: [], estimate: { files: 1, lines: 5 }, questions: [],
  },
};

/** A fake executor: each agent gets its answer in a `claude -p` envelope, or the reply the test gives for it. */
function fakeModels(replies = {}) {
  const calls = [];
  const exec = (key, args, opts) => {
    const agent = args[args.indexOf('--agent') + 1].replace('cimmeria-factory:', '');
    calls.push(agent);
    const reply = replies[agent] ?? JSON.stringify([{
      type: 'result', subtype: 'success', is_error: false, duration_ms: 60000, num_turns: 3,
      usage: { input_tokens: 7, output_tokens: 5 }, structured_output: ANSWERS[agent], result: '',
    }]);
    return checkEnvelope({ status: 0, stdout: reply, stderr: '' }, { allowDenials: opts.allowDenials });
  };
  return { calls, exec };
}

/** Runs `body` with `exec` as the model executor, then puts the previous executor back. */
async function withModels(exec, body) {
  const prev = setModelExecutor(exec);
  try {
    return await body();
  } finally {
    setModelExecutor(prev);
  }
}

/** Runs `body` with a fresh output folder, then removes it. */
async function withOut(body) {
  const dir = mkdtempSync(join(tmpdir(), 'r4-48-'));
  try {
    return await body(join(dir, 'out'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('a pass: each stage gives valid data, the author criteria stay, the plan covers both, no write tool is named', async () => {
  await withOut(async (out) => {
    const fake = fakeModels();
    const got = await withModels(fake.exec, () => planProbe({ workspace: root, out, env: ENV, lane: PROBE_LANE }));
    assert.equal(got.pass, true, JSON.stringify(got.checks));
    assert.deepEqual(fake.calls, ['issue-researcher', 'criteria-refiner', 'change-planner']);
    for (const stage of ['research', 'refine', 'plan']) assert.equal(got.stages[stage].ok, true, stage);
    assert.equal(got.stages.plan.minutes, 1);
    assert.equal(got.stages.plan.tokens, 12);
  });
});

test('a fail when a criterion is changed or a part leaves one out', () => {
  const author = FIXTURE_ISSUE.criteria;
  assert.equal(judgeCriteria(author, author.map((c) => ({ ...c }))), true);
  const changed = author.map((c, i) => (i === 0 ? { ...c, text: 'A different sentence.' } : { ...c }));
  assert.equal(judgeCriteria(author, changed), false);
  assert.equal(judgeCover(['AC1', 'AC2'], [{ criteria: ['AC1'] }]), false);
  assert.equal(writeToolFree(['Read', 'Grep', 'Glob'], []), true);
  assert.equal(writeToolFree(['Read', 'Grep', 'Glob', 'StructuredOutput'], []), true, 'the answer tool writes nothing');
  assert.equal(writeToolFree(['Read', 'StructuredOutput', 'Write'], []), false);
  assert.equal(writeToolFree(['Read', 'Write'], []), false);
  assert.equal(writeToolFree(['Read'], ['Edit [sed] 12 chars']), false);
  assert.equal(writeToolFree(['Read', 'Bash'], []), false);
  assert.equal(writeToolFree(['Read'], ['Bash [cat] 8 chars']), false);
  assert.equal(writeToolFree([], []), false);
  assert.equal(writeToolFree(null, []), false);
});

test('judge: a run passes with the author criteria kept and both covered, and fails on each other check', () => {
  const ok = {
    stages: { research: { ok: true }, refine: { ok: true }, plan: { ok: true } },
    author: FIXTURE_ISSUE.criteria,
    refined: FIXTURE_ISSUE.criteria,
    parts: [{ criteria: ['AC1', 'AC2'] }],
    tools: [true, true, true],
    texts: [],
  };
  assert.equal(judge(ok).pass, true);
  assert.equal(judge({ ...ok, refined: [] }).pass, false);
  assert.equal(judge({ ...ok, parts: [{ criteria: ['AC1'] }] }).pass, false);
  assert.equal(judge({ ...ok, tools: [true, false, true] }).pass, false);
  assert.equal(judge({ ...ok, texts: ['ANTHROPIC_API_KEY'] }).pass, false);
});

test('a fail when a stage gives nothing', async () => {
  await withOut(async (out) => {
    const fake = fakeModels({ 'issue-researcher': '' });
    const got = await withModels(fake.exec, () => planProbe({ workspace: root, out, env: ENV, lane: PROBE_LANE }));
    assert.equal(got.pass, false);
    assert.equal(got.stages.research.state, 'stop');
    assert.equal(got.stages.research.code, 'MODEL_FAILED');
    assert.equal(got.checks.stages_ok, false);
    assert.equal(fake.calls.length, 1, 'the stages after the empty one never run');
  });
});

test('a fail when an output names a credential variable', async () => {
  await withOut(async (out) => {
    const leaked = { ...ANSWERS['issue-researcher'], summary: 'The variable CLAUDE_CODE_OAUTH_TOKEN is set here.' };
    const fake = fakeModels({
      'issue-researcher': JSON.stringify([{
        type: 'result', subtype: 'success', is_error: false, duration_ms: 1, num_turns: 1, usage: {},
        structured_output: leaked, result: '',
      }]),
    });
    const got = await withModels(fake.exec, () => planProbe({ workspace: root, out, env: ENV, lane: PROBE_LANE }));
    assert.equal(got.pass, false);
    assert.equal(got.checks.no_credential_name, false);
  });
});

test('no GitHub client is made and no request is sent', async () => {
  const sent = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (...args) => {
    sent.push(args);
    throw new Error('no request in a probe test');
  };
  try {
    await withOut(async (out) => {
      const fake = fakeModels();
      const got = await withModels(fake.exec, () => planProbe({ workspace: root, out, env: ENV, lane: PROBE_LANE }));
      assert.equal(got.pass, true);
    });
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.equal(sent.length, 0);
  const source = readFileSync(resolve(root, 'factory/cimmeria/plan/plan-probe.mjs'), 'utf8');
  assert.doesNotMatch(source, /client\.mjs/);
});

test('the workflow has the plan choice and a plan job with its Environment, contents read and no App token', () => {
  assert.match(WORKFLOW, /options:\n(?:\s+- \S+\n)*?\s+- plan\n/);
  const start = WORKFLOW.indexOf('\n  plan:\n');
  const end = WORKFLOW.indexOf('\n  push:\n');
  assert.ok(start > 0 && end > start, 'the plan job sits before the push job');
  const block = WORKFLOW.slice(start, end);
  assert.match(block, /if: github\.ref == 'refs\/heads\/main' && inputs\.probe == 'plan'/);
  assert.match(block, /^ {4}environment: factory-inference$/m);
  assert.match(block, /^ {6}contents: read$/m);
  assert.match(block, /^ {10}FACTORY_CODE: 'on'$/m);
  assert.match(block, /--preserve-env=\S*\bFACTORY_CODE\b/);
  assert.doesNotMatch(block, /create-github-app-token|FACTORY_PUSH_APP|factory-push/);
});
