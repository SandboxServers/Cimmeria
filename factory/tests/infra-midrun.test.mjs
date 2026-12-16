// Mid-run infrastructure signatures (#93, review of PR #112): a signature found while a push or apply step fails must
// never discard finished work, never claim a clean that did not run, and never erase the model spend the run recorded.
// Also covers the CI log classifier (`cli.mjs infra --log`) and the wiring that keeps build.failed off infra logs.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { decideOutcome, isPreserved } from '../lib/outcome.mjs';
import { finalizeRun, readState } from '../lib/finalize.mjs';
import { classifyText, describeClass, infraTelemetry } from '../lib/infra.mjs';
import { DISK_FLOOR_OTHER_GB, DISK_FLOOR_WORKSPACE_GB } from '../lib/config.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const NOW = new Date('2026-12-16T10:00:00Z');
const GOOD = { status: 'ready', branch: 'factory/issue-93', title: 'Classifier', body_markdown: 'Done.' };
const WAKE = { agent: 'cpp-implementer', hop: 1, round: 0, event: 'issues.labeled', subject: { type: 'issue', number: 93 } };
const ENV = { GITHUB_RUN_ID: '901', GITHUB_RUN_ATTEMPT: '1', GITHUB_SERVER_URL: 'https://github.com', GITHUB_REPOSITORY: 'o/r' };

/** A GitHub stub that records every call and accepts the writes the finalizer makes. */
function ghStub() {
  const calls = [];
  return {
    calls,
    paged: async () => [],
    req: async (method, path, body) => { calls.push({ method, path, body }); return null; },
  };
}

function outDirWith(files) {
  const dir = join(mkdtempSync(join(tmpdir(), 'midrun-')), 'out');
  mkdirSync(dir, { recursive: true });
  for (const [name, value] of Object.entries(files)) {
    writeFileSync(join(dir, name), typeof value === 'string' ? value : JSON.stringify(value));
  }
  return dir;
}

const dispatches = (gh) => gh.calls.filter((c) => c.path === '/repos/{repo}/dispatches');
const commentBodies = (gh) => gh.calls.filter((c) => c.method === 'POST' && /\/comments$/.test(c.path)).map((c) => c.body.body);
const readRun = (outDir) => JSON.parse(readFileSync(join(outDir, 'run.json'), 'utf8'));

// --- The decision: a saved result outranks a mid-run signature ---------------------------------------------------

test('a mid-run signature after a valid result is a publication failure, not infrastructure (decideOutcome)', () => {
  const state = { infra: { class: 'workspace_corrupt' }, infraMidRun: true, hasResult: true, resultValid: true, publishFailed: true };
  assert.equal(decideOutcome(state), 'publication_failed');
  assert.equal(isPreserved(decideOutcome(state)), true);
});

test('a mid-run signature after a valid result that a refusal names is permission_denied (decideOutcome)', () => {
  const state = {
    infra: { class: 'workspace_corrupt' }, infraMidRun: true, hasResult: true, resultValid: true,
    publishFailed: true, errorText: 'without workflows permission',
  };
  assert.equal(decideOutcome(state), 'permission_denied');
});

test('a mid-run signature with a valid result and no failed write is completed (decideOutcome)', () => {
  assert.equal(decideOutcome({ infra: { class: 'git' }, infraMidRun: true, hasResult: true, resultValid: true }), 'completed');
});

test('a mid-run signature with an invalid saved result is validation_failed (decideOutcome)', () => {
  assert.equal(decideOutcome({ infra: { class: 'git' }, infraMidRun: true, hasResult: true, resultValid: false }), 'validation_failed');
});

test('a mid-run signature with no saved result is infrastructure_failed, even after a failed agent run', () => {
  assert.equal(decideOutcome({ infra: { class: 'git' }, infraMidRun: true, hasResult: false }), 'infrastructure_failed');
  assert.equal(decideOutcome({ infra: { class: 'git' }, infraMidRun: true, agent: 'failed', hasResult: false }), 'infrastructure_failed');
});

test('a preflight failure is infrastructure_failed even when a result was saved (it ran before any model call)', () => {
  assert.equal(decideOutcome({ infra: { class: 'disk_low' }, hasResult: true, resultValid: true, publishFailed: true }), 'infrastructure_failed');
});

