// D-FW9 (FW-08): the model binary is chosen by modelCommand. The committed fake model runs only without a model credential,
// prints a result that finishRun accepts, and logs names of its environment, never values.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { modelCommand, setModelExecutor, spawnModel } from '../../cimmeria/executor.mjs';
import { PolicyRejection } from '../../cimmeria/policy.mjs';
import { finishRun } from '../../commands/run.mjs';

const FACTORY = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const FAKE = join(FACTORY, 'cimmeria', 'fake-model.mjs');
const TRIAGE_SCHEMA = join(FACTORY, 'schemas', 'triage.json');

test('FW08.1 FACTORY_FAKE_MODEL=1 without a credential runs the fake model with node', () => {
  const command = modelCommand({ FACTORY_FAKE_MODEL: '1' });
  assert.equal(command.refused, undefined);
  assert.equal(command.bin, process.execPath);
  assert.deepEqual(command.args, [FAKE]);
});

test('FW08.2 the fake model is refused while a model credential is present', () => {
  for (const name of ['CLAUDE_CODE_OAUTH_TOKEN', 'ANTHROPIC_API_KEY']) {
    const command = modelCommand({ FACTORY_FAKE_MODEL: '1', [name]: 'present' });
    assert.match(command.refused, /fake model with a model credential present/);
    assert.equal(command.bin, undefined);
  }
});

test('FW08.3 CLAUDE_BIN is ignored without the test flag; production spawns claude', () => {
  assert.deepEqual(modelCommand({ CLAUDE_BIN: '/no/such/claude' }), { bin: 'claude', args: [] });
  assert.deepEqual(modelCommand({ CLAUDE_BIN: '/no/such/claude', FACTORY_TEST_EXECUTOR: '0' }), { bin: 'claude', args: [] });
  assert.deepEqual(modelCommand({}), { bin: 'claude', args: [] });
});

test('FW08.4 CLAUDE_BIN is used with the test flag', () => {
  assert.deepEqual(modelCommand({ CLAUDE_BIN: '/test/claude', FACTORY_TEST_EXECUTOR: '1' }), { bin: '/test/claude', args: [] });
});

test('FW08.5 the fake model prints a triage result that finishRun accepts and logs names, not values', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fw08-'));
  const outFile = join(dir, 'out', 'result.json');
  const r = spawnSync(process.execPath, [FAKE, '--anything'], {
    env: { ...process.env, FW08_PROBE: 'zz-value-zz' },
    input: 'prompt text',
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /FW08_PROBE/);
  assert.match(r.stderr, /"argv":\["--anything"\]/);
  assert.doesNotMatch(r.stderr, /zz-value-zz/);
  const { result } = finishRun(r, { schema: JSON.parse(readFileSync(TRIAGE_SCHEMA, 'utf8')), agent: 'triage', outFile, transcriptDir: join(dir, 't') });
  assert.equal(result.kind, 'chore');
  assert.equal(JSON.parse(readFileSync(outFile, 'utf8')).summary, 'Fake model result: no model was called.');
});

test('FW08.6 a refused fake run records a MODE_OFF stop before any spawn', () => {
  const names = ['FACTORY_TEST_EXECUTOR', 'FACTORY_FAKE_MODEL', 'CLAUDE_CODE_OAUTH_TOKEN'];
  const saved = names.map((name) => process.env[name]);
  process.env.FACTORY_TEST_EXECUTOR = '1';
  process.env.FACTORY_FAKE_MODEL = '1';
  process.env.CLAUDE_CODE_OAUTH_TOKEN = 'present';
  setModelExecutor((key, args, opts, launch) => launch(args, opts));
  try {
    const r = spawnModel('triage#issue#1#', ['-p'], {}, { mode: 'pilot', paused: false });
    assert.equal(r.refused.code, 'MODE_OFF');
    assert.match(r.refused.reason, /model credential present/);
    assert.ok(r.error instanceof PolicyRejection);
  } finally {
    names.forEach((name, i) => {
      if (saved[i] === undefined) delete process.env[name];
      else process.env[name] = saved[i];
    });
    setModelExecutor(null);
  }
});
