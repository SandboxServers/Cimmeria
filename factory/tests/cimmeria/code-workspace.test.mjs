// Tests for the coder's workspace (R4-10): prepare, collect and exportHandoff, against real git in temp folders.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { collect, exportHandoff, exportStep, prepare } from '../../cimmeria/code/workspace.mjs';

const IDENT = ['-c', 'user.name=Factory Test', '-c', 'user.email=factory-test@example.invalid'];
const FAKE_TOKEN = `ghp_${'0'.repeat(36)}`;

/** git: run a git command in dir with the test identity; returns trimmed stdout. */
function git(dir, args) {
  return execFileSync('git', [...IDENT, ...args], { cwd: dir, encoding: 'utf8' }).trim();
}

/** newRoot: a fresh temp folder that the test removes when it ends. */
function newRoot(t) {
  const root = mkdtempSync(join(tmpdir(), 'cim-ws-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

function writeFile(dir, rel, body) {
  mkdirSync(dirname(join(dir, rel)), { recursive: true });
  writeFileSync(join(dir, rel), body);
}

/** commitAll: stage everything and commit it; returns the new HEAD. */
function commitAll(dir, message) {
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '-m', message]);
  return git(dir, ['rev-parse', 'HEAD']);
}

/** makeRepo: a repository at root/repo with a README and a ten line notes file; returns { dir, base }. */
function makeRepo(root) {
  const dir = join(root, 'repo');
  mkdirSync(dir);
  git(dir, ['init', '-q']);
  writeFile(dir, 'README.md', 'readme\n');
  writeFile(dir, 'notes.txt', Array.from({ length: 10 }, (_, i) => `l${i + 1}`).join('\n') + '\n');
  const base = commitAll(dir, 'base');
  return { dir, base };
}

/** treeOf: the tree id of the work tree after staging everything, with the index left at that state. */
function treeOf(dir) {
  git(dir, ['add', '-A']);
  return git(dir, ['write-tree']);
}

test('collect then prepare on a fresh clone gives the same tree for modify, add and delete', (t) => {
  const root = newRoot(t);
  const { dir, base } = makeRepo(root);
  writeFile(dir, 'notes.txt', 'changed\n');
  writeFile(dir, 'new/added.txt', 'fresh\n');
  rmSync(join(dir, 'README.md'));
  const out = join(root, 'out');
  collect({ repoDir: dir, baseSha: base, out });
  const patch = readFileSync(join(out, 'changes.patch'), 'utf8');
  assert.match(patch, /new\/added\.txt/);
  assert.match(patch, /deleted file mode/);

  const clone = join(root, 'clone');
  execFileSync('git', ['clone', '-q', dir, clone]);
  const result = prepare({ repoDir: clone, baseSha: base, patchFile: join(out, 'changes.patch'), out: join(root, 'prep') });
  assert.deepEqual(result.conflicts, []);
  assert.equal(treeOf(clone), treeOf(dir));
  assert.deepEqual(JSON.parse(readFileSync(join(root, 'prep', 'conflicts.json'), 'utf8')), { conflicts: [] });
});

test('prepare refuses a work tree that is not at the base commit or not clean', (t) => {
  const root = newRoot(t);
  const { dir, base } = makeRepo(root);
  writeFile(dir, 'notes.txt', 'dirty\n');
  assert.throws(() => prepare({ repoDir: dir, baseSha: base, out: join(root, 'p') }), /not clean/);
  git(dir, ['checkout', '-q', '--', 'notes.txt']);
  assert.throws(() => prepare({ repoDir: dir, baseSha: 'a'.repeat(40), out: join(root, 'p') }), /not the base commit/);
});

test('a continuation applies cleanly when main moved on other lines, and marks a conflict on the same line', (t) => {
  const root = newRoot(t);
  const { dir, base } = makeRepo(root);
  git(dir, ['checkout', '-q', '-b', 'prior']);
  writeFile(dir, 'notes.txt', ['prior-l1', ...Array.from({ length: 9 }, (_, i) => `l${i + 2}`)].join('\n') + '\n');
  const priorHead = commitAll(dir, 'prior change');
  git(dir, ['checkout', '-q', '--detach', base]);
  writeFile(dir, 'notes.txt', Array.from({ length: 10 }, (_, i) => (i === 8 ? 'main-l9' : `l${i + 1}`)).join('\n') + '\n');
  const movedBase = commitAll(dir, 'main moved');

  const clean = join(root, 'clean');
  execFileSync('git', ['clone', '-q', dir, clean]);
  git(clean, ['checkout', '-q', '--detach', movedBase]);
  const ok = prepare({ repoDir: clean, baseSha: movedBase, priorHead, out: join(root, 'p1') });
  assert.deepEqual(ok.conflicts, []);
  const merged = readFileSync(join(clean, 'notes.txt'), 'utf8');
  assert.match(merged, /prior-l1/);
  assert.match(merged, /main-l9/);

  writeFile(dir, 'notes.txt', Array.from({ length: 10 }, (_, i) => (i === 0 ? 'main-l1' : `l${i + 1}`)).join('\n') + '\n');
  const conflictBase = commitAll(dir, 'main touches line one');
  const conflicted = join(root, 'conflicted');
  execFileSync('git', ['clone', '-q', dir, conflicted]);
  git(conflicted, ['checkout', '-q', '--detach', conflictBase]);
  const bad = prepare({ repoDir: conflicted, baseSha: conflictBase, priorHead, out: join(root, 'p2') });
  assert.deepEqual(bad.conflicts, ['notes.txt']);
  assert.match(readFileSync(join(conflicted, 'notes.txt'), 'utf8'), /<<<<<<</);
  assert.equal(git(conflicted, ['ls-files', '-u']), '');
});

test('a continuation whose prior change is already in the base applies nothing and does not throw', (t) => {
  const root = newRoot(t);
  const { dir, base } = makeRepo(root);
  const out = join(root, 'p');
  const result = prepare({ repoDir: dir, baseSha: base, priorHead: base, out });
  assert.deepEqual(result.conflicts, []);
  assert.equal(git(dir, ['status', '--porcelain']), '');
  assert.deepEqual(JSON.parse(readFileSync(join(out, 'conflicts.json'), 'utf8')), { conflicts: [] });
});

test('a fix round with both patchFile and priorHead applies the patch, not the branch', (t) => {
  const root = newRoot(t);
  const { dir, base } = makeRepo(root);
  writeFile(dir, 'notes.txt', ['patched-l1', ...Array.from({ length: 9 }, (_, i) => `l${i + 2}`)].join('\n') + '\n');
  const patchText = execFileSync('git', [...IDENT, 'diff', '--binary', '--full-index', base], { cwd: dir });
  git(dir, ['checkout', '-q', '--', 'notes.txt']);
  const patchFile = join(root, 'fix.patch');
  writeFileSync(patchFile, patchText);
  git(dir, ['checkout', '-q', '-b', 'other']);
  writeFile(dir, 'README.md', 'other\n');
  const priorHead = commitAll(dir, 'other change');
  git(dir, ['checkout', '-q', '--detach', base]);

  const clone = join(root, 'clone');
  execFileSync('git', ['clone', '-q', dir, clone]);
  git(clone, ['checkout', '-q', '--detach', base]);
  const result = prepare({ repoDir: clone, baseSha: base, patchFile, priorHead, out: join(root, 'p') });
  assert.deepEqual(result.conflicts, []);
  assert.match(readFileSync(join(clone, 'notes.txt'), 'utf8'), /patched-l1/);
  assert.equal(readFileSync(join(clone, 'README.md'), 'utf8'), 'readme\n');
});

test('an ignored file stays out of the patch and a new untracked file is in it', (t) => {
  const root = newRoot(t);
  const { dir } = makeRepo(root);
  writeFile(dir, '.gitignore', 'target/\n');
  const withIgnore = commitAll(dir, 'ignore rules');
  writeFile(dir, 'target/build.bin', 'built\n');
  writeFile(dir, 'fresh.txt', 'new\n');
  const out = join(root, 'out');
  collect({ repoDir: dir, baseSha: withIgnore, out });
  const patch = readFileSync(join(out, 'changes.patch'), 'utf8');
  assert.match(patch, /fresh\.txt/);
  assert.doesNotMatch(patch, /target\//);
  assert.ok(existsSync(join(dir, 'target', 'build.bin')));
});

test('exportHandoff copies a clean handoff and refuses each bad file, naming it and never its text', (t) => {
  const root = newRoot(t);
  const from = join(root, 'from');
  mkdirSync(from);
  let n = 0;
  // Every call gets a fresh `to`, since a handoff never writes into a folder that already exists.
  const go = (names, maxBytes = 1024) => exportHandoff({ from, to: join(root, `to${++n}`), names, maxBytes });

  writeFileSync(join(from, 'result.json'), '{"ok":true}\n');
  assert.deepEqual(go(['result.json']), { ok: true });
  assert.equal(readFileSync(join(root, 'to1', 'result.json'), 'utf8'), '{"ok":true}\n');

  rmSync(join(from, 'result.json'));
  const missing = go(['result.json']);
  assert.equal(missing.ok, false);
  assert.equal(missing.code, 'BAD_HANDOFF');
  assert.match(missing.detail, /result\.json/);

  writeFileSync(join(root, 'other.json'), '{}\n');
  linkSync(join(root, 'other.json'), join(from, 'result.json'));
  const hard = go(['result.json']);
  assert.equal(hard.ok, false);
  assert.match(hard.detail, /hard link/);
  rmSync(join(from, 'result.json'));

  writeFileSync(join(from, 'result.json'), '{"pad":"'.padEnd(300, 'x') + '"}');
  assert.match(go(['result.json'], 100).detail, /larger than 100 bytes/);

  writeFileSync(join(from, 'result.json'), '{not json');
  assert.match(go(['result.json']).detail, /not valid JSON/);

  writeFileSync(join(from, 'result.json'), `{"note":"${FAKE_TOKEN}"}`);
  const token = go(['result.json']);
  assert.equal(token.ok, false);
  assert.match(token.detail, /matches credential pattern 1/);
  assert.equal(token.detail.includes('ghp_'), false);
  assert.equal(existsSync(join(root, `to${n}`)), false);

  // The same token spelt with a JSON unicode escape: the raw text does not match, the decoded value does.
  writeFileSync(join(from, 'result.json'), `{"note":"\\u0067hp_${'0'.repeat(36)}"}`);
  const escaped = go(['result.json']);
  assert.equal(escaped.ok, false);
  assert.match(escaped.detail, /matches credential pattern 1/);
  assert.equal(existsSync(join(root, `to${n}`)), false);
});

test('exportHandoff refuses a changes.patch with a binary hunk as BINARY_FILE and copies nothing', (t) => {
  const root = newRoot(t);
  const from = join(root, 'from');
  mkdirSync(from);
  writeFileSync(join(from, 'result.json'), '{}\n');
  writeFileSync(join(from, 'changes.patch'), `diff --git a/x.bin b/x.bin\nGIT binary patch\nliteral 8\n\u0000${FAKE_TOKEN}\n`);
  const to = join(root, 'to');
  const refused = exportHandoff({ from, to, names: ['result.json', 'changes.patch'], maxBytes: 4096 });
  assert.equal(refused.ok, false);
  assert.equal(refused.code, 'BINARY_FILE');
  assert.match(refused.detail, /changes\.patch/);
  assert.equal(refused.detail.includes('ghp_'), false);
  assert.equal(existsSync(to), false);
});

test('exportHandoff refuses a from that is not a folder and a to that already exists', (t) => {
  const root = newRoot(t);
  const from = join(root, 'from');
  mkdirSync(from);
  writeFileSync(join(from, 'result.json'), '{}\n');
  const existing = join(root, 'existing');
  mkdirSync(existing);
  const taken = exportHandoff({ from, to: existing, names: ['result.json'], maxBytes: 1024 });
  assert.equal(taken.ok, false);
  assert.match(taken.detail, /already exists/);
  const absent = exportHandoff({ from: join(root, 'nowhere'), to: join(root, 'x'), names: ['result.json'], maxBytes: 1024 });
  assert.equal(absent.ok, false);
  assert.match(absent.detail, /not a real folder/);
});

test('exportHandoff refuses a symbolic link named in the handoff', (t) => {
  const root = newRoot(t);
  const from = join(root, 'from');
  mkdirSync(from);
  writeFileSync(join(root, 'real.json'), '{}\n');
  try {
    symlinkSync(join(root, 'real.json'), join(from, 'result.json'));
  } catch {
    return t.skip('symlinks are not available on this platform');
  }
  const link = exportHandoff({ from, to: join(root, 'to'), names: ['result.json'], maxBytes: 1024 });
  assert.equal(link.ok, false);
  assert.match(link.detail, /symbolic link/);
});

test('exportStep sets MODEL_FAILED for a run.json code that is not a stop code', (t) => {
  const root = newRoot(t);
  const from = join(root, 'from');
  const to = join(root, 'to');
  mkdirSync(from);
  writeFileSync(join(from, 'result.json'), '{}\n');
  writeFileSync(join(from, 'run.json'), JSON.stringify({ state: 'stop', code: '$(id)' }));
  assert.deepEqual(exportStep({ from, to }), { state: 'stop', code: 'MODEL_FAILED' });
});

test('exportStep passes a done run and stops with BAD_HANDOFF or MODEL_FAILED otherwise', (t) => {
  const root = newRoot(t);
  const from = join(root, 'from');
  mkdirSync(from);
  writeFileSync(join(from, 'result.json'), '{}\n');
  assert.deepEqual(exportStep({ from, to: join(root, 'a') }), { state: 'stop', code: 'MODEL_FAILED' });
  writeFileSync(join(from, 'run.json'), JSON.stringify({ state: 'done' }));
  assert.deepEqual(exportStep({ from, to: join(root, 'b') }), { state: 'stop', code: 'BAD_HANDOFF' });
  writeFileSync(join(from, 'changes.patch'), 'diff --git a/x b/x\n');
  assert.deepEqual(exportStep({ from, to: join(root, 'c') }), { state: 'done', code: '' });
  rmSync(join(from, 'result.json'));
  assert.deepEqual(exportStep({ from, to: join(root, 'd') }), { state: 'stop', code: 'BAD_HANDOFF' });
});

test('exportStep returns the stop code of a run that failed before any result was written', (t) => {
  const root = newRoot(t);
  const from = join(root, 'from');
  mkdirSync(from);
  writeFileSync(join(from, 'run.json'), JSON.stringify({ state: 'stop', code: 'PAUSED' }));
  assert.deepEqual(exportStep({ from, to: join(root, 'to') }), { state: 'stop', code: 'PAUSED' });
});

test('exportStep requires the implementer patch when the run is done, and the reviewer file for a reviewer', (t) => {
  const root = newRoot(t);
  const from = join(root, 'from');
  mkdirSync(from);
  writeFileSync(join(from, 'run.json'), JSON.stringify({ state: 'done' }));
  writeFileSync(join(from, 'review.json'), '{}\n');
  assert.deepEqual(exportStep({ from, to: join(root, 'a'), role: 'reviewer' }), { state: 'done', code: '' });
  assert.equal(readFileSync(join(root, 'a', 'review.json'), 'utf8'), '{}\n');
  assert.deepEqual(exportStep({ from, to: join(root, 'b') }), { state: 'stop', code: 'BAD_HANDOFF' });
  assert.throws(() => exportStep({ from, to: join(root, 'c'), role: 'planner' }), /unknown role/);
});

test('a refused handoff and a missing run.json each leave stop.json for the upload', (t) => {
  const root = newRoot(t);
  const stopOf = (name, files) => {
    const from = join(root, name);
    mkdirSync(from);
    for (const [file, body] of Object.entries(files)) writeFileSync(join(from, file), body);
    exportStep({ from, to: join(root, `${name}-to`) });
    return JSON.parse(readFileSync(join(root, `${name}-to`, 'stop.json'), 'utf8'));
  };
  assert.deepEqual(stopOf('refused', { 'run.json': '{"state":"done"}' }), { code: 'BAD_HANDOFF' });
  assert.deepEqual(stopOf('empty', {}), { code: 'MODEL_FAILED' });
});
