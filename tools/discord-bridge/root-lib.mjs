// Roots for the bridge's files. Two rules, both documented in README.md ("One root rule"):
//   - Shared state (.claude/state/*.json, .discord-watch/, the STOP file) lives under ONE root, the main
//     checkout (parent of the git common dir), so worktree sessions share one outbox, allowlist and queue.
//     DISCORD_REPO_ROOT overrides it.
//   - The env file (.env.discord) is the first existing file of: the checkout that holds the running
//     script (the worktree when run from one), then the main checkout. The process environment wins over
//     both: node's --env-file never overrides a variable that is already set.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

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

/** The checkout holding this script: its git top level, or the directory two levels above tools/discord-bridge. */
export function scriptRepoRoot(from = here) {
  try {
    const top = execFileSync('git', ['rev-parse', '--show-toplevel'], {
      cwd: from,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return top ? resolve(top) : resolve(here, '..', '..');
  } catch {
    return resolve(here, '..', '..');
  }
}

export const repoRoot = () => process.env.DISCORD_REPO_ROOT ?? mainCheckout();

/**
 * The .env.discord the bridge reads: the first existing file of the script's checkout, then the main
 * checkout. When neither exists, the main checkout path is returned (where setup and the docs tell the
 * owner to create it).
 */
export function envFilePath({
  script = scriptRepoRoot(),
  main = repoRoot(),
  exists = existsSync,
} = {}) {
  for (const dir of [script, main]) {
    const candidate = join(dir, '.env.discord');
    if (exists(candidate)) return candidate;
  }
  return join(main, '.env.discord');
}
