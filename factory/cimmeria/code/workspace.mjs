// The coder's workspace (R4-10). `prepare` runs before the model, `collect` runs as the model's own user after it, and
// `exportHandoff` runs no Git at all, so the repository's own configuration (a filter or an fsmonitor program in
// .git/config) runs only where it is safe. Every Git call goes through gitPlain from tree.mjs. Run it from the control
// copy, never from the coder's workspace, whose files the model wrote:
// `node <control>/factory/cimmeria/code/workspace.mjs <prepare|collect|export> --repo|--from ... --out|--to ...`.

import { lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
const BINARY_HUNK_RE = /(^|\n)(GIT binary patch|Binary files )/;

/** ROLE_RESULTS: the files each role's handoff carries; they are required once the run is done. */
const ROLE_RESULTS = Object.freeze({
  implementer: Object.freeze(['result.json', 'changes.patch']),
  reviewer: Object.freeze(['review.json']),
});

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
 * round, or the reviewer) the patch is applied; otherwise, with priorHead (a continuation), the change from the merge
 * base to priorHead is applied. An empty change applies nothing. Writes out/conflicts.json as { conflicts } and returns
 * the same object.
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
      if (patch === null) {
        const mergeBase = gitPlain(repoDir, ['merge-base', baseSha, priorHead]).trim();
        const diff = gitPlain(repoDir, ['diff', '--binary', '--full-index', mergeBase, priorHead], { buffer: true });
        // An empty diff means the prior change is already in the base, so there is nothing to apply.
        if (diff.length > 0) {
          patch = join(work, 'prior.patch');
          writeFileSync(patch, diff);
        }
      }
      if (patch !== null) conflicts = applyThreeWay(repoDir, patch);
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

/** refuse: a refused handoff with a detail that names a file and never its text. */
function refuse(detail, code = 'BAD_HANDOFF') {
  return { ok: false, code, detail };
}

/** present: true when something exists at path, a dangling symbolic link included. */
function present(path) {
  try {
    lstatSync(path);
    return true;
  } catch {
    return false;
  }
}

/** checkFolders: a refusal unless from is a real folder (not a link) and nothing exists yet at to. */
function checkFolders(from, to) {
  let isFolder = false;
  try {
    isFolder = lstatSync(from).isDirectory();
  } catch {
    isFolder = false;
  }
  if (!isFolder) return refuse('from: not a real folder');
  if (present(to)) return refuse('to: already exists');
  return null;
}

/** credentialHit: the index of the first CREDENTIAL_PATTERNS entry that matches text, or -1. */
function credentialHit(text) {
  return CREDENTIAL_PATTERNS.findIndex((re) => re.test(text));
}

/**
 * stageHandoff: read and check the named files in from without copying anything. A name in optional may be absent.
 * @returns {{ ok: true, staged: { name: string, body: Buffer }[] } | { ok: false, code: string, detail: string }}
 */
function stageHandoff({ from, names, optional = [], maxBytes }) {
  const staged = [];
  for (const name of names) {
    if (!NAME_RE.test(name) || name === '.' || name === '..') return refuse(`${name}: unsafe file name`);
    const path = join(from, name);
    let st;
    try {
      st = lstatSync(path);
    } catch {
      if (optional.includes(name)) continue;
      return refuse(`${name}: missing`);
    }
    if (st.isSymbolicLink()) return refuse(`${name}: symbolic link is not allowed`);
    if (!st.isFile()) return refuse(`${name}: not a regular file`);
    if (st.nlink !== 1) return refuse(`${name}: has more than one hard link`);
    if (st.size > maxBytes) return refuse(`${name}: larger than ${maxBytes} bytes`);
    const body = readFileSync(path);
    if (body.length > maxBytes) return refuse(`${name}: larger than ${maxBytes} bytes`);
    const text = body.toString('utf8');
    // A binary hunk holds compressed, encoded bytes, so no credential scan can see into it: refuse the whole handoff.
    if (name === 'changes.patch' && BINARY_HUNK_RE.test(text)) return refuse(`${name}: binary hunk is not allowed`, 'BINARY_FILE');
    const hit = credentialHit(text);
    if (hit !== -1) return refuse(`${name}: matches credential pattern ${hit}`);
    if (name.endsWith('.json')) {
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch {
        return refuse(`${name}: not valid JSON`);
      }
      // A JSON string may spell a token with escapes, so the decoded value is scanned as well.
      const decoded = credentialHit(JSON.stringify(parsed));
      if (decoded !== -1) return refuse(`${name}: matches credential pattern ${decoded}`);
    }
    staged.push({ name, body });
  }
  return { ok: true, staged };
}