test('readState marks a mid-run classification and not a preflight one', () => {
  const mid = readState({ wake: WAKE, outDir: outDirWith({ 'failure.json': { step: 'push', error_class: 'git', infra_check: 'git' } }), env: {} });
  assert.equal(mid.infraMidRun, true);
  const pre = readState({ wake: WAKE, outDir: outDirWith({ 'infra.json': describeClass('disk_low', { check: 'disk' }) }), env: {} });
  assert.equal(pre.infraMidRun, false);
});

// --- The finalizer: a finished run is kept, its spend is kept, and no clean is claimed ----------------------------

test('a valid result whose push fails with a git signature is kept for republish, with no retry and the real spend', async () => {
  const outDir = outDirWith({
    'result.json': GOOD,
    'run.json': { agent: 'cpp-implementer', hop: 1, model_calls: 12, cost_usd: 0.87, outcome: 'completed' },
    'failure.json': { step: 'push', exit_code: 128, error_class: 'git', infra_check: 'git', at: NOW.toISOString() },
  });
  const gh = ghStub();
  const r = await finalizeRun({ wake: WAKE, outDir, env: { ...ENV, PUSH_OUTCOME: 'failure', JOB_STATUS: 'failure' }, gh, log: () => {}, annotate: () => {}, now: NOW });
  assert.equal(r.outcome, 'publication_failed');
  assert.equal(r.preserve, true, 'the finished bundle is kept for republish');
  assert.equal(dispatches(gh).length, 0, 'no infra.retry: the agent is not run again');
  const run = readRun(outDir);
  assert.equal(run.model_calls, 12);
  assert.equal(run.cost_usd, 0.87);
  assert.equal(run.outcome, 'publication_failed');
  assert.equal('infra' in run, false, 'no infrastructure record for a publication failure');
  for (const body of commentBodies(gh)) assert.doesNotMatch(body, /cleaned|infrastructure_failed/);
});

test('a mid-run infrastructure failure with no saved result keeps the model spend and never claims a clean', async () => {
  const outDir = outDirWith({
    'run.json': { agent: 'cpp-implementer', hop: 1, model_calls: 12, cost_usd: 0.87, outcome: 'completed' },
    'failure.json': { step: 'apply', exit_code: 1, error_class: 'git', infra_check: 'git', at: NOW.toISOString() },
  });
  const gh = ghStub();
  const r = await finalizeRun({ wake: WAKE, outDir, env: { ...ENV, APPLY_OUTCOME: 'failure', JOB_STATUS: 'failure' }, gh, log: () => {}, annotate: () => {}, now: NOW });
  assert.equal(r.outcome, 'infrastructure_failed');
  const run = readRun(outDir);
  assert.equal(run.model_calls, 12, 'the model ran, so its calls stay on the record');
  assert.equal(run.cost_usd, 0.87);
  assert.equal(run.infra.recovery, 'retried', 'no clean ran at finalization, so the recovery is a retry');
  assert.notEqual(run.infra.recovery, 'cleaned');
  assert.equal(dispatches(gh).length, 1, 'one automatic retry on another runner');
  for (const body of commentBodies(gh)) assert.doesNotMatch(body, /cleaned/);
});

test('a preflight failure still records zero model calls, because it never reached the model', async () => {
  const outDir = outDirWith({
    'infra.json': describeClass('workspace_corrupt', { check: 'git', runner: 'r1', slot: 'a', infraAttempt: 1 }),
    'run.json': { agent: 'cpp-implementer', hop: 1, model_calls: 3, cost_usd: 0.2 },
  });
  await finalizeRun({ wake: WAKE, outDir, env: {}, gh: null, log: () => {}, annotate: () => {}, now: NOW });
  const run = readRun(outDir);
  assert.equal(run.model_calls, 0);
  assert.equal(run.cost_usd, 0);
});

test('describeClass gives cleaned only to a preflight that can clean, and retried to a mid-run failure', () => {
  assert.equal(describeClass('workspace_corrupt', { check: 'git', runner: 'r1' }).recovery, 'cleaned');
  const mid = describeClass('workspace_corrupt', { check: 'git', runner: 'r1', midRun: true });
  assert.equal(mid.recovery, 'retried');
  assert.equal(mid.mid_run, true);
  assert.equal(describeClass('disk_low', { check: 'disk', runner: 'r1', midRun: true }).recovery, 'human');
});

