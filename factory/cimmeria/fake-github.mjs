// Offline GitHub (C6): serves the GET routes the factory reads from fixture state and logs every
// write, applying comments and labels. Nothing here touches the network; an unknown GET throws, so a
// fixture that misses a route fails loudly instead of returning an empty answer.

import { factoryBotLogin } from '../lib/config.mjs';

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

/** createFakeGitHub: an offline GitHub client over fixture `state` (C6). Serves the GET routes, logs every write in `log.writes`, and applies comment and label writes to `state`. */
export function createFakeGitHub(input = {}) {
  const state = input;
  const repo = state.repo ?? 'fixture/cimmeria';
  state.issues ??= {};
  state.pulls ??= {};
  state.labels ??= [];
  state.permissions ??= {};
  const log = { reads: [], writes: [] };
  let nextComment = 1000;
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
    if ((m = /^\/issues\/(\d+)\/events$/.exec(p)) && issueOf(m[1])) return issueOf(m[1]).events ?? [];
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
    throw new FakeGitHubMiss(`GET ${path}`);
  }

  // Comment and label writes change state; the rest are only logged. Ids are deterministic.
  function apply(method, path, body) {
    const p = path.replace(/^\/repos\/(?:\{repo\}|[^/]+\/[^/]+)/, '').split('?')[0];
    let m;
    if (method === 'POST' && (m = /^\/issues\/(\d+)\/comments$/.exec(p))) {
      const issue = issueOf(m[1]);
      if (!issue) throw new Error(`${method} ${path} -> 404: Not Found`);
      const c = { id: nextComment++, user: { login: state.botLogin ?? factoryBotLogin() ?? 'fake-bot', type: 'Bot' }, body: body?.body ?? '', created_at: FIXED_TIME };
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

  async function req(method, path, body) {
    const verb = String(method).toUpperCase();
    if (verb === 'GET' || verb === 'HEAD') {
      log.reads.push(`${verb} ${path}`);
      return get(path);
    }
    log.writes.push({ method: verb, path, body });
    return apply(verb, path, body);
  }

  const paged = (path) => req('GET', path);

  async function upload(uploadUrl, name) {
    log.writes.push({ method: 'POST', path: String(uploadUrl), body: { name }, upload: true });
    return { id: nextNumber++, name };
  }

  async function gql(query, variables = {}) {
    const q = String(query);
    const entry = (state.gql ?? []).find((g) => (g.match instanceof RegExp ? g.match.test(q) : q.includes(g.match)));
    if (!entry) throw new FakeGitHubMiss(`gql ${q.slice(0, 60).replace(/\s+/g, ' ')}`);
    if (/\b(?:mutation|subscription)\b/.test(q)) log.writes.push({ method: 'POST', path: '/graphql', body: { query: q, variables } });
    else log.reads.push('gql');
    return entry.data;
  }

  return { repo, req, paged, upload, gql, log, state };
}
