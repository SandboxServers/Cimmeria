// R4-05: the model process of a coding run gets a scrubbed environment with the build variables it needs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codeEnv } from '../../cimmeria/code/model-env.mjs';

const json = (x) => JSON.stringify(x);

test('codeEnv: drops the tokens and an invented secret, keeps DATABASE_URL, and overrides the scrub setting', () => {
  const input = {
    PATH: '/bin', GH_TOKEN: 'x', GITHUB_TOKEN: 'x', ACTIONS_RUNTIME_TOKEN: 'x', FACTORY_PUSH_APP_PRIVATE_KEY: 'x',
    SOME_SECRET: 'x', DATABASE_URL: 'postgres://db/invented', CLAUDE_CODE_SUBPROCESS_ENV_SCRUB: '0',
  };
  const before = json(input);
  const out = codeEnv(input, 'coder');
  assert.equal(json(input), before);
  for (const key of ['GH_TOKEN', 'GITHUB_TOKEN', 'ACTIONS_RUNTIME_TOKEN', 'FACTORY_PUSH_APP_PRIVATE_KEY', 'SOME_SECRET']) {
    assert.equal(key in out, false, key);
  }
  assert.equal(out.DATABASE_URL, 'postgres://db/invented');
  assert.equal(out.CLAUDE_CODE_SUBPROCESS_ENV_SCRUB, '1');
  assert.equal(out.BASH_DEFAULT_TIMEOUT_MS, '3600000');
  assert.equal(out.BASH_MAX_TIMEOUT_MS, '3600000');
  assert.equal(out.CIM_FACTORY_AGENT, 'coder');
});
