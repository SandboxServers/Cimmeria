// FR-40 (§ C16): capabilities. An agent whose needs are not all available stops a run before any subprocess, and a
// claude spawn error is `unavailable` (a dependency failure) with no model call. Offline, through the FR-42 stub loader.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ROSTER } from '../../lib/routes.mjs';
import { checkCapability, loadPolicy } from '../../cimmeria/policy.mjs';
import POLICY_JSON from '../../cimmeria/policy.json' with { type: 'json' };
import { session, freshState } from './review2-helpers.mjs';

const FACTORY = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const CLI = join(FACTORY, 'cli.mjs');
const REGISTER = pathToFileURL(join(FACTORY, 'tests', 'cimmeria', 'stub', 'register.mjs')).href;
const NEEDS = POLICY_JSON.capabilities.needs;
const baseName = (cmd) => basename(String(cmd)).replace(/\.exe$/i, '');
// stop() records telemetry, which runs `git rev-parse HEAD`: that is the only spawn a stopped run may make.
const extraneous = (l) => l.kind === 'fetch' || (l.kind === 'spawn' && !(baseName(l.cmd) === 'git' && (l.args ?? []).join(' ') === 'rev-parse HEAD'));

test('no capability is available, and every ROSTER agent has a needs entry', () => {
  assert.deepEqual(POLICY_JSON.capabilities.available, []);
  for (const [agent, { lane }] of Object.entries(ROSTER)) {
    assert.ok(Array.isArray(NEEDS[agent]), `${agent} has no needs entry`);
    if (lane === 'windows') assert.ok(NEEDS[agent].includes('windows-runner'), `${agent} needs windows-runner`);
  }
  assert.deepEqual(NEEDS['content-builder'], ['windows-runner', 'unreal']);
  assert.deepEqual(NEEDS.verify, ['windows-runner', 'unreal', 'lab']);
  assert.deepEqual(NEEDS.triage, []);
});

test('checkCapability: a hosted agent with no needs passes; content-builder names the missing capabilities', () => {
  assert.equal(checkCapability('triage'), null);
  const r = checkCapability('content-builder');
  assert.equal(r.code, 'UNSUPPORTED_CAPABILITY');
  assert.match(r.reason, /content-builder needs windows-runner, unreal/);
});

test('checkCapability passes once every need is available', () => {
  const policy = { ...loadPolicy({}), capabilities: { available: ['windows-runner', 'unreal'], needs: NEEDS } };
  assert.equal(checkCapability('content-builder', policy), null);
  assert.equal(checkCapability('verify', policy).reason, 'verify needs lab');
});

// One offline run of the real CLI in triage mode, with the stub loader and a temp GITHUB_OUTPUT and stub log.
function runWake(agent, fail, skip) {
  const dir = mkdtempSync(join(tmpdir(), 'fr40-cap-'));
  const out = join(dir, 'run', 'result.json');
  const log = join(dir, 'stub.jsonl');
  const ghOut = join(dir, 'output.txt');
  writeFileSync(ghOut, '');
  const env = {
    ...process.env, FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]', CI: '1', GITHUB_REPOSITORY: 'fixture/cimmeria',
    GITHUB_OUTPUT: ghOut, FACTORY_STUB_LOG: log,
  };
  for (const k of ['FACTORY_PAUSED', 'GITHUB_API_URL', 'FACTORY_TEST_ORIGIN', 'GITHUB_TOKEN', 'GH_TOKEN', 'CLAUDE_BIN', 'FACTORY_STUB_FAIL']) delete env[k];
  if (fail) env.FACTORY_STUB_FAIL = fail;
  const wake = { agent, hop: 1, event: 'issues', subject: { number: 7, title: 'fixture', body: '' }, data: {} };
  if (skip) wake.skip = skip;
  const r = spawnSync(process.execPath, ['--import', REGISTER, CLI, 'run', '--offline', '--wake', JSON.stringify(wake), '--out', out], { cwd: dir, env, encoding: 'utf8' });
  const outputs = Object.fromEntries(readFileSync(ghOut, 'utf8').split('\n').filter(Boolean).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
  const lines = existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
  const runFile = join(dirname(out), 'run.json');
  const run = existsSync(runFile) ? JSON.parse(readFileSync(runFile, 'utf8')) : null;
  return { r, outputs, lines, run, out };
}

test('content-builder stops before any subprocess: the rejection, the output, and no pwsh, claude or gh spawn', () => {
  const { r, outputs, lines, run } = runWake('content-builder');
  assert.match(r.stderr, /factory rejected UNSUPPORTED_CAPABILITY: content-builder needs windows-runner, unreal/);
  assert.equal(outputs.rejected, 'UNSUPPORTED_CAPABILITY');
  assert.deepEqual(lines.filter(extraneous), []);
  assert.equal(run.outcome, 'stopped');
  assert.equal(run.model_calls, 0);
});

test('verify stops before any subprocess and names all three of its needs', () => {
  const { r, outputs, lines } = runWake('verify');
  assert.match(r.stderr, /factory rejected UNSUPPORTED_CAPABILITY: verify needs windows-runner, unreal, lab/);
  assert.equal(outputs.rejected, 'UNSUPPORTED_CAPABILITY');
  assert.deepEqual(lines.filter(extraneous), []);
});

test('a route-skipped verify needs no capability and finishes with its result', () => {
  const { r, outputs, lines, run, out } = runWake('verify', undefined, 'docs only');
  assert.equal(run.outcome, 'result');
  assert.equal(JSON.parse(readFileSync(out, 'utf8')).status, 'skipped');
  assert.equal(outputs.rejected, undefined);
  assert.doesNotMatch(r.stderr, /UNSUPPORTED_CAPABILITY/);
  assert.deepEqual(lines.filter(extraneous), []);
});

// The spawn tests run a triage route and run through the fake GitHub (session), not `--offline`: an offline run outside mode
// off is refused before the model (FR-46, A1), and the CLI refuses every command in mode off at entry (MODE_OFF).
async function spawnRun(fail) {
  const s = await session(freshState(), { FACTORY_STUB_FAIL: fail });
  try {
    await s.route();
    const { models } = await s.run();
    return { models, run: JSON.parse(readFileSync(join(s.dir, 'run.json'), 'utf8')) };
  } finally {
    await s.close();
  }
}

test('a claude spawn error records unavailable with 0 model calls', async () => {
  const { models, run } = await spawnRun('claude');
  assert.ok(models > 0, 'the claude spawn is reached');
  assert.equal(run.outcome, 'unavailable');
  assert.equal(run.model_calls, 0);
});

test('a non-zero claude exit records failed with 1 model call', async () => {
  const { run } = await spawnRun('claude-exit');
  assert.equal(run.outcome, 'failed');
  assert.equal(run.model_calls, 1);
});
