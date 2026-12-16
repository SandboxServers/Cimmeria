// Checkpoint capture (#91, part 2a): the agent job's side. It reads the agent's own checkout and writes out/checkpoint/
// (branch.bundle, uncommitted.patch, manifest.json). It publishes nothing and posts nothing. A checkpoint is evidence
// only: the trusted side re-validates it before any use. A refusal writes not-kept.json and returns; it never throws
// into the job, and it never writes a file it has not checked.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LIMITS, buildManifest, checkpointStatus, progressFrom, refusePath, scanSecrets, shouldPreserve } from './checkpoint.mjs';
import { pushPlan } from './effects.mjs';

const MAX_BUFFER = 512 * 1024 * 1024;
/** Paths the agent job writes for itself (its result, bundle and transcript). They are never part of a checkpoint. */
const EXCLUDED = [':(exclude)out', ':(exclude)transcript'];
const NULL_DEVICE = process.platform === 'win32' ? 'NUL' : '/dev/null';
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/** A refusal: the checkpoint is not kept, and the reason says why. Anything else is a failed capture, also not kept. */
export class Refused extends Error {}

/** Runs git in `repo`. Output is returned as text and as a buffer (a patch can carry binary data). */
function git(repo, args, { allowFail = false } = {}) {
  const r = spawnSync('git', ['-c', `core.hooksPath=${NULL_DEVICE}`, ...args], { cwd: repo, maxBuffer: MAX_BUFFER });
  if (r.error) throw r.error;
  if (r.status !== 0 && !allowFail) throw new Error(`git ${args[0]} failed (exit ${r.status})`);
  const buf = r.stdout ?? Buffer.alloc(0);
  return { status: r.status, out: buf.toString('utf8'), buf };
}

/** Uncommitted paths in the working tree, untracked files included, out/ and transcript/ left out. `code` is git's two-letter status. */
export function workingChanges(repo) {
  const r = git(repo, ['status', '--porcelain=v1', '-z', '--untracked-files=all', '--no-renames', '--', '.', ...EXCLUDED]);
  return r.out.split('\0').filter(Boolean).map((e) => ({ code: e.slice(0, 2), path: e.slice(3) }));
}

/** Parses NUL-separated `--raw -z` output into `{ path, status, oldMode, newMode }` entries. */
function parseRaw(text) {
  const tokens = text.split('\0');
  const changes = [];
  for (let i = 0; i < tokens.length; i++) {
    const meta = tokens[i];
    if (!meta.startsWith(':')) continue;
    const [oldMode, newMode, , , status] = meta.slice(1).split(' ');
    changes.push({ path: tokens[++i], status, oldMode, newMode });
  }
  return changes.filter((c) => c.path !== undefined);
}

/** Committed changes from `from` to `to`: `{ path, status, oldMode, newMode }` per file, renames off. */
export function committedChanges(repo, from, to) {
  return parseRaw(git(repo, ['diff', '--raw', '-z', '--no-renames', '--no-abbrev', from, to]).out);
}

/**
 * What one commit changes, against each parent (a root commit against the empty tree). Checked commit by commit, because
 * a net diff hides a path, link or token that a later commit removes again; the bundle still carries it.
 */
export function commitChanges(repo, sha) {
  return parseRaw(git(repo, ['diff-tree', '-r', '-z', '--raw', '--no-renames', '--no-abbrev', '--no-commit-id', '-m', '--root', sha]).out);
}

/**
 * Why a committed change may not travel in a checkpoint, or null. Symlinks are refused; so is any mode change that
 * touches an executable bit, since the factory never ships a new executable.
 */
export function committedModeProblem(change) {
  if (change.newMode === '120000') return `a symlink is committed: ${change.path}`;
  if (change.oldMode !== change.newMode && (change.oldMode === '100755' || change.newMode === '100755')) {
    return `an executable mode changes: ${change.path}`;
  }
  return null;
}

/** Why an uncommitted patch may not travel, or null: a symlink or an executable mode in its header lines. */
export function patchModeProblem(text) {
  if (/^(?:new file mode|new mode|old mode) 120000$/m.test(text)) return 'a symlink is in the uncommitted changes';
  if (/^(?:new file mode|new mode|old mode) 100755$/m.test(text)) return 'an executable mode is in the uncommitted changes';
  return null;
}

/** The pin recorded at run start (pins.json), reduced to brief, plan and amendments, each `{ id, sha256 }`. */
export function contractOf(pins) {
  if (!pins || typeof pins !== 'object' || !Object.keys(pins).length) return {};
  const pin = (p) => (p && Number.isInteger(p.id) && /^[0-9a-f]{64}$/.test(p.sha256) ? { id: p.id, sha256: p.sha256 } : null);
  return {
    brief: pin(pins.brief),
    plan: pin(pins.plan),
    amendments: (Array.isArray(pins.amendments) ? pins.amendments : []).map(pin).filter(Boolean).slice(0, 50),
  };
}

