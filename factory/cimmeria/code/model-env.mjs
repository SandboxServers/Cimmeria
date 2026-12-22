// R4-05: the environment of a coding run's model process. It is agentEnv plus the build variables a coder needs, with the
// CLI's credential scrub and long Bash limits. The input object is not changed.
import { agentEnv, assertNoForbidden } from '../agent-env.mjs';

/** The build variables a coder may inherit, copied from the runner environment when present. */
const BUILD_KEYS = Object.freeze([
  'DATABASE_URL', 'CARGO_HOME', 'RUSTUP_HOME', 'CARGO_INCREMENTAL', 'CARGO_PROFILE_DEV_DEBUG', 'CARGO_PROFILE_TEST_DEBUG',
  'CARGO_TERM_COLOR', 'WORKSPACE_EXCLUDES',
]);

/** codeEnv: agentEnv plus the build variables a coder needs, with the CLI's credential scrub and long Bash limits. */
export function codeEnv(env, agent) {
  const out = agentEnv(env, agent, 0);
  for (const key of BUILD_KEYS) {
    if (env[key] !== undefined) out[key] = env[key];
  }
  out.CLAUDE_CODE_SUBPROCESS_ENV_SCRUB = '1';
  out.BASH_DEFAULT_TIMEOUT_MS = '3600000';
  out.BASH_MAX_TIMEOUT_MS = '3600000';
  assertNoForbidden(out);
  return out;
}
