// FR-42 (§ C16): the model process gets the environment without any GitHub token.
import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { agentEnv } from '../../cimmeria/agent-env.mjs';

const TOKENS = ['GH_TOKEN', 'GITHUB_TOKEN', 'GH_ENTERPRISE_TOKEN', 'ACTIONS_RUNTIME_TOKEN', 'ACTIONS_ID_TOKEN_REQUEST_TOKEN'];

test('agentEnv strips the five token names of § C16 and keeps PATH', () => {
  const env = { PATH: '/usr/bin', GITHUB_REPOSITORY: 'fixture/cimmeria', ...Object.fromEntries(TOKENS.map((t) => [t, 'fixture-sentinel-token'])) };
  const out = agentEnv(env, 'spec-writer', 3);
  for (const name of TOKENS) assert.equal(out[name], undefined, name);
  assert.equal(out.PATH, '/usr/bin');
  assert.equal(out.GITHUB_REPOSITORY, 'fixture/cimmeria');
});

test('agentEnv sets the agent name and the hop as strings, and leaves its input unchanged', () => {
  const env = { GH_TOKEN: 'fixture-sentinel-token' };
  const out = agentEnv(env, 'spec-writer', 3);
  assert.equal(out.CIM_FACTORY_AGENT, 'spec-writer');
  assert.equal(out.CIM_FACTORY_HOP, '3');
  assert.equal(env.GH_TOKEN, 'fixture-sentinel-token');
  assert.equal(env.CIM_FACTORY_AGENT, undefined);
});

test('agentEnv strips token names whatever their case, as Windows environment names are case-insensitive', () => {
  const out = agentEnv({ Gh_Token: 'fixture-sentinel-token', github_token: 'fixture-sentinel-token' }, 'a', 1);
  assert.equal(out.Gh_Token, undefined);
  assert.equal(out.github_token, undefined);
});

test('run.mjs builds the model environment with agentEnv', () => {
  const src = readFileSync(new URL('../../commands/run.mjs', import.meta.url), 'utf8');
  assert.match(src, /const env = agentEnv\(process\.env, agent, w\.hop\);/);
  assert.doesNotMatch(src, /env = \{ \.\.\.process\.env/);
});