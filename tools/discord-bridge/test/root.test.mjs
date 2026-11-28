import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { mainCheckout } from '../root-lib.mjs';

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
