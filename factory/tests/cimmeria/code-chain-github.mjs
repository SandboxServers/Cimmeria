// The offline GitHub of the code-chain test. Issues, labels, events, comments, pull requests, refs and workflow runs
// are kept in memory. Git objects (blobs, trees, commits) are written to a real temp repository, so the tree and commit
// ids are the ones git computes. `raw.req` and `raw.paged` have the shape of the raw client the programs receive.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { withLive } from './live-vars.mjs';

/** git: run one git command in `dir`, with an optional stdin buffer and environment. Returns stdout as a string. */
function git(dir, args, { input, env = {} } = {}) {
  return execFileSync('git', args, {
    cwd: dir, input, encoding: 'utf8', env: { ...process.env, GIT_TERMINAL_PROMPT: '0', ...env },
  }).trim();
}

/** notFound: the error a missing route or record gives, with the status the programs read. */
function notFound(what) {
  return Object.assign(new Error(`stub: not found: ${what}`), { status: 404 });
}

/**
 * createCodeChainGitHub: a stub with `repoDir` (a temp repository the caller made, with a commit on main).
 * Returns { raw, db, tempDir, close }. `db` holds the in-memory records; the tests read and seed it directly.
 */
export function createCodeChainGitHub({ repoDir }) {
  const db = {
    issues: new Map(), // number -> issue, with labels as [{ name }]
    events: new Map(), // issue number -> events
    comments: new Map(), // issue number -> comments (issue and pull request comments share one list)
    pulls: [], // pull request records
    runs: new Map(), // run id -> run
    jobs: new Map(), // run id -> jobs
    refs: new Map(), // 'heads/<name>' -> commit sha
    writes: [], // { method, path } for every write, in order
    roles: new Map(), // login -> repository role (admin, write or read)
    edited: null, // the issue's lastEditedAt for the GraphQL answer
    clock: null, // the time (ISO text) a comment is written at; null for the real clock. A test moves it between steps
    nextId: 5000, // above the ids plan-fixture.mjs gives its approved comments, so a new comment never shares one
  };
  const tempDir = mkdtempSync(join(tmpdir(), 'cim-chain-index-'));
  const id = () => (db.nextId += 1);
  const now = () => db.clock ?? new Date().toISOString();

  const refObject = (name) => ({ ref: `refs/${name}`, object: { sha: db.refs.get(name), type: 'commit' } });
  // A pull request's head sha is read from its branch when asked, so a later push shows on the pull request. Its head
  // carries the repository, as GitHub gives it, since admission keeps only pulls whose head is in this repository.
  const livePull = (pr) => ({
    ...pr, head: { ref: pr.head.ref, sha: db.refs.get(`heads/${pr.head.ref}`), repo: { full_name: 'fixture/cimmeria' } },
  });

  /** gitTree: a git tree id for base_tree plus the entries, built in a private index so the repo index is not touched. */
  const gitTree = (baseTree, entries) => {
    const indexFile = join(tempDir, `index-${id()}`);
    const env = { GIT_INDEX_FILE: indexFile };
    if (baseTree) git(repoDir, ['read-tree', baseTree], { env });
    else git(repoDir, ['read-tree', '--empty'], { env });
    for (const e of entries) {
      git(repoDir, ['update-index', '--add', '--cacheinfo', `${e.mode},${e.sha},${e.path}`], { env });
    }
    return git(repoDir, ['write-tree'], { env });
  };

  const route = async (method, path, body) => {
    const [p, query = ''] = path.split('?');
    const url = { searchParams: new URLSearchParams(query) };
    const m = (re) => p.match(re);
    if (method === 'GET' && m(/^\/repos\/\{repo\}\/issues\/(\d+)$/)) {
      const issue = db.issues.get(Number(m(/(\d+)$/)[1]));
      if (!issue) throw notFound(path);
      return issue;
    }
    if (method === 'GET' && m(/^\/repos\/\{repo\}\/collaborators\/([^/]+)\/permission$/)) {
      return { role_name: db.roles.get(m(/\/collaborators\/([^/]+)\//)[1]) ?? 'read' };
    }
    if (method === 'GET' && p === '/repos/{repo}/issues') {
      const label = url.searchParams.get('labels');
      return [...db.issues.values()].filter((i) => i.state === 'open' && i.labels.some((l) => l.name === label));
    }
    if (method === 'GET' && m(/^\/repos\/\{repo\}\/issues\/(\d+)\/events$/)) {
      return db.events.get(Number(m(/\/(\d+)\//)[1])) ?? [];
    }
    if (method === 'GET' && m(/^\/repos\/\{repo\}\/issues\/(\d+)\/comments$/)) {
      return db.comments.get(Number(m(/\/(\d+)\//)[1])) ?? [];
    }
    if (method === 'POST' && m(/^\/repos\/\{repo\}\/issues\/(\d+)\/comments$/)) {
      const n = Number(m(/\/(\d+)\//)[1]);
      const at = now();
      const c = { id: id(), body: body.body, user: { login: 'factory-bot' }, created_at: at, updated_at: at, issue: n };
      db.comments.set(n, [...(db.comments.get(n) ?? []), c]);
      return c;
    }
    if (method === 'DELETE' && m(/^\/repos\/\{repo\}\/issues\/comments\/(\d+)$/)) {
      const cid = Number(m(/(\d+)$/)[1]);
      for (const [n, list] of db.comments) {
        if (list.some((c) => c.id === cid)) db.comments.set(n, list.filter((c) => c.id !== cid));
      }
      return null;
    }
    if (method === 'GET' && m(/^\/repos\/\{repo\}\/issues\/comments\/(\d+)$/)) {
      const cid = Number(m(/(\d+)$/)[1]);
      for (const list of db.comments.values()) {
        const found = list.find((c) => c.id === cid);
        if (found) return found;
      }
      throw notFound(path);
    }
    if (method === 'PATCH' && m(/^\/repos\/\{repo\}\/issues\/comments\/(\d+)$/)) {
      const cid = Number(m(/(\d+)$/)[1]);
      for (const [n, list] of db.comments) {
        if (list.some((c) => c.id === cid)) {
          // A patched comment gets a new updated_at, as GitHub gives one; created_at stays.
          const next = list.map((c) => (c.id === cid ? { ...c, body: body.body, updated_at: now() } : c));
          db.comments.set(n, next);
          return next.find((c) => c.id === cid);
        }
      }
      throw notFound(path);
    }
    if (method === 'POST' && m(/^\/repos\/\{repo\}\/issues\/(\d+)\/labels$/)) {
      // A pull request is an issue to GitHub, so its number takes labels too.
      const num = Number(m(/\/(\d+)\//)[1]);
      const issue = db.issues.get(num) ?? db.pulls.find((pr) => pr.number === num);
      if (!issue) throw notFound(path);
      issue.labels = issue.labels ?? [];
      for (const name of body.labels ?? []) if (!issue.labels.some((l) => l.name === name)) issue.labels.push({ name });
      return issue.labels;
    }
    if (method === 'GET' && p === '/repos/{repo}/pulls') {
      const state = url.searchParams.get('state') ?? 'open';
      const head = url.searchParams.get('head');
      return db.pulls
        .filter((pr) => (state === 'all' || pr.state === state) && (!head || pr.head.ref === head.split(':').pop()))
        .map(livePull);
    }
    if (method === 'POST' && p === '/repos/{repo}/pulls') {
      const head = { ref: body.head, sha: db.refs.get(`heads/${body.head}`) };
      const pr = { number: id(), state: 'open', ...body, head, html_url: `https://stub.invalid/pull/${db.nextId}` };
      db.pulls.push(pr);
      return pr;
    }
    if (method === 'GET' && m(/^\/repos\/\{repo\}\/pulls\/(\d+)\/files$/)) {
      const pr = db.pulls.find((x) => x.number === Number(m(/\/(\d+)\//)[1]));
      if (!pr) throw notFound(path);
      const live = livePull(pr);
      const names = git(repoDir, ['diff', '--name-only', db.refs.get(`heads/${pr.base}`), live.head.sha]);
      return names ? names.split('\n').map((filename) => ({ filename })) : [];
    }
    if (method === 'GET' && m(/^\/repos\/\{repo\}\/pulls\/(\d+)$/)) {
      const pr = db.pulls.find((x) => x.number === Number(m(/(\d+)$/)[1]));
      if (!pr) throw notFound(path);
      return livePull(pr);
    }
    if (method === 'PATCH' && m(/^\/repos\/\{repo\}\/pulls\/(\d+)$/)) {
      const pr = db.pulls.find((x) => x.number === Number(m(/(\d+)$/)[1]));
      if (!pr) throw notFound(path);
      Object.assign(pr, body);
      return livePull(pr);
    }
    if (method === 'GET' && m(/^\/repos\/\{repo\}\/git\/matching-refs\/(.+)$/)) {
      const prefix = m(/matching-refs\/(.+)$/)[1];
      return [...db.refs.keys()].filter((k) => k.startsWith(prefix)).map(refObject);
    }
    if (method === 'GET' && m(/^\/repos\/\{repo\}\/git\/ref\/(.+)$/)) {
      const name = m(/ref\/(.+)$/)[1];
      if (!db.refs.has(name)) throw notFound(path);
      return refObject(name);
    }
    if (method === 'POST' && p === '/repos/{repo}/git/blobs') {
      return { sha: git(repoDir, ['hash-object', '-w', '--stdin'], { input: Buffer.from(body.content, 'base64') }) };
    }
    if (method === 'POST' && p === '/repos/{repo}/git/trees') {
      return { sha: gitTree(body.base_tree, body.tree) };
    }
    if (method === 'POST' && p === '/repos/{repo}/git/commits') {
      const env = { GIT_AUTHOR_NAME: 'factory', GIT_AUTHOR_EMAIL: 'factory@invalid', GIT_COMMITTER_NAME: 'factory', GIT_COMMITTER_EMAIL: 'factory@invalid' };
      const args = ['commit-tree', body.tree, '-m', body.message];
      for (const parent of body.parents ?? []) args.push('-p', parent);
      return { sha: git(repoDir, args, { env }) };
    }
    if (method === 'POST' && p === '/repos/{repo}/git/refs') {
      const name = body.ref.replace(/^refs\//, '');
      if (db.refs.has(name)) throw Object.assign(new Error('stub: ref exists'), { status: 422 });
      db.refs.set(name, body.sha);
      return refObject(name);
    }
    if (method === 'PATCH' && m(/^\/repos\/\{repo\}\/git\/refs\/(.+)$/)) {
      const name = m(/refs\/(.+)$/)[1];
      if (!db.refs.has(name)) throw notFound(path);
      // The factory never force-pushes: a forced update is refused here, so a force would fail the case.
      if (body.force) throw Object.assign(new Error('stub: force update refused'), { status: 422 });
      // GitHub refuses a non-fast-forward update the same way, so the push must be a descendant of the ref it moves.
      try {
        git(repoDir, ['merge-base', '--is-ancestor', db.refs.get(name), body.sha]);
      } catch {
        throw Object.assign(new Error('stub: not a fast forward'), { status: 422 });
      }
      db.refs.set(name, body.sha);
      return refObject(name);
    }
    if (method === 'GET' && p === '/repos/{repo}/actions/runs') {
      const sha = url.searchParams.get('head_sha');
      return { workflow_runs: [...db.runs.values()].filter((r) => !sha || r.head_sha === sha) };
    }
    if (method === 'GET' && m(/^\/repos\/\{repo\}\/actions\/runs\/(\d+)\/jobs$/)) {
      return { jobs: db.jobs.get(Number(m(/\/(\d+)\//)[1])) ?? [] };
    }
    if (method === 'GET' && m(/^\/repos\/\{repo\}\/actions\/runs\/(\d+)$/)) {
      const run = db.runs.get(Number(m(/(\d+)$/)[1]));
      if (!run) throw notFound(path);
      return run;
    }
    throw Object.assign(new Error(`stub: no route for ${method} ${p}`), { status: 404 });
  };

  const raw = {
    repo: 'fixture/cimmeria',
    gql: async () => ({ repository: { issue: { lastEditedAt: db.edited } } }),
    req: async (method, path, body) => {
      if (method !== 'GET') db.writes.push({ method, path: path.split('?')[0] });
      return route(method, path, body);
    },
    paged: async (path) => {
      const out = await route('GET', path);
      return Array.isArray(out) ? out : [];
    },
  };

  return { raw: withLive(raw), db, tempDir, close: () => rmSync(tempDir, { recursive: true, force: true }) };
}
