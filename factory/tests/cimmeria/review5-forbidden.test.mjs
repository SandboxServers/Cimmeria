// AR5.10 (C35, FR-64): a forbidden credential variable counts as bound even when its value is empty. The exports are
// read through a namespace so that a missing export fails its own test and not the whole file.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as agentEnvModule from '../../cimmeria/agent-env.mjs';
import { agentEnv } from '../../cimmeria/agent-env.mjs';

const TOKENS = ['GH_TOKEN', 'GITHUB_TOKEN', 'GH_ENTERPRISE_TOKEN', 'ACTIONS_RUNTIME_TOKEN', 'ACTIONS_ID_TOKEN_REQUEST_TOKEN'];

test('AR5.10 a forbidden variable counts as bound even when empty', () => {
  assert.deepEqual([...agentEnvModule.FORBIDDEN], TOKENS);
  assert.equal(Object.isFrozen(agentEnvModule.FORBIDDEN), true);
  assert.deepEqual(agentEnvModule.forbiddenBindings({ PATH: '/x', GH_TOKEN: '' }), ['GH_TOKEN']);
  assert.deepEqual(agentEnvModule.forbiddenBindings({ github_token: undefined }), ['github_token']);
  assert.deepEqual(agentEnvModule.forbiddenBindings({ PATH: '/x' }), []);
});

test('AR5.10 assertNoForbidden stops on an empty token variable', () => {
  assert.throws(
    () => agentEnvModule.assertNoForbidden({ ACTIONS_ID_TOKEN_REQUEST_TOKEN: '' }),
    /forbidden binding: ACTIONS_ID_TOKEN_REQUEST_TOKEN/,
  );
  assert.equal(agentEnvModule.assertNoForbidden({ PATH: '/x' }), undefined);
});

test('AR5.10 agentEnv strips an empty token variable', () => {
  const out = agentEnv({ GH_TOKEN: '', Github_Token: '', PATH: '/x' }, 'triage', 1);
  assert.equal(Object.hasOwn(out, 'GH_TOKEN'), false);
  assert.equal(Object.hasOwn(out, 'Github_Token'), false);
  assert.equal(out.PATH, '/x');
});
