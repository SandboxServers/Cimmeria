// Tests for factory/cimmeria/code/tree.mjs (R4-06): buildTree and gitPlain against real git in temp folders.
// Every repository and patch lives under a fresh temp root, and every identity is invented.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { buildTree, gitPlain } from '../../cimmeria/code/tree.mjs';
import { LANE } from '../../cimmeria/code/lane.mjs';

const IDENT = ['-c', 'user.name=Factory Test', '-c', 'user.email=factory-test@example.invalid'];
const NO_SHA = 'f'.repeat(40);

/** git: run a plain git command in dir with the test identity; returns trimmed stdout. */
function git(dir, args) {
  return execFileSync('git', [...IDENT, ...args], { cwd: dir, encoding: 'utf8' }).trim();
}

/** newRoot: a fresh temp folder that the test removes when it ends. */
function newRoot(t) {
  const root = mkdtempSync(join(tmpdir(), 'cim-tree-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

/** makeRepo: an empty repository at root/repo with one README commit; returns its dir. */
function makeRepo(root) {
  const dir = join(root, 'repo');
  mkdirSync(dir);
  git(dir, ['init', '-q']);
  writeFile(dir, 'README.md', 'readme\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '-m', 'base']);
  return dir;
}

function writeFile(dir, rel, body) {
  mkdirSync(dirname(join(dir, rel)), { recursive: true });
  writeFileSync(join(dir, rel), body);
}

/** stagedPatch: stage every change and return the diff text, which the test writes to a patch file. */
function stagedPatch(dir, extra = []) {
  git(dir, ['add', '-A']);
  return execFileSync('git', [...IDENT, 'diff', '--cached', '-M', '--no-color', ...extra], {
    cwd: dir,
    encoding: 'utf8',
  });
}

function writePatch(root, text) {
  const file = join(root, 'change.patch');
  writeFileSync(file, text);
  return file;
}

test('a modify, an add, a delete and a rename give the tree of the same normal commit', (t) => {
  const root = newRoot(t);
  const dir = makeRepo(root);
  writeFile(dir, 'a.txt', 'a1\nline\n');
  writeFile(dir, 'gone.txt', 'bye\n');
  writeFile(dir, 'old.txt', 'keep me\nsame body\nmore lines\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '-m', 'seed']);
  const base = git(dir, ['rev-parse', 'HEAD']);

  writeFile(dir, 'a.txt', 'a2\nline\n');
  rmSync(join(dir, 'gone.txt'));
  writeFile(dir, 'new.txt', 'fresh\n');
  rmSync(join(dir, 'old.txt'));
  writeFile(dir, 'renamed.txt', 'keep me\nsame body\nmore lines\n');
  const patch = stagedPatch(dir);
  git(dir, ['commit', '-q', '-m', 'change']);
  const expected = git(dir, ['rev-parse', 'HEAD^{tree}']);

  const result = buildTree({ repoDir: dir, baseSha: base, patchFile: writePatch(root, patch) });
  assert.equal(result.ok, true);
  assert.equal(result.tree, expected);
  assert.match(result.raw, /gone\.txt/);
  assert.match(result.numstat, /renamed\.txt/);
  assert.ok(result.numstat.includes('0\t0\t\0old.txt\0renamed.txt\0'));
});

test('a CRLF file keeps its bytes when core.autocrlf is true in the repository', (t) => {
  const root = newRoot(t);
  const dir = makeRepo(root);
  const base = git(dir, ['rev-parse', 'HEAD']);
  const source = Buffer.from('one\r\ntwo\r\n');
  writeFile(dir, 'crlf.txt', source);
  const patch = stagedPatch(dir);
  git(dir, ['config', 'core.autocrlf', 'true']);

  const result = buildTree({ repoDir: dir, baseSha: base, patchFile: writePatch(root, patch) });
  assert.equal(result.ok, true);
  const blob = gitPlain(dir, ['cat-file', 'blob', `${result.tree}:crlf.txt`], { buffer: true });
  assert.equal(blob.equals(source), true);
});

test('binary, empty, unapplicable and wrong-base patches give the right code without a throw', (t) => {
  const root = newRoot(t);
  const dir = makeRepo(root);
  const base = git(dir, ['rev-parse', 'HEAD']);

  writeFile(dir, 'bin.dat', Buffer.from([0, 1, 2, 255]));
  const plainBinary = stagedPatch(dir);
  assert.match(plainBinary, /^Binary files /m);
  const binary = buildTree({ repoDir: dir, baseSha: base, patchFile: writePatch(root, plainBinary) });
  assert.deepEqual([binary.ok, binary.code], [false, 'BINARY_FILE']);
  const gitBinary = stagedPatch(dir, ['--binary']);
  assert.match(gitBinary, /^GIT binary patch/m);
  const binaryPatch = buildTree({ repoDir: dir, baseSha: base, patchFile: writePatch(root, gitBinary) });
  assert.deepEqual([binaryPatch.ok, binaryPatch.code], [false, 'BINARY_FILE']);
  git(dir, ['rm', '-q', '--cached', 'bin.dat']);
  rmSync(join(dir, 'bin.dat'));

  const emptyPatch = buildTree({ repoDir: dir, baseSha: base, patchFile: writePatch(root, '') });
  assert.deepEqual([emptyPatch.ok, emptyPatch.code], [false, 'EMPTY_CHANGE']);

  writeFile(dir, 'README.md', 'readme two\n');
  const change = stagedPatch(dir);
  git(dir, ['commit', '-q', '-m', 'second']);
  const second = git(dir, ['rev-parse', 'HEAD']);
  const wrongBase = buildTree({ repoDir: dir, baseSha: second, patchFile: writePatch(root, change) });
  assert.deepEqual([wrongBase.ok, wrongBase.code], [false, 'PATCH_FAILED']);
  assert.ok(wrongBase.detail.length > 0 && wrongBase.detail.length <= 200);
  const missingBase = buildTree({ repoDir: dir, baseSha: NO_SHA, patchFile: writePatch(root, change) });
  assert.deepEqual([missingBase.ok, missingBase.code], [false, 'PATCH_FAILED']);
});

test('a patch over caps.patchBytes is BAD_HANDOFF, and a bad baseSha is refused', (t) => {
  const root = newRoot(t);
  const dir = makeRepo(root);
  const base = git(dir, ['rev-parse', 'HEAD']);
  const big = writePatch(root, Buffer.alloc(LANE.caps.patchBytes + 1, 0x20));
  const over = buildTree({ repoDir: dir, baseSha: base, patchFile: big });
  assert.deepEqual([over.ok, over.code], [false, 'BAD_HANDOFF']);
  assert.equal(over.detail, `patch over ${LANE.caps.patchBytes} bytes`);
  assert.throws(() => buildTree({ repoDir: dir, baseSha: 'HEAD', patchFile: big }), /baseSha/);
});

test('a repository hook and a clean filter do not run, and no marker file appears', (t) => {
  const root = newRoot(t);
  const dir = makeRepo(root);
  const markerFilter = join(root, 'filter-ran').replace(/\\/g, '/');
  const markerHook = join(root, 'hook-ran').replace(/\\/g, '/');
  writeFile(dir, '.gitattributes', '* filter=x\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '-m', 'attributes']);
  git(dir, ['config', 'filter.x.clean', `sh -c 'touch "${markerFilter}"; cat'`]);
  writeFile(dir, '.git/hooks/post-index-change', `#!/bin/sh\ntouch "${markerHook}"\n`);
  // Git on Linux ignores a hook without the executable bit, so the hook must be executable for this test to bite.
  chmodSync(join(dir, '.git/hooks/post-index-change'), 0o755);
  const base = git(dir, ['rev-parse', 'HEAD']);
  writeFile(dir, 'filtered.txt', 'filtered\n');
  const patch = stagedPatch(dir);
  rmSync(join(root, 'filter-ran'), { force: true });
  rmSync(join(root, 'hook-ran'), { force: true });

  const result = buildTree({ repoDir: dir, baseSha: base, patchFile: writePatch(root, patch) });
  assert.equal(result.ok, true);
  assert.equal(existsSync(join(root, 'filter-ran')), false);
  assert.equal(existsSync(join(root, 'hook-ran')), false);
});

test('a path that leaves the repository is PATCH_FAILED and writes nothing outside it', (t) => {
  const root = newRoot(t);
  const dir = makeRepo(root);
  const base = git(dir, ['rev-parse', 'HEAD']);
  const evil = [
    'diff --git a/../evil b/../evil',
    'new file mode 100644',
    '--- /dev/null',
    '+++ b/../evil',
    '@@ -0,0 +1 @@',
    '+pwned',
    '',
  ].join('\n');
  const patchFile = writePatch(root, evil);
  const before = readdirSync(root).sort();
  const result = buildTree({ repoDir: dir, baseSha: base, patchFile });
  assert.deepEqual([result.ok, result.code], [false, 'PATCH_FAILED']);
  assert.equal(existsSync(join(root, 'evil')), false);
  assert.deepEqual(readdirSync(root).sort(), before);
});

test('a repoDir that is not a repository throws instead of giving a stop code', (t) => {
  const root = newRoot(t);
  const dir = makeRepo(root);
  const base = git(dir, ['rev-parse', 'HEAD']);
  writeFile(dir, 'x.txt', 'x\n');
  const patchFile = writePatch(root, stagedPatch(dir));
  mkdirSync(join(root, 'plain'));
  for (const name of ['nope', 'plain']) {
    assert.throws(() => buildTree({ repoDir: join(root, name), baseSha: base, patchFile }));
  }
});

test('a line break that is not LF does not make a text patch binary', (t) => {
  const root = newRoot(t);
  const dir = makeRepo(root);
  const base = git(dir, ['rev-parse', 'HEAD']);
  writeFile(dir, 'text.txt', 'a\u2028Binary files x\nb\rGIT binary patch\n');
  const patchFile = writePatch(root, stagedPatch(dir));
  assert.equal(buildTree({ repoDir: dir, baseSha: base, patchFile }).ok, true);
});

test('a new file whose name hides .git with a zero-width joiner is PATCH_FAILED', (t) => {
  const root = newRoot(t);
  const dir = makeRepo(root);
  const base = git(dir, ['rev-parse', 'HEAD']);
  const hidden = '.g\u200cit/x';
  const patch = [
    `diff --git a/${hidden} b/${hidden}`,
    'new file mode 100644',
    '--- /dev/null',
    `+++ b/${hidden}`,
    '@@ -0,0 +1 @@',
    '+x',
    '',
  ].join('\n');
  const result = buildTree({ repoDir: dir, baseSha: base, patchFile: writePatch(root, patch) });
  assert.deepEqual([result.ok, result.code], [false, 'PATCH_FAILED']);
});

test('the repository cannot turn off the NTFS .git protection', (t) => {
  const root = newRoot(t);
  const dir = makeRepo(root);
  const base = git(dir, ['rev-parse', 'HEAD']);
  git(dir, ['config', 'core.protectNTFS', 'false']);
  const patch = [
    'diff --git a/git~1/x b/git~1/x',
    'new file mode 100644',
    '--- /dev/null',
    '+++ b/git~1/x',
    '@@ -0,0 +1 @@',
    '+x',
    '',
  ].join('\n');
  const result = buildTree({ repoDir: dir, baseSha: base, patchFile: writePatch(root, patch) });
  assert.deepEqual([result.ok, result.code], [false, 'PATCH_FAILED']);
});

test('a replace ref does not change the base that the patch is applied to', (t) => {
  const root = newRoot(t);
  const dir = makeRepo(root);
  const base = git(dir, ['rev-parse', 'HEAD']);
  writeFile(dir, 'added.txt', 'added\n');
  const patch = stagedPatch(dir);
  git(dir, ['commit', '-q', '-m', 'change']);
  const expected = git(dir, ['rev-parse', 'HEAD^{tree}']);
  writeFile(dir, 'other.txt', 'other\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '-m', 'other']);
  git(dir, ['replace', base, git(dir, ['rev-parse', 'HEAD'])]);
  const result = buildTree({ repoDir: dir, baseSha: base, patchFile: writePatch(root, patch) });
  assert.deepEqual([result.ok, result.tree], [true, expected]);
});

test('the repository status is the same before and after buildTree', (t) => {
  const root = newRoot(t);
  const dir = makeRepo(root);
  const base = git(dir, ['rev-parse', 'HEAD']);
  writeFile(dir, 'patched.txt', 'patched\n');
  const patch = stagedPatch(dir);
  git(dir, ['reset', '-q']);
  writeFile(dir, 'staged.txt', 'staged\n');
  git(dir, ['add', 'staged.txt']);
  writeFile(dir, 'untracked.txt', 'loose\n');
  writeFile(dir, 'README.md', 'dirty\n');
  const statusBefore = git(dir, ['status', '--porcelain']);
  const headBefore = git(dir, ['rev-parse', 'HEAD']);

  const result = buildTree({ repoDir: dir, baseSha: base, patchFile: writePatch(root, patch) });
  assert.equal(result.ok, true);
  assert.equal(git(dir, ['status', '--porcelain']), statusBefore);
  assert.equal(git(dir, ['rev-parse', 'HEAD']), headBefore);
});
