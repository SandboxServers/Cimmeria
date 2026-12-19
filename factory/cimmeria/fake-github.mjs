// Offline GitHub (C6): serves the GET routes the factory reads from fixture state and logs every
// write, applying comments and labels. Nothing here touches the network; an unknown GET throws, so a
// fixture that misses a route fails loudly instead of returning an empty answer.

import { factoryBotLogin } from '../lib/config.mjs';
import { classifyWrite } from './guard.mjs';

const FIXED_TIME = '2026-01-01T00:00:00Z';

/** FakeGitHubMiss: a GET (or GraphQL query) the fixture state has no answer for. */
export class FakeGitHubMiss extends Error {
  constructor(what) {
    super(`FakeGitHubMiss: ${what}`);
    this.name = 'FakeGitHubMiss';
  }
}

const labelObj = (l) => (typeof l === 'string' ? { name: l } : l);
const labelName = (l) => (typeof l === 'string' ? l : l?.name);
// Dates for fixture events (hour 00) and logged writes (hour 01), ordinal SS (C6a).
const stamp = (hour, n) => `2026-01-01T${hour}:00:${String(n).padStart(2, '0')}Z`;
// The path with the /repos prefix and the query removed, as the routes match it.
const bare = (path) => path.replace(/^\/repos\/(?:\{repo\}|[^/]+\/[^/]+)/, '').split('?')[0];
// The guard's op name for a write, from the guard's own route table; a write it does not name is named by its method.
function opOf(method, path) {
  return classifyWrite(method, path) ?? method;
}
// The next comment id: past every comment the fixture or the fake has written, so ids never repeat.
const nextCommentId = (state) => Math.max(999, ...[...Object.values(state.issues ?? {}), ...Object.values(state.pulls ?? {})]
  .flatMap((i) => i.comments ?? []).map((c) => Number(c.id) || 0)) + 1;

