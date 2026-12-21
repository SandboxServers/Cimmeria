import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Static checks on .github/workflows/factory-inference.yml: the model credential
// sits only in the claude job, the fake job holds no Environment and no secret.

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const text = readFileSync(resolve(root, '.github/workflows/factory-inference.yml'), 'utf8');
const lines = text.split('\n');

// The text of one job: from its `  <name>:` line up to the next key at the same indent.
function jobBlock(name) {
  const start = lines.indexOf(`  ${name}:`);
  assert.ok(start >= 0, `job ${name} exists`);
  let end = start + 1;
  while (end < lines.length && !/^  \S/.test(lines[end])) end++;
  return lines.slice(start, end).join('\n');
}

// The body of every `<key>:` line, indented below that line.
function blocksUnder(key) {
  const out = [];
  lines.forEach((l, i) => {
    const m = l.match(new RegExp(`^( *)${key}:`));
    if (!m) return;
    const body = [];
    for (let j = i + 1; j < lines.length; j++) {
      if (lines[j].trim() !== '' && lines[j].search(/\S/) <= m[1].length) break;
      body.push(lines[j]);
    }
    out.push(body.join('\n'));
  });
  return out;
}

const fake = jobBlock('fake');
const claude = jobBlock('claude');

test('the model credential is named once, in the claude job, on its env line', () => {
  assert.equal(text.split('secrets.CLAUDE_CODE_OAUTH_TOKEN').length - 1, 1);
  assert.match(claude, /^ +CLAUDE_CODE_OAUTH_TOKEN: \$\{\{ secrets\.CLAUDE_CODE_OAUTH_TOKEN \}\}$/m);
  assert.doesNotMatch(fake, /CLAUDE_CODE_OAUTH_TOKEN/);
});

test('the fake job has no Environment and no secret reference', () => {
  assert.doesNotMatch(fake, /environment:/);
  assert.doesNotMatch(fake, /secrets\./);
});

test('environment factory-inference appears exactly once, in the claude job', () => {
  assert.equal(text.split('environment: factory-inference').length - 1, 1);
  assert.match(claude, /^ {4}environment: factory-inference$/m);
});

test('no API key, no App key and no App token step anywhere in the file', () => {
  assert.doesNotMatch(text, /ANTHROPIC_API_KEY/);
  assert.doesNotMatch(text, /FACTORY_APP_PRIVATE_KEY/);
  assert.doesNotMatch(text, /create-github-app-token/);
});

test('every permissions block is empty or read only', () => {
  const blocks = blocksUnder('permissions');
  assert.equal(blocks.length, 3, 'top level, fake and claude');
  for (const b of blocks) assert.doesNotMatch(b, /\bwrite\b/);
  assert.equal(lines.filter((l) => /^\s*permissions:.*write/.test(l)).length, 0, 'no inline write permission');
});

test('the triggers are workflow_call only, with the two string inputs', () => {
  assert.match(text, /^on:\n {2}workflow_call:\n {4}inputs:\n {6}wake:\n {8}type: string\n {8}required: true\n {6}model:\n {8}type: string\n {8}required: true\n/m);
  assert.match(text, /^permissions: \{\}$/m);
});

// D-FW29: the dispatcher passes the token by name, so the declaration is required.
test('the workflow declares the model token required, after the inputs', () => {
  assert.match(text, / {6}model:\n {8}type: string\n {8}required: true\n {4}secrets:\n {6}CLAUDE_CODE_OAUTH_TOKEN:\n {8}required: true\n/);
});

test('fake sets FACTORY_FAKE_MODEL and claude does not', () => {
  assert.match(fake, /FACTORY_FAKE_MODEL: '1'/);
  assert.doesNotMatch(claude, /FACTORY_FAKE_MODEL/);
});

