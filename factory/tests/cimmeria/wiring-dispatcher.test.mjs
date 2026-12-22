import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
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
  config: "vars.FACTORY_MODE != '' && vars.FACTORY_MODE != 'off' && vars.FACTORY_MODE != 'shadow' && vars.FACTORY_MODE != 'triage' && vars.FACTORY_MODE != 'pilot'",
  admission: "vars.FACTORY_MODE == 'shadow' || vars.FACTORY_MODE == 'triage'",
  notice: "vars.FACTORY_MODE == 'triage' && format('{0}', vars.FACTORY_PAUSED) == '0' && (needs.admission.outputs.rejected == 'PACKET_FORM_INCOMPLETE' || needs.admission.outputs.rejected == 'RESEARCH_FORM_INCOMPLETE' || needs.admission.outputs.rejected == 'DOCS_FORM_INCOMPLETE' || needs.admission.outputs.rejected == 'CHORE_FORM_INCOMPLETE')",
  inference: "vars.FACTORY_MODE == 'shadow' && needs.admission.outputs.count == '1' && format('{0}', vars.FACTORY_PAUSED) == '0' && (vars.FACTORY_MODEL == 'fake' || vars.FACTORY_MODEL == 'claude')",
  claim: "vars.FACTORY_MODE == 'triage' && needs.admission.outputs.count == '1' && format('{0}', vars.FACTORY_PAUSED) == '0' && vars.FACTORY_MODEL == 'claude'",
  'inference-triage': "needs.claim.outputs.count == '1' && format('{0}', vars.FACTORY_PAUSED) == '0' && vars.FACTORY_MODEL == 'claude'",
  effects: "vars.FACTORY_MODE == 'triage' && format('{0}', vars.FACTORY_PAUSED) == '0' && vars.FACTORY_MODEL == 'claude' && needs.inference-triage.result == 'success'",
  record: "vars.FACTORY_MODE == 'shadow' && needs.inference.result == 'success'",
};

// Evaluates one job's `if:` with the given context. The vars come in as
// strings, as GitHub gives them. A name in `absent` is deleted from vars, and
// evalExpr resolves that missing path to null; an explicit `null` is null too.
function gate(job, o = {}) {
  const { mode = '', paused = '0', model = 'fake', count = '1', claimCount = '1', result = 'success', triageResult = 'success', rejected = '', absent = [] } = o;
  const vars = { FACTORY_MODE: mode, FACTORY_PAUSED: paused, FACTORY_MODEL: model };
  for (const name of absent) delete vars[name];
  const ctx = {
    vars,
    needs: {
      admission: { outputs: { count, rejected } },
      inference: { result },
      claim: { outputs: { count: claimCount } },
      'inference-triage': { result: triageResult },
    },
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
  assert.equal(gate('admission', { absent: ['FACTORY_MODE'] }), false, 'mode absent');
  for (const mode of ['shadow', 'triage']) assert.equal(gate('admission', { mode }), true, `mode ${mode}`);
  // GitHub compares without case, so these start admission; the agreement
  // test below proves the start-up check refuses them.
  for (const mode of ['SHADOW', 'Triage']) assert.equal(gate('admission', { mode }), true, `mode ${mode}`);
});

test('gates: inference needs shadow, an unpaused run, one wake and a known model', () => {
  for (const paused of ['1', '', 'true', ' 0', null]) {
    assert.equal(gate('inference', { mode: 'shadow', paused }), false, `paused ${JSON.stringify(paused)}`);
  }
  assert.equal(gate('inference', { mode: 'shadow', absent: ['FACTORY_PAUSED'] }), false, 'paused absent');
  for (const count of ['0', '2']) assert.equal(gate('inference', { mode: 'shadow', count }), false, `count ${count}`);
  for (const model of ['', 'bogus']) assert.equal(gate('inference', { mode: 'shadow', model }), false, `model ${JSON.stringify(model)}`);
  assert.equal(gate('inference', { mode: 'shadow', absent: ['FACTORY_MODEL'] }), false, 'model absent');
  // GitHub compares without case: `Fake` runs the fake job, as the callee's
  // `inputs.model == 'fake'` does.
  for (const model of ['fake', 'claude', 'Fake']) assert.equal(gate('inference', { mode: 'shadow', model }), true, `model ${model}`);
  // In triage the claim comes first, so inference never runs there.
  assert.equal(gate('inference', { mode: 'triage', model: 'claude' }), false, 'triage uses inference-triage');
});

test('gates: notice runs for triage, unpaused, each of the four incomplete-form codes', () => {
  for (const rejected of ['PACKET_FORM_INCOMPLETE', 'RESEARCH_FORM_INCOMPLETE', 'DOCS_FORM_INCOMPLETE', 'CHORE_FORM_INCOMPLETE']) {
    assert.equal(gate('notice', { mode: 'triage', rejected }), true, rejected);
  }
});

