// Turns a patch from an untrusted job into a Git tree without a checkout (R4-06). Every git call runs with no user,
// system or hook configuration, through an argument array and never a shell. The patch is applied to the base commit
// in a private index file, so the repository's own index, working tree and refs are never touched.

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const MAX_PATCH_BYTES = 20 * 1024 * 1024;
const MAX_BUFFER = 256 * 1024 * 1024;
const DETAIL_MAX = 200;
const SHA_RE = /^[0-9a-f]{40}$/;
const BINARY_RE = /^(GIT binary patch|Binary files )/m;
// Fixed settings that come before every git call, after the hooks path.
const CONFIG_KEYS = [
  'core.autocrlf=false',
  'core.fsmonitor=false',
  'core.symlinks=false',
  'core.quotePath=false',
];

/**
 * gitPlain: run git in repoDir with no user, system or hook configuration. Returns stdout (a Buffer when opts.buffer).
 * opts.indexFile sets GIT_INDEX_FILE for this call only.
 */
export function gitPlain(repoDir, args, opts = {}) {
  const sandbox = mkdtempSync(join(tmpdir(), 'cim-git-'));
  try {
    // An empty hooks folder and an empty global config: nothing the repository or the user has set can run.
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
 * { ok: false, code, detail }. Throws only for a bad baseSha or a broken git.
 */
export function buildTree({ repoDir, baseSha, patchFile }) {
  if (typeof baseSha !== 'string' || !SHA_RE.test(baseSha)) {
    throw new Error('buildTree: baseSha must be 40 lower-case hex characters');
  }
  const patchPath = resolve(patchFile);
  const size = statSync(patchPath).size;
  if (size > MAX_PATCH_BYTES) return { ok: false, code: 'BAD_HANDOFF', detail: 'patch over 20 MiB' };
  if (size === 0) return { ok: false, code: 'EMPTY_CHANGE', detail: 'patch is empty' };
  if (BINARY_RE.test(readFileSync(patchPath, 'utf8'))) {
    return { ok: false, code: 'BINARY_FILE', detail: 'patch changes a binary file' };
  }

  const work = mkdtempSync(join(tmpdir(), 'cim-tree-'));
  try {
    const indexFile = join(work, 'index');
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
