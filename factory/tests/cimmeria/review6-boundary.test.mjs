// FR-67 (C39, F01): the model runs only through the executor. A run in mode off, while paused or without a run-gate grant
// spawns no model, and the refusal is recorded as a stop with no model call. Unit cases pin modelRefusal and spawnModel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { grantModelRun, modelKey, modelRefusal, setModelExecutor, spawnModel } from '../../cimmeria/executor.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';

const FACTORY = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ROOT = resolve(FACTORY, '..');
const FIXTURE = join(FACTORY, 'tests', 'fixtures', 'cimmeria', 'review6', 'direct-run.mjs');
const BOT = 'cimmeria-factory[bot]';
const PR = 9;
const HEAD = 'b'.repeat(40);
const REVIEW_WAKE = { agent: 'code-reviewer', hop: 1, round: 1, subject: { type: 'pr', number: PR, headRef: 'factory/docs-x', headSha: HEAD } };
// Variables the direct run must not inherit: a live mode, a pause, a token or a test executor would change the outcome.
const UNSET = ['FACTORY_MODE', 'FACTORY_PAUSED', 'FACTORY_TEST_EXECUTOR', 'GH_TOKEN', 'GITHUB_TOKEN', 'GITHUB_API_URL', 'FACTORY_TEST_ORIGIN'];

/** A direct cmdRun in a fresh process. The `claude` shim writes a marker file if it is ever run. */
function directRun(extraEnv = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'review6-'));
  const bin = join(dir, 'claude');
  const marker = join(dir, 'marker');
  writeFileSync(bin, `#!/bin/sh\ntouch "${marker}"\nexit 99\n`);
  chmodSync(bin, 0o755);
  const env = { ...process.env, CI: '1', FACTORY_BOT_LOGIN: BOT, GITHUB_REPOSITORY: 'fixture/cimmeria', CLAUDE_BIN: bin, ...extraEnv };
  for (const k of UNSET) delete env[k];
  for (const [k, v] of Object.entries(extraEnv)) if (v === undefined) delete env[k];
  const out = join(dir, 'result.json');
  const args = { wake: REVIEW_WAKE, out, 'transcript-dir': join(dir, 'transcript'), offline: true };
  const r = spawnSync(process.execPath, [FIXTURE, JSON.stringify(args)], { cwd: ROOT, env, encoding: 'utf8' });
  return { r, marker, dir };
}

const SUBJECT = (number) => ({ type: 'pr', number });
const TRIAGE = () => loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });

/** The refusal a direct run leaves: the shim never ran, the stop says MODE_OFF and no model call was made. */
function assertRefusedBeforeModel({ marker, dir }) {
  assert.equal(existsSync(marker), false, 'the claude shim must not run');
  const stop = JSON.parse(readFileSync(join(dir, 'stop.json'), 'utf8'));
  assert.match(stop.reason, /^MODE_OFF:/);
  const run = JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8'));
  assert.equal(run.model_calls, 0);
}

test('AR6.7 a direct cmdRun in mode off spawns no model', () => {
  assertRefusedBeforeModel(directRun());
});

test('AR6.8 a direct cmdRun with FACTORY_PAUSED=1 in mode off spawns no model (mode off decides)', () => {
  assertRefusedBeforeModel(directRun({ FACTORY_PAUSED: '1' }));
});