test('the CLI is pinned and runs with the budgets of D-FW15', () => {
  assert.match(claude, /npm install -g @anthropic-ai\/claude-code@2\.1\.353/);
  assert.match(claude, /timeout-minutes: 45/);
  // D-FW62: the job must end inside the claim lease, or a run past the TTL is wasted model time.
  const ttl = JSON.parse(readFileSync(new URL('../../cimmeria/policy.json', import.meta.url), 'utf8')).claim.ttlMinutes;
  assert.ok(Number(claude.match(/timeout-minutes: (\d+)/)[1]) < ttl, 'claude job timeout is below the claim TTL');
  assert.match(claude, /node factory\/cli\.mjs run --wake "\$WAKE" --out out\/result\.json --max-turns 120$/m);
  assert.match(fake, /timeout-minutes: 15/);
  assert.match(fake, /node factory\/cli\.mjs run --wake "\$WAKE" --out out\/result\.json --max-turns 1$/m);
});

test('each job gate is exactly the contract text, and there are only two', () => {
  assert.equal(text.match(/^ +if:/gm).length, 2);
  assert.match(fake, /^ {4}if: inputs\.model == 'fake'$/m);
  assert.match(claude, /^ {4}if: inputs\.model == 'claude'$/m);
});

test('every uses line is pinned to a full commit SHA', () => {
  const uses = lines.filter((l) => /^\s*-?\s*uses:/.test(l));
  assert.equal(uses.length, 6);
  for (const l of uses) assert.match(l, /@[0-9a-f]{40} # v\d/);
});

test('every checkout is credential free, and every job runs on ubuntu-latest', () => {
  const checkouts = text.match(/uses: actions\/checkout@/g).length;
  assert.equal(text.match(/persist-credentials: false/g).length, checkouts);
  assert.equal(text.match(/node-version-file: \.nvmrc/g).length, 2);
  assert.deepEqual(lines.filter((l) => /runs-on:/.test(l)).map((l) => l.trim()), ['runs-on: ubuntu-latest', 'runs-on: ubuntu-latest']);
});

test('no run line interpolates an expression', () => {
  assert.deepEqual(lines.filter((l) => /\brun:/.test(l) && l.includes('${{')), []);
});

test('each job uploads the handoff from out/ with the retention and error rules', () => {
  for (const job of [fake, claude]) {
    assert.match(job, /name: factory-handoff\n\s+path: out\/\n\s+if-no-files-found: error\n\s+retention-days: 7/);
  }
});

test('each job checks the handoff after run and before the upload', () => {
  for (const job of [fake, claude]) {
    const run = job.indexOf('node factory/cli.mjs run');
    const check = job.indexOf('run: node factory/cimmeria/handoff.mjs out triage');
    const upload = job.lastIndexOf('actions/upload-artifact@');
    assert.ok(run >= 0, 'run step exists');
    assert.ok(check >= 0, 'handoff check step exists');
    assert.ok(upload >= 0, 'upload step exists');
    assert.ok(run < check && check < upload, 'run, then check, then upload');
    assert.doesNotMatch(job.slice(check, upload), /\bif:/, 'no if between the check and the upload');
  }
});

test('the claude run reads the pause from the snapshot and the token from its env', () => {
  assert.match(claude, /FACTORY_PAUSED_SNAPSHOT: \$\{\{ vars\.FACTORY_PAUSED \}\}/);
  assert.match(claude, /GH_TOKEN: \$\{\{ github\.token \}\}/);
});

test('each job previews the status after run and before the handoff check', () => {
  for (const job of [fake, claude]) {
    const run = job.indexOf('node factory/cli.mjs run');
    const preview = job.indexOf('run: node factory/cimmeria/status-preview.mjs out out');
    const check = job.indexOf('run: node factory/cimmeria/handoff.mjs out triage');
    assert.ok(run >= 0 && preview >= 0 && check >= 0, 'run, preview and check steps exist');
    assert.ok(run < preview && preview < check, 'run, then preview, then check');
    assert.match(job, /- name: run the \S+ model\n {8}id: run\n/, 'the run step holds id: run');
    // The preview step: from its name line to the next step's name line, or the end of the job.
    const start = job.indexOf('- name: preview the status comment');
    const next = job.indexOf('\n      - ', start + 1);
    const step = job.slice(start, next === -1 ? job.length : next);
    assert.ok(step.includes('REJECTED: ${{ steps.run.outputs.rejected }}'), 'the preview reads the run output');
    assert.match(step, /\n {8}continue-on-error: true\n/, 'a preview failure never fails the job');
    for (const bad of ['GH_TOKEN', 'github.token', 'secrets.', 'CLAUDE_CODE_OAUTH_TOKEN']) {
      assert.ok(!step.includes(bad), `the preview holds no ${bad}`);
    }
  }
});

// D-FW39: the run attempt is checked after the CLI install and before the model runs.
test('the claude job checks the run attempt before the model runs', () => {
  const install = claude.indexOf('name: install the pinned Claude CLI');
  const attempt = claude.indexOf('run: node factory/cimmeria/paid-run.mjs');
  const model = claude.indexOf('node factory/cli.mjs run');
  assert.ok(install >= 0 && attempt >= 0 && model >= 0, 'every step exists');
  assert.ok(install < attempt && attempt < model, 'install, then the attempt check, then the model run');
  for (const gone of ['factory-paid-', 'paid/marker.json', 'paid-cap.mjs']) {
    assert.ok(!text.includes(gone), `the file no longer names ${gone}`);
  }
});

// The attempt step holds no token: it reads the issue number and nothing that grants access.
test('the attempt step holds no token', () => {
  const start = claude.indexOf('- name: check the run attempt');
  assert.ok(start >= 0, 'the attempt step exists');
  const next = claude.indexOf('\n      - ', start + 1);
  const step = claude.slice(start, next === -1 ? claude.length : next);
  assert.ok(step.includes('ISSUE_NUMBER: ${{ github.event.issue.number }}'), 'the attempt step reads the issue number');
  for (const bad of ['GH_TOKEN', 'github.token', 'secrets.', 'CLAUDE_CODE_OAUTH_TOKEN']) {
    assert.ok(!step.includes(bad), `the attempt step holds no ${bad}`);
  }
});

// D-FW38: no job lists artifacts, so neither job grants actions read.
test('no job lists artifacts', () => {
  assert.ok(!claude.includes('      actions: read'), 'claude grants no actions read');
  assert.ok(!fake.includes('      actions: read'), 'fake grants no actions read');
});

test('the fake job runs no attempt step', () => {
  assert.ok(!fake.includes('paid-run.mjs'), 'fake runs no attempt step');
});

// D-FW44: both run steps pass the triage stage variables; no other stage variable appears.
test('both run steps pass the triage stage variables and no other stage variable', () => {
  const model = 'FACTORY_MODEL_TRIAGE: ${{ vars.FACTORY_MODEL_TRIAGE }}';
  const effort = 'FACTORY_EFFORT_TRIAGE: ${{ vars.FACTORY_EFFORT_TRIAGE }}';
  // The text of one named step, from its `- name:` line up to the CLI call.
  const runStep = (job, name) => {
    const start = job.indexOf(`- name: ${name}`);
    assert.ok(start >= 0, `step "${name}" exists`);
    const end = job.indexOf('node factory/cli.mjs run', start);
    assert.ok(end > start, `step "${name}" runs the CLI`);
    return job.slice(start, end);
  };
  const count = (s, needle) => s.split(needle).length - 1;
  for (const [job, name] of [[fake, 'run the fake model'], [claude, 'run the claude model']]) {
    const step = runStep(job, name);
    assert.equal(count(step, model), 1, `${name} passes the triage model once`);
    assert.equal(count(step, effort), 1, `${name} passes the triage effort once`);
  }
  const names = new Set([...text.matchAll(/FACTORY_(MODEL|EFFORT)_[A-Z0-9_]+/g)].map((m) => m[0]));
  assert.deepEqual([...names].sort(), ['FACTORY_EFFORT_TRIAGE', 'FACTORY_MODEL_TRIAGE']);
  const start = claude.indexOf('- name: check the run attempt');
  const attempt = claude.slice(start, claude.indexOf('- name: run the claude model', start));
  assert.equal(attempt.includes('FACTORY_MODEL_'), false, 'the attempt step holds no model variable');
  assert.equal(attempt.includes('FACTORY_EFFORT_'), false, 'the attempt step holds no effort variable');
});

// E-R2-4 (D-FW51): no run step passes --result, so the recovery copy in run.mjs is never reached from a workflow.
test('no run step passes --result to factory/cli.mjs run', () => {
  for (const l of lines.filter((x) => x.includes('node factory/cli.mjs run'))) assert.equal(l.includes('--result'), false, l);
});
