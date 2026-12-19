// Checkpoint resolution (#91, part 2b): the trusted side's checks, against real temporary git repositories.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { CHECKPOINT_MARKER, pinFromContract, refusePath, sealManifest } from '../lib/checkpoint.mjs';
import {
  commitProblems, gitDeps, parsePointers, parseRawEntries, patchProblems, planRetention, readBundleHeader, resolveCheckpoint, supersededBody, validateCheckpoint,
} from '../lib/checkpoint-resolve.mjs';

const BOT = 'factory-bot[bot]';
const CONTRACT = { brief: { id: 10, sha256: 'a'.repeat(64) }, plan: null, amendments: [] };
const ISSUE = { type: 'issue', number: 91 };

function git(repo, args) {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: repo, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/** A repo with main at `base`, and factory/issue-91 one commit ahead at `tip`; a sealed checkpoint of that branch. */
function fixture({ patch = null, tipB = 'b\n', contract = CONTRACT, truncated = false, agent = 'cpp-implementer', runId = '101', setup = null } = {}) {
  const repo = mkdtempSync(join(tmpdir(), 'ckpt-repo-'));
  git(repo, ['init', '-q', '-b', 'main']);
  writeFileSync(join(repo, 'a.txt'), 'a\n');
  git(repo, ['add', '.']); git(repo, ['commit', '-q', '-m', 'base']);
  const base = git(repo, ['rev-parse', 'HEAD']);
  git(repo, ['checkout', '-q', '-b', 'factory/issue-91']);
  // `setup(repo)` makes the branch's commits instead of the default single commit, for the bundle-commit tests.
  if (setup) setup(repo);
  else { writeFileSync(join(repo, 'b.txt'), tipB); git(repo, ['add', '.']); git(repo, ['commit', '-q', '-m', 'tip']); }
  const tip = git(repo, ['rev-parse', 'HEAD']);
  git(repo, ['checkout', '-q', 'main']);
  const dir = mkdtempSync(join(tmpdir(), 'ckpt-dir-'));
  git(repo, ['bundle', 'create', join(dir, 'branch.bundle'), 'factory/issue-91', `^${base}`]);
  const bundleBuf = readFileSync(join(dir, 'branch.bundle'));
  let patchSha = null;
  if (patch !== null) { writeFileSync(join(dir, 'uncommitted.patch'), patch); patchSha = sha256(Buffer.from(patch)); }
  const sealed = sealManifest({
    run_id: runId, agent, hop: 1, round: 0, branch: 'factory/issue-91', base_sha: base, tip_sha: tip,
    bundle_sha256: sha256(bundleBuf), patch_sha256: patchSha, truncated, contract,
  });
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify(sealed));
  const pointer = { runId, artifact: 'factory-cpp-implementer-checkpoint', integrity: sealed.integrity, expired: false };
  return { repo, dir, base, tip, pointer, deps: gitDeps(repo, { defaultRef: 'main' }) };
}

/** The live contract as the trusted side builds it: the pin from pins.json plus the live permission check. */
function live(contract = CONTRACT, extra = {}) {
  const p = pinFromContract(contract);
  return { specApproved: true, subjectOpen: true, contract: { briefSha: p.brief, planSha: p.plan, amend: p.amend, addedByTriagePlus: {} }, ...extra };
}

const check = (f, current = live(), extra = {}) => validateCheckpoint({
  pointer: f.pointer, dir: f.dir, subject: ISSUE, defaultTip: f.base, current, deps: f.deps, ...extra,
});

test('pointers count only when the bot posted them, and not when superseded, expired or forged', () => {
  const marker = (run, expires = '2099-01-01') => `<!-- cimmeria-factory:checkpoint run=${run} artifact=factory-x-checkpoint integrity=${'c'.repeat(64)} -->\nCheckpoint saved for run ${run}. expires ${expires}.`;
  const comments = [
    { id: 1, author: BOT, authorType: 'Bot', created_at: '2026-01-01T00:00:00Z', body: marker('1') },
    { id: 2, author: 'someone', authorType: 'User', created_at: '2026-01-02T00:00:00Z', body: marker('2') },
    { id: 3, author: BOT, authorType: 'Bot', created_at: '2026-01-03T00:00:00Z', body: marker('3', '2020-01-01') },
    { id: 4, author: BOT, authorType: 'Bot', created_at: '2026-01-04T00:00:00Z', body: marker('4') },
    { id: 5, author: BOT, authorType: 'Bot', created_at: '2026-01-05T00:00:00Z', body: supersededBody('4') },
  ];
  const found = parsePointers(comments, { bot: BOT, now: new Date('2026-06-01T00:00:00Z') });
  assert.deepEqual(found.map((p) => p.runId), ['1']);
  assert.equal(found[0].integrity, 'c'.repeat(64));
});

