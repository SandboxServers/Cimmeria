// The coder's workspace (R4-10). `prepare` runs before the model, `collect` runs as the model's own user after it, and
// `exportHandoff` runs no Git at all, so the repository's own configuration (a filter or an fsmonitor program in
// .git/config) runs only where it is safe. Every Git call goes through gitPlain from tree.mjs. Run as
// `node factory/cimmeria/code/workspace.mjs <prepare|collect|export> --repo|--from ... --out|--to ...`.

import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { LANE, STOPS, laneRefusal } from './lane.mjs';
import { gitPlain } from './tree.mjs';
import { CREDENTIAL_PATTERNS } from '../handoff.mjs';
import { setOutput } from '../../commands/shared.mjs';

const SHA_RE = /^[0-9a-f]{40}$/;
const NAME_RE = /^[A-Za-z0-9._-]+$/;

/** checkSha: throw unless value is a 40 character lower-case hex commit id. */
function checkSha(value, label) {
  if (typeof value !== 'string' || !SHA_RE.test(value)) {
    throw new Error(`workspace: ${label} must be 40 lower-case hex characters`);
  }
}

/** firstLine: the first line of an error's message, at most 200 characters. */
function firstLine(err) {
  return String(err?.stderr ?? err?.message ?? '').split(/\r?\n/).find((line) => line.trim())?.trim().slice(0, 200) ?? '';
}

/** unmergedPaths: the paths the index holds in a conflicted state. */
function unmergedPaths(repoDir) {
  return gitPlain(repoDir, ['diff', '--name-only', '--diff-filter=U', '-z']).split('\0').filter(Boolean);
}

/**
 * applyThreeWay: apply patch with a three-way merge, then reset the index so the conflict markers stay in the files
 * and nothing is staged. Returns the conflicted paths. A failure with no conflicts throws.
 */
function applyThreeWay(repoDir, patch) {
  let failure = null;
  try {
    gitPlain(repoDir, ['apply', '--3way', '--whitespace=nowarn', patch]);
  } catch (err) {
    failure = err;
  }
  const conflicts = unmergedPaths(repoDir);
  gitPlain(repoDir, ['reset', '-q']);
  if (failure && conflicts.length === 0) throw new Error(`workspace: patch does not apply: ${firstLine(failure)}`);
  return conflicts;
}

/**
 * prepare: set up the coder's work tree at baseSha. HEAD must be baseSha and the tree clean. With patchFile (a fix
 * round, or the reviewer) the patch is applied; with priorHead (a continuation) the change from the merge base to
 * priorHead is applied. Writes out/conflicts.json as { conflicts } and returns the same object.
 */
export function prepare({ repoDir, baseSha, patchFile = null, priorHead = null, out }) {
  checkSha(baseSha, 'baseSha');
  if (priorHead !== null) checkSha(priorHead, 'priorHead');
  if (gitPlain(repoDir, ['rev-parse', 'HEAD']).trim() !== baseSha) throw new Error('workspace: HEAD is not the base commit');
  if (gitPlain(repoDir, ['status', '--porcelain', '-z']) !== '') throw new Error('workspace: work tree is not clean');

  let conflicts = [];
  if (priorHead !== null || patchFile !== null) {
    const work = mkdtempSync(join(tmpdir(), 'cim-ws-'));
    try {
      let patch = patchFile === null ? null : resolve(patchFile);
      if (priorHead !== null) {
        const mergeBase = gitPlain(repoDir, ['merge-base', baseSha, priorHead]).trim();
        patch = join(work, 'prior.patch');
        const diff = gitPlain(repoDir, ['diff', '--binary', '--full-index', mergeBase, priorHead], { buffer: true });
        writeFileSync(patch, diff);
      }
      conflicts = applyThreeWay(repoDir, patch);
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  }
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'conflicts.json'), `${JSON.stringify({ conflicts })}\n`);
  return { conflicts };
}

/**
 * collect: the change the model left in repoDir against baseSha, as one patch in out/changes.patch. A private index
 * file takes every change, so the repository's own index and refs are never touched and .gitignore still applies.
 */
export function collect({ repoDir, baseSha, out }) {
  checkSha(baseSha, 'baseSha');
  const work = mkdtempSync(join(tmpdir(), 'cim-ws-'));
  try {
    const indexFile = join(work, 'index');
    gitPlain(repoDir, ['read-tree', baseSha], { indexFile });
    gitPlain(repoDir, ['add', '-A'], { indexFile });
    const patch = gitPlain(
      repoDir,
      ['diff', '--cached', '--binary', '--full-index', '--no-ext-diff', '--no-textconv', baseSha],
      { indexFile, buffer: true },
    );
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, 'changes.patch'), patch);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

