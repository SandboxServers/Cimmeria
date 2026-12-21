// The request allowlist of the /factory command workflow (W4-11, D-FW46). The issues token may read a collaborator's
// permission, list open opt-in issues and comment; only the variables token touches FACTORY_PAUSED; outside triage
// nothing but a GET is sent. It is not the factory's guarded client, because a resume must run while the factory is paused.

import { client } from '../lib/github.mjs';

export const PAUSED_PATH = '/repos/{repo}/actions/variables/FACTORY_PAUSED';

// The routes the issues token may call, as [method, path pattern] rows. Paths keep the {repo} placeholder.
const ROUTES = [
  ['GET', /^\/repos\/\{repo\}\/collaborators\/[^/?]+\/permission$/],
  ['GET', /^\/repos\/\{repo\}\/issues\?state=open&labels=[^&]+&per_page=100$/],
  ['POST', /^\/repos\/\{repo\}\/issues\/[1-9][0-9]{0,9}\/comments$/],
];

// The only PATCH body the variables token may send: exactly the name and a 0 or 1 value.
const pausedBody = (b) => b && Object.keys(b).length === 2 && b.name === 'FACTORY_PAUSED' && (b.value === '0' || b.value === '1');

// Wraps the two tokens in one request function. `mode` is shadow or triage; writes need triage.
export function commandClient(raw, vars, { mode }) {
  return {
    repo: raw.repo,
    async req(method, path, body) {
      const m = String(method).toUpperCase();
      if (m !== 'GET' && mode !== 'triage') throw new Error(`factory command: ${m} refused in mode ${mode}`);
      if (path === PAUSED_PATH && (m === 'GET' || m === 'PATCH')) {
        if (!vars) throw new Error('factory command: no variables token');
        if (m === 'PATCH' && !pausedBody(body)) throw new Error('factory command: refused FACTORY_PAUSED body');
        return vars.req(m, path, body);
      }
      if (!ROUTES.some(([rm, re]) => rm === m && re.test(path))) throw new Error(`factory command: ${m} ${path} is not allowed`);
      return raw.req(m, path, body);
    },
  };
}

// Builds the two real tokens from the environment. The variables token is optional: without it the command replies by hand.
export function openCommandClients(env = process.env) {
  return {
    raw: client({ token: env.GH_TOKEN }),
    vars: env.FACTORY_VARIABLES_TOKEN ? client({ token: env.FACTORY_VARIABLES_TOKEN }) : null,
  };
}
