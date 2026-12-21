// D-FW10, D-FW11: the start-up check. Runs before a command's own code and refuses the run when the environment
// is invalid or a credential sits in a job that must not hold it. It never prints a credential value.
// Run it as node factory/cimmeria/startup.mjs to check only the configuration (the dispatcher's config job, D-FW25).
import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODES } from './policy.mjs';
import { stageConfigRefusal } from './stage-models.mjs';

/** MODEL_CREDENTIALS: the model credentials; under Actions only the `run` command (the inference job) may hold them. */
export const MODEL_CREDENTIALS = ['CLAUDE_CODE_OAUTH_TOKEN', 'ANTHROPIC_API_KEY'];

const present = (value) => typeof value === 'string' && value.length > 0;

/**
 * startupRefusal: the first reason the command must not start under `env`, or null. D-FW10 (under Actions a model
 * credential outside `run` is refused, and the App private key inside `run` is refused) and D-FW11 (a set,
 * non-empty FACTORY_MODE that is not one of MODES is refused), D-FW42 (a stage model or effort variable that is not a
 * Claude model or a known effort, or names no stage, is refused in every mode and outside Actions too).
 */
export function startupRefusal(command, env = process.env) {
  if (present(env.FACTORY_MODE) && !MODES.includes(env.FACTORY_MODE)) {
    return `invalid configuration: FACTORY_MODE ${JSON.stringify(String(env.FACTORY_MODE).slice(0, 32))} is not one of ${MODES.join(', ')}`;
  }
  const stage = stageConfigRefusal(env);
  if (stage) return stage;
  if (env.GITHUB_ACTIONS !== 'true') return null;
  if (command !== 'run') {
    const name = MODEL_CREDENTIALS.find((key) => present(env[key]));
    if (name) return `model credential ${name} is set outside the inference job`;
  } else if (present(env.FACTORY_APP_PRIVATE_KEY)) {
    return 'the App private key is set in the inference job';
  }
  return null;
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  const refusal = startupRefusal('config', process.env);
  if (refusal) {
    console.error(`factory: refused: ${refusal}`);
    process.exit(1);
  }
  console.log('factory: configuration ok');
  process.exit(0);
}
