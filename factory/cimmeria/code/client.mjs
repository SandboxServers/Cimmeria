// The GitHub client for one code lane job. rawClient() makes the only client
// that holds the token; codeClient() wraps it so that a job can write only the
// rows of GitHub writes its own job is allowed. Reads pass unchanged.
import { client } from '../../lib/github.mjs';
import { LiveStop, liveRefusal } from './live.mjs';
import { sendWrite } from '../rate-limit.mjs';

const BRANCH = /^factory\/[0-9]+-[0-9]+$/;
const PULL = /^\/repos\/\{repo\}\/pulls\/(\d+)$/;
const PR_KEYS = new Set(['title', 'body', 'state']);
const OPEN_PR_KEYS = new Set(['title', 'body', 'head', 'base', 'draft']);
const BIND_KEYS = ['issue', 'statusId', 'branch', 'pr', 'refusalId'];
const ISSUES = ['issues: write'];
// A comment or a label on a pull request is an issues path, but GitHub also asks for pull-requests write.
const ON_PR = ['issues: write', 'pull-requests: write'];

/** The token-bearing client. Every code lane job starts from this, through codeClient. */
export const rawClient = () => client();

const isObj = (body) => body !== null && typeof body === 'object' && !Array.isArray(body);
const isSet = (value) => value !== undefined && value !== null;
// An unset bind value (undefined or null) matches nothing.
const isBound = (value, text) => isSet(value) && String(value) === text;
const setsOnlyState = (sent, want) => isObj(sent) && Object.keys(sent).length === 1 && sent.state === want;

/** The body as it will be sent: a JSON copy, so a `toJSON` or a getter cannot differ between check and send. */
function sentCopy(body) {
  const text = JSON.stringify(body);
  return text === undefined ? undefined : JSON.parse(text);
}

/** A comment on the issue (or PR) named by bind key `key`. */
const commentRow = (key) => ({
  needs: key === 'pr' ? ON_PR : ISSUES,
  method: 'POST', re: /^\/repos\/\{repo\}\/issues\/(\d+)\/comments$/,
  ok: (m, _body, b) => isBound(b[key], m[1]),
});

/** The factory's one status comment, by id. */
const statusRow = () => ({
  needs: ISSUES,
  method: 'PATCH', re: /^\/repos\/\{repo\}\/issues\/comments\/(\d+)$/,
  ok: (m, _body, b) => isBound(b.statusId, m[1]),
});

/** One older refusal comment, by id (R4-67): delete only, and never the status comment. */
const refusalRow = () => ({
  needs: ISSUES,
  method: 'DELETE', re: /^\/repos\/\{repo\}\/issues\/comments\/(\d+)$/,
  ok: (m, body, b) => body === undefined && isBound(b.refusalId, m[1]) && !isBound(b.statusId, m[1]),
});

/** The writes each job may make. needs: the App token permissions the write takes (token-minimum.test.mjs). */
export const ROWS = {
  admit: [commentRow('issue'), statusRow(), refusalRow()],
  outcome: [statusRow(), commentRow('pr')],
  note: [statusRow()],
  sweep: [commentRow('issue'), statusRow()],
  plan: [commentRow('issue'), statusRow(), refusalRow()],
  push: [
    {
      needs: ['contents: write'],
      method: 'POST', re: /^\/repos\/\{repo\}\/git\/(blobs|trees|commits)$/, ok: () => true,
    },
    {
      needs: ['contents: write'],
      method: 'POST', re: /^\/repos\/\{repo\}\/git\/refs$/,
      ok: (_m, body, b) => isObj(body) && isSet(b.branch) && body.ref === `refs/heads/${b.branch}`,
    },
    {
      needs: ['contents: write'],
      method: 'PATCH', re: /^\/repos\/\{repo\}\/git\/refs\/heads\/(.+)$/,
      ok: (m, body, b) => isObj(body) && body.force === false && isBound(b.branch, m[1]),
    },
  ],
  pr: [
    {
      needs: ['pull-requests: write'],
      method: 'POST', re: /^\/repos\/\{repo\}\/pulls$/,
      ok: (_m, body, b) => isObj(body) && isSet(b.branch) && body.head === b.branch && body.base === 'main'
        && Object.keys(body).every((k) => OPEN_PR_KEYS.has(k)),
    },
    {
      needs: ['pull-requests: write'],
      method: 'PATCH', re: /^\/repos\/\{repo\}\/pulls\/(\d+)$/,
      ok: (m, body, b) => isObj(body) && isBound(b.pr, m[1]) && Object.keys(body).every((k) => PR_KEYS.has(k)),
    },
    {
      needs: ON_PR,
      method: 'POST', re: /^\/repos\/\{repo\}\/issues\/(\d+)\/labels$/,
      ok: (m, body, b) => isObj(body) && isBound(b.pr, m[1])
        && Array.isArray(body.labels) && body.labels.length === 1 && body.labels[0] === 'full-ci',
    },
  ],
};

