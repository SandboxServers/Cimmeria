// FR-68 (C40, F01): pushBundle refuses before any git call unless the mode is pilot, nothing is paused and push is not a
// denied command. Unit cases pin pushRefusal; the in-process cases pin the refusal inside pushBundle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pushBundle } from '../../commands/branch.mjs';
import { pushRefusal } from '../../cimmeria/push-gate.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';

const FACTORY = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const BOT = 'cimmeria-factory[bot]';
const policyJson = JSON.parse(readFileSync(join(FACTORY, 'cimmeria', 'policy.json'), 'utf8'));

/** Runs fn with console.error captured; returns what was logged. */
async function quiet(fn) {
  const logged = [];
  const saved = console.error;
  console.error = (...args) => logged.push(args.join(' '));
  try { return { value: await fn(), logged }; } finally { console.error = saved; }
}

test('AR6.13 pushRefusal refuses off, paused, non-pilot and denied', () => {
  const pilot = { mode: 'pilot', paused: false, commands: { denied: [] } };
  assert.deepEqual(pushRefusal({ ...pilot, mode: 'off' }), { code: 'MODE_OFF', reason: 'pushes do not run in mode off' });
  assert.deepEqual(pushRefusal({ ...pilot, paused: true }), { code: 'PAUSED', reason: 'factory is paused' });
  for (const mode of ['shadow', 'triage']) {
    assert.deepEqual(pushRefusal({ ...pilot, mode }), { code: 'UNSUPPORTED_COMMAND', reason: 'pushes run only in pilot mode' });
  }
  assert.deepEqual(pushRefusal({ ...pilot, commands: { denied: ['push'] } }), { code: 'UNSUPPORTED_COMMAND', reason: 'push is a denied command' });
  assert.equal(pushRefusal(pilot), null);
});

test('AR6.14 pushBundle refuses before git in mode off', async () => {
  // The bundle path does not exist: at the base, git bundle verify throws on it instead of the gate refusing.
  const bundle = join(tmpdir(), 'fr68-no-such-dir', 'missing.bundle');
  const { value, logged } = await quiet(() => pushBundle({
    bundle, plan: { local: 'factory/x', remote: 'factory/x' }, agent: 'triage', result: {}, subject: {}, gh: null,
  }));
  assert.equal(value, null);
  assert.ok(logged.some((line) => line.includes('factory rejected MODE_OFF')), logged.join('\n'));
});

test('AR6.15 pushRefusal refuses while paused even in pilot', () => {
  const data = { ...policyJson, pilot: { enabled: true, ops: [] }, commands: { ...policyJson.commands, denied: [] } };
  const policy = loadPolicy({ FACTORY_MODE: 'pilot', FACTORY_BOT_LOGIN: BOT, FACTORY_PAUSED: '1' }, data);
  assert.equal(policy.mode, 'pilot');
  assert.equal(pushRefusal(policy)?.code, 'PAUSED');
});
