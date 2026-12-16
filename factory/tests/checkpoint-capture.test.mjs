// Checkpoint capture (#91, part 2a): fixture git repositories, one per case. The capture reads the agent's checkout and
// writes out/checkpoint/. These tests cover what it keeps for each way a run can end, what it refuses, and that a clean
// tree or a ready result writes nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { captureCheckpoint, committedChanges, committedModeProblem, patchModeProblem, contractOf, workingChanges } from '../lib/checkpoint-capture.mjs';
import { verifyManifest, LIMITS } from '../lib/checkpoint.mjs';
import { readyErrors } from '../lib/validate.mjs';
import { runEndRecord } from '../lib/recorded.mjs';

const ISSUE = { type: 'issue', number: 91 };
const BRANCH = 'factory/issue-91';

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const write = (repo, path, text) => {
  const full = join(repo, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
};
const commit = (repo, msg, files = {}) => {
  for (const [p, t] of Object.entries(files)) write(repo, p, t);
  git(repo, 'add', '-A');
  git(repo, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', msg);
  return git(repo, 'rev-parse', 'HEAD');
};

/** A repo on main with origin/main at its base commit, and a working branch factory/issue-91 checked out. */
function fixture({ onBranch = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'skid-ckpt-'));
  const repo = join(root, 'repo');
  mkdirSync(repo);
  git(repo, 'init', '-q', '-b', 'main');
  const base = commit(repo, 'base', { 'README.md': 'base\n' });
  git(repo, 'update-ref', 'refs/remotes/origin/main', base);
  if (onBranch) git(repo, 'switch', '-q', '-c', BRANCH);
  return { root, repo, base, out: join(root, 'out', 'checkpoint'), cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

const capture = (f, extra = {}) => captureCheckpoint({
  repo: f.repo, out: f.out, agent: 'cpp-implementer', runId: '123', hop: 1, round: 0, subject: ISSUE, branch: BRANCH, ...extra,
});
const manifestOf = (f) => JSON.parse(readFileSync(join(f.out, 'manifest.json'), 'utf8'));
const ended = (outcome = 'failure', extra = {}) => ({ outcome, ...extra });

test('a committed-only run that failed keeps a bundle and a manifest, and no patch', () => {
  const f = fixture();
  try {
    const tip = commit(f.repo, 'Add the checkpoint rules', { 'factory/x.mjs': 'export {};\n' });
    const r = capture(f, { ended: ended('failure', { exit: 1 }) });
    assert.equal(r.written, true, r.reason);
    assert.equal(r.status, 'agent_failed');
    assert.ok(existsSync(join(f.out, 'branch.bundle')));
    assert.ok(!existsSync(join(f.out, 'uncommitted.patch')));
    git(f.repo, 'bundle', 'verify', join(f.out, 'branch.bundle'));
    const m = manifestOf(f);
    assert.equal(verifyManifest(m), true);
    assert.equal(m.tip_sha, tip);
    assert.equal(m.base_sha, f.base);
    assert.equal(m.prerequisite_sha, f.base);
    assert.equal(m.branch, BRANCH);
    assert.equal(m.commits.length, 1);
    assert.equal(m.commits[0].subject, 'Add the checkpoint rules');
    assert.deepEqual(m.files, [{ path: 'factory/x.mjs', status: 'A' }]);
    assert.equal(m.bundle_sha256.length, 64);
    assert.equal(m.patch_sha256, null);
    assert.equal(m.truncated, false);
  } finally { f.cleanup(); }
});

test('a blocked result: the branch comes from the wake, not from a hostile result, and the agent summary is kept', () => {
  const f = fixture();
  try {
    commit(f.repo, 'WIP', { 'factory/y.mjs': 'export {};\n' });
    const hostile = { status: 'blocked', branch: 'main', title: 'x', body_markdown: 'Blocked on the map path. Needs a decision.', remaining_criteria: ['map path'], tests_run: ['SkidPatrol.Core.Save'], open_decisions: ['which map?'] };
    const r = capture(f, { result: hostile, ended: ended('success') });
    assert.equal(r.status, 'blocked');
    const m = manifestOf(f);
    assert.equal(m.branch, BRANCH, 'the wake names the branch, never the result');
    assert.equal(m.progress.summary, 'Blocked on the map path. Needs a decision.');
    assert.equal(m.progress.agent_gave_result, true);
    assert.deepEqual(m.remaining_criteria, ['map path']);
    assert.deepEqual(m.tests_run, ['SkidPatrol.Core.Save']);
    assert.deepEqual(m.open_decisions, ['which map?']);
  } finally { f.cleanup(); }
});

test('a run that ran out of turns is budget_exhausted; a cancelled run is timed_out; a run with no result says so', () => {
  const f = fixture();
  try {
    commit(f.repo, 'WIP', { 'factory/y.mjs': 'export {};\n' });
    assert.equal(capture(f, { ended: ended('failure', { subtype: 'error_max_turns', exit: 1 }) }).status, 'budget_exhausted');
    assert.equal(manifestOf(f).status, 'budget_exhausted');
    assert.match(manifestOf(f).progress.summary, /gave no structured result/);
    assert.equal(manifestOf(f).progress.agent_gave_result, false);
    rmSync(f.out, { recursive: true, force: true });
    assert.equal(capture(f, { ended: ended('cancelled') }).status, 'timed_out');
    rmSync(f.out, { recursive: true, force: true });
    assert.equal(capture(f, { ended: ended('success', {}) }).status, 'no_result');
  } finally { f.cleanup(); }
});

test('uncommitted-only: a patch with the tracked change and the untracked file, and no bundle', () => {
  const f = fixture();
  try {
    write(f.repo, 'README.md', 'base\nchanged\n');
    write(f.repo, 'factory/new.mjs', 'export const n = 1;\n');
    const r = capture(f, { ended: ended('failure') });
    assert.equal(r.written, true, r.reason);
    assert.equal(r.uncommitted, true);
    assert.ok(!existsSync(join(f.out, 'branch.bundle')));
    const patch = readFileSync(join(f.out, 'uncommitted.patch'), 'utf8');
    assert.match(patch, /README\.md/);
    assert.match(patch, /factory\/new\.mjs/);
    const m = manifestOf(f);
    assert.equal(m.bundle_sha256, null);
    assert.equal(m.patch_sha256.length, 64);
    assert.equal(m.base_sha, git(f.repo, 'rev-parse', 'HEAD'));
  } finally { f.cleanup(); }
});

test('both: committed and uncommitted changes are kept together', () => {
  const f = fixture();
  try {
    commit(f.repo, 'Partial', { 'factory/a.mjs': 'export {};\n' });
    write(f.repo, 'factory/a.mjs', 'export const a = 2;\n');
    const r = capture(f, { ended: ended('failure') });
    assert.equal(r.written, true);
    assert.equal(r.commits, 1);
    assert.equal(r.uncommitted, true);
    assert.ok(existsSync(join(f.out, 'branch.bundle')));
    assert.ok(existsSync(join(f.out, 'uncommitted.patch')));
  } finally { f.cleanup(); }
});

test('a clean tree with no new commits writes nothing, and out/ and transcript/ never count as changes', () => {
  const f = fixture();
  try {
    write(f.repo, 'out/result.json', '{}\n');
    write(f.repo, 'transcript/claude-output.json', '[]\n');
    assert.deepEqual(workingChanges(f.repo), []);
    const r = capture(f, { ended: ended('failure') });
    assert.equal(r.written, false);
    assert.equal(r.reason, 'no changes to keep');
    assert.ok(!existsSync(f.out));
  } finally { f.cleanup(); }
});

test('a ready result writes nothing, even with commits: it is published, or kept by the publication path', () => {
  const f = fixture();
  try {
    commit(f.repo, 'Done', { 'factory/d.mjs': 'export {};\n' });
    const r = capture(f, { result: { status: 'ready', branch: BRANCH, title: 't', body_markdown: 'b' }, ended: ended('success') });
    assert.equal(r.written, false);
    assert.ok(!existsSync(f.out));
  } finally { f.cleanup(); }
});

test('a branch this agent may not publish is refused, with a not-kept note and no bundle', () => {
  const f = fixture();
  try {
    commit(f.repo, 'WIP', { 'factory/y.mjs': 'export {};\n' });
    const r = capture(f, { branch: 'feature/human-work', subject: { type: 'pr', number: 7, headRef: 'feature/human-work' } });
    assert.equal(r.written, false);
    assert.match(r.reason, /not one this agent may publish/);
    assert.ok(!existsSync(join(f.out, 'branch.bundle')));
    assert.equal(JSON.parse(readFileSync(join(f.out, 'not-kept.json'), 'utf8')).reason, r.reason);
  } finally { f.cleanup(); }
});

test('a checkout that is not the working branch is refused', () => {
  const f = fixture();
  try {
    commit(f.repo, 'WIP', { 'factory/y.mjs': 'export {};\n' });
    git(f.repo, 'switch', '-q', 'main');
    const r = capture(f);
    assert.equal(r.written, false);
    assert.match(r.reason, /not the working branch/);
  } finally { f.cleanup(); }
});

test('refusals: workflow files, binary assets and story data outside story-writer are never kept', () => {
  for (const [path, pattern] of [
    ['.github/workflows/evil.yml', /workflow files/],
    ['Content/Maps/Map.umap', /binary assets/],
    ['Content/Data/Story/Missions.csv', /story data/],
  ]) {
    const f = fixture();
    try {
      commit(f.repo, 'Touch a refused path', { [path]: 'x\n' });
      const r = capture(f);
      assert.equal(r.written, false, path);
      assert.match(r.reason, pattern, path);
      assert.ok(!existsSync(join(f.out, 'branch.bundle')), path);
    } finally { f.cleanup(); }
  }
});

test('a refused path in the uncommitted tree is refused too', () => {
  const f = fixture();
  try {
    write(f.repo, '.github/workflows/new.yml', 'name: x\n');
    const r = capture(f);
    assert.equal(r.written, false);
    assert.match(r.reason, /workflow files/);
    assert.ok(!existsSync(join(f.out, 'uncommitted.patch')));
  } finally { f.cleanup(); }
});

test('a committed symlink is refused, and so is an executable mode change', () => {
  const f = fixture();
  try {
    write(f.repo, 'target.txt', 'target\n');
    const blob = git(f.repo, 'hash-object', '-w', 'target.txt');
    git(f.repo, 'update-index', '--add', '--cacheinfo', `120000,${blob},link`);
    git(f.repo, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', 'Add a link');
    const r = capture(f);
    assert.equal(r.written, false);
    assert.match(r.reason, /symlink/);
  } finally { f.cleanup(); }
  assert.match(committedModeProblem({ path: 'x', oldMode: '000000', newMode: '120000' }), /symlink/);
  assert.match(committedModeProblem({ path: 'x', oldMode: '100644', newMode: '100755' }), /executable/);
  assert.equal(committedModeProblem({ path: 'x', oldMode: '100755', newMode: '100755' }), null);
});

test('an untracked symlink is refused', () => {
  const f = fixture();
  try {
    write(f.repo, 'target.txt', 'x\n');
    git(f.repo, 'add', 'target.txt');
    git(f.repo, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', 'target');
    // Creating a symlink needs a privilege on some Windows setups; where it cannot be made, the committed and
    // patch-header refusals above still cover the rule.
    try { symlinkSync('target.txt', join(f.repo, 'link')); } catch { return; }
    const r = capture(f);
    assert.equal(r.written, false);
    assert.match(r.reason, /symlink/);
  } finally { f.cleanup(); }
});

test('patch header lines with a symlink or an executable mode are refused', () => {
  assert.match(patchModeProblem('diff --git a/l b/l\nnew file mode 120000\n'), /symlink/);
  assert.match(patchModeProblem('diff --git a/x b/x\nold mode 100644\nnew mode 100755\n'), /executable/);
  assert.equal(patchModeProblem('diff --git a/x b/x\nindex 1..2 100644\n'), null);
});

test('a planted secret in a commit is refused and nothing is kept', () => {
  const f = fixture();
  try {
    const token = `${'ghp'}_${'x'.repeat(36)}`;
    commit(f.repo, 'Notes', { 'factory/notes.md': `token ${token}\n` });
    const r = capture(f);
    assert.equal(r.written, false);
    assert.match(r.reason, /secret-looking value \(github token\)/);
    assert.ok(!r.reason.includes(token), 'the match itself is never recorded');
    assert.ok(!existsSync(join(f.out, 'branch.bundle')));
  } finally { f.cleanup(); }
});

/** Removes paths from the index and commits: a later commit that undoes an earlier one. */
const removeCommit = (repo, msg, paths) => {
  for (const p of paths) {
    git(repo, 'rm', '-q', '--cached', p);
    rmSync(join(repo, p), { force: true });
  }
  git(repo, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', msg);
  return git(repo, 'rev-parse', 'HEAD');
};

// The net diff from main to HEAD is empty in each of these: the bundle still carries the first commit's objects.
test('a refused path added by one commit and removed by a later one is still refused: the bundle carries every commit', () => {
  const token = `${'ghp'}_${'y'.repeat(36)}`;
  for (const [path, content, pattern, inCommit] of [
    ['.github/workflows/w.yml', 'name: w\n', /workflow files/, true],
    ['factory/notes.md', `token ${token}\n`, /secret-looking value \(github token\)/, false],
    ['factory/blob.bin', `\0\0binary ${token}\0\0`, /secret-looking value \(github token\)/, false],
  ]) {
    const f = fixture();
    try {
      commit(f.repo, 'Add it', { [path]: content });
      removeCommit(f.repo, 'Remove it again', [path]);
      assert.deepEqual(committedChanges(f.repo, f.base, 'HEAD'), [], 'the net diff is empty');
      const r = capture(f);
      assert.equal(r.written, false, path);
      assert.match(r.reason, pattern, path);
      if (inCommit) assert.match(r.reason, /\(in commit [0-9a-f]{12}\)/, path);
      assert.ok(!existsSync(join(f.out, 'branch.bundle')), path);
      assert.ok(!existsSync(join(f.out, 'manifest.json')), path);
    } finally { f.cleanup(); }
  }
});

test('a symlink or an executable mode added by one commit and removed by a later one is refused', () => {
  for (const [mode, pattern] of [['120000', /symlink/], ['100755', /executable/]]) {
    const f = fixture();
    try {
      commit(f.repo, 'Target', { 'target.txt': 'target\n' });
      const blob = git(f.repo, 'rev-parse', 'HEAD:target.txt');
      git(f.repo, 'update-index', '--add', '--cacheinfo', `${mode},${blob},thing`);
      git(f.repo, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', 'Add thing');
      removeCommit(f.repo, 'Remove thing', ['thing']);
      assert.deepEqual(committedChanges(f.repo, f.base, 'HEAD').map((c) => c.path), ['target.txt'], 'the net diff has no thing');
      const r = capture(f);
      assert.equal(r.written, false, mode);
      assert.match(r.reason, pattern, mode);
      assert.match(r.reason, /in commit/, mode);
      assert.ok(!existsSync(join(f.out, 'branch.bundle')), mode);
    } finally { f.cleanup(); }
  }
});

test('a clean history with a later removal of an ordinary file is still kept', () => {
  const f = fixture();
  try {
    commit(f.repo, 'Scratch', { 'factory/scratch.mjs': 'export {};\n' });
    removeCommit(f.repo, 'Remove scratch', ['factory/scratch.mjs']);
    commit(f.repo, 'Keep this', { 'factory/keep.mjs': 'export const k = 1;\n' });
    const r = capture(f);
    assert.equal(r.written, true, r.reason);
    assert.equal(r.commitsTotal, 3);
    assert.deepEqual(manifestOf(f).files, [{ path: 'factory/keep.mjs', status: 'A' }]);
  } finally { f.cleanup(); }
});

test('an oversize patch is refused, not truncated', () => {
  const f = fixture();
  try {
    write(f.repo, 'README.md', `base\n${'x'.repeat(2000)}\n`);
    const r = capture(f, { limits: { ...LIMITS, patchBytes: 100 } });
    assert.equal(r.written, false);
    assert.match(r.reason, /uncommitted patch is over 100 bytes/);
    assert.ok(!existsSync(join(f.out, 'uncommitted.patch')));
  } finally { f.cleanup(); }
});

test('over the commit cap: the newest commits are kept, the rest are named as truncated, and the bundle verifies', () => {
  const f = fixture();
  try {
    commit(f.repo, 'one', { 'factory/1.mjs': '1\n' });
    commit(f.repo, 'two', { 'factory/2.mjs': '2\n' });
    commit(f.repo, 'three', { 'factory/3.mjs': '3\n' });
    const c4 = commit(f.repo, 'four', { 'factory/4.mjs': '4\n' });
    const r = capture(f, { limits: { ...LIMITS, bundleCommits: 2 } });
    assert.equal(r.written, true, r.reason);
    assert.equal(r.commits, 2);
    assert.equal(r.commitsTotal, 4);
    assert.equal(r.truncated, true);
    const m = manifestOf(f);
    assert.equal(m.truncated, true);
    assert.match(m.truncation, /more than 2 commits/);
    assert.equal(m.commits.map((c) => c.subject).join(','), 'four,three');
    assert.equal(m.prerequisite_sha, git(f.repo, 'rev-parse', `${c4}~2`));
    assert.equal(m.commits_total, 4);
    git(f.repo, 'bundle', 'verify', join(f.out, 'branch.bundle'));
  } finally { f.cleanup(); }
});

test('an oversize bundle keeps fewer commits; with none that fits, nothing is kept', () => {
  const f = fixture();
  try {
    commit(f.repo, 'one', { 'factory/1.mjs': '1\n' });
    const r = capture(f, { limits: { ...LIMITS, bundleBytes: 1 } });
    assert.equal(r.written, false);
    assert.match(r.reason, /bundle is over 1 bytes even with one commit/);
  } finally { f.cleanup(); }
});

test('the manifest carries the pin from pins.json, in the recorded shape, and drops malformed entries', () => {
  const sha = 'a'.repeat(64);
  assert.deepEqual(contractOf({}), {});
  const c = contractOf({ brief: { id: 7, sha256: sha }, plan: null, amendments: [{ id: 9, sha256: sha }, { id: 'x', sha256: 'bad' }] });
  assert.deepEqual(c, { brief: { id: 7, sha256: sha }, plan: null, amendments: [{ id: 9, sha256: sha }] });
  const f = fixture();
  try {
    commit(f.repo, 'WIP', { 'factory/y.mjs': 'export {};\n' });
    capture(f, { pins: { brief: { id: 7, sha256: sha }, plan: null, amendments: [] } });
    assert.deepEqual(manifestOf(f).contract, { brief: { id: 7, sha256: sha }, plan: null, amendments: [] });
  } finally { f.cleanup(); }
});

test('agent-written progress is capped; the manifest still seals', () => {
  const f = fixture();
  try {
    commit(f.repo, 'WIP', { 'factory/y.mjs': 'export {};\n' });
    capture(f, { result: { status: 'blocked', body_markdown: 'a'.repeat(9000), remaining_criteria: Array.from({ length: 80 }, (_, i) => `c${i}`) } });
    const m = manifestOf(f);
    assert.equal(m.progress.summary.length, LIMITS.progressChars);
    assert.equal(m.remaining_criteria.length, 50);
    assert.equal(verifyManifest(m), true);
  } finally { f.cleanup(); }
});

test('a ready result is refused unless it names its branch and title; blocked needs neither', () => {
  assert.deepEqual(readyErrors('cpp-implementer', { status: 'blocked' }), []);
  assert.equal(readyErrors('cpp-implementer', { status: 'ready', body_markdown: 'b' }).length, 2);
  assert.deepEqual(readyErrors('cpp-implementer', { status: 'ready', branch: 'factory/issue-1', title: 't', body_markdown: 'b' }), []);
  assert.deepEqual(readyErrors('review-fixer', { status: 'ready' }), []);
});

test('run-end.json records the subtype and exit code without the transcript', () => {
  const stdout = JSON.stringify([{ type: 'system' }, { type: 'result', subtype: 'error_max_turns', num_turns: 150, result: 'secret transcript text' }]);
  assert.deepEqual(runEndRecord(stdout, 1), { subtype: 'error_max_turns', exit: 1, turns: 150 });
  assert.deepEqual(runEndRecord('not json', null), { subtype: null, exit: null, turns: null });
});

test('the capture writes no pointer, dispatches nothing and holds no token: it only reads git and writes files', () => {
  const src = readFileSync(new URL('../lib/checkpoint-capture.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /\bgh\b|GH_TOKEN|fetch\(|octokit|createComment|addLabels|dispatch/);
  assert.doesNotMatch(src, /\bsecrets\./);
  assert.ok(readdirSync(new URL('../..', import.meta.url)).includes('factory'));
});

test('the agent job runs the checkpoint step best effort, uploads it for 30 days, and keeps it out of the general artifact', { skip: 'R3: reads .github/workflows/factory.yml' }, () => {
  const wf = readFileSync(new URL('../.github/workflows/factory.yml', import.meta.url), 'utf8');
  const steps = wf.split('      - name: Checkpoint unfinished work').slice(1);
  assert.equal(steps.length, 2, 'both agent jobs have the step');
  for (const step of steps) {
    const head = step.split('\n').slice(0, 6).join('\n');
    assert.match(head, /if: always\(\) && steps\.agent\.outcome != 'skipped'/);
    assert.match(head, /continue-on-error: true/);
  }
  const upload = /name: factory-\$\{\{ matrix\.wake\.agent \}\}-checkpoint\n\s+path: out\/checkpoint\/\n\s+retention-days: 30\n/g;
  assert.equal(wf.match(upload)?.length, 2, 'both jobs upload the checkpoint for 30 days');
  assert.equal(wf.split('!out/checkpoint/').length - 1, 2);
});
