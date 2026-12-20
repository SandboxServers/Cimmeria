// FW-10 (D-FW1): the model process gets an allowlisted environment, not a strip list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { agentEnv } from '../../cimmeria/agent-env.mjs';

const SECRETS = ['GITHUB_TOKEN', 'GH_TOKEN', 'ANTHROPIC_API_KEY', 'AWS_SECRET_ACCESS_KEY', 'FACTORY_APP_PRIVATE_KEY', 'RANDOM_X'];

test('agentEnv drops every name that is not allowlisted, and keeps the allowlisted ones', () => {
  const env = {
    PATH: '/usr/bin',
    CLAUDE_CODE_OAUTH_TOKEN: 'fixture-sentinel-token',
    CIM_FACTORY_X: 'fixture-value',
    ...Object.fromEntries(SECRETS.map((name) => [name, 'fixture-sentinel-token'])),
  };
  const out = agentEnv(env, 'spec-writer', 3);
  for (const name of SECRETS) assert.equal(out[name], undefined, name);
  assert.equal(out.PATH, '/usr/bin');
  assert.equal(out.CLAUDE_CODE_OAUTH_TOKEN, 'fixture-sentinel-token');
  assert.equal(out.CIM_FACTORY_X, 'fixture-value');
});

test('agentEnv sets the agent and the hop as strings after the allowlist is applied', () => {
  const out = agentEnv({ PATH: '/usr/bin', CIM_FACTORY_AGENT: 'other', CIM_FACTORY_HOP: '9' }, 'spec-writer', 3);
  assert.equal(out.CIM_FACTORY_AGENT, 'spec-writer');
  assert.equal(out.CIM_FACTORY_HOP, '3');
});

test('agentEnv leaves its input unchanged', () => {
  const env = { PATH: '/usr/bin', AWS_SECRET_ACCESS_KEY: 'fixture-sentinel-token' };
  agentEnv(env, 'spec-writer', 3);
  assert.equal(env.AWS_SECRET_ACCESS_KEY, 'fixture-sentinel-token');
  assert.equal(env.CIM_FACTORY_AGENT, undefined);
});

test('agentEnv keeps a CIM_FACTORY_ name whatever follows the prefix, and drops a name that only resembles it', () => {
  const out = agentEnv({ CIM_FACTORY_MODE_X: 'a', CIM_FACTORY: 'b', XCIM_FACTORY_Y: 'c' }, 'a', 1);
  assert.equal(out.CIM_FACTORY_MODE_X, 'a');
  assert.equal(out.CIM_FACTORY, undefined);
  assert.equal(out.XCIM_FACTORY_Y, undefined);
});
