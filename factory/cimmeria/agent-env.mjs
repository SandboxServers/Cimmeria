// FR-42 (§ C16): the environment of the model process. The agent is a model, so it never receives a GitHub token.
const STRIPPED = ['GH_TOKEN', 'GITHUB_TOKEN', 'GH_ENTERPRISE_TOKEN', 'ACTIONS_RUNTIME_TOKEN', 'ACTIONS_ID_TOKEN_REQUEST_TOKEN'];

/** FORBIDDEN: the upper-case names that must never reach a model process (the five of STRIPPED). */
export const FORBIDDEN = Object.freeze([...STRIPPED]);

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
 * agentEnv: a copy of `env` for one agent's model process. It drops the five GitHub token names and sets the agent
 * and the hop. `env` itself is not changed. The copy is checked with assertNoForbidden as a postcondition.
 */
export function agentEnv(env, agent, hop) {
  const out = { ...env };
  for (const key of Object.keys(out)) {
    if (STRIPPED.includes(key.toUpperCase())) delete out[key];
  }
  assertNoForbidden(out);
  out.CIM_FACTORY_AGENT = agent;
  out.CIM_FACTORY_HOP = String(hop);
  return out;
}