test('newest pointers come first, and retention keeps five and supersedes the rest', () => {
  const comments = [1, 2, 3, 4, 5, 6, 7].map((i) => ({
    id: i, author: BOT, authorType: 'Bot', created_at: `2026-01-0${i}T00:00:00Z`,
    body: `<!-- cimmeria-factory:checkpoint run=${i} artifact=a integrity=${'d'.repeat(64)} -->\nexpires 2099-01-01`,
  }));
  const found = parsePointers(comments, { bot: BOT, now: new Date('2026-06-01T00:00:00Z') });
  assert.deepEqual(found.map((p) => p.runId), ['7', '6', '5', '4', '3', '2', '1']);
  const { keep, supersede } = planRetention(found);
  assert.equal(keep.length, 5);
  assert.deepEqual(supersede.map((p) => p.runId), ['2', '1']);
});

test('a superseded body is no longer a checkpoint marker', () => {
  assert.equal(CHECKPOINT_MARKER.test(supersededBody('9')), false);
});

test('patch paths, modes and symlinks are refused', () => {
  const plain = 'diff --git a/Source/X.cpp b/Source/X.cpp\n--- a/Source/X.cpp\n+++ b/Source/X.cpp\n';
  assert.deepEqual(patchProblems(plain, 'cpp-implementer'), []);
  assert.ok(patchProblems('diff --git a/.github/workflows/x.yml b/.github/workflows/x.yml\n', 'cpp-implementer').length > 0);
  assert.ok(patchProblems('diff --git a/Content/Maps/M.umap b/Content/Maps/M.umap\n', 'cpp-implementer').length > 0);
  assert.ok(patchProblems('diff --git a/Content/Data/Story/Missions.csv b/Content/Data/Story/Missions.csv\n', 'cpp-implementer').length > 0);
  assert.equal(refusePath('Content/Data/Story/Missions.csv', 'story-writer'), null);
  assert.ok(patchProblems('diff --git a/L b/L\nnew file mode 120000\n', 'cpp-implementer').length > 0);
  assert.ok(patchProblems('diff --git a/T.sh b/T.sh\nold mode 100644\nnew mode 100755\n', 'cpp-implementer').length > 0);
  assert.ok(patchProblems('diff --git a/../x b/../x\n', 'cpp-implementer').length > 0);
});

test('a real bundle header lists its prerequisite and the branch at its tip', () => {
  const f = fixture();
  const h = readBundleHeader(join(f.dir, 'branch.bundle'));
  assert.deepEqual(h.prerequisites, [f.base]);
  assert.ok(h.refs.some((r) => r.ref === 'refs/heads/factory/issue-91' && r.sha === f.tip));
});

test('an intact checkpoint on an unchanged contract validates and resumes', () => {
  const f = fixture();
  const r = check(f);
  assert.equal(r.ok, true, r.reason);
  assert.equal(r.action, 'resume');
  assert.deepEqual(r.drift, []);
});

test('a truncated checkpoint is surfaced to a human and never resumed', () => {
  const r = check(fixture({ truncated: true }));
  assert.equal(r.ok, false);
  assert.equal(r.step, 'truncated');
  assert.match(r.reason, /surfaced to a human/);
});

test('a tampered manifest or bundle fails integrity', () => {
  const f = fixture();
  const m = JSON.parse(readFileSync(join(f.dir, 'manifest.json'), 'utf8'));
  writeFileSync(join(f.dir, 'manifest.json'), JSON.stringify({ ...m, tip_sha: f.base }));
  assert.equal(check(f).step, 'integrity');
  const g = fixture();
  writeFileSync(join(g.dir, 'branch.bundle'), 'not a bundle');
  assert.equal(check(g).step, 'integrity');
});