/** refuse: a BAD_HANDOFF result with a detail that names a file and never its text. */
function refuse(detail) {
  return { ok: false, code: 'BAD_HANDOFF', detail };
}

/**
 * exportHandoff: copy the named files from `from` to `to`. Every name must be a regular file with one hard link and at
 * most maxBytes, hold no CREDENTIAL_PATTERNS match, and parse when it is JSON. One refusal refuses the whole handoff,
 * and nothing is copied then. Other entries in `from` are ignored.
 * @returns {{ ok: true } | { ok: false, code: 'BAD_HANDOFF', detail: string }}
 */
export function exportHandoff({ from, to, names, maxBytes }) {
  const staged = [];
  for (const name of names) {
    if (!NAME_RE.test(name) || name === '.' || name === '..') return refuse(`${name}: unsafe file name`);
    const path = join(from, name);
    let st;
    try {
      st = lstatSync(path);
    } catch {
      return refuse(`${name}: missing`);
    }
    if (st.isSymbolicLink()) return refuse(`${name}: symbolic link is not allowed`);
    if (!st.isFile()) return refuse(`${name}: not a regular file`);
    if (st.nlink !== 1) return refuse(`${name}: has more than one hard link`);
    if (st.size > maxBytes) return refuse(`${name}: larger than ${maxBytes} bytes`);
    const body = readFileSync(path);
    if (body.length > maxBytes) return refuse(`${name}: larger than ${maxBytes} bytes`);
    const text = body.toString('utf8');
    const hit = CREDENTIAL_PATTERNS.findIndex((re) => re.test(text));
    if (hit !== -1) return refuse(`${name}: matches credential pattern ${hit}`);
    if (name.endsWith('.json')) {
      try {
        JSON.parse(text);
      } catch {
        return refuse(`${name}: not valid JSON`);
      }
    }
    staged.push({ name, body });
  }
  mkdirSync(to, { recursive: true });
  for (const { name, body } of staged) writeFileSync(join(to, name), body);
  return { ok: true };
}

/**
 * exportStep: the outcome of the export job. result.json is always required; run.json is required for a run that
 * finished (a missing one is MODEL_FAILED). The state and code come from the copied run.json: a code in STOPS
 * stops with it, any other code becomes MODEL_FAILED, and state `done` with no code passes.
 * @returns {{ state: 'done' | 'stop', code: string }}
 */
export function exportStep({ from, to }) {
  const names = ['result.json'];
  if (existsSync(join(from, 'run.json'))) names.push('run.json');
  const handoff = exportHandoff({ from, to, names, maxBytes: LANE.caps.patchBytes });
  if (!handoff.ok) return { state: 'stop', code: handoff.code };
  if (!names.includes('run.json')) return { state: 'stop', code: 'MODEL_FAILED' };
  const parsed = JSON.parse(readFileSync(join(to, 'run.json'), 'utf8'));
  const run = parsed !== null && typeof parsed === 'object' ? parsed : {};
  if (typeof run.code === 'string' && run.code !== '') {
    return { state: 'stop', code: Object.hasOwn(STOPS, run.code) ? run.code : 'MODEL_FAILED' };
  }
  if (run.state === 'done') return { state: 'done', code: '' };
  return { state: 'stop', code: 'MODEL_FAILED' };
}

/** main: the CLI. A refused lane sets the stop outputs and exits 0; a bug or a broken environment throws. */
function main(argv) {
  const refusal = laneRefusal(process.env);
  if (refusal) {
    setOutput('state', 'stop');
    setOutput('code', refusal.code);
    return;
  }
  const [cmd, ...rest] = argv;
  if (cmd === 'prepare') {
    const { values } = parseArgs({
      args: rest,
      options: { repo: { type: 'string' }, base: { type: 'string' }, patch: { type: 'string' }, prior: { type: 'string' }, out: { type: 'string' } },
      strict: true,
    });
    prepare({ repoDir: values.repo, baseSha: values.base, patchFile: values.patch ?? null, priorHead: values.prior ?? null, out: values.out });
    return;
  }
  if (cmd === 'collect') {
    const { values } = parseArgs({
      args: rest,
      options: { repo: { type: 'string' }, base: { type: 'string' }, out: { type: 'string' } },
      strict: true,
    });
    collect({ repoDir: values.repo, baseSha: values.base, out: values.out });
    return;
  }
  if (cmd === 'export') {
    const { values } = parseArgs({ args: rest, options: { from: { type: 'string' }, to: { type: 'string' } }, strict: true });
    const outcome = exportStep({ from: values.from, to: values.to });
    setOutput('state', outcome.state);
    setOutput('code', outcome.code);
    return;
  }
  throw new Error(`workspace: unknown subcommand ${JSON.stringify(String(cmd))}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
