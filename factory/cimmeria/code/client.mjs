// The GitHub client for one code lane job. rawClient() makes the only client
// that holds the token; codeClient() wraps it so that a job can write only the
// rows of GitHub writes its own job is allowed. Reads pass unchanged.
import { client } from '../../lib/github.mjs';

const BRANCH = /^factory\/[0-9]+-[0-9]+$/;
const PR_KEYS = new Set(['title', 'body', 'state']);
const BIND_KEYS = ['issue', 'statusId', 'branch', 'pr'];

/** The token-bearing client. Every code lane job starts from this, through codeClient. */
export const rawClient = () => client();

const isObj = (body) => body !== null && typeof body === 'object' && !Array.isArray(body);
const isSet = (value) => value !== undefined && value !== null;
// An unset bind value (undefined or null) matches nothing.
const isBound = (value, text) => isSet(value) && String(value) === text;

/** A comment on the issue (or PR) named by bind key `key`. */
const commentRow = (key) => ({
  method: 'POST', re: /^\/issues\/(\d+)\/comments$/, ok: (m, _body, b) => isBound(b[key], m[1]),
});

/** The factory's one status comment, by id. */
const statusRow = () => ({
  method: 'PATCH', re: /^\/issues\/comments\/(\d+)$/, ok: (m, _body, b) => isBound(b.statusId, m[1]),
});

const ROWS = {
  admit: [commentRow('issue'), statusRow()],
  outcome: [commentRow('issue'), statusRow(), commentRow('pr')],
  sweep: [commentRow('issue'), statusRow()],
  push: [
    { method: 'POST', re: /^\/git\/(blobs|trees|commits)$/, ok: () => true },
    {
      method: 'POST', re: /^\/git\/refs$/,
      ok: (_m, body, b) => isObj(body) && isSet(b.branch) && body.ref === `refs/heads/${b.branch}`,
    },
    {
      method: 'PATCH', re: /^\/git\/refs\/heads\/(.+)$/,
      ok: (m, body, b) => isObj(body) && body.force === false && isBound(b.branch, m[1]),
    },
  ],
  pr: [
    {
      method: 'POST', re: /^\/pulls$/,
      ok: (_m, body, b) => isObj(body) && isSet(b.branch) && body.head === b.branch && body.base === 'main',
    },
    {
      method: 'PATCH', re: /^\/pulls\/(\d+)$/,
      ok: (m, body, b) => isObj(body) && isBound(b.pr, m[1]) && Object.keys(body).every((k) => PR_KEYS.has(k)),
    },
    {
      method: 'POST', re: /^\/issues\/(\d+)\/labels$/,
      ok: (m, body, b) => isObj(body) && isBound(b.pr, m[1])
        && Array.isArray(body.labels) && body.labels.length === 1 && body.labels[0] === 'full-ci',
    },
  ],
};

/** Throws when a bind value is not a factory branch. Unset values are skipped. */
function checkBranch(branch) {
  if (isSet(branch) && !BRANCH.test(String(branch))) {
    throw new Error(`bad branch: ${String(branch)}`);
  }
}

/** A GraphQL query only: no mutation, no subscription. */
const isQuery = (query) => typeof query === 'string' && query.trimStart().startsWith('query')
  && !/mutation|subscription/i.test(query);

/**
 * codeClient: `raw` limited to the writes one job may make. bind = { issue, statusId, branch, pr }.
 * Returns { repo, req, paged, gql, bind(more) }. A refused write throws an Error that starts with `write refused:`.
 */
export function codeClient(raw, job, bind = {}) {
  const rows = ROWS[job];
  if (!rows) throw new Error(`unknown code job: ${String(job)}`);
  const state = {};
  for (const key of BIND_KEYS) if (bind[key] !== undefined) state[key] = bind[key];
  checkBranch(state.branch);

  async function req(method, path, body) {
    const verb = String(method).toUpperCase();
    if (verb === 'GET' || verb === 'HEAD') return raw.req(verb, path, body);
    for (const row of rows) {
      const m = typeof path === 'string' && row.method === verb ? row.re.exec(path) : null;
      if (m && row.ok(m, body, state)) return raw.req(verb, path, body);
    }
    throw new Error(`write refused: ${job} ${verb} ${String(path)}`);
  }

  async function gql(query, variables) {
    if (!isQuery(query)) throw new Error(`write refused: ${job} graphql is not a query`);
    return raw.gql(query, variables);
  }

  return {
    repo: raw.repo,
    req,
    paged: (path) => raw.paged(path),
    gql,
    /** A new client with more bind values, for ids learned later. */
    bind: (more) => codeClient(raw, job, { ...state, ...more }),
  };
}