test('a bundle whose prerequisite is not the base is refused', () => {
  const f = fixture();
  const deps = { ...f.deps, bundleHeader: () => ({ prerequisites: ['0'.repeat(40)], refs: [{ sha: f.tip, ref: 'refs/heads/factory/issue-91' }] }) };
  const r = check(f, live(), { deps });
  assert.equal(r.step, 'bundle');
});

test('a base that is not an ancestor of the default branch is refused, and a drifted base is recorded', () => {
  const f = fixture();
  assert.equal(check(f, live(), { deps: { ...f.deps, isAncestor: () => false } }).step, 'base');
  const r = check(f, live(), { defaultTip: 'e'.repeat(40) });
  assert.equal(r.ok, true);
  assert.deepEqual(r.drift, [{ base: f.base, default: 'e'.repeat(40) }]);
});

test('a PR checkpoint is based on the PR head it was started from', () => {
  const f = fixture();
  const pr = { ...ISSUE, type: 'pr', number: 140 };
  assert.equal(validateCheckpoint({ pointer: f.pointer, dir: f.dir, subject: pr, current: live(CONTRACT, { prHead: 'f'.repeat(40) }), deps: f.deps }).step, 'base');
  assert.equal(validateCheckpoint({ pointer: f.pointer, dir: f.dir, subject: pr, current: live(CONTRACT, { prHead: f.base }), deps: f.deps }).ok, true);
});

test('a PR whose head moved starts fresh: no checkpoint is chosen and the skip records the reason', () => {
  const f = fixture();
  const pr = { ...ISSUE, type: 'pr', number: 140 };
  const r = resolveCheckpoint({
    pointers: [f.pointer], load: () => f.dir, subject: pr, defaultTip: f.base,
    current: live(CONTRACT, { prHead: 'f'.repeat(40) }), deps: f.deps, now: new Date('2026-12-16T00:00:00Z'),
  });
  assert.equal(r.chosen, null);
  assert.equal(r.skipped.length, 1);
  assert.equal(r.skipped[0].run, f.pointer.runId);
  assert.equal(r.skipped[0].step, 'base');
  assert.match(r.skipped[0].reason, /starting fresh/);
});

test('an edited brief refuses; an unpermitted changed amendment refuses; a permitted one restores as a starting point', () => {
  const f = fixture({ contract: { ...CONTRACT, amendments: [{ id: 20, sha256: 'b'.repeat(64) }] } });
  const edited = live({ ...CONTRACT, brief: { id: 10, sha256: 'e'.repeat(64) }, amendments: [{ id: 20, sha256: 'b'.repeat(64) }] });
  assert.equal(check(f, edited).step, 'contract');
  const added = live({ ...CONTRACT, amendments: [{ id: 20, sha256: 'b'.repeat(64) }, { id: 21, sha256: 'c'.repeat(64) }] });
  assert.equal(check(f, added).step, 'contract');
  const permitted = live({ ...CONTRACT, amendments: [{ id: 20, sha256: 'b'.repeat(64) }, { id: 21, sha256: 'c'.repeat(64) }] });
  permitted.contract.addedByTriagePlus = { 21: true };
  const r = check(f, permitted);
  assert.equal(r.ok, true, r.reason);
  assert.equal(r.action, 'restore-start');
  assert.deepEqual(r.changed, ['21']);
});

test('a closed subject refuses, and so does spec:approved removed', () => {
  const f = fixture();
  assert.equal(check(f, live(CONTRACT, { subjectOpen: false })).step, 'subject');
  assert.equal(check(f, live(CONTRACT, { specApproved: false })).step, 'contract');
});

test('a patch that does not apply to the tip, or carries a secret, is refused', () => {
  const misfit = fixture({ patch: 'diff --git a/b.txt b/b.txt\n--- a/b.txt\n+++ b/b.txt\n@@ -1 +1 @@\n-nope\n+x\n' });
  assert.equal(check(misfit).step, 'patch');
  const token = `ghp_${'a'.repeat(36)}`;
  const secret = fixture({ patch: `diff --git a/c.txt b/c.txt\nnew file mode 100644\n--- /dev/null\n+++ b/c.txt\n@@ -0,0 +1 @@\n+${token}\n` });
  const r = check(secret);
  assert.equal(r.step, 'patch');
  assert.match(r.reason, /github token/);
});