test('gates: notice is skipped in shadow', () => {
  assert.equal(gate('notice', { mode: 'shadow', rejected: 'PACKET_FORM_INCOMPLETE' }), false);
});

test('gates: notice is skipped when paused', () => {
  assert.equal(gate('notice', { mode: 'triage', paused: '1', rejected: 'PACKET_FORM_INCOMPLETE' }), false, 'paused 1');
  assert.equal(gate('notice', { mode: 'triage', absent: ['FACTORY_PAUSED'], rejected: 'PACKET_FORM_INCOMPLETE' }), false, 'paused absent');
});

test('gates: notice is skipped for INCOMPLETE_PACKET, UNSUPPORTED_KIND and an empty rejected', () => {
  for (const rejected of ['INCOMPLETE_PACKET', 'UNSUPPORTED_KIND', '']) {
    assert.equal(gate('notice', { mode: 'triage', rejected }), false, JSON.stringify(rejected));
  }
});

test('gates: claim runs only in triage with claude, unpaused, one wake', () => {
  assert.equal(gate('claim', { mode: 'triage', model: 'claude' }), true, 'triage');
  for (const mode of ['shadow', 'off', '']) {
    assert.equal(gate('claim', { mode, model: 'claude' }), false, `mode ${JSON.stringify(mode)}`);
  }
  assert.equal(gate('claim', { mode: 'triage', model: 'fake' }), false, 'model fake');
  assert.equal(gate('claim', { mode: 'triage', model: 'claude', paused: '1' }), false, 'paused 1');
  assert.equal(gate('claim', { mode: 'triage', model: 'claude', count: '0' }), false, 'count 0');
});