/** copyStaged: write the checked files into to, which checkFolders found absent. */
function copyStaged(to, staged) {
  mkdirSync(to, { recursive: true });
  for (const { name, body } of staged) writeFileSync(join(to, name), body, { flag: 'wx' });
}

/**
 * exportHandoff: copy the named files from `from` to `to`. Every name must be a regular file with one hard link and at
 * most maxBytes, hold no CREDENTIAL_PATTERNS match, and parse when it is JSON. A changes.patch with a binary hunk is
 * refused as BINARY_FILE. One refusal refuses the whole handoff, and nothing is copied then. Other entries in `from`
 * are ignored, and `to` must not exist yet.
 * @returns {{ ok: true } | { ok: false, code: 'BAD_HANDOFF' | 'BINARY_FILE', detail: string }}
 */
export function exportHandoff({ from, to, names, maxBytes }) {
  const folders = checkFolders(from, to);
  if (folders !== null) return folders;
  const handoff = stageHandoff({ from, names, maxBytes });
  if (!handoff.ok) return handoff;
  copyStaged(to, handoff.staged);
  return { ok: true };
}

/** parseRun: the run.json object in body, or an empty object when it is not an object. */
function parseRun(body) {
  const parsed = JSON.parse(body.toString('utf8'));
  return parsed !== null && typeof parsed === 'object' ? parsed : {};
}

/** writeStop: to/stop.json holding only the code, so the artifact upload always has a file. */
function writeStop(to, code) {
  mkdirSync(to, { recursive: true });
  writeFileSync(join(to, 'stop.json'), `${JSON.stringify({ code })}\n`, { flag: 'wx' });
}

/** stopFor: the stop outcome of a refused handoff. The detail goes to the log: it names a file and never its text. */
function stopFor(refusal) {
  console.error(refusal.detail);
  return { state: 'stop', code: refusal.code };
}

/**
 * exportStep: the outcome of the export job for a role (implementer or reviewer). run.json is always read first. The
 * role's result files are required only when the run is done; otherwise whichever of them exist are copied, still
 * checked. The state and code come from run.json: a code in STOPS stops with it, any other code becomes MODEL_FAILED,
 * and state `done` with no code passes. No run.json is MODEL_FAILED, unless the handoff itself is refused.
 * @returns {{ state: 'done' | 'stop', code: string }}
 */
export function exportStep({ from, to, role = 'implementer' }) {
  if (!Object.hasOwn(ROLE_RESULTS, role)) throw new Error(`workspace: unknown role ${JSON.stringify(String(role))}`);
  const folders = checkFolders(from, to);
  if (folders !== null) return stopFor(folders);
  const maxBytes = LANE.caps.patchBytes;
  const runFile = stageHandoff({ from, names: ['run.json'], optional: ['run.json'], maxBytes });
  if (!runFile.ok) { writeStop(to, runFile.code); return stopFor(runFile); }
  const run = runFile.staged.length === 0 ? null : parseRun(runFile.staged[0].body);
  const done = run !== null && run.state === 'done';
  const results = ROLE_RESULTS[role];
  const resultFiles = stageHandoff({ from, names: results, optional: done ? [] : results, maxBytes });
  if (!resultFiles.ok) { writeStop(to, resultFiles.code); return stopFor(resultFiles); }
  copyStaged(to, [...runFile.staged, ...resultFiles.staged]);
  if (run === null) { writeStop(to, 'MODEL_FAILED'); return { state: 'stop', code: 'MODEL_FAILED' }; }
  if (typeof run.code === 'string' && run.code !== '') {
    return { state: 'stop', code: Object.hasOwn(STOPS, run.code) ? run.code : 'MODEL_FAILED' };
  }
  if (done) return { state: 'done', code: '' };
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
    const { values } = parseArgs({
      args: rest,
      options: { from: { type: 'string' }, to: { type: 'string' }, role: { type: 'string' } },
      strict: true,
    });
    const outcome = exportStep({ from: values.from, to: values.to, role: values.role });
    setOutput('state', outcome.state);
    setOutput('code', outcome.code);
    return;
  }
  throw new Error(`workspace: unknown subcommand ${JSON.stringify(String(cmd))}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
