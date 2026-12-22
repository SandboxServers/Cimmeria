import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evalExpr, jobIf } from '../../cimmeria/workflow-guards.mjs';
import { LANE } from '../../cimmeria/code/lane.mjs';

// The planning caller and its sweep: the seven jobs with their Environments, needs and conditions, the split between the
// model jobs (the model token, no App key) and the posting jobs (the App key, no model token), the pinned actions, and
// the run steps that may hold no expression. The split is the point: a model step moved into a posting job fails below.

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const read = (name) => readFileSync(resolve(root, '.github/workflows', name), 'utf8');
const plan = read('factory-plan.yml');
const sweep = read('factory-code-sweep.yml');

// The table of the jobs: the Environment, the needs and the if of each, as the planning contract states them.
const TABLE = {
  admit: { env: 'factory-app', needs: [], if: `vars.FACTORY_CODE == 'on' && vars.FACTORY_MODE == 'triage' && github.event.label.name == '${LANE.plan.label}'` },
  research: { env: 'factory-inference', needs: ['admit'], if: "needs.admit.outputs.admitted == 'true'" },
  post_research: { env: 'factory-app', needs: ['admit', 'research'], if: "needs.research.result == 'success'" },
  refine: { env: 'factory-inference', needs: ['admit', 'post_research'], if: "needs.post_research.outputs.verdict == 'go'" },
  post_refine: { env: 'factory-app', needs: ['admit', 'refine'], if: "needs.refine.result == 'success'" },
  plan: { env: 'factory-inference', needs: ['admit', 'post_refine'], if: "needs.post_refine.outputs.verdict == 'go'" },
  post_plan: { env: 'factory-app', needs: ['admit', 'plan'], if: "needs.plan.result == 'success'" },
};
const MODEL_JOBS = Object.keys(TABLE).filter((j) => TABLE[j].env === 'factory-inference');
const POSTING_JOBS = Object.keys(TABLE).filter((j) => j !== 'admit' && TABLE[j].env === 'factory-app');

/** jobs: the lines under each job key of `text`, keyed by job name. Only the `jobs:` section is read. */
function jobs(text) {
  const out = {};
  let cur = null;
  for (const line of text.slice(text.indexOf('\njobs:')).split('\n')) {
    const m = /^ {2}([A-Za-z0-9_-]+):\s*$/.exec(line);
    if (m) {
      cur = m[1];
      out[cur] = [];
    } else if (cur) {
      out[cur].push(line);
    }
  }
  return out;
}

/** steps: the step blocks of one job's lines, each from its `      - ` marker to the next one. */
function steps(jobLines) {
  const out = [];
  for (const line of jobLines) {
    if (/^ {6}- /.test(line)) out.push([line]);
    else if (out.length) out[out.length - 1].push(line);
  }
  return out;
}