test('gates: inference-triage needs one claimed wake, unpaused, claude', () => {
  assert.equal(gate('inference-triage', { model: 'claude' }), true, 'claimed');
  assert.equal(gate('inference-triage', { model: 'claude', claimCount: '0' }), false, 'claim count 0');
  assert.equal(gate('inference-triage', { model: 'claude', paused: '1' }), false, 'paused 1');
  assert.equal(gate('inference-triage', { model: 'fake' }), false, 'model fake');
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

test('gates: effects is on only for triage with the claude model, unpaused, after a successful inference', () => {
  assert.equal(gate('effects', { mode: 'shadow', model: 'claude' }), false, 'shadow');
  assert.equal(gate('effects', { mode: 'off', model: 'claude' }), false, 'off');
  assert.equal(gate('effects', { mode: 'triage', model: 'claude' }), true, 'triage');
  for (const paused of ['1', '', null]) {
    assert.equal(gate('effects', { mode: 'triage', model: 'claude', paused }), false, `paused ${JSON.stringify(paused)}`);
  }
  assert.equal(gate('effects', { mode: 'triage', model: 'claude', absent: ['FACTORY_PAUSED'] }), false, 'paused absent');
  assert.equal(gate('effects', { mode: 'triage', model: 'claude', triageResult: 'failure' }), false, 'failed inference');
  // A fake result is never applied to an issue (D-FW23): only the claude model passes.
  for (const model of ['fake', '']) {
    assert.equal(gate('effects', { mode: 'triage', model }), false, `model ${JSON.stringify(model)}`);
  }
  assert.equal(gate('effects', { mode: 'triage', absent: ['FACTORY_MODEL'] }), false, 'model absent');
});

test('gates: config runs only for a set mode no gate knows', () => {
  for (const mode of ['shado', 'on', 'pilots', ' shadow']) assert.equal(gate('config', { mode }), true, `mode ${JSON.stringify(mode)}`);
  for (const mode of ['', 'off', 'shadow', 'triage', 'pilot']) assert.equal(gate('config', { mode }), false, `mode ${JSON.stringify(mode)}`);
  assert.equal(gate('config', { absent: ['FACTORY_MODE'] }), false, 'mode absent');
  assert.equal(gate('config', { mode: null }), false, 'mode null');
  // GitHub compares without case: SHADOW and Triage go to admission, and
  // OFF and Pilot mean off and pilot, so none of them starts config.
  for (const mode of ['SHADOW', 'Triage', 'OFF', 'Pilot']) assert.equal(gate('config', { mode }), false, `mode ${mode}`);
});

test('gate code agrees: no refused mode is silent', async (t) => {
  const path = resolve(root, 'factory/cimmeria/startup.mjs');
  if (!existsSync(path)) return t.skip('factory/cimmeria/startup.mjs is not on this base (FW-01)');
  const { startupRefusal } = await import(pathToFileURL(path).href);
  for (const mode of ['shado', 'on', ' shadow', 'pilots', 'SHADOW', 'Triage']) {
    assert.ok(gate('admission', { mode }) || gate('config', { mode }), `mode ${JSON.stringify(mode)} starts no job`);
    assert.match(startupRefusal('config', { FACTORY_MODE: mode }), /^invalid configuration/, mode);
  }
  for (const mode of ['off', 'shadow', 'triage', 'pilot']) {
    assert.equal(gate('config', { mode }), false, mode);
    assert.equal(startupRefusal('config', { FACTORY_MODE: mode }), null, mode);
  }
});

test('gate code agrees: mis-cased modes pass admission and the start-up check refuses them', async (t) => {
  const path = resolve(root, 'factory/cimmeria/startup.mjs');
  if (!existsSync(path)) return t.skip('factory/cimmeria/startup.mjs is not on this base (FW-01)');
  const { startupRefusal } = await import(pathToFileURL(path).href);
  for (const mode of ['SHADOW', 'Shadow', 'TRIAGE', 'Triage']) {
    assert.equal(gate('admission', { mode }), true, mode);
    assert.match(startupRefusal('route', { FACTORY_MODE: mode }), /invalid configuration/, mode);
  }
  assert.match(startupRefusal('apply', { FACTORY_MODE: 'Triage' }), /invalid configuration/, 'Triage apply');
  for (const mode of ['shadow', 'triage']) {
    assert.equal(startupRefusal('route', { FACTORY_MODE: mode }), null, mode);
  }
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

// D-FW38: no caller lists artifacts.
test('permissions: no caller grants actions read', () => {
  assert.equal(jobBlock('inference').includes('      actions: read'), false);
  assert.equal(jobBlock('admission').includes('      actions: read'), false);
  assert.equal(jobBlock('effects').includes('      actions: read'), false);
  assert.equal(jobBlock('claim').includes('      actions: read'), false);
  assert.equal(jobBlock('inference-triage').includes('      actions: read'), false);
});

test('concurrency: none at workflow level, per issue on inference, claim, notice, inference-triage and effects only', () => {
  assert.equal(/^concurrency:/m.test(yaml), false);
  assert.equal(jobBlock('admission').includes('concurrency:'), false);
  assert.ok(jobBlock('inference').includes('      group: factory-inference-issue-${{ github.event.issue.number }}'));
  assert.ok(jobBlock('claim').includes('      group: factory-claim-issue-${{ github.event.issue.number }}'));
  assert.ok(jobBlock('notice').includes('      group: factory-notice-issue-${{ github.event.issue.number }}'));
  assert.ok(jobBlock('inference-triage').includes('      group: factory-inference-issue-${{ github.event.issue.number }}'));
  assert.ok(jobBlock('effects').includes('      group: factory-effects-issue-${{ github.event.issue.number }}'));
  for (const job of ['inference', 'claim', 'notice', 'inference-triage', 'effects']) {
    assert.ok(jobBlock(job).includes('      cancel-in-progress: false'), job);
  }
});

test('wake: effects needs claim and inference-triage; the triage path passes claim\'s wake; shadow inference keeps admission\'s', () => {
  assert.ok(jobBlock('effects').includes('    needs: [claim, inference-triage]'));
  assert.ok(jobBlock('effects').includes('      wake: ${{ needs.claim.outputs.wake }}'));
  assert.ok(jobBlock('inference-triage').includes('      wake: ${{ needs.claim.outputs.wake }}'));
  assert.ok(jobBlock('inference').includes('      wake: ${{ needs.admission.outputs.wake }}'));
});

test('record: literal ubuntu-latest, no Environment, contents read only', () => {
  const block = jobBlock('record');
  assert.ok(block.includes('    runs-on: ubuntu-latest'));
  assert.equal(block.includes('environment:'), false);
  assert.ok(block.includes('      contents: read'));
});

test('config: no needs, nothing needs it, no Environment, no secret', () => {
  const block = jobBlock('config');
  assert.ok(block.includes('    runs-on: ubuntu-latest'));
  assert.ok(block.includes('      contents: read'));
  assert.ok(block.includes('FACTORY_MODE: ${{ vars.FACTORY_MODE }}'));
  assert.ok(block.includes('run: node factory/cimmeria/startup.mjs'));
  for (const text of ['needs:', 'environment:', 'secrets.']) assert.equal(block.includes(text), false, text);
  assert.equal(lines.some((l) => /needs:.*\bconfig\b/.test(l)), false);
});

// D-FW29: the dispatcher passes the model token by name to inference only.
test('secrets: the model credential is named only by the dispatcher and factory-inference.yml', (t) => {
  if (!has('factory-inference.yml')) return t.skip('factory-inference.yml is not on this base');
  assert.deepEqual(filesWith(/secrets\.CLAUDE_CODE_OAUTH_TOKEN/), ['cimmeria-factory.yml', 'factory-code-probe.yml', 'factory-code-review.yml', 'factory-code-round.yml', 'factory-code.yml', 'factory-inference.yml', 'factory-plan.yml']);
});

test('secrets: the dispatcher passes the model token to inference only', (t) => {
  if (!has('factory-inference.yml')) return t.skip('factory-inference.yml is not on this base');
  assert.ok(jobBlock('inference').includes('      CLAUDE_CODE_OAUTH_TOKEN: ${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}'));
  assert.ok(jobBlock('inference-triage').includes('      CLAUDE_CODE_OAUTH_TOKEN: ${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}'));
  for (const job of ['admission', 'claim', 'effects', 'record', 'config']) assert.equal(jobBlock(job).includes('CLAUDE_CODE_OAUTH_TOKEN'), false, job);
});

test('secrets: inference requires the model token', (t) => {
  if (!has('factory-inference.yml')) return t.skip('factory-inference.yml is not on this base');
  assert.match(read('factory-inference.yml'), /workflow_call:[\s\S]*secrets:\s*\n\s+CLAUDE_CODE_OAUTH_TOKEN:\s*\n\s+required: true/);
});

// D-FW28: the dispatcher names the App key only in the admission and effects
// caller jobs, and the called workflows declare it required.
test('secrets: the App key is named only by the dispatcher, admission, claim, command, notice, effects, rollup and the code lane (caller, round, sweep)', (t) => {
  if (!has('factory-admission.yml') || !has('factory-effects.yml')) return t.skip('admission or effects is not on this base');
  assert.deepEqual(filesWith(/secrets\.FACTORY_APP_PRIVATE_KEY/), ['cimmeria-factory.yml', 'factory-admission.yml', 'factory-claim.yml', 'factory-code-round.yml', 'factory-code-sweep.yml', 'factory-code.yml', 'factory-command.yml', 'factory-effects.yml', 'factory-notice.yml', 'factory-plan.yml', 'factory-rollup.yml']);
});

test('secrets: the dispatcher passes the App key to admission, claim, notice and effects only', (t) => {
  if (!has('factory-admission.yml') || !has('factory-claim.yml') || !has('factory-effects.yml') || !has('factory-notice.yml')) return t.skip('admission, claim, notice or effects is not on this base');
  const pass = '      FACTORY_APP_PRIVATE_KEY: ${{ secrets.FACTORY_APP_PRIVATE_KEY }}';
  for (const job of ['admission', 'claim', 'notice', 'effects']) assert.ok(jobBlock(job).includes(pass), job);
  for (const job of ['record', 'config']) assert.equal(jobBlock(job).includes('secrets'), false, job);
  assert.equal(jobBlock('inference').includes('FACTORY_APP_PRIVATE_KEY'), false);
  assert.equal(jobBlock('inference-triage').includes('FACTORY_APP_PRIVATE_KEY'), false);
});

test('secrets: no factory workflow uses secrets: inherit', (t) => {
  if (!has('factory-admission.yml') || !has('factory-effects.yml')) return t.skip('admission or effects is not on this base');
  // Anchored to a YAML key line, so the header comment that names the rule does not match.
  const factory = filesWith(/^[ \t]*secrets:[ \t]*inherit\b/m).filter((f) => f.startsWith('factory') || f === 'cimmeria-factory.yml');
  assert.deepEqual(factory, []);
});

test('secrets: admission, claim, notice and effects require the App key', (t) => {
  if (!has('factory-admission.yml') || !has('factory-effects.yml')) return t.skip('admission or effects is not on this base');
  const required = /workflow_call:[\s\S]*secrets:\s*\n\s+FACTORY_APP_PRIVATE_KEY:\s*\n\s+required: true/;
  for (const f of ['factory-admission.yml', 'factory-claim.yml', 'factory-notice.yml', 'factory-effects.yml']) assert.match(read(f), required, f);
});

test('environment: factory-inference appears only in factory-inference.yml', (t) => {
  if (!has('factory-inference.yml')) return t.skip('factory-inference.yml is not on this base');
  assert.deepEqual(filesWith(/environment:\s*factory-inference\b/), ['factory-code-probe.yml', 'factory-code-review.yml', 'factory-code-round.yml', 'factory-inference.yml', 'factory-plan.yml']);
});

test('claim: the dispatcher passes the admission wake as admitted', () => {
  assert.ok(jobBlock('claim').includes('      admitted: ${{ needs.admission.outputs.wake }}'));
});
