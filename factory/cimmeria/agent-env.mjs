// FR-42 (§ C16): the environment of the model process. The agent is a model, so it never receives a GitHub token.
const STRIPPED = ['GH_TOKEN', 'GITHUB_TOKEN', 'GH_ENTERPRISE_TOKEN', 'ACTIONS_RUNTIME_TOKEN', 'ACTIONS_ID_TOKEN_REQUEST_TOKEN'];

/**
 * agentEnv: a copy of `env` for one agent's model process. It drops the five GitHub token names and sets the agent
 * and the hop. `env` itself is not changed.
 */
export function agentEnv(env, agent, hop) {
  const out = { ...env };
  for (const key of Object.keys(out)) {
    if (STRIPPED.includes(key.toUpperCase())) delete out[key];
  }
  out.CIM_FACTORY_AGENT = agent;
  out.CIM_FACTORY_HOP = String(hop);
  return out;
}
