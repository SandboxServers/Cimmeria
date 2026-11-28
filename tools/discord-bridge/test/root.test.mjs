import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { envFilePath, mainCheckout, scriptRepoRoot } from '../root-lib.mjs';

// A fresh main checkout with one commit and a linked worktree next to it. Returns both real paths.
function mainAndWorktree(prefix) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
  const main = join(base, 'main');
  const wt = join(base, 'wt');
  const git = (cwd, ...args) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...args], { cwd, stdio: 'ignore' });
  execFileSync('git', ['init', '-q', main], { stdio: 'ignore' });
  writeFileSync(join(main, 'f.txt'), 'x');
  git(main, 'add', '.');
  git(main, 'commit', '-q', '-m', 'init');
  git(main, 'worktree', 'add', '-q', wt, '-b', 'side');
  return { main, wt };
}

// Fabricated env files: the content is a fake value and the tests only compare paths.
const FAKE_ENV = 'DISCORD_BOT_TOKEN=fake-token-for-tests\n';

test('scriptRepoRoot from a worktree returns the worktree itself', () => {
  const { wt } = mainAndWorktree('root-lib-script-');
  assert.equal(realpathSync(scriptRepoRoot(wt)), wt);
});

test('envFilePath prefers the script checkout copy over the main checkout copy', () => {
  const { main, wt } = mainAndWorktree('root-env-both-');
  writeFileSync(join(main, '.env.discord'), FAKE_ENV);
  writeFileSync(join(wt, '.env.discord'), FAKE_ENV);
  assert.equal(envFilePath({ script: wt, main }), join(wt, '.env.discord'));
});

test('envFilePath falls back to the main checkout copy when the worktree has none', () => {
  const { main, wt } = mainAndWorktree('root-env-main-');
  writeFileSync(join(main, '.env.discord'), FAKE_ENV);
  assert.equal(envFilePath({ script: wt, main }), join(main, '.env.discord'));
});

test('envFilePath returns the main checkout path when neither copy exists', () => {
  const { main, wt } = mainAndWorktree('root-env-none-');
  assert.equal(envFilePath({ script: wt, main }), join(main, '.env.discord'));
});

test('mainCheckout from a worktree returns the main checkout, not the worktree', () => {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'root-lib-')));
  const main = join(base, 'main');
  const wt = join(base, 'wt');
  const git = (cwd, ...args) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...args], { cwd, stdio: 'ignore' });
  execFileSync('git', ['init', '-q', main], { stdio: 'ignore' });
  writeFileSync(join(main, 'f.txt'), 'x');
  git(main, 'add', '.');
  git(main, 'commit', '-q', '-m', 'init');
  git(main, 'worktree', 'add', '-q', wt, '-b', 'side');
  assert.equal(realpathSync(mainCheckout(wt)), main);
  assert.equal(realpathSync(mainCheckout(main)), main);
});

test('mainCheckout falls back to the cwd outside a git repository', () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'root-lib-nogit-')));
  assert.equal(typeof mainCheckout(dir), 'string');
});
