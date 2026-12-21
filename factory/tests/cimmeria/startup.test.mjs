// D-FW10, D-FW11: the start-up check refuses an invalid FACTORY_MODE and a credential in the wrong job.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { startupRefusal } from '../../cimmeria/startup.mjs';

const SECRET = 'zz-secret-zz';
const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const ACTIONS = { GITHUB_ACTIONS: 'true' };

test('startupRefusal refuses a FACTORY_MODE that is not one of the four modes', () => {
  const reason = startupRefusal('route', { FACTORY_MODE: 'bogus' });
  assert.equal(reason, 'invalid configuration: FACTORY_MODE "bogus" is not one of off, shadow, triage, pilot');
});

test('startupRefusal allows an unset or empty FACTORY_MODE and each of the four modes', () => {
  assert.equal(startupRefusal('route', {}), null);
  assert.equal(startupRefusal('route', { FACTORY_MODE: '' }), null);
  for (const mode of ['off', 'shadow', 'triage', 'pilot']) {
    assert.equal(startupRefusal('route', { FACTORY_MODE: mode }), null, mode);
  }
});

test('startupRefusal refuses CLAUDE_CODE_OAUTH_TOKEN outside run under Actions, and allows it in run', () => {
  const env = { ...ACTIONS, CLAUDE_CODE_OAUTH_TOKEN: SECRET };
  for (const command of ['route', 'apply']) {
    const reason = startupRefusal(command, env);
    assert.equal(reason, 'model credential CLAUDE_CODE_OAUTH_TOKEN is set outside the inference job', command);
    assert.equal(reason.includes(SECRET), false);
  }
  assert.equal(startupRefusal('run', env), null);
});

test('startupRefusal allows CLAUDE_CODE_OAUTH_TOKEN for route when GITHUB_ACTIONS is not set', () => {
  assert.equal(startupRefusal('route', { CLAUDE_CODE_OAUTH_TOKEN: SECRET }), null);
});

test('startupRefusal refuses ANTHROPIC_API_KEY outside run under Actions, and allows it in run', () => {
  const env = { ...ACTIONS, ANTHROPIC_API_KEY: SECRET };
  const reason = startupRefusal('apply', env);
  assert.equal(reason, 'model credential ANTHROPIC_API_KEY is set outside the inference job');
  assert.equal(reason.includes(SECRET), false);
  assert.equal(startupRefusal('run', env), null);
});

test('startupRefusal refuses FACTORY_APP_PRIVATE_KEY in run under Actions without printing it', () => {
  const env = { ...ACTIONS, FACTORY_APP_PRIVATE_KEY: SECRET };
  const reason = startupRefusal('run', env);
  assert.equal(reason, 'the App private key is set in the inference job');
  assert.equal(reason.includes(SECRET), false);
  assert.equal(startupRefusal('route', env), null);
});

test('startupRefusal returns the mode reason first when several rules match', () => {
  const env = { FACTORY_MODE: 'bogus', ...ACTIONS, CLAUDE_CODE_OAUTH_TOKEN: SECRET };
  assert.match(startupRefusal('route', env), /^invalid configuration: FACTORY_MODE/);
});

test('startupRefusal refuses a stage model that is not a Claude model, inside and outside Actions (D-FW42)', () => {
  const want = 'invalid configuration: FACTORY_MODEL_TRIAGE "claude-fable-5-2" is not a Claude model (haiku, sonnet, opus or a claude-haiku-, claude-sonnet- or claude-opus- id)';
  assert.equal(startupRefusal('run', { FACTORY_MODEL_TRIAGE: 'claude-fable-5-2' }), want);
  assert.equal(startupRefusal('run', { FACTORY_MODEL_TRIAGE: 'claude-fable-5-2', GITHUB_ACTIONS: 'true' }), want);
});

test('startupRefusal returns the FACTORY_MODE reason before a stage model reason', () => {
  const env = { FACTORY_MODE: 'bogus', FACTORY_MODEL_TRIAGE: 'claude-fable-5-2' };
  assert.match(startupRefusal('run', env), /^invalid configuration: FACTORY_MODE/);
});

test('the config entry exits 1 on an unknown FACTORY_MODE and 0 on a known one (D-FW25)', () => {
  const env = { ...process.env };
  for (const key of ['GITHUB_ACTIONS', 'CLAUDE_CODE_OAUTH_TOKEN', 'ANTHROPIC_API_KEY', 'FACTORY_APP_PRIVATE_KEY']) delete env[key];
  const entry = ['factory/cimmeria/startup.mjs'];
  const shado = spawnSync(process.execPath, entry, { cwd: ROOT, env: { ...env, FACTORY_MODE: 'shado' }, encoding: 'utf8' });
  assert.equal(shado.status, 1, shado.stderr);
  assert.match(shado.stderr, /factory: refused: invalid configuration/);
  const shadow = spawnSync(process.execPath, entry, { cwd: ROOT, env: { ...env, FACTORY_MODE: 'shadow' }, encoding: 'utf8' });
  assert.equal(shadow.status, 0, shadow.stderr);
  assert.match(shadow.stdout, /factory: configuration ok/);
});

test('the CLI exits 1 with the refusal on stderr for an invalid FACTORY_MODE', () => {
  const run = spawnSync(process.execPath, ['factory/cli.mjs', 'route'], {
    cwd: ROOT,
    env: { ...process.env, FACTORY_MODE: 'bogus' },
    encoding: 'utf8',
  });
  assert.equal(run.status, 1, run.stderr);
  assert.match(run.stderr, /factory: refused: invalid configuration/);
});