/** liveLines: the lines of `text` that are not comments. */
function liveLines(text) {
  return text.split('\n').filter((line) => !/^\s*#/.test(line)).join('\n');
}

/** runBlocks: the text of each `run:` in `text`, its own line plus any block lines under it. */
function runBlocks(text) {
  const lines = liveLines(text).split('\n');
  const out = [];
  lines.forEach((line, i) => {
    const m = /^(\s*)run:\s*(.*)$/.exec(line);
    if (!m) return;
    const indent = m[1].length;
    const body = [m[2]];
    for (let j = i + 1; j < lines.length && (lines[j].trim() === '' || lines[j].length - lines[j].trimStart().length > indent); j += 1) {
      body.push(lines[j]);
    }
    out.push(body.join('\n'));
  });
  return out;
}

/** needsOf: the `needs:` of one job's lines, as a list. */
function needsOf(jobLines) {
  const line = jobLines.find((l) => /^ {4}needs:/.test(l));
  if (!line) return [];
  const value = line.replace(/^ {4}needs:\s*/, '');
  return value.startsWith('[') ? value.slice(1, -1).split(',').map((s) => s.trim()) : [value];
}

const jobsOf = jobs(plan);

test('the seven jobs, in order, with their Environments, needs, if and timeout', () => {
  assert.deepEqual(Object.keys(jobsOf), Object.keys(TABLE));
  for (const [name, want] of Object.entries(TABLE)) {
    const lines = jobsOf[name];
    assert.ok(lines.includes(`    environment: ${want.env}`), `${name} runs in ${want.env}`);
    assert.deepEqual(needsOf(lines), want.needs, `${name} needs`);
    assert.equal(jobIf(plan, name), want.if, `${name} if`);
    const timeout = want.env === 'factory-inference' ? 30 : 10;
    assert.ok(lines.includes(`    timeout-minutes: ${timeout}`), `${name} times out after ${timeout} minutes`);
  }
});

test('admit starts only with the lane on, triage mode and the planning label', () => {
  const cond = jobIf(plan, 'admit');
  const starts = [];
  for (const FACTORY_CODE of [undefined, 'off', 'on']) {
    for (const FACTORY_MODE of ['off', 'triage']) {
      for (const label of [LANE.plan.label, 'factory:build']) {
        const vars = { FACTORY_MODE };
        if (FACTORY_CODE !== undefined) vars.FACTORY_CODE = FACTORY_CODE;
        if (evalExpr(cond, { vars, github: { event: { label: { name: label } } } }) === true) {
          starts.push({ FACTORY_CODE, FACTORY_MODE, label });
        }
      }
    }
  }
  assert.deepEqual(starts, [{ FACTORY_CODE: 'on', FACTORY_MODE: 'triage', label: LANE.plan.label }]);
  assert.match(jobsOf.admit.join('\n'), /^ {4}concurrency:\n {6}group: factory-plan-admit\n {6}cancel-in-progress: false\n {6}queue: max$/m);
  assert.equal(evalExpr(jobIf(sweep, 'sweep'), { vars: { FACTORY_CODE: 'on' } }), true);
});

test('no job holds two of the model token, the App key and the push App key', () => {
  for (const [name, lines] of Object.entries(jobsOf)) {
    const text = lines.join('\n');
    const held = [
      /secrets\.CLAUDE_CODE_OAUTH_TOKEN/.test(text) && 'model token',
      /secrets\.FACTORY_APP_PRIVATE_KEY/.test(text) && 'App key',
      /secrets\.FACTORY_PUSH_APP_PRIVATE_KEY/.test(text) && 'push App key',
    ].filter(Boolean);
    assert.ok(held.length <= 1, `${name} holds ${held.join(' and ')}`);
  }
  for (const name of MODEL_JOBS) {
    const text = jobsOf[name].join('\n');
    assert.match(text, /secrets\.CLAUDE_CODE_OAUTH_TOKEN/, `${name} holds the model token`);
    assert.doesNotMatch(text, /GH_TOKEN/, `${name} has no GH_TOKEN`);
    assert.doesNotMatch(text, /create-github-app-token/, `${name} has no App token step`);
    assert.doesNotMatch(text, /: write\b/, `${name} asks for no write permission`);
  }
});

test('each posting job takes an App token with issues write and nothing else', () => {
  for (const name of POSTING_JOBS) {
    const tokens = steps(jobsOf[name]).filter((s) => s.some((l) => /uses: actions\/create-github-app-token@/.test(l)));
    assert.equal(tokens.length, 1, `${name} has one App token step`);
    const perms = tokens[0].filter((l) => /^\s+permission-/.test(l)).map((l) => l.trim());
    assert.deepEqual(perms, ['permission-issues: write', 'permission-actions-variables: read'], name);
  }
});

test('the run steps hold no expression, and no clean-up condition is used', () => {
  for (const block of runBlocks(plan)) assert.doesNotMatch(block, /\$\{\{/, block);
  assert.ok(runBlocks(plan).length >= 10, 'the run steps are read');
  assert.doesNotMatch(liveLines(plan), /always\(\)|failure\(\)|cancelled\(\)/);
});

test('every action is pinned by commit, and every job runs on ubuntu-latest', () => {
  for (const line of liveLines(plan).split('\n').filter((l) => /^\s*-?\s*uses:/.test(l))) {
    assert.match(line, /uses: [\w./-]+@[0-9a-f]{40} # v\d/, line);
  }
  for (const [name, lines] of Object.entries(jobsOf)) {
    assert.ok(lines.includes('    runs-on: ubuntu-latest'), name);
  }
});

test('no trigger or secret pattern the planning lane must not use appears, comments included', () => {
  assert.doesNotMatch(plan, /workflow_run|pull_request_target/);
  assert.doesNotMatch(plan, /secrets:\s*inherit/);
  assert.match(plan, /on:\n {2}issues:\n {4}types: \[labeled\]/);
});

test('every step that runs a factory program carries the four factory variables', () => {
  let checked = 0;
  for (const lines of Object.values(jobsOf)) {
    for (const step of steps(lines)) {
      const text = step.join('\n');
      if (!/factory\/cimmeria\/plan\//.test(text)) continue;
      checked += 1;
      for (const line of [
        '          FACTORY_MODE: ${{ vars.FACTORY_MODE }}',
        '          FACTORY_CODE: ${{ vars.FACTORY_CODE }}',
        '          FACTORY_PAUSED_SNAPSHOT: ${{ vars.FACTORY_PAUSED }}',
        '          FACTORY_BOT_LOGIN: cimmeria-factory[bot]',
      ]) {
        assert.ok(step.includes(line), `${line.trim()} in ${step[0].trim()}`);
      }
    }
  }
  assert.ok(checked >= 7, `checked ${checked} program steps`);
});

test('every planning script the workflow names exists', () => {
  const named = new Set(liveLines(plan).match(/factory\/cimmeria\/plan\/[A-Za-z0-9_.-]+\.mjs/g));
  assert.ok(named.size >= 3, 'the scripts are named');
  for (const p of named) assert.ok(existsSync(resolve(root, p)), p);
});

test('the sweep runs the code sweep, then the plan sweep, with the same environment', () => {
  const sweepSteps = steps(jobs(sweep).sweep);
  const find = (script) => sweepSteps.find((s) => s.join('\n').includes(`node ${script}`));
  const code = find('factory/cimmeria/code/sweep.mjs');
  const planSweep = find('factory/cimmeria/plan/plan-sweep.mjs');
  assert.ok(code && planSweep, 'both sweeps are run');
  assert.ok(sweepSteps.indexOf(code) < sweepSteps.indexOf(planSweep), 'the code sweep comes first');
  const envOf = (step) => step.filter((l) => /^ {10}[A-Z_]+:/.test(l)).map((l) => l.trim());
  assert.deepEqual(envOf(planSweep), envOf(code));
});

test('a posting job uploads its record only on go, as an early stop writes none', () => {
  for (const name of POSTING_JOBS) {
    const upload = steps(jobsOf[name]).find((s) => s.join('\n').includes('actions/upload-artifact@'));
    assert.ok(upload, `${name} uploads a record`);
    assert.ok(upload.includes("        if: steps.publish.outputs.verdict == 'go'"), name);
  }
});

test('no checkout keeps credentials', () => {
  assert.equal(plan.match(/actions\/checkout@/g).length, plan.match(/^ {10}persist-credentials: false$/gm).length);
});
