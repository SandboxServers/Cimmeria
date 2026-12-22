// The model-spawn boundary (C39, FR-67, F01): the only code in factory/** that spawns the agent binary. It refuses a model run
// in mode off, while paused, or without a run-gate grant. A grant is single use: runGate adds it, the spawn takes it back.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PolicyRejection, loadPolicy } from './policy.mjs';
import { MODEL_CREDENTIALS } from './startup.mjs';
import { checkEnvelope } from './envelope.mjs';

/** The committed fake model: a stand-in for `claude -p` that prints one fixed triage result and reads no key (D-FW9). */
const FAKE_MODEL = fileURLToPath(new URL('./fake-model.mjs', import.meta.url));

/** The keys (modelKey) that the run gate has granted and no spawn has used yet. */
const granted = new Set();
/** The test-only executor (setModelExecutor); null sends every spawn to the real launch. */
let testExecutor = null;

/** modelKey: the grant key for one agent on one subject. */
export function modelKey(agent, subject) {
  return `${agent}#${subject?.type}#${subject?.number}#${subject?.generation?.id ?? ''}`;
}

/** grantModelRun: lets the next spawn for this key run the model. Called by runGate in a live mode only. */
export function grantModelRun(key) {
  granted.add(key);
}

/**
 * modelRefusal: null when the model may run, else the first rule that refuses it: mode off, an unknown mode, a pause,
 * then a missing grant. Pure apart from the grant set it reads.
 */
export function modelRefusal(key, policy) {
  if (policy.mode === 'off') return { code: 'MODE_OFF', reason: 'the model does not run in mode off' };
  if (!['shadow', 'triage', 'pilot'].includes(policy.mode)) return { code: 'MODE_OFF', reason: `unknown mode ${policy.mode}` };
  if (policy.paused === true) return { code: 'PAUSED', reason: 'factory is paused' };
  if (!granted.has(key)) return { code: 'UNAUTHORIZED_APPROVAL', reason: 'no run-gate grant' };
  return null;
}

/**
 * modelCommand: the binary and the leading arguments for the model spawn (D-FW9). FACTORY_FAKE_MODEL=1 runs the committed
 * fake model with node, and is refused when a model credential is present. CLAUDE_BIN is honoured only in the test suite
 * (FACTORY_TEST_EXECUTOR=1); production always spawns `claude`. Returns `{ refused }` instead of a command when refused.
 */
export function modelCommand(env = process.env) {
  if (env.FACTORY_FAKE_MODEL === '1') {
    const name = MODEL_CREDENTIALS.find((key) => typeof env[key] === 'string' && env[key].length > 0);
    if (name) return { refused: 'fake model with a model credential present' };
    return { bin: process.execPath, args: [FAKE_MODEL] };
  }
  if (env.FACTORY_TEST_EXECUTOR === '1' && env.CLAUDE_BIN) return { bin: env.CLAUDE_BIN, args: [] };
  return { bin: 'claude', args: [] };
}

/**
 * The real spawn of the agent binary, with the leading arguments of modelCommand. A refused command spawns nothing and
 * returns the MODE_OFF rejection the run records as a stop. Its result goes through checkEnvelope (D-FW50).
 */
const launch = (args, opts, command = modelCommand()) => {
  if (command.refused) {
    const refused = { code: 'MODE_OFF', reason: command.refused };
    return { error: new PolicyRejection(refused), refused };
  }
  const { allowDenials = false, ...spawnOpts } = opts ?? {};
  return checkEnvelope(spawnSync(command.bin, [...command.args, ...args], spawnOpts), { allowDenials });
};

/**
 * setModelExecutor: test-only. Installs `fn` in place of the real spawn (null restores it) and returns the previous one.
 * Refuses outside the test suite, where FACTORY_TEST_EXECUTOR is not set.
 */
export function setModelExecutor(fn) {
  if (process.env.FACTORY_TEST_EXECUTOR !== '1') throw new Error('setModelExecutor is test-only');
  const previous = testExecutor;
  testExecutor = fn ?? null;
  return previous;
}

/**
 * spawnModel: the spawnSync result of the agent binary, or `{ error, refused }` when the policy refuses the run (nothing
 * is spawned). A granted run uses its grant up and spawns once.
 */
export function spawnModel(key, args, opts, policy = loadPolicy()) {
  if (testExecutor) return testExecutor(key, args, opts, launch);
  const refused = modelRefusal(key, policy);
  granted.delete(key);
  if (refused) return { error: new PolicyRejection(refused), refused };
  return launch(args, opts);
}