test('a secret in the bundle diff is refused', () => {
  const f = fixture({ tipB: `ghp_${'b'.repeat(36)}\n` });
  assert.equal(check(f).step, 'secrets');
});

test('an intact patch that applies to the tip is accepted', () => {
  const patch = 'diff --git a/c.txt b/c.txt\nnew file mode 100644\n--- /dev/null\n+++ b/c.txt\n@@ -0,0 +1 @@\n+hello\n';
  const r = check(fixture({ patch }));
  assert.equal(r.ok, true, r.reason);
});

test('resolution skips a truncated checkpoint and resumes the next valid one, recording why', () => {
  const bad = fixture({ truncated: true, runId: '102' });
  const good = fixture();
  const pointers = [
    { ...bad.pointer, runId: '102', dir: bad.dir },
    { ...good.pointer, runId: '101' },
  ];
  const dirs = { 102: bad.dir, 101: good.dir };
  const r = resolveCheckpoint({
    pointers, load: (p) => dirs[p.runId], subject: ISSUE, defaultTip: good.base, current: live(), deps: good.deps,
  });
  assert.equal(r.chosen?.pointer.runId, '101');
  assert.deepEqual(r.skipped.map((s) => [s.run, s.step]), [['102', 'truncated']]);
});

test('a missing artifact and an expired pointer are skipped with a named reason', () => {
  const f = fixture();
  const pointers = [{ ...f.pointer, runId: '200' }, { ...f.pointer, runId: '201', expired: true }];
  const r = resolveCheckpoint({ pointers, load: () => null, subject: ISSUE, defaultTip: f.base, current: live(), deps: f.deps });
  assert.equal(r.chosen, null);
  assert.deepEqual(r.skipped.map((s) => s.step), ['artifact', 'expiry']);
});

test('a pointer from a third-party bot or an app is ignored, even with a valid marker and expiry', () => {
  const body = `<!-- cimmeria-factory:checkpoint run=7 artifact=factory-x-checkpoint integrity=${'e'.repeat(64)} -->\nexpires 2099-01-01`;
  const comments = [
    { id: 1, author: 'other-app[bot]', authorType: 'Bot', created_at: '2026-01-01T00:00:00Z', body },
    { id: 2, author: 'factory-bot-impostor', authorType: 'Bot', created_at: '2026-01-02T00:00:00Z', body },
    { id: 3, author: 'someone', authorType: 'Bot', created_at: '2026-01-03T00:00:00Z', body },
    { id: 4, author: BOT, authorType: 'Bot', created_at: '2026-01-04T00:00:00Z', body: body.replace('run=7', 'run=8') },
  ];
  assert.deepEqual(parsePointers(comments, { bot: BOT, now: new Date('2026-06-01T00:00:00Z') }).map((p) => p.runId), ['8']);
});

test('a superseded marker from another bot cannot supersede the factory pointer', () => {
  const body = `<!-- cimmeria-factory:checkpoint run=9 artifact=a integrity=${'f'.repeat(64)} -->\nexpires 2099-01-01`;
  const comments = [
    { id: 1, author: BOT, authorType: 'Bot', created_at: '2026-01-01T00:00:00Z', body },
    { id: 2, author: 'other-app[bot]', authorType: 'Bot', created_at: '2026-01-02T00:00:00Z', body: supersededBody('9') },
  ];
  assert.deepEqual(parsePointers(comments, { bot: BOT, now: new Date('2026-06-01T00:00:00Z') }).map((p) => p.runId), ['9']);
});

// Bundle-commit refusals (#91 part 2b-i): every commit in base..tip is checked, not only the net diff.
const TOKEN = `ghp_${'a'.repeat(36)}`;
const commitTip = (repo) => {
  writeFileSync(join(repo, 'b.txt'), 'b\n'); git(repo, ['add', '.']); git(repo, ['commit', '-q', '-m', 'tip']);
};