test('AR6.8b spawnModel refuses a granted key while paused, then the grant is used up', () => {
  const prev = setModelExecutor(null);
  const saved = process.env.CLAUDE_BIN;
  const dir = mkdtempSync(join(tmpdir(), 'review6-paused-'));
  const bin = join(dir, 'claude');
  const marker = join(dir, 'marker');
  writeFileSync(bin, `#!/bin/sh\ntouch "${marker}"\nexit 99\n`);
  chmodSync(bin, 0o755);
  try {
    const key = modelKey('code-reviewer', SUBJECT(93));
    process.env.CLAUDE_BIN = bin;
    grantModelRun(key);
    const paused = spawnModel(key, [], {}, { ...TRIAGE(), paused: true });
    assert.equal(paused.refused.code, 'PAUSED');
    assert.equal(existsSync(marker), false, 'the claude stub must not run while paused');
    const after = spawnModel(key, [], {}, TRIAGE());
    assert.equal(after.refused.code, 'UNAUTHORIZED_APPROVAL', 'a refusal uses the grant up too');
    assert.equal(existsSync(marker), false, 'the claude stub must not run without a grant');
  } finally {
    if (saved === undefined) delete process.env.CLAUDE_BIN;
    else process.env.CLAUDE_BIN = saved;
    setModelExecutor(prev);
  }
});

test('AR6.9 modelRefusal refuses off, unknown, paused and ungranted', () => {
  const key = modelKey('code-reviewer', SUBJECT(91));
  const triage = TRIAGE();
  assert.deepEqual(modelRefusal(key, loadPolicy({ FACTORY_BOT_LOGIN: BOT })), { code: 'MODE_OFF', reason: 'the model does not run in mode off' });
  assert.deepEqual(modelRefusal(key, { ...triage, mode: 'weird' }), { code: 'MODE_OFF', reason: 'unknown mode weird' });
  assert.deepEqual(modelRefusal(key, { ...triage, paused: true }), { code: 'PAUSED', reason: 'factory is paused' });
  assert.deepEqual(modelRefusal(key, triage), { code: 'UNAUTHORIZED_APPROVAL', reason: 'no run-gate grant' });
  grantModelRun(key);
  assert.equal(modelRefusal(key, triage), null);
});

test('AR6.10 spawnModel without a grant is refused even in triage', async () => {
  const prev = setModelExecutor(null);
  const saved = process.env.CLAUDE_BIN;
  try {
    const key = modelKey('code-reviewer', SUBJECT(92));
    const policy = TRIAGE();
    const first = spawnModel(key, [], {}, policy);
    assert.equal(first.refused.code, 'UNAUTHORIZED_APPROVAL');
    assert.equal(first.error.code, 'UNAUTHORIZED_APPROVAL');
    grantModelRun(key);
    process.env.CLAUDE_BIN = join(tmpdir(), 'review6-no-such-claude-binary');
    const granted = spawnModel(key, [], {}, policy);
    assert.equal(granted.refused, undefined);
    assert.equal(granted.error.code, 'ENOENT', 'the spawn was attempted');
    const second = spawnModel(key, [], {}, policy);
    assert.equal(second.refused.code, 'UNAUTHORIZED_APPROVAL', 'a grant is single use');
  } finally {
    if (saved === undefined) delete process.env.CLAUDE_BIN;
    else process.env.CLAUDE_BIN = saved;
    setModelExecutor(prev);
  }
});

test('AR6.11 only the executor and tests install a model executor', () => {
  const allowed = ['cimmeria/executor.mjs'];
  const hits = [];
  for (const rel of readdirSync(FACTORY, { recursive: true })) {
    const path = String(rel).replaceAll('\\', '/');
    if (path.includes('node_modules') || !/\.(mjs|cjs|js)$/.test(path)) continue;
    if (allowed.includes(path) || path.startsWith('tests/')) continue;
    if (readFileSync(join(FACTORY, path), 'utf8').includes('setModelExecutor(')) hits.push(path);
  }
  assert.deepEqual(hits, []);
});

test('AR6.12 setModelExecutor refuses outside tests', () => {
  const saved = process.env.FACTORY_TEST_EXECUTOR;
  delete process.env.FACTORY_TEST_EXECUTOR;
  try {
    assert.throws(() => setModelExecutor(null), /setModelExecutor is test-only/);
  } finally {
    if (saved === undefined) delete process.env.FACTORY_TEST_EXECUTOR;
    else process.env.FACTORY_TEST_EXECUTOR = saved;
  }
});
