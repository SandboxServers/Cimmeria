// FR-42 (§ C16): the environment of the model process. The agent is a model, so it never receives a GitHub token.
const STRIPPED = ['GH_TOKEN', 'GITHUB_TOKEN', 'GH_ENTERPRISE_TOKEN', 'ACTIONS_RUNTIME_TOKEN', 'ACTIONS_ID_TOKEN_REQUEST_TOKEN'];

/** FORBIDDEN: the upper-case names that must never reach a model process (the five of STRIPPED). */
export const FORBIDDEN = Object.freeze([...STRIPPED]);

/**
 * MODEL_ENV_ALLOW (FW-10, D-FW1): the only names a model process inherits, plus every name that starts with
 * CIM_FACTORY_ (see modelEnvName). Everything else is dropped, so a new secret in the runner environment never
 * reaches the model by default. ANTHROPIC_API_KEY is not on the list: the factory reads CLAUDE_CODE_OAUTH_TOKEN only.
 */
export const MODEL_ENV_ALLOW = Object.freeze([
  'PATH', 'Path', 'PATHEXT', 'HOME', 'USERPROFILE', 'TMPDIR', 'TEMP', 'TMP', 'SystemRoot', 'SYSTEMROOT', 'ComSpec',
  'LANG', 'LC_ALL', 'TERM', 'CI', 'CLAUDE_CODE_OAUTH_TOKEN',
]);

/**
 * modelEnvName: true when the model process may inherit the variable `key`: it is on MODEL_ENV_ALLOW or starts with
 * CIM_FACTORY_.
 */
export function modelEnvName(key) {
  return MODEL_ENV_ALLOW.includes(key) || key.startsWith('CIM_FACTORY_');
}

/**
 * forbiddenBindings: the keys of `env` whose upper-case form is in FORBIDDEN, in key order. A key counts when it is
 * present, whatever its value, so an empty or undefined token variable is still a binding.
 */
export function forbiddenBindings(env) {
  return Object.keys(env).filter((key) => FORBIDDEN.includes(key.toUpperCase()));
}

/**
 * assertNoForbidden: throws when `env` binds any forbidden name (see forbiddenBindings); otherwise returns undefined.
 */
export function assertNoForbidden(env) {
  const names = forbiddenBindings(env);
  if (names.length > 0) throw new Error(`forbidden binding: ${names.join(', ')}`);
}

/**
 * agentEnv: a new environment for one agent's model process. It keeps only the names that modelEnvName allows, then
 * sets the agent and the hop. `env` itself is not changed. The copy is checked with assertNoForbidden as a
 * postcondition.
 */
export function agentEnv(env, agent, hop) {
  const out = {};
  for (const key of Object.keys(env)) {
    if (modelEnvName(key)) out[key] = env[key];
  }
  assertNoForbidden(out);
  out.CIM_FACTORY_AGENT = agent;
  out.CIM_FACTORY_HOP = String(hop);
  return out;
}
