// Tests for factory/cimmeria/code/push.mjs (R4-11): pushChange and issueUnchanged against a stub GitHub. The stub
// computes real blob, tree and commit ids by running git in a second temp repository, so every sha the factory checks
// is a git sha. Every repository lives under a fresh temp root, every identity is invented, and nothing leaves the machine.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { inputHash } from '../../cimmeria/approval.mjs';
import { codeClient } from '../../cimmeria/code/client.mjs';
import { commitMessage, issueUnchanged, pushChange, runStep } from '../../cimmeria/code/push.mjs';
import { LANE } from '../../cimmeria/code/lane.mjs';
import { gitPlain } from '../../cimmeria/code/tree.mjs';
import { withLive } from './live-vars.mjs';

const IDENT = ['-c', 'user.name=Factory Test', '-c', 'user.email=factory-test@example.invalid'];
const BRANCH = 'factory/2404-900';
const REPO = 'example-owner/example-repo';
const LANE_ON = { ...LANE, enabled: true };
const ENV = { FACTORY_CODE: 'on', FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0', GITHUB_RUN_ATTEMPT: '1' };
const ZERO = '0'.repeat(40);

/** git: run a plain git command in dir with the test identity; returns trimmed stdout. */
function git(dir, args) {
  return execFileSync('git', [...IDENT, ...args], { cwd: dir, encoding: 'utf8' }).trim();
}

/** newRoot: a fresh temp folder that the test removes when it ends. */
function newRoot(t) {
  const root = mkdtempSync(join(tmpdir(), 'cim-push-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

function writeFile(dir, rel, body) {
  mkdirSync(dirname(join(dir, rel)), { recursive: true });
  writeFileSync(join(dir, rel), body);
}

/** stagedPatch: stage every change in dir and return the diff against HEAD. */
function stagedPatch(dir, rev = []) {
  git(dir, ['add', '-A']);
  return execFileSync('git', [...IDENT, 'diff', '--cached', '-M', '--no-color', ...rev], { cwd: dir, encoding: 'utf8' });
}

function writePatch(root, text, name = 'change.patch') {
  const file = join(root, name);
  writeFileSync(file, text);
  return file;
}

/** httpError: an error shaped like the GitHub client's, with a status. */
function httpError(status) {
  return Object.assign(new Error(`status ${status}`), { status });
}

/**
 * makeStub: a GitHub stub. `refs` is the branch table. `prior` (optional) is a commit that must exist in the stub
 * repository. Options: lieBlob and lieTree return a wrong sha; reject422 refuses every ref write with 422.
 * `writes` records every write request with its path and body.
 */
function makeStub(stubDir, { refs = {}, lieBlob = false, lieTree = false, reject422 = false } = {}) {
  const writes = [];
  const indexFile = join(stubDir, '..', 'stub-index');
  const stub = {
    repo: REPO,
    writes,
    refs,
    paged: async () => { throw new Error('stub: paged not used'); },
    gql: async () => { throw new Error('stub: gql not used'); },
    async req(method, path, body) {
      if (method === 'GET') {
        const m = /^\/repos\/\{repo\}\/git\/ref\/heads\/(.+)$/.exec(path);
        if (m && Object.hasOwn(refs, m[1])) return { ref: `refs/heads/${m[1]}`, object: { sha: refs[m[1]] } };
        throw httpError(404);
      }
      writes.push({ method, path, body: structuredClone(body) });
      if (method === 'POST' && path === '/repos/{repo}/git/blobs') {
        const file = join(stubDir, '..', 'blob.bin');
        writeFileSync(file, Buffer.from(body.content, 'base64'));
        const sha = gitPlain(stubDir, ['hash-object', '-w', '--no-filters', file]).trim();
        return { sha: lieBlob ? 'e'.repeat(40) : sha };
      }
      if (method === 'POST' && path === '/repos/{repo}/git/trees') {
        gitPlain(stubDir, ['read-tree', body.base_tree], { indexFile });
        for (const e of body.tree) {
          if (e.sha === null) gitPlain(stubDir, ['update-index', '--force-remove', '--', e.path], { indexFile });
          else gitPlain(stubDir, ['update-index', '--add', '--cacheinfo', e.mode, e.sha, e.path], { indexFile });
        }
        const sha = gitPlain(stubDir, ['write-tree'], { indexFile }).trim();
        return { sha: lieTree ? 'd'.repeat(40) : sha };
      }
      if (method === 'POST' && path === '/repos/{repo}/git/commits') {
        const args = ['-c', 'user.name=Stub Factory', '-c', 'user.email=stub@example.invalid', 'commit-tree', body.tree];
        for (const p of body.parents) args.push('-p', p);
        args.push('-m', body.message);
        return { sha: gitPlain(stubDir, args).trim() };
      }
      if (method === 'POST' && path === '/repos/{repo}/git/refs') {
        const name = body.ref.replace('refs/heads/', '');
        if (reject422 || Object.hasOwn(refs, name)) throw httpError(422);
        refs[name] = body.sha;
        return { ref: body.ref, object: { sha: body.sha } };
      }
      if (method === 'PATCH' && /^\/repos\/\{repo\}\/git\/refs\/heads\//.test(path)) {
        if (reject422) throw httpError(422);
        refs[path.replace('/repos/{repo}/git/refs/heads/', '')] = body.sha;
        return { object: { sha: body.sha } };
      }
      throw new Error(`stub: unexpected ${method} ${path}`);
    },
  };
  return withLive(stub);
}

/**
 * fixture: a repository with one README commit (the base), an optional prior commit on top, and a stub repository
 * cloned from it. Returns the paths and the base sha; `prior` is the sha of the prior commit when one was made.
 */
function fixture(t, { withPrior = false } = {}) {
  const root = newRoot(t);
  const dir = join(root, 'repo');
  mkdirSync(dir);
  git(dir, ['init', '-q']);
  writeFile(dir, 'README.md', 'readme\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '-m', 'base']);
  const base = git(dir, ['rev-parse', 'HEAD']);
  let prior = null;
  if (withPrior) {
    writeFile(dir, 'prior.txt', 'prior\n');
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-q', '-m', 'prior']);
    prior = git(dir, ['rev-parse', 'HEAD']);
  }
  const stubDir = join(root, 'stub');
  execFileSync('git', ['clone', '-q', dir, stubDir]);
  return { root, dir, stubDir, base, prior };
}

/** brief: the code brief fields the push reads, for an issue whose body and title hash to `hash`. */
function brief(base, over = {}) {
  return {
    version: 1, issue: 2404, generation: 900, title: 'Add a file', body: 'Add a file.', input_hash: 'x'.repeat(16),
    form: 'packet', kind: 'packet', base_sha: base, branch: BRANCH, run_id: 456, status_id: 77, prior: null, ...over,
  };
}

/** pushArgs: the pushChange arguments for a stub and a brief. */
function pushArgs(f, stub, over = {}) {
  const b = over.brief ?? brief(f.base);
  return {
    gh: codeClient(stub, 'push', { branch: b.branch }),
    repoDir: f.dir,
    brief: b,
    patchFile: over.patchFile,
    result: { title: 'Add a file' },
    round: 0,
    previousHead: undefined,
    lane: LANE_ON,
    env: ENV,
    ...over.args,
  };
}

/** commitFromPatch: write `a.txt`, stage it, return its patch and commit it locally (so its tree is known). */
function oneFilePatch(root, dir, name = 'a.txt', body = 'a1\n') {
  writeFile(dir, name, body);
  const patch = stagedPatch(dir);
  const patchFile = writePatch(root, patch);
  git(dir, ['commit', '-q', '-m', `local ${name}`]);
  return { patchFile, tree: git(dir, ['rev-parse', 'HEAD^{tree}']) };
}

test('a new branch gets a commit whose tree is the local tree and whose parent is the base', async (t) => {
  const f = fixture(t);
  const { patchFile, tree } = oneFilePatch(f.root, f.dir);
  const stub = makeStub(f.stubDir);
  const out = await pushChange(pushArgs(f, stub, { patchFile }));
  assert.equal(out.ok, true);
  const sha = stub.refs[BRANCH];
  assert.equal(sha, out.pushed.head_sha);
  assert.equal(git(f.stubDir, ['rev-parse', `${sha}^{tree}`]), tree);
  assert.equal(git(f.stubDir, ['rev-parse', `${sha}^`]), f.base);
  assert.equal(out.pushed.tree_sha, tree);
  assert.deepEqual(out.pushed.sensitive, []);
});

test('a later round moves the branch from the previous head, and a continuation starts from prior and base', async (t) => {
  const f = fixture(t);
  const first = oneFilePatch(f.root, f.dir, 'a.txt', 'a1\n');
  const stub = makeStub(f.stubDir, { refs: {} });
  const round0 = await pushChange(pushArgs(f, stub, { patchFile: first.patchFile }));
  assert.equal(round0.ok, true);
  const head0 = round0.pushed.head_sha;
  assert.equal(git(f.stubDir, ['rev-parse', `${head0}^`]), f.base);

  // Round 1's patch is cumulative: every change against the base, not against the last round.
  writeFile(f.dir, 'b.txt', 'b1\n');
  const second = writePatch(f.root, stagedPatch(f.dir, [f.base]), 'round1.patch');
  git(f.dir, ['commit', '-q', '-m', 'local b']);
  const round1 = await pushChange(pushArgs(f, stub, {
    patchFile: second,
    args: { round: 1, previousHead: head0 },
  }));
  assert.equal(round1.ok, true);
  assert.equal(stub.refs[BRANCH], round1.pushed.head_sha);
  assert.equal(git(f.stubDir, ['rev-parse', `${round1.pushed.head_sha}^`]), head0);
  assert.equal(git(f.stubDir, ['rev-parse', `${round1.pushed.head_sha}^{tree}`]), git(f.dir, ['rev-parse', 'HEAD^{tree}']));

  const cont = fixture(t, { withPrior: true });
  const contPatch = oneFilePatch(cont.root, cont.dir, 'c.txt', 'c1\n');
  const contStub = makeStub(cont.stubDir, { refs: { [BRANCH]: cont.prior } });
  const contBrief = brief(cont.base, { prior: { pr: null, head_sha: cont.prior, comments: [] } });
  const continued = await pushChange(pushArgs(cont, contStub, { brief: contBrief, patchFile: contPatch.patchFile }));
  assert.equal(continued.ok, true);
  const parents = git(cont.stubDir, ['rev-list', '--parents', '-n', '1', continued.pushed.head_sha]).split(' ');
  assert.deepEqual(parents.slice(1), [cont.prior, cont.base]);
  assert.equal(contStub.writes.at(-1).method, 'PATCH');
});

test('the writes go out one at a time, also the blobs of a patch with several files (D-R4-36)', async (t) => {
  const f = fixture(t);
  for (const name of ['a.txt', 'b.txt', 'c.txt']) writeFile(f.dir, name, `${name}\n`);
  const stub = makeStub(f.stubDir);
  const inner = stub.req;
  let open = 0;
  let most = 0;
  // Only writes count: the live check reads its three switches at once.
  stub.req = async (method, ...rest) => {
    if (method === 'GET') return inner(method, ...rest);
    open += 1;
    most = Math.max(most, open);
    await new Promise(setImmediate);
    try { return await inner(method, ...rest); } finally { open -= 1; }
  };
  const out = await pushChange(pushArgs(f, stub, { patchFile: writePatch(f.root, stagedPatch(f.dir)) }));
  assert.equal(out.ok, true);
  assert.equal(stub.writes.filter((w) => w.path.endsWith('/git/blobs')).length, 3);
  assert.equal(most, 1);
});

test('a patch that touches .github/x.yml is PROTECTED_PATH and the stub sees no write', async (t) => {
  const f = fixture(t);
  writeFile(f.dir, '.github/x.yml', 'on: push\n');
  writeFile(f.dir, 'good.txt', 'good\n');
  const patchFile = writePatch(f.root, stagedPatch(f.dir));
  const stub = makeStub(f.stubDir);
  const out = await pushChange(pushArgs(f, stub, { patchFile }));
  assert.deepEqual([out.ok, out.code], [false, 'PROTECTED_PATH']);
  assert.match(out.detail, /\.github\/x\.yml/);
  assert.equal(stub.writes.length, 0);
});

test('a moved branch, an existing branch where none is expected, and a 422 on the ref are BRANCH_MOVED', async (t) => {
  const f = fixture(t);
  const { patchFile } = oneFilePatch(f.root, f.dir);
  const moved = makeStub(f.stubDir, { refs: { [BRANCH]: f.base } });
  const existing = await pushChange(pushArgs(f, moved, { patchFile }));
  assert.deepEqual([existing.ok, existing.code], [false, 'BRANCH_MOVED']);
  assert.equal(moved.writes.length, 0);

  const rejected = makeStub(f.stubDir, { reject422: true });
  const out = await pushChange(pushArgs(f, rejected, { patchFile }));
  assert.deepEqual([out.ok, out.code], [false, 'BRANCH_MOVED']);
  assert.equal(rejected.writes.some((w) => w.path.endsWith('/git/refs')), true);
});

test('a later round refuses when the branch is not at the previous head, with no write', async (t) => {
  const f = fixture(t, { withPrior: true });
  const { patchFile } = oneFilePatch(f.root, f.dir);
  const stub = makeStub(f.stubDir, { refs: { [BRANCH]: f.prior } });
  const out = await pushChange(pushArgs(f, stub, { patchFile, args: { round: 1, previousHead: f.base } }));
  assert.deepEqual([out.ok, out.code], [false, 'BRANCH_MOVED']);
  assert.equal(stub.writes.length, 0);
});

test('a continuation refuses when the branch is at another sha or missing, with no write', async (t) => {
  const f = fixture(t, { withPrior: true });
  const patch = oneFilePatch(f.root, f.dir, 'c.txt', 'c1\n');
  const contBrief = brief(f.base, { prior: { pr: null, head_sha: f.prior, comments: [] } });
  for (const refs of [{ [BRANCH]: f.base }, {}]) {
    const stub = makeStub(f.stubDir, { refs });
    const out = await pushChange(pushArgs(f, stub, { brief: contBrief, patchFile: patch.patchFile }));
    assert.deepEqual([out.ok, out.code], [false, 'BRANCH_MOVED']);
    assert.equal(stub.writes.length, 0);
  }
});

test('a continuation whose PATCH of the branch is refused with 422 is BRANCH_MOVED', async (t) => {
  const f = fixture(t, { withPrior: true });
  const patch = oneFilePatch(f.root, f.dir, 'c.txt', 'c1\n');
  const contBrief = brief(f.base, { prior: { pr: null, head_sha: f.prior, comments: [] } });
  const stub = makeStub(f.stubDir, { refs: { [BRANCH]: f.prior }, reject422: true });
  const out = await pushChange(pushArgs(f, stub, { brief: contBrief, patchFile: patch.patchFile }));
  assert.deepEqual([out.ok, out.code], [false, 'BRANCH_MOVED']);
  assert.equal(stub.writes.at(-1).method, 'PATCH');
});

test('a new-branch patch that deletes a file and adds one goes through, and the delete has a null sha', async (t) => {
  const f = fixture(t);
  rmSync(join(f.dir, 'README.md'));
  writeFile(f.dir, 'a.txt', 'a1\n');
  const patchFile = writePatch(f.root, stagedPatch(f.dir));
  git(f.dir, ['commit', '-q', '-m', 'delete and add']);
  const tree = git(f.dir, ['rev-parse', 'HEAD^{tree}']);
  const stub = makeStub(f.stubDir);
  const out = await pushChange(pushArgs(f, stub, { patchFile }));
  assert.equal(out.ok, true);
  assert.equal(git(f.stubDir, ['rev-parse', `${stub.refs[BRANCH]}^{tree}`]), tree);
  const treeWrite = stub.writes.find((w) => w.path === '/repos/{repo}/git/trees');
  const del = treeWrite.body.tree.find((e) => e.path === 'README.md');
  assert.equal(del.sha, null);
});

test('pushChange refuses while the pause snapshot is not 0, before any write', async (t) => {
  const f = fixture(t);
  const { patchFile } = oneFilePatch(f.root, f.dir);
  const stub = makeStub(f.stubDir);
  const env = { ...ENV, FACTORY_PAUSED_SNAPSHOT: '1' };
  const out = await pushChange(pushArgs(f, stub, { patchFile, args: { env } }));
  assert.deepEqual([out.ok, out.code], [false, 'PAUSED']);
  assert.equal(stub.writes.length, 0);
});

test('a continuation whose prior has no head_sha throws before any request', async (t) => {
  const f = fixture(t, { withPrior: true });
  const patch = oneFilePatch(f.root, f.dir, 'c.txt', 'c1\n');
  const contBrief = brief(f.base, { prior: { pr: null, comments: [] } });
  const stub = makeStub(f.stubDir);
  await assert.rejects(
    pushChange(pushArgs(f, stub, { brief: contBrief, patchFile: patch.patchFile })),
    /brief\.prior\.head_sha is not a commit sha/,
  );
  assert.equal(stub.writes.length, 0);
});

test('a stub that returns another blob sha or tree sha is TREE_MISMATCH with no ref write', async (t) => {
  const f = fixture(t);
  const { patchFile } = oneFilePatch(f.root, f.dir);
  for (const opts of [{ lieBlob: true }, { lieTree: true }]) {
    const stub = makeStub(f.stubDir, opts);
    const out = await pushChange(pushArgs(f, stub, { patchFile }));
    assert.deepEqual([out.ok, out.code], [false, 'TREE_MISMATCH']);
    assert.equal(stub.writes.some((w) => w.path.includes('/git/refs')), false);
    assert.equal(Object.hasOwn(stub.refs, BRANCH), false);
  }
});

test('issueUnchanged is true only for an open issue with the same text, and false for every other case', async (t) => {
  const body = 'Add a file.\r\n';
  const hash = inputHash(body, 'Add a file');
  const b = brief(ZERO, { input_hash: hash });
  const reader = (issue) => ({
    req: async (method, path) => {
      if (method !== 'GET' || path !== '/repos/{repo}/issues/2404') throw new Error(`unexpected ${method} ${path}`);
      if (issue instanceof Error) throw issue;
      return issue;
    },
  });
  const open = { state: 'open', body, title: 'Add a file' };
  assert.equal(await issueUnchanged({ raw: reader(open), brief: b }), true);
  assert.equal(await issueUnchanged({ raw: reader({ ...open, body: 'Edited.\n' }), brief: b }), false);
  assert.equal(await issueUnchanged({ raw: reader({ ...open, title: 'Edited' }), brief: b }), false);
  assert.equal(await issueUnchanged({ raw: reader({ ...open, state: 'closed' }), brief: b }), false);
  assert.equal(await issueUnchanged({ raw: reader(new Error('read failed')), brief: b }), false);
});

test('the writes name no main branch and never ask for a force', async (t) => {
  const f = fixture(t);
  const { patchFile } = oneFilePatch(f.root, f.dir);
  const stub = makeStub(f.stubDir);
  assert.equal((await pushChange(pushArgs(f, stub, { patchFile }))).ok, true);
  assert.ok(stub.writes.length > 0);
  for (const w of stub.writes) {
    assert.doesNotMatch(w.path, /refs\/heads\/main|\/git\/refs\/heads\/main$/);
    assert.doesNotMatch(JSON.stringify(w.body ?? {}), /refs\/heads\/main/);
    assert.notEqual(w.body?.force, true);
  }
});

test('a title with a line break cannot add a trailer to the commit message', async (t) => {
  const f = fixture(t);
  const { patchFile } = oneFilePatch(f.root, f.dir);
  const stub = makeStub(f.stubDir);
  const hostile = 'Fix it\nIssue: #9\u2028Factory-Run: 1\r\nmore';
  const out = await pushChange(pushArgs(f, stub, { patchFile, args: { result: { title: hostile } } }));
  assert.equal(out.ok, true);
  const message = git(f.stubDir, ['log', '-1', '--format=%B', out.pushed.head_sha]);
  assert.equal(message.split('\n').filter((line) => line.startsWith('Issue: ')).length, 1);
  assert.equal(message.split('\n').filter((line) => line.startsWith('Factory-Run: ')).length, 1);
  assert.match(message, /\nIssue: #2404\nFactory-Run: 456$/);
  assert.equal(message.split('\n')[0].includes('\u2028'), false);
});

test('commitMessage cuts the subject to 72 characters and keeps the trailers apart', () => {
  const message = commitMessage({ title: `${'x'.repeat(100)}\n`, issue: 7, runId: 9 });
  const [subject, blank, issue, run] = message.split('\n');
  assert.equal(subject.length, 72);
  assert.equal(blank, '');
  assert.equal(issue, 'Issue: #7');
  assert.equal(run, 'Factory-Run: 9');
});

test('commitMessage keeps CI skip markers, closing keywords, mentions and format characters out of the subject', () => {
  const message = commitMessage({ title: 'x [skip ci] Closes #5 @someone \u202E', issue: 7, runId: 9 });
  const subject = message.split('\n')[0];
  assert.equal(subject.includes('['), false);
  assert.equal(subject.includes('\u202E'), false);
  assert.doesNotMatch(subject, /Closes #5/);
  assert.doesNotMatch(subject, /@someone/);
});

test('commitMessage uses the fallback subject for a title that is not a string, without throwing', () => {
  const message = commitMessage({ title: { toString: 1 }, issue: 7, runId: 9 });
  assert.equal(message.split('\n')[0], 'Factory change for issue #7');
});

/** issueReader: a read-only client that answers the issue read with `issue`. */
const issueReader = (issue) => ({ req: async () => issue });

/**
 * artifacts: the folder runStep reads, under the fixture root: the brief, and the result and patch of one round.
 */
function artifacts(f, { round = 0, patch = '', b = brief(f.base) }) {
  const root = join(f.root, 'art');
  writeFile(root, 'code-brief/brief.json', `${JSON.stringify(b)}\n`);
  writeFile(root, `code-r${round}/result.json`, `${JSON.stringify({ title: 'Add a file' })}\n`);
  writeFile(root, `code-r${round}/changes.patch`, patch);
  return root;
}

test('runStep check stops with ISSUE_CHANGED when the issue text has changed', async (t) => {
  const f = fixture(t);
  const body = 'Add a file.\n';
  const root = artifacts(f, { b: brief(f.base, { input_hash: inputHash(body, 'Add a file') }) });
  const edited = { state: 'open', body: 'Edited.\n', title: 'Add a file' };
  const out = await runStep({ mode: 'check', raw: issueReader(edited), env: ENV, root, round: 0, repoDir: f.dir, lane: LANE_ON });
  assert.deepEqual(out, { state: 'stop', code: 'ISSUE_CHANGED' });
  assert.equal(existsSync(join(root, 'push-r0', 'stop.json')), true);
});

test('runStep push writes pushed.json for round 0, and round 1 moves the branch from that head', async (t) => {
  const f = fixture(t);
  const first = oneFilePatch(f.root, f.dir, 'a.txt', 'a1\n');
  const stub = makeStub(f.stubDir);
  const root = artifacts(f, { patch: readFileSync(first.patchFile, 'utf8') });
  const out0 = await runStep({ mode: 'push', raw: stub, env: ENV, root, round: 0, repoDir: f.dir, lane: LANE_ON });
  assert.equal(out0.state, 'done');
  assert.equal(out0.code, '');
  assert.equal(out0.head_sha, stub.refs[BRANCH]);
  const pushed0 = JSON.parse(readFileSync(join(root, 'push-r0', 'pushed.json'), 'utf8'));
  assert.equal(pushed0.head_sha, out0.head_sha);

  writeFile(f.dir, 'b.txt', 'b1\n');
  const second = stagedPatch(f.dir, [f.base]);
  git(f.dir, ['commit', '-q', '-m', 'local b']);
  writeFile(root, 'code-r1/result.json', `${JSON.stringify({ title: 'Add a file' })}\n`);
  writeFile(root, 'code-r1/changes.patch', second);
  const out1 = await runStep({ mode: 'push', raw: stub, env: ENV, root, round: 1, repoDir: f.dir, lane: LANE_ON });
  assert.equal(out1.state, 'done');
  assert.equal(stub.refs[BRANCH], out1.head_sha);
  assert.equal(git(f.stubDir, ['rev-parse', `${out1.head_sha}^`]), out0.head_sha);
});

test('runStep push writes stop.json and no pushed.json for a protected patch', async (t) => {
  const f = fixture(t);
  writeFile(f.dir, '.github/x.yml', 'on: push\n');
  const patch = stagedPatch(f.dir);
  const stub = makeStub(f.stubDir);
  const root = artifacts(f, { patch });
  const out = await runStep({ mode: 'push', raw: stub, env: ENV, root, round: 0, repoDir: f.dir, lane: LANE_ON });
  assert.deepEqual(out, { state: 'stop', code: 'PROTECTED_PATH' });
  assert.equal(existsSync(join(root, 'push-r0', 'stop.json')), true);
  assert.equal(existsSync(join(root, 'push-r0', 'pushed.json')), false);
  assert.equal(stub.writes.length, 0);
});

test('runStep returns PAUSED before any artifact is read', async (t) => {
  const f = fixture(t);
  const root = join(f.root, 'empty-artifacts');
  mkdirSync(root);
  const env = { ...ENV, FACTORY_PAUSED_SNAPSHOT: '1' };
  const out = await runStep({ mode: 'push', raw: makeStub(f.stubDir), env, root, round: 0, repoDir: f.dir, lane: LANE_ON });
  assert.deepEqual(out, { state: 'stop', code: 'PAUSED' });
  assert.equal(existsSync(join(root, 'push-r0', 'stop.json')), true);
});

/** livePushStop: one push step whose live switches are `vars` (the run's own ENV still says on and not paused). */
async function livePushStop(t, vars) {
  const f = fixture(t);
  const first = oneFilePatch(f.root, f.dir, 'a.txt', 'a1\n');
  const stub = makeStub(f.stubDir);
  Object.assign(stub.vars, vars);
  const root = artifacts(f, { patch: readFileSync(first.patchFile, 'utf8') });
  const out = await runStep({ mode: 'push', raw: stub, env: ENV, root, round: 0, repoDir: f.dir, lane: LANE_ON });
  return { out, stub, root };
}

test('a live pause stops the push with PAUSED: no write, no ref, and stop.json names it', async (t) => {
  const { out, stub, root } = await livePushStop(t, { FACTORY_PAUSED: '1' });
  assert.deepEqual(out, { state: 'stop', code: 'PAUSED' });
  assert.equal(stub.writes.length, 0);
  assert.equal(Object.hasOwn(stub.refs, BRANCH), false);
  assert.equal(JSON.parse(readFileSync(join(root, 'push-r0', 'stop.json'), 'utf8')).code, 'PAUSED');
});

test('a live FACTORY_CODE off stops the push with LANE_OFF: no write, no ref, and stop.json names it', async (t) => {
  const { out, stub, root } = await livePushStop(t, { FACTORY_CODE: 'off' });
  assert.deepEqual(out, { state: 'stop', code: 'LANE_OFF' });
  assert.equal(stub.writes.length, 0);
  assert.equal(Object.hasOwn(stub.refs, BRANCH), false);
  assert.equal(JSON.parse(readFileSync(join(root, 'push-r0', 'stop.json'), 'utf8')).code, 'LANE_OFF');
});

test('commitMessage breaks a closing keyword before the GH-n form', () => {
  const message = commitMessage({ title: 'fix GH-12', issue: 7, runId: 9 });
  assert.equal(message.split('\n')[0].includes('fix GH-12'), false);
});