/** Commits from `from` to HEAD, newest first, as `{ sha, subject }`. */
function commitsBetween(repo, from) {
  const lines = git(repo, ['log', '--format=%H%x1f%s', `${from}..HEAD`]).out.split('\n').filter(Boolean);
  return lines.map((l) => { const [sha, ...rest] = l.split('\x1f'); return { sha, subject: rest.join('\x1f') }; });
}

/**
 * Capture the agent's unfinished work into `out`. `branch` comes from the wake (never from the agent's result). Returns
 * `{ written, reason, ... }`. Writes nothing when the run ended with a `ready` result (not a checkpoint) or changed
 * nothing. Refusals write `not-kept.json` with the reason and nothing else.
 */
export function captureCheckpoint({ repo, out, agent, runId = null, hop = null, round = 0, subject = {}, branch, result = null, ended = {}, pins = {}, limits = LIMITS, createdAt = new Date().toISOString() }) {
  const status = checkpointStatus({ result, ended });
  if (status === null) return { written: false, reason: 'a ready result is not a checkpoint: it is published, or kept by the publication path' };
  try {
    return capture({ repo, out, agent, runId, hop, round, subject, branch, status, result, pins, limits, createdAt });
  } catch (e) {
    const reason = e instanceof Refused ? e.message : `capture failed: ${String(e?.message ?? e).split('\n')[0].slice(0, 200)}`;
    // Nothing is kept: whatever was cut before the refusal is removed, and only the reason stays.
    for (const f of ['branch.bundle', 'uncommitted.patch', 'manifest.json']) rmSync(join(out, f), { force: true });
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, 'not-kept.json'), JSON.stringify({ status, reason: reason.slice(0, 300), at: createdAt }, null, 2));
    return { written: false, reason };
  }
}