/** createFakeGitHub: an offline GitHub client over fixture `state` (C6). Serves the GET routes, logs every write in `log.writes`, and applies comment and label writes to `state`. */
export function createFakeGitHub(input = {}) {
  const state = input;
  const repo = state.repo ?? 'fixture/cimmeria';
  state.issues ??= {};
  state.pulls ??= {};
  state.labels ??= [];
  state.permissions ??= {};
  const log = { reads: [], writes: [] };
  const seen = {};
  let nextNumber = Math.max(99, ...Object.keys(state.issues).map(Number), ...Object.keys(state.pulls).map(Number)) + 1;

  const issueView = (n, i) => ({
    number: Number(n), title: i.title ?? '', body: i.body ?? '', user: i.user ?? { login: '', type: 'User' },
    labels: (i.labels ?? []).map(labelObj), state: i.state ?? 'open', author_association: i.author_association ?? 'NONE',
    created_at: FIXED_TIME, ...(i.pull_request ? { pull_request: i.pull_request } : {}),
  });
  const pullView = (n, p) => ({ number: Number(n), state: 'open', body: '', user: { login: '' }, head: { ref: '' }, base: { ref: 'main' }, ...p });
  // A PR answers on /issues/{n} too, as GitHub does. A write to a number neither an issue nor a PR is a 404.
  const issueOf = (n) => state.issues[n] ?? (state.pulls[n] ? {
    title: state.pulls[n].title, body: state.pulls[n].body, user: state.pulls[n].user, state: state.pulls[n].state,
    labels: (state.pulls[n].labels ??= []), comments: (state.pulls[n].comments ??= []), pull_request: {},
  } : undefined);
  // The state filter of the list routes: GitHub defaults to open, and state=all keeps every item.
  const stateIs = (s, q) => q.get('state') === 'all' || (s ?? 'open') === (q.get('state') ?? 'open');
  const comments = (n) => (issueOf(n)?.comments ?? []).map((c) => ({ created_at: FIXED_TIME, ...c }));

  function get(path) {
    const [p, qs = ''] = path.replace(/^\/repos\/(?:\{repo\}|[^/]+\/[^/]+)/, '').split('?');
    const q = new URLSearchParams(qs);
    let m;
    if (p === '/issues') return Object.entries(state.issues).map(([n, i]) => issueView(n, i)).filter((i) => stateIs(i.state, q));
    if ((m = /^\/issues\/(\d+)$/.exec(p)) && issueOf(m[1])) return issueView(m[1], issueOf(m[1]));
    if ((m = /^\/issues\/(\d+)\/comments$/.exec(p)) && issueOf(m[1])) return comments(m[1]);
    if ((m = /^\/issues\/(\d+)\/events$/.exec(p)) && issueOf(m[1])) {
      return (issueOf(m[1]).events ?? []).map((e, i) => ({ id: i + 1, created_at: stamp('00', i), ...e }));
    }
    if ((m = /^\/issues\/(\d+)\/labels$/.exec(p)) && issueOf(m[1])) return (issueOf(m[1]).labels ?? []).map(labelObj);
    if ((m = /^\/collaborators\/([^/]+)\/permission$/.exec(p))) {
      const login = decodeURIComponent(m[1]);
      const perm = state.permissions[login];
      if (!perm) throw new Error(`GET ${path} -> 404: Not Found`);
      return { permission: perm, role_name: perm, user: { login } };
    }
    if (p === '/pulls') {
      // head is owner:branch (the owner is not checked); base is the base branch, main by default.
      const head = q.get('head');
      const base = q.get('base');
      return Object.entries(state.pulls).map(([n, x]) => pullView(n, x)).filter((x) => stateIs(x.state, q)
        && (!head || x.head?.ref === head.split(':').slice(1).join(':')) && (!base || (x.base?.ref ?? 'main') === base));
    }
    if ((m = /^\/pulls\/(\d+)$/.exec(p)) && state.pulls[m[1]]) return pullView(m[1], state.pulls[m[1]]);
    if ((m = /^\/pulls\/(\d+)\/files$/.exec(p)) && state.pulls[m[1]]) return state.pulls[m[1]].files ?? [];
    if ((m = /^\/pulls\/(\d+)\/reviews$/.exec(p)) && state.pulls[m[1]]) return state.pulls[m[1]].reviews ?? [];
    if (p === '/labels') return state.labels.map(labelObj);
    if ((m = /^\/actions\/variables\/([^/]+)$/.exec(p))) {
      if (state.variablesError) throw new Error(`GET ${path} -> 500: fixture failure`);
      const name = decodeURIComponent(m[1]);
      if (!Object.hasOwn(state.variables ?? {}, name)) throw new Error(`GET ${path} -> 404: Not Found`);
      return { name, value: state.variables[name] };
    }
    throw new FakeGitHubMiss(`GET ${path}`);
  }

  // Comment and label writes change state; the rest are only logged. Ids are deterministic.
  function apply(method, path, body, at) {
    const p = path.replace(/^\/repos\/(?:\{repo\}|[^/]+\/[^/]+)/, '').split('?')[0];
    let m;
    if (method === 'POST' && (m = /^\/issues\/(\d+)\/comments$/.exec(p))) {
      const issue = issueOf(m[1]);
      if (!issue) throw new Error(`${method} ${path} -> 404: Not Found`);
      const c = { id: nextCommentId(state), user: { login: state.botLogin ?? factoryBotLogin() ?? 'fake-bot', type: 'Bot' }, body: body?.body ?? '', created_at: at };
      (issue.comments ??= []).push(c);
      return c;
    }
    if (method === 'PATCH' && (m = /^\/issues\/comments\/(\d+)$/.exec(p))) {
      for (const i of [...Object.values(state.issues), ...Object.values(state.pulls)]) for (const c of i.comments ?? []) if (c.id === Number(m[1])) c.body = body?.body ?? c.body;
      return { id: Number(m[1]), body: body?.body };
    }
    if (method === 'DELETE' && (m = /^\/issues\/comments\/(\d+)$/.exec(p))) {
      for (const i of [...Object.values(state.issues), ...Object.values(state.pulls)]) i.comments = (i.comments ?? []).filter((c) => c.id !== Number(m[1]));
      return null;
    }
    if (method === 'POST' && (m = /^\/issues\/(\d+)\/labels$/.exec(p))) {
      const issue = issueOf(m[1]);
      if (!issue) throw new Error(`${method} ${path} -> 404: Not Found`);
      const have = new Set((issue.labels ??= []).map(labelName));
      for (const l of body?.labels ?? []) if (!have.has(l)) issue.labels.push(l);
      return issue.labels.map(labelObj);
    }
    if (method === 'DELETE' && (m = /^\/issues\/(\d+)\/labels\/([^/]+)$/.exec(p))) {
      const issue = issueOf(m[1]);
      const name = decodeURIComponent(m[2]);
      if (!issue || !(issue.labels ?? []).some((l) => labelName(l) === name)) throw new Error(`DELETE ${path} -> 404: Label does not exist`);
      issue.labels = issue.labels.filter((l) => labelName(l) !== name);
      return issue.labels.map(labelObj);
    }
    if (method === 'POST' && (p === '/issues' || p === '/pulls')) {
      const n = nextNumber++;
      return { id: n, number: n, title: body?.title ?? '', html_url: `https://fake.invalid/${repo}/${p.slice(1)}/${n}`, state: 'open' };
    }
    return { id: nextNumber++, ok: true };
  }

  // Whether a write changes state: addLabels needs an absent label, removeLabel a present one; any other write counts.
  function effectiveOf(op, p, body) {
    const have = new Set((issueOf(/^\/issues\/(\d+)\//.exec(p)?.[1])?.labels ?? []).map(labelName));
    if (op === 'addLabels') return (Array.isArray(body) ? body : (body?.labels ?? [])).some((l) => !have.has(l));
    if (op === 'removeLabel') return have.has(decodeURIComponent(p.split('/').pop()));
    return true;
  }

  async function req(method, path, body) {
    const verb = String(method).toUpperCase();
    // FR-41.2: an exhausted API budget, for the run's pre-model check (the loopback server maps `-> 403` to a 403).
    if (state.rateLimited) throw new Error(`${verb} ${path} -> 403: API rate limit exceeded`);
    if (verb === 'GET' || verb === 'HEAD') {
      log.reads.push(`${verb} ${path}`);
      // FR-45: a list GET with `per_page` and `page` returns that slice; `rateLimitOnPage` refuses one page of a list.
      const q = new URLSearchParams(path.split('?')[1] ?? '');
      if (state.rateLimitOnPage !== undefined && q.get('page') === String(state.rateLimitOnPage)) {
        throw new Error(`${verb} ${path} -> 403: API rate limit exceeded`);
      }
      const all = get(path);
      if (!Array.isArray(all) || !q.has('per_page') || !q.has('page')) return all;
      const size = Number(q.get('per_page')) || 30;
      const start = (Number(q.get('page')) - 1) * size;
      return all.slice(start, start + size);
    }
    const p = bare(path);
    const op = opOf(verb, path);
    seen[op] = (seen[op] ?? 0) + 1;
    const at = stamp('01', log.writes.length + 1);
    // A failed write is received but changes nothing, so it is logged as not effective.
    if ((state.failWrites ?? []).some((f) => f.op === op && f.nth === seen[op])) {
      log.writes.push({ method: verb, path, body, created_at: at, effective: false });
      throw new Error(`${verb} ${path} -> 502: fixture failure`);
    }
    log.writes.push({ method: verb, path, body, created_at: at, effective: effectiveOf(op, p, body) });
    const out = apply(verb, path, body, at);
    // FR-33.5: afterWrite applies a C6a mutation after the nth write of its op (an interruption, e.g. a pause).
    for (const f of (state.afterWrite ?? []).filter((x) => x.op === op && x.nth === seen[op])) applyMutation(state, f.mutate);
    // FR-33.5: ambiguousWrites applies the write, then answers 502: the caller must read state before any retry.
    if ((state.ambiguousWrites ?? []).some((f) => f.op === op && f.nth === seen[op])) throw new Error(`${verb} ${path} -> 502: fixture ambiguous response`);
    return out;
  }

  const paged = (path) => req('GET', path);

  async function upload(uploadUrl, name) {
    log.writes.push({ method: 'POST', path: String(uploadUrl), body: { name }, upload: true, created_at: stamp('01', log.writes.length + 1), effective: true });
    return { id: nextNumber++, name };
  }

  async function gql(query, variables = {}) {
    const q = String(query);
    const entry = (state.gql ?? []).find((g) => (g.match instanceof RegExp ? g.match.test(q) : q.includes(g.match)));
    if (!entry) throw new FakeGitHubMiss(`gql ${q.slice(0, 60).replace(/\s+/g, ' ')}`);
    if (/\b(?:mutation|subscription)\b/.test(q)) log.writes.push({ method: 'POST', path: '/graphql', body: { query: q, variables }, created_at: stamp('01', log.writes.length + 1), effective: true });
    else log.reads.push('gql');
    return entry.data;
  }

  return { repo, req, paged, upload, gql, log, state };
}

/** applyMutation: applies one fixture mutation to `state` in place (C6a). Labels and comments go on an issue, variables on the repo. */
export function applyMutation(state, m) {
  if (m.op === 'variable') {
    state.variables ??= {};
    if (m.value === null) delete state.variables[m.name];
    else state.variables[m.name] = m.value;
    return;
  }
  // FR-41.2: flips the unreadable-variable failure mid-trace, so admission can pass and a later pause read errors.
  if (m.op === 'variablesError') {
    state.variablesError = Boolean(m.value);
    return;
  }
  // FR-34.2: an approver's repo permission, and an issue's open or closed state, as the live reads see them.
  if (m.op === 'permission') {
    state.permissions ??= {};
    state.permissions[m.login] = m.permission;
    return;
  }
  const issue = state.issues?.[m.issue];
  if (!issue) throw new Error(`applyMutation: no issue ${m.issue}`);
  if (m.op === 'label') {
    issue.labels ??= [];
    if (!issue.labels.some((l) => labelName(l) === m.name)) issue.labels.push(m.name);
    if (m.history !== false) (issue.events ??= []).push({ event: 'labeled', label: { name: m.name }, actor: { login: m.actor } });
  } else if (m.op === 'unlabel') {
    issue.labels = (issue.labels ?? []).filter((l) => labelName(l) !== m.name);
    (issue.events ??= []).push({ event: 'unlabeled', label: { name: m.name }, actor: { login: m.actor } });
  } else if (m.op === 'body') {
    issue.body = m.body;
  } else if (m.op === 'state') {
    issue.state = m.value;
  } else if (m.op === 'comment') {
    (issue.comments ??= []).push({ id: nextCommentId(state), user: { login: m.login, type: m.type }, body: m.body });
  } else {
    throw new Error(`applyMutation: unknown op ${m.op}`);
  }
}