test('a bundle commit that adds a workflow file and a later commit removes it is refused', () => {
  const f = fixture({ setup: (repo) => {
    mkdirSync(join(repo, '.github/workflows'), { recursive: true });
    writeFileSync(join(repo, '.github/workflows/x.yml'), 'on: push\n');
    git(repo, ['add', '.']); git(repo, ['commit', '-q', '-m', 'add workflow']);
    git(repo, ['rm', '-q', '.github/workflows/x.yml']); git(repo, ['commit', '-q', '-m', 'remove workflow']);
    commitTip(repo);
  } });
  const r = check(f);
  assert.equal(r.step, 'paths');
  assert.match(r.reason, /workflow files/);
});

test('a bundle commit that adds a binary asset is refused', () => {
  const f = fixture({ setup: (repo) => {
    mkdirSync(join(repo, 'Content/Maps'), { recursive: true });
    writeFileSync(join(repo, 'Content/Maps/Test.uasset'), Buffer.from([0, 1, 2, 3]));
    git(repo, ['add', '.']); git(repo, ['commit', '-q', '-m', 'asset']);
    commitTip(repo);
  } });
  const r = check(f);
  assert.equal(r.step, 'paths');
  assert.match(r.reason, /binary assets/);
});

test('a bundle commit that renames a file to a story CSV is refused for a non-story agent', () => {
  const f = fixture({ setup: (repo) => {
    mkdirSync(join(repo, 'Content/Data/Story'), { recursive: true });
    git(repo, ['mv', 'a.txt', 'Content/Data/Story/x.csv']); git(repo, ['commit', '-q', '-m', 'rename']);
    commitTip(repo);
  } });
  const r = check(f);
  assert.equal(r.step, 'paths');
  assert.match(r.reason, /story data/);
});

test('a bundle commit with a symlink is refused', { skip: process.platform === 'win32' && 'HOST: win32 symlinkSync needs Developer Mode or admin (EPERM); runs on Linux CI' }, () => {
  const f = fixture({ setup: (repo) => {
    symlinkSync('a.txt', join(repo, 'link.txt'));
    git(repo, ['add', '.']); git(repo, ['commit', '-q', '-m', 'link']);
    commitTip(repo);
  } });
  const r = check(f);
  assert.equal(r.step, 'paths');
  assert.match(r.reason, /symlinks/);
});

test('a bundle commit with a new executable file is refused', { skip: process.platform === 'win32' && 'HOST: win32 has no exec bit, so git records no mode; runs on Linux CI' }, () => {
  const f = fixture({ setup: (repo) => {
    writeFileSync(join(repo, 'run.sh'), 'echo hi\n'); chmodSync(join(repo, 'run.sh'), 0o755);
    git(repo, ['add', '.']); git(repo, ['commit', '-q', '-m', 'script']);
    commitTip(repo);
  } });
  const r = check(f);
  assert.equal(r.step, 'paths');
  assert.match(r.reason, /new file with mode 100755/);
});

test('a bundle commit that changes a file mode is refused', { skip: process.platform === 'win32' && 'HOST: win32 has no exec bit, so git records no mode; runs on Linux CI' }, () => {
  const f = fixture({ setup: (repo) => {
    writeFileSync(join(repo, 'run.sh'), 'echo hi\n');
    git(repo, ['add', '.']); git(repo, ['commit', '-q', '-m', 'script']);
    chmodSync(join(repo, 'run.sh'), 0o755);
    git(repo, ['add', '.']); git(repo, ['commit', '-q', '-m', 'chmod']);
    commitTip(repo);
  } });
  const r = check(f);
  assert.equal(r.step, 'paths');
  assert.match(r.reason, /mode changes/);
});

test('a secret added in one bundle commit and removed in a later one is still refused', () => {
  const f = fixture({ setup: (repo) => {
    writeFileSync(join(repo, 'secret.txt'), `${TOKEN}\n`);
    git(repo, ['add', '.']); git(repo, ['commit', '-q', '-m', 'oops']);
    git(repo, ['rm', '-q', 'secret.txt']); git(repo, ['commit', '-q', '-m', 'remove']);
    commitTip(repo);
  } });
  const r = check(f);
  assert.equal(r.step, 'secrets');
  assert.match(r.reason, /github token/);
});

