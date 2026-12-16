// Offline GitHub (C6): serves the GET routes the factory reads from fixture state and logs every
// write, applying comments and labels. Nothing here touches the network; an unknown GET throws, so a
// fixture that misses a route fails loudly instead of returning an empty answer.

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
  const comments = (n) => (state.issues[n]?.comments ?? []).map((c) => ({ created_at: FIXED_TIME, ...c }));

  function get(path) {
    const p = path.replace(/^\/repos\/(?:\{repo\}|[^/]+\/[^/]+)/, '').split('?')[0];
    let m;
    if (p === '/issues') return Object.entries(state.issues).map(([n, i]) => issueView(n, i));
    if ((m = /^\/issues\/(\d+)$/.exec(p)) && state.issues[m[1]]) return issueView(m[1], state.issues[m[1]]);
    if ((m = /^\/issues\/(\d+)\/comments$/.exec(p)) && state.issues[m[1]]) return comments(m[1]);
    if ((m = /^\/issues\/(\d+)\/events$/.exec(p)) && state.issues[m[1]]) return state.issues[m[1]].events ?? [];
    if ((m = /^\/issues\/(\d+)\/labels$/.exec(p)) && state.issues[m[1]]) return (state.issues[m[1]].labels ?? []).map(labelObj);
    if ((m = /^\/collaborators\/([^/]+)\/permission$/.exec(p))) {
      const login = decodeURIComponent(m[1]);
      const perm = state.permissions[login];
      if (!perm) throw new Error(`GET ${path} -> 404: Not Found`);
      return { permission: perm, role_name: perm, user: { login } };
    }
    if (p === '/pulls') return Object.entries(state.pulls).map(([n, x]) => pullView(n, x));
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
      const issue = (state.issues[m[1]] ??= { comments: [] });
      const c = { id: nextComment++, user: { login: state.botLogin ?? 'fake-bot' }, body: body?.body ?? '', created_at: FIXED_TIME };
      (issue.comments ??= []).push(c);
      return c;
    }
    if (method === 'PATCH' && (m = /^\/issues\/comments\/(\d+)$/.exec(p))) {
      for (const i of Object.values(state.issues)) for (const c of i.comments ?? []) if (c.id === Number(m[1])) c.body = body?.body ?? c.body;
      return { id: Number(m[1]), body: body?.body };
    }
    if (method === 'DELETE' && (m = /^\/issues\/comments\/(\d+)$/.exec(p))) {
      for (const i of Object.values(state.issues)) i.comments = (i.comments ?? []).filter((c) => c.id !== Number(m[1]));
      return null;
    }
    if (method === 'POST' && (m = /^\/issues\/(\d+)\/labels$/.exec(p))) {
      const issue = (state.issues[m[1]] ??= {});
      const have = new Set((issue.labels ??= []).map(labelName));
      for (const l of body?.labels ?? []) if (!have.has(l)) issue.labels.push(l);
      return issue.labels.map(labelObj);
    }
    if (method === 'DELETE' && (m = /^\/issues\/(\d+)\/labels\/([^/]+)$/.exec(p))) {
      const issue = state.issues[m[1]];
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
    if (/^\s*mutation\b/.test(q)) log.writes.push({ method: 'POST', path: '/graphql', body: { query: q, variables } });
    else log.reads.push('gql');
    return entry.data;
  }

  return { repo, req, paged, upload, gql, log, state };
}
