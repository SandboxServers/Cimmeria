// The ready ping is serialized per PR by the workflow's `ready` job and made safe if that lock is
// ever bypassed: announceIfReady posts first, then the lowest comment id with the SHA's marker wins.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { announceIfReady, readyMarker } from '../lib/ready.mjs';
import { execute } from '../lib/github.mjs';

const SHA_A = 'a'.repeat(40);
const SHA_B = 'b'.repeat(40);

/** One shared PR store (comments, reviewer requests) and one fake gh per call. */
function world({ concurrent = false, delayFirstPost = false, failRereadAfterPost = false } = {}) {
  const s = { comments: [], nextId: 100, reviewerPosts: 0, arrived: 0, posts: 0, otherPosted: null };
  let open; s.gate = new Promise((r) => { open = r; });
  let resolveFirst; s.firstPosted = new Promise((r) => { resolveFirst = r; });
  s.resolveFirstPost = resolveFirst;
  const ghFor = (sha, { barrier = concurrent, delay = false } = {}) => {
    const gh = { repo: 'o/r', firstRead: barrier, calls: [] };
    gh.gql = async () => ({ repository: { pullRequest: { reviewThreads: { nodes: [], pageInfo: { hasNextPage: false } } } } });
    gh.paged = async (path) => {
      if (/\/files$/.test(path)) return [];
      if (/\/comments$/.test(path)) {
        if (gh.firstRead) { gh.firstRead = false; s.arrived++; if (s.arrived === 2) open(); await s.gate; }
        if (failRereadAfterPost && s.posts > 0) throw new Error('reread failed');
        return s.comments.map((c) => ({ ...c }));
      }
      return [];
    };
    gh.req = async (method, path, body) => {
      if (method === 'GET' && /\/pulls\/\d+$/.test(path)) {
        return { number: 9, state: 'open', draft: false, body: '', head: { ref: 'factory/issue-102', sha, repo: { full_name: 'o/r' } }, base: { repo: { full_name: 'o/r' } }, labels: [], user: { login: 'bot' } };
      }
      if (method === 'GET' && /\/commits\/.+\/status$/.test(path)) {
        return { statuses: [{ context: 'factory/code-review', state: 'success' }, { context: 'factory/perf', state: 'success' }] };
      }
      if (method === 'GET' && /\/actions\/runs\?/.test(path)) {
        return { workflow_runs: [{ name: 'ci', status: 'completed', conclusion: 'success', head_sha: sha, created_at: '2026-01-01T00:00:00Z', html_url: 'https://run' }] };
      }
      if (method === 'POST' && /\/issues\/9\/comments$/.test(path)) {
        if (delay) await s.firstPosted; // reversed interleaving: this call's post lands after the other's
        const c = { id: s.nextId++, body: body.body, user: { login: 'bot' } };
        s.comments.push(c); s.posts++;
        if (s.posts === 1) s.resolveFirstPost();
        return c;
      }
      if (method === 'DELETE' && /\/issues\/comments\/\d+$/.test(path)) {
        const id = Number(path.split('/').pop());
        s.comments = s.comments.filter((c) => c.id !== id);
        return null;
      }
      if (method === 'POST' && /\/requested_reviewers$/.test(path)) { s.reviewerPosts++; return {}; }
      return {};
    };
    return gh;
  };
  return { s, ghFor };
}

const run = (gh) => announceIfReady(gh, 9, { env: { FACTORY_REVIEWERS: 'alice', FACTORY_BOT_LOGIN: 'bot' }, execute, verifyEnabled: false });
const markers = (s, sha) => s.comments.filter((c) => c.body.includes(readyMarker(sha)));

test('two concurrent checks for one PR and SHA leave one ready comment and request reviewers once', async () => {
  const { s, ghFor } = world({ concurrent: true });
  const [x, y] = await Promise.all([run(ghFor(SHA_A)), run(ghFor(SHA_A))]);
  assert.equal(markers(s, SHA_A).length, 1, 'exactly one ready comment remains');
  assert.equal(s.reviewerPosts, 1, 'requestReviewers is applied once');
  const results = [x, y];
  assert.equal(results.filter((r) => r.ready).length, 1);
  const loser = results.find((r) => !r.ready);
  assert.match(loser.reason, /already announced/);
});

test('with the interleaving reversed, the other call wins and still one comment remains', async () => {
  const { s, ghFor } = world({ concurrent: true });
  const first = ghFor(SHA_A, { delay: true });
  const second = ghFor(SHA_A);
  const [x, y] = await Promise.all([run(first), run(second)]);
  assert.equal(markers(s, SHA_A).length, 1);
  assert.equal(s.reviewerPosts, 1);
  assert.equal(x.ready, false, 'the call whose post landed second loses');
  assert.match(x.reason, /already announced/);
  assert.equal(y.ready, true);
});

test('two checks for one PR at different SHAs each post once', async () => {
  const { s, ghFor } = world();
  const [x, y] = await Promise.all([run(ghFor(SHA_A)), run(ghFor(SHA_B))]);
  assert.equal(x.ready, true);
  assert.equal(y.ready, true);
  assert.equal(markers(s, SHA_A).length, 1);
  assert.equal(markers(s, SHA_B).length, 1);
  assert.equal(s.reviewerPosts, 2);
});

test('a failed re-read after the post returns ready false with an error reason and does not throw', async () => {
  const { s, ghFor } = world({ failRereadAfterPost: true });
  const r = await run(ghFor(SHA_A));
  assert.equal(r.ready, false);
  assert.match(r.reason, /^error: /);
  assert.equal(s.reviewerPosts, 0, 'no reviewer request is made without a confirmed win');
});

test('the ready job is keyed on the PR number, not the agent, and never cancels in progress', { skip: 'R3: reads .github/workflows/factory.yml' }, () => {
  const wf = readFileSync(new URL('../.github/workflows/factory.yml', import.meta.url), 'utf8');
  const start = wf.indexOf('\n  ready:\n');
  assert.ok(start > 0, 'a ready job exists');
  const rest = wf.slice(start + 1);
  const next = rest.slice(1).search(/\n {2}[a-z][a-z-]*:\n/);
  const job = next < 0 ? rest : rest.slice(0, next + 1);
  const group = job.match(/group: (.*)/)[1];
  assert.match(group, /factory-ready-pr-/);
  assert.match(group, /matrix\.wake\.subject\.number/);
  assert.doesNotMatch(group, /matrix\.wake\.agent/);
  assert.match(job, /cancel-in-progress: false/);
  assert.match(job, /node factory\/cli\.mjs ready --wake "\$WAKE"/);
});
