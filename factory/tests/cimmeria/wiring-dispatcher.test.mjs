import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evalExpr, jobIf } from '../../cimmeria/workflow-guards.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const wfDir = resolve(root, '.github/workflows');
const read = (f) => readFileSync(resolve(wfDir, f), 'utf8');
const has = (f) => existsSync(resolve(wfDir, f));
const workflows = readdirSync(wfDir).filter((f) => f.endsWith('.yml'));
const yaml = read('cimmeria-factory.yml');
const lines = yaml.split(/\r?\n/);

// The contract's gate expressions (docs/analysis/factory-wiring/packets.md),
// read from the workflow itself so an edit to the file flips the cases below.
const CONTRACT = {
  admission: "vars.FACTORY_MODE == 'shadow' || vars.FACTORY_MODE == 'triage'",
  inference: "needs.admission.outputs.count == '1' && vars.FACTORY_PAUSED == '0' && (vars.FACTORY_MODEL == 'fake' || vars.FACTORY_MODEL == 'claude')",
  effects: "vars.FACTORY_MODE == 'triage' && vars.FACTORY_PAUSED == '0' && needs.inference.result == 'success'",
  record: "vars.FACTORY_MODE == 'shadow' && needs.inference.result == 'success'",
};

// Evaluates one job's `if:` with the given context. The vars come in as
// strings, as GitHub gives them; a missing variable is ''.
function gate(job, o = {}) {
  const { mode = '', paused = '0', model = 'fake', count = '1', result = 'success' } = o;
  const ctx = {
    vars: { FACTORY_MODE: mode, FACTORY_PAUSED: paused, FACTORY_MODEL: model },
    needs: { admission: { outputs: { count } }, inference: { result } },
  };
  return Boolean(evalExpr(jobIf(yaml, job), ctx));
}

// The lines of one job block, from its key to the next job key.
function jobBlock(job) {
  const start = lines.indexOf(`  ${job}:`);
  if (start < 0) return '';
  const out = [];
  for (const l of lines.slice(start + 1)) {
    if (/^ {2}[A-Za-z0-9_-]+:\s*$/.test(l) || /^\S/.test(l)) break;
    out.push(l);
  }
  return out.join('\n');
}

// The files under .github/workflows that match a pattern, sorted.
const filesWith = (re) => workflows.filter((f) => re.test(read(f))).sort();

test('gates: each job if is the contract text', () => {
  for (const [job, expr] of Object.entries(CONTRACT)) {
    assert.equal(jobIf(yaml, job), expr, job);
  }
});

test('gates: admission is on only for shadow and triage', () => {
  for (const mode of ['', 'off', 'bogus', 'pilot']) assert.equal(gate('admission', { mode }), false, `mode ${mode}`);
  for (const mode of ['shadow', 'triage']) assert.equal(gate('admission', { mode }), true, `mode ${mode}`);
});

test('gates: inference needs an unpaused run, one wake and a known model', () => {
  for (const paused of ['1', '', 'true', ' 0']) {
    assert.equal(gate('inference', { paused }), false, `paused ${JSON.stringify(paused)}`);
  }
  for (const count of ['0', '2']) assert.equal(gate('inference', { count }), false, `count ${count}`);
  for (const model of ['', 'bogus']) assert.equal(gate('inference', { model }), false, `model ${JSON.stringify(model)}`);
  for (const model of ['fake', 'claude']) assert.equal(gate('inference', { model }), true, `model ${model}`);
});

test('gates: record is on only for shadow with a successful inference', () => {
  const cases = [
    ['shadow', 'success', true],
    ['shadow', 'failure', false],
    ['shadow', 'skipped', false],
    ['triage', 'success', false],
    ['off', 'success', false],
  ];
  for (const [mode, result, want] of cases) {
    assert.equal(gate('record', { mode, result }), want, `${mode} ${result}`);
  }
});

test('gates: effects is on only for triage, unpaused, after a successful inference', () => {
  assert.equal(gate('effects', { mode: 'shadow' }), false, 'shadow');
  assert.equal(gate('effects', { mode: 'off' }), false, 'off');
  assert.equal(gate('effects', { mode: 'triage' }), true, 'triage');
  assert.equal(gate('effects', { mode: 'triage', paused: '1' }), false, 'paused');
  assert.equal(gate('effects', { mode: 'triage', result: 'failure' }), false, 'failed inference');
});

test('triggers: the only trigger is issues, with the four types', () => {
  const start = lines.indexOf('on:');
  const block = [];
  for (const l of lines.slice(start + 1)) {
    if (/^\S/.test(l)) break;
    block.push(l);
  }
  assert.deepEqual(block.filter((l) => /^ {2}[A-Za-z_]+:/.test(l)), ['  issues:']);
  assert.ok(block.includes('    types: [opened, labeled, reopened, edited]'));
  assert.ok(!/pull_request|workflow_dispatch|push|schedule|workflow_run|pull_request_target/.test(block.join('\n')));
});

test('permissions: the top level is empty', () => {
  assert.ok(lines.includes('permissions: {}'));
});

test('concurrency: none at workflow level, per issue on inference and effects only', () => {
  assert.equal(/^concurrency:/m.test(yaml), false);
  assert.equal(jobBlock('admission').includes('concurrency:'), false);
  assert.ok(jobBlock('inference').includes('      group: factory-inference-issue-${{ github.event.issue.number }}'));
  assert.ok(jobBlock('effects').includes('      group: factory-effects-issue-${{ github.event.issue.number }}'));
  for (const job of ['inference', 'effects']) {
    assert.ok(jobBlock(job).includes('      cancel-in-progress: false'), job);
  }
});

test('record: literal ubuntu-latest, no Environment, contents read only', () => {
  const block = jobBlock('record');
  assert.ok(block.includes('    runs-on: ubuntu-latest'));
  assert.equal(block.includes('environment:'), false);
  assert.ok(block.includes('      contents: read'));
});

test('secrets: the model credential is read only by factory-inference.yml', (t) => {
  if (!has('factory-inference.yml')) return t.skip('factory-inference.yml is not on this base');
  assert.deepEqual(filesWith(/secrets\.CLAUDE_CODE_OAUTH_TOKEN/), ['factory-inference.yml']);
});

test('secrets: the App key is read only by admission and effects', (t) => {
  if (!has('factory-admission.yml') || !has('factory-effects.yml')) return t.skip('admission or effects is not on this base');
  assert.deepEqual(filesWith(/secrets\.FACTORY_APP_PRIVATE_KEY/), ['factory-admission.yml', 'factory-effects.yml']);
});

test('environment: factory-inference appears only in factory-inference.yml', (t) => {
  if (!has('factory-inference.yml')) return t.skip('factory-inference.yml is not on this base');
  assert.deepEqual(filesWith(/environment:\s*factory-inference\b/), ['factory-inference.yml']);
});