test('a secret in a bundle commit message is refused', () => {
  const f = fixture({ setup: (repo) => {
    writeFileSync(join(repo, 'b.txt'), 'b\n'); git(repo, ['add', '.']); git(repo, ['commit', '-q', '-m', `note ${TOKEN}`]);
  } });
  const r = check(f);
  assert.equal(r.step, 'secrets');
});

test('commitProblems and parseRawEntries read paths, renames, deletes and modes', () => {
  const raw = ':100644 000000 aaa bbb D\0old.txt\0:000000 100644 aaa bbb A\0new.txt\0:100644 100644 aaa bbb M\0same.txt\0';
  const entries = parseRawEntries(raw);
  assert.deepEqual(entries.map((e) => [e.path, e.srcMode, e.dstMode]), [['old.txt', '100644', '000000'], ['new.txt', '000000', '100644'], ['same.txt', '100644', '100644']]);
  assert.deepEqual(commitProblems(entries, 'cpp-implementer'), []);
  assert.equal(commitProblems(parseRawEntries(':000000 100644 aaa bbb A\0.github/workflows/x.yml\0'))[0].startsWith('workflow files'), true);
});

// The apply job's checkout holds only the default branch, not the branch a checkpoint carries (#91 part 2b-i review).
// Validation must fetch the bundle into the repository it runs in before any check reads the tip.
const scratchRefs = (repo) => spawnSync('git', ['for-each-ref', '--format=%(refname)', 'refs/factory-checkpoint/'], { cwd: repo, encoding: 'utf8' })
  .stdout.trim().split('\n').filter(Boolean);

/** A clone of the fixture's default branch only, as a checkout has it: the branch's commits are absent until fetched. */
function baseOnlyValidator(f) {
  const validator = mkdtempSync(join(tmpdir(), 'ckpt-validator-'));
  git(tmpdir(), ['clone', '-q', '--no-local', '--single-branch', '--branch', 'main', f.repo, validator]);
  return validator;
}

test('a validator that holds only the base fetches the bundle, validates the patch, and drops the scratch ref', () => {
  const patch = 'diff --git a/c.txt b/c.txt\nnew file mode 100644\n--- /dev/null\n+++ b/c.txt\n@@ -0,0 +1 @@\n+hello\n';
  const f = fixture({ patch });
  const v = baseOnlyValidator(f);
  assert.notEqual(spawnSync('git', ['cat-file', '-e', f.tip], { cwd: v }).status, 0, 'the tip is absent before validation');
  const r = validateCheckpoint({ pointer: f.pointer, dir: f.dir, subject: ISSUE, defaultTip: f.base, current: live(), deps: gitDeps(v, { defaultRef: 'origin/main' }) });
  assert.equal(r.ok, true, r.reason);
  assert.deepEqual(scratchRefs(v), []);
});

test('a validator that holds only the base still refuses a secret in a bundle commit, and leaves no scratch ref', () => {
  const f = fixture({ tipB: `ghp_${'b'.repeat(36)}\n` });
  const v = baseOnlyValidator(f);
  const r = validateCheckpoint({ pointer: f.pointer, dir: f.dir, subject: ISSUE, defaultTip: f.base, current: live(), deps: gitDeps(v, { defaultRef: 'origin/main' }) });
  assert.equal(r.step, 'secrets');
  assert.deepEqual(scratchRefs(v), []);
});

test('a fetched tip that is not the manifest tip is refused, and the scratch ref is still dropped', () => {
  const f = fixture();
  let made = null;
  const deps = {
    ...f.deps,
    fetchBundle: (path, branch) => { const r = f.deps.fetchBundle(path, branch); made = r.ref; return { ...r, sha: f.base }; },
  };
  const r = check(f, live(), { deps });
  assert.equal(r.step, 'bundle');
  assert.match(r.reason, /does not equal the checkpoint tip/);
  assert.ok(made, 'the bundle was fetched into a scratch ref');
  assert.deepEqual(scratchRefs(f.repo), []);
});

test('a bundle that cannot be fetched gives a named error and leaves no scratch ref', () => {
  const f = fixture();
  const out = f.deps.fetchBundle(join(f.dir, 'missing.bundle'), 'factory/issue-91');
  assert.equal(out.ref, null);
  assert.ok(out.error);
  assert.deepEqual(scratchRefs(f.repo), []);
});