test('infraTelemetry keeps the real model calls for a mid-run failure and zeroes them for a preflight one', () => {
  const run = { model_calls: 9, cost_usd: 0.4 };
  const mid = infraTelemetry(describeClass('git', { check: 'git', midRun: true }), { run });
  assert.equal(mid.model_calls, 9);
  assert.equal(mid.cost_usd, 0.4);
  const pre = infraTelemetry(describeClass('disk_low', { check: 'disk' }), { run });
  assert.equal(pre.model_calls, 0);
  assert.equal(pre.cost_usd, 0);
});

// --- The classifier: a locked DLL from the linker, as CI sees it --------------------------------------------------

test('the linker LNK1104 message for a locked UnrealEditor DLL is a stale_process, and an ordinary compile error is not', () => {
  const locked = "LINK : fatal error LNK1104: cannot open file 'D:\\a\\skid\\Binaries\\Win64\\UnrealEditor-SkidPatrol.dll'";
  const hit = classifyText(locked, { runner: 'r1' });
  assert.equal(hit?.class, 'stale_process');
  assert.equal(hit?.check, 'stale_editor');
  assert.equal(classifyText("error C2065: 'Foo': undeclared identifier"), null);
});

// --- The CI log classifier: `cli.mjs infra --log` ----------------------------------------------------------------

function runCli(args) {
  return spawnSync(process.execPath, ['--import', './factory/tests/setup.mjs', join(ROOT, 'factory', 'cli.mjs'), ...args], { cwd: ROOT, encoding: 'utf8' });
}

test('cli infra --log exits 2 and writes infra.json for a log with a locked DLL', () => {
  const dir = outDirWith({});
  const log = join(dir, 'ci-build-win64.log');
  writeFileSync(log, "LINK : fatal error LNK1104: cannot open file 'UnrealEditor-SkidPatrol.dll'\n");
  const out = join(dir, 'ci-infra');
  const r = runCli(['infra', '--log', log, '--out', out]);
  assert.equal(r.status, 2, r.stderr);
  assert.equal(JSON.parse(readFileSync(join(out, 'infra.json'), 'utf8')).class, 'stale_process');
  assert.equal(/Binaries|UnrealEditor-/.test(r.stdout), false, 'the log text is never echoed');
});

test('cli infra --log exits 0 and writes nothing for an ordinary build log', () => {
  const dir = outDirWith({});
  const log = join(dir, 'ci-build-win64.log');
  writeFileSync(log, "error C2065: 'Foo': undeclared identifier\n");
  const out = join(dir, 'ci-infra');
  const r = runCli(['infra', '--log', log, '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(existsSync(join(out, 'infra.json')), false);
  assert.equal(existsSync(join(out, 'runner.json')), false, 'a log is never stamped as a runner');
});

// --- Wiring: CI classifies its failed logs before it sends build.failed ------------------------------------------

test('report-failure classifies the failed logs and skips build.failed when one is an infrastructure signature', { skip: 'R3: reads .github/workflows/factory-ci.yml' }, () => {
  const wf = read('.github/workflows/factory-ci.yml');
  const report = wf.slice(wf.indexOf('  report-failure:'));
  assert.match(report, /id: classify/);
  assert.match(report, /cli\.mjs infra --log "\$f"/);
  assert.match(report, /\[ "\$rc" -eq 2 \]/, 'only exit 2 is a match; a crash is not');
  const dispatch = report.slice(report.indexOf('name: Dispatch build.failed'));
  assert.match(dispatch, /steps\.classify\.outputs\.infra != 'true'/);
  assert.match(dispatch, /needs\.unreal\.outputs\.infra != 'true'/);
});

test('the preflight disk floors in PowerShell match the constants in config.mjs', { skip: 'R3: reads scripts/setup/preflight.ps1' }, () => {
  const ps = read('scripts/setup/preflight.ps1');
  assert.match(ps, new RegExp(`\\[int\\]\\$DiskFloorGb = ${DISK_FLOOR_WORKSPACE_GB}\\b`));
  assert.match(ps, new RegExp(`\\[int\\]\\$DiskFloorOtherGb = ${DISK_FLOOR_OTHER_GB}\\b`));
  assert.match(ps, /DriveInfo \$ddcRoot/, 'the derived-data drive is checked, not only the workspace drive');
});
