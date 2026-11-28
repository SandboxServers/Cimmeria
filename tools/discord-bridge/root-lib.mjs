// Repo root for shared state. Worktree sessions must share ONE outbox/allowlist/queue, so the
// root is the main checkout (parent of the git common dir), not the cwd of whoever ran the script.
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';

const here = import.meta.dirname;

export function mainCheckout(from = here) {
  try {
    const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], {
      cwd: from,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return common ? dirname(resolve(common)) : process.cwd();
  } catch {
    return process.cwd();
  }
}

export const repoRoot = () => process.env.DISCORD_REPO_ROOT ?? mainCheckout();