function capture({ repo, out, agent, runId, hop, round, subject, branch, status, result, pins, limits, createdAt }) {
  // The branch must be one this agent may publish: the same rule the trusted push uses.
  const plan = pushPlan(agent, { status: 'ready', branch }, subject);
  if (!plan) throw new Refused(`branch ${branch} is not one this agent may publish`);
  const ref = `refs/heads/${plan.local}`;
  const head = git(repo, ['rev-parse', '--verify', 'HEAD^{commit}']).out.trim();
  const hasBranch = git(repo, ['rev-parse', '-q', '--verify', ref], { allowFail: true }).status === 0;
  if (hasBranch && git(repo, ['rev-parse', ref]).out.trim() !== head) throw new Refused('the checkout is not the working branch');
  const ahead = git(repo, ['rev-list', 'HEAD', '--not', '--remotes=origin']).out.split('\n').filter(Boolean);
  if (ahead.length && !hasBranch) throw new Refused('commits are not on the working branch');
  // The commit the run started from: the parent of its oldest new commit, or HEAD when nothing is new.
  const runBase = ahead.length ? git(repo, ['rev-parse', `${ahead[ahead.length - 1]}^`]).out.trim() : head;
  const changes = workingChanges(repo);
  const dirty = changes.length > 0;
  if (!shouldPreserve(agent, { commitsAhead: ahead.length, dirty })) return { written: false, reason: 'no changes to keep' };
  mkdirSync(out, { recursive: true });

  // Commits: the newest ones that fit the caps. `prereq` is the commit the bundle needs in the receiving repo.
  let kept = [];
  let prereq = null;
  let truncation = null;
  let bundleBytes = 0;
  let bundleSha = null;
  if (ahead.length) {
    const merges = git(repo, ['rev-list', '--merges', 'HEAD', '--not', '--remotes=origin']).out.trim() !== '';
    let count = Math.min(ahead.length, limits.bundleCommits);
    if (ahead.length > limits.bundleCommits) truncation = `more than ${limits.bundleCommits} commits; kept the newest ${count}`;
    const bundlePath = join(out, 'branch.bundle');
    mkdirSync(out, { recursive: true });
    for (;;) {
      if (count === 0) throw new Refused(`the bundle is over ${limits.bundleBytes} bytes even with one commit`);
      if (count < ahead.length && merges) throw new Refused('the commits are not linear, so a partial bundle cannot be cut');
      prereq = count === ahead.length ? runBase : ahead[count];
      git(repo, ['bundle', 'create', bundlePath, ref, '--not', prereq]);
      bundleBytes = statSync(bundlePath).size;
      if (bundleBytes <= limits.bundleBytes) break;
      count = Math.floor(count / 2);
      truncation = `the bundle is over ${limits.bundleBytes} bytes; kept the newest ${count}`;
    }
    git(repo, ['bundle', 'verify', bundlePath]);
    kept = ahead.slice(0, count);
    if (count < ahead.length) truncation = truncation ?? `kept the newest ${count}`;
    bundleSha = sha256(readFileSync(bundlePath));
  }
  const fromSha = prereq ?? head;
  const commits = commitsBetween(repo, fromSha);

  // Paths: refused for agents, or a symlink or executable mode, mean nothing is kept. Every commit the bundle carries is
  // checked, not only the net diff: a path added by one commit and removed by a later one still travels in the bundle.
  const committed = ahead.length ? committedChanges(repo, fromSha, head) : [];
  for (const c of committed) {
    const why = refusePath(c.path, agent) ?? committedModeProblem(c);
    if (why) throw new Refused(why);
  }
  for (const commit of commits) {
    for (const c of commitChanges(repo, commit.sha)) {
      const why = refusePath(c.path, agent) ?? committedModeProblem(c);
      if (why) throw new Refused(`${why} (in commit ${commit.sha.slice(0, 12)})`);
    }
  }
  for (const c of changes) {
    const why = refusePath(c.path, agent);
    if (why) throw new Refused(why);
  }

  // The uncommitted patch: tracked changes against HEAD, then each untracked file as a new file.
  let patch = null;
  if (dirty) {
    const parts = [git(repo, ['diff', '--binary', '--no-ext-diff', '--no-renames', 'HEAD', '--', '.', ...EXCLUDED]).buf];
    for (const c of changes.filter((x) => x.code === '??')) {
      if (lstatSync(join(repo, c.path)).isSymbolicLink()) throw new Refused(`a symlink is untracked: ${c.path}`);
      parts.push(git(repo, ['diff', '--binary', '--no-index', '--', NULL_DEVICE, c.path], { allowFail: true }).buf);
    }
    patch = Buffer.concat(parts);
    if (patch.length > limits.patchBytes) throw new Refused(`the uncommitted patch is over ${limits.patchBytes} bytes`);
    const why = patchModeProblem(patch.toString('utf8'));
    if (why) throw new Refused(why);
  }

  // The secret scan covers every commit the bundle carries, its messages and every line it added or removed (so a token
  // that a later commit deleted is still found), the uncommitted diff as text, and the raw bytes of untracked files.
  // `--text` stops git from hiding binary content from the scan.
  const text = [
    commits.length ? git(repo, ['log', '-p', '--text', '--no-ext-diff', '--no-renames', '-m', '--root', '--format=%B', `${fromSha}..HEAD`]).out : '',
    dirty ? git(repo, ['diff', '--text', '--no-ext-diff', '--no-renames', 'HEAD', '--', '.', ...EXCLUDED]).out : '',
    ...changes.filter((c) => c.code === '??').map((c) => readFileSync(join(repo, c.path)).toString('latin1')),
    patch ? patch.toString('latin1') : '',
  ].join('\n');
  const hits = scanSecrets(text);
  if (hits.length) throw new Refused(`a secret-looking value (${hits.join(', ')}) was found; nothing is kept`);

  const patchPath = join(out, 'uncommitted.patch');
  if (patch) writeFileSync(patchPath, patch);
  const patchSha = patch ? sha256(patch) : null;
  const diffstat = ahead.length ? git(repo, ['diff', '--shortstat', fromSha, head]).out.trim() : '';
  const files = [
    ...committed.map((c) => ({ path: c.path, status: c.status })),
    ...changes.map((c) => ({ path: c.path, status: `uncommitted:${c.code.trim()}` })),
  ];
  const progress = progressFrom({
    agent, status, result,
    facts: { subjects: commits.map((c) => c.subject), diffstat, uncommitted: changes.length },
  });
  const manifest = buildManifest({
    runId, agent, hop, round, subject, baseSha: runBase, prerequisiteSha: prereq,
    tipSha: head, branch: plan.local, commits,
    commitsTotal: ahead.length, files, contract: contractOf(pins), status, progress,
    bundleSha256: bundleSha, patchSha256: patchSha, truncated: truncation !== null, truncation, createdAt,
  });
  writeFileSync(join(out, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  return {
    written: true, status, commits: kept.length, commitsTotal: ahead.length, files: files.length,
    uncommitted: dirty, truncated: truncation !== null, truncation, bundleBytes, patchBytes: patch ? patch.length : 0,
  };
}