/** Throws when a bind value is not a factory branch. Unset values are skipped; a non-string never matches. */
function checkBranch(branch) {
  if (isSet(branch) && (typeof branch !== 'string' || !BRANCH.test(branch))) {
    throw new Error(`bad branch: ${typeof branch === 'string' ? branch : typeof branch}`);
  }
}

/** A GraphQL query only: no mutation, no subscription. */
const isQuery = (query) => typeof query === 'string' && query.trimStart().startsWith('query')
  && !/mutation|subscription/i.test(query);

/**
 * codeClient: `raw` limited to the writes one job may make. bind = { issue, statusId, branch, pr, refusalId }.
 * Returns { repo, req, paged, gql, bind(more) }. A refused write throws an Error that starts with `write refused:`.
 * `check` runs right before every write and may refuse it with a LiveStop; only the push probe passes its own.
 */
export function codeClient(raw, job, bind = {}, check = liveRefusal) {
  const rows = Object.hasOwn(ROWS, job) ? ROWS[job] : undefined;
  if (!rows) throw new Error(`unknown code job: ${String(job)}`);
  const state = {};
  for (const key of BIND_KEYS) if (bind[key] !== undefined) state[key] = bind[key];
  checkBranch(state.branch);

  // The pull requests this client closed and has not opened again. A pause must not leave one closed, so opening it
  // again is the one write that is not checked.
  const closedHere = new Set();

  async function send(verb, path, sent) {
    const pull = verb === 'PATCH' ? PULL.exec(path)?.[1] : undefined;
    const undo = pull !== undefined && closedHere.has(pull) && setsOnlyState(sent, 'open');
    const live = async () => {
      if (undo) return;
      const stop = await check(raw);
      if (stop) throw new LiveStop(stop);
    };
    const answer = await sendWrite({
      check: live,
      send: () => {
        if (pull !== undefined && setsOnlyState(sent, 'closed')) closedHere.add(pull);
        return raw.req(verb, path, sent);
      },
    });
    if (pull !== undefined && setsOnlyState(sent, 'open')) closedHere.delete(pull);
    return answer;
  }

  async function req(method, path, body) {
    const verb = String(method).toUpperCase();
    if (verb === 'GET' || verb === 'HEAD') return raw.req(verb, path, body);
    const sent = sentCopy(body);
    for (const row of rows) {
      const m = typeof path === 'string' && row.method === verb ? row.re.exec(path) : null;
      if (m && row.ok(m, sent, state)) return send(verb, path, sent);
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
    /** A new client with more bind values, for ids learned later. A value already set cannot change. */
    bind: (more = {}) => {
      for (const key of BIND_KEYS) {
        if (isSet(state[key]) && Object.hasOwn(more, key) && more[key] !== state[key]) {
          throw new Error(`bind refused: ${key} is already set`);
        }
      }
      return codeClient(raw, job, { ...state, ...more }, check);
    },
  };
}
