// The model-spawn boundary (C39, FR-67, F01): the only code in factory/** that spawns the agent binary. It refuses a model run
// in mode off, while paused, or without a run-gate grant. A grant is single use: runGate adds it, the spawn takes it back.
import { spawnSync } from 'node:child_process';
import { PolicyRejection, loadPolicy } from './policy.mjs';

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

/** The real spawn of the agent binary; CLAUDE_BIN overrides the name `claude`. */
const launch = (args, opts) => spawnSync(process.env.CLAUDE_BIN ?? 'claude', args, opts);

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
  if (refused) return { error: new PolicyRejection(refused), refused };
  granted.delete(key);
  return launch(args, opts);
}
