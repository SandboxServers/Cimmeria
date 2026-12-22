// Turns a patch from an untrusted job into a Git tree without a checkout (R4-06). Every git call runs through an
// argument array, never a shell, with no user, system or global configuration and an empty hooks folder. The
// repository's own .git/config and attributes are still read, so gitPlain alone is not a sandbox for an untrusted
// repoDir. The patch is applied to the base commit in a private index file, so the repository's own index, working
// tree and refs are never touched.

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { LANE } from './lane.mjs';

const MAX_PATCH_BYTES = LANE.caps.patchBytes;
const MAX_BUFFER = 256 * 1024 * 1024;
const DETAIL_MAX = 200;
const SHA_RE = /^[0-9a-f]{40}$/;
const BINARY_RE = /(^|\n)(GIT binary patch|Binary files )/;
// Fixed settings that come before every git call, after the hooks path. protectHFS and protectNTFS stop a path such as
// a zero-width-joined `.git` from passing as a normal name on any platform.
const CONFIG_KEYS = [
  'core.autocrlf=false',
  'core.fsmonitor=false',
  'core.symlinks=false',
  'core.quotePath=false',
  'core.protectHFS=true',
  'core.protectNTFS=true',
];

/**
 * gitPlain: run git in repoDir with no user, system or hook configuration. repoDir's own .git/config and in-tree
 * attributes are still honoured, so gitPlain is safe only for a trusted repoDir, for commands that run no filter or
 * driver, or as the unprivileged coder user. Returns stdout (a Buffer when opts.buffer).
 * opts.indexFile sets GIT_INDEX_FILE for this call only.
 */
export function gitPlain(repoDir, args, opts = {}) {
  const sandbox = mkdtempSync(join(tmpdir(), 'cim-git-'));
  try {
    // An empty hooks folder and an empty global config: no hook and no user-level setting runs. The repository's own
    // config and attributes still apply (see the gitPlain doc comment).
    const hooks = join(sandbox, 'hooks');
    const home = join(sandbox, 'home');
    const globalConfig = join(sandbox, 'gitconfig');
    mkdirSync(hooks);
    mkdirSync(home);
    writeFileSync(globalConfig, '');
    const leading = [`core.hooksPath=${hooks}`, ...CONFIG_KEYS].flatMap((kv) => ['-c', kv]);
    const env = {
      PATH: process.env.PATH ?? '',
      HOME: home,
      GIT_CONFIG_NOSYSTEM: '1',
      GIT_CONFIG_GLOBAL: globalConfig,
      GIT_TERMINAL_PROMPT: '0',
      GIT_NO_REPLACE_OBJECTS: '1',
    };
    if (process.env.SystemRoot) env.SystemRoot = process.env.SystemRoot;
    if (opts.indexFile) env.GIT_INDEX_FILE = opts.indexFile;
    return execFileSync('git', [...leading, ...args], {
      cwd: repoDir,
      env,
      maxBuffer: MAX_BUFFER,
      stdio: ['ignore', 'pipe', 'pipe'],
      encoding: opts.buffer ? 'buffer' : 'utf8',
    });
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
}

/**
 * buildTree: apply patchFile to baseSha in a private index. Returns { ok: true, tree, raw, numstat } or
 * { ok: false, code, detail }. Throws for a bad baseSha, a missing patch file, or a broken environment (no git, repoDir
 * not a repository).
 */
export function buildTree({ repoDir, baseSha, patchFile }) {
  if (typeof baseSha !== 'string' || !SHA_RE.test(baseSha)) {
    throw new Error('buildTree: baseSha must be 40 lower-case hex characters');
  }
  const patchPath = resolve(patchFile);
  const size = statSync(patchPath).size;
  if (size > MAX_PATCH_BYTES) return { ok: false, code: 'BAD_HANDOFF', detail: `patch over ${MAX_PATCH_BYTES} bytes` };
  if (size === 0) return { ok: false, code: 'EMPTY_CHANGE', detail: 'patch is empty' };
  if (BINARY_RE.test(readFileSync(patchPath, 'utf8'))) {
    return { ok: false, code: 'BINARY_FILE', detail: 'patch changes a binary file' };
  }

  const work = mkdtempSync(join(tmpdir(), 'cim-tree-'));
  try {
    const indexFile = join(work, 'index');
    // A broken environment must throw, not come back as a stop code: without this check, a missing repoDir or a
    // non-repository would show as PATCH_FAILED.
    gitPlain(repoDir, ['rev-parse', '--git-dir']);
    try {
      gitPlain(repoDir, ['read-tree', baseSha], { indexFile });
    } catch (err) {
      return { ok: false, code: 'PATCH_FAILED', detail: firstLine(err, 'base commit not readable') };
    }
    try {
      gitPlain(repoDir, ['apply', '--cached', '--whitespace=nowarn', patchPath], { indexFile });
    } catch (err) {
      return { ok: false, code: 'PATCH_FAILED', detail: firstLine(err, 'patch does not apply') };
    }
    const tree = gitPlain(repoDir, ['write-tree'], { indexFile }).trim();
    const baseTree = `${baseSha}^{tree}`;
    const raw = gitPlain(repoDir, ['diff-tree', '-r', '--raw', '-z', '--no-renames', '--no-abbrev', baseTree, tree]);
    const numstat = gitPlain(repoDir, ['diff-tree', '-r', '--numstat', '-z', '-M', baseTree, tree]);
    return { ok: true, tree, raw, numstat };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

/** firstLine: the first line of a failed git call's stderr, at most DETAIL_MAX characters. */
function firstLine(err, fallback) {
  const text = String(err?.stderr ?? '').split(/\r?\n/).find((line) => line.trim()) ?? fallback;
  return text.trim().slice(0, DETAIL_MAX);
}
