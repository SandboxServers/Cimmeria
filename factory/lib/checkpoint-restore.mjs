// Checkpoint restore (#91, part 2b-ii): the agent-side step that puts a validated checkpoint back into the checkout
// before the implementer runs. It runs in the same job, after checkpoint-resolve has validated the chosen checkpoint
// (seal, bundle, base, contract pin, subject, patch) and before the agent starts. It re-checks only what the resolver
// did not see on this checkout: the bundle and patch bytes against the manifest's hashes, that the tree is clean, and
// that the PR head has not moved. Then it fetches the bundle's branch, points the branch at the checkpoint tip and
// applies the uncommitted patch to the working tree, unstaged.
//
// A checkpoint is evidence only. Restoring it publishes nothing, adds no trigger, and does not reset the hop count.
// Every failure leaves the checkout as it was found and reports a reason, so the run starts fresh instead.
// It never uses `git clean`: `out/` (the run's own files) must survive.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gitDeps } from './checkpoint-resolve.mjs';

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

const git = (repo, args, extra = {}) => spawnSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], {
  cwd: repo, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...extra,
});

const text = (r) => (r.stderr || r.stdout || 'failed').trim().split('\n').slice(0, 2).join(' ').slice(0, 300);

const strings = (x) => (Array.isArray(x) ? x.filter((s) => typeof s === 'string') : []);

/**
 * What the checkpointed run said about its own work (#91): the progress summary, whether it gave a structured result,
 * and its lists. The manifest was sealed and its lists were capped when it was captured, so these are copied as data.
 * The prompt caps and fences them again before the model reads them. They go on `resume`, never into run.json's
 * `resumed_from`, which records only the facts of the restore.
 */
function priorFrom(m) {
  return {
    status: typeof m.status === 'string' ? m.status : null,
    progress_summary: typeof m.progress?.summary === 'string' ? m.progress.summary : '',
    agent_gave_result: m.progress?.agent_gave_result === true,
    remaining_criteria: strings(m.remaining_criteria),
    tests_run: strings(m.tests_run),
    open_decisions: strings(m.open_decisions),
  };
}

/**
 * Restore the chosen checkpoint into `repo`. `chosen` is the resolver's pick: { pointer, dir, manifest, action,
 * changed, drift }. Returns { ok:true, resumed, prior, saved_commits, patch } or { ok:false, step, reason }.
 * `resumed` is the restore's facts (run.json); `prior` is the run's own account of its work (the resume prompt).
 * On failure the checkout is put back to where it was.
 */
export function restoreCheckpoint({ chosen, subject = {}, repo, deps }) {
  const fail = (step, reason) => ({ ok: false, step, reason });
  const d = deps ?? gitDeps(repo);
  if (!chosen?.manifest || !chosen.dir || !chosen.pointer) return fail('resolution', 'no checkpoint was chosen');
  if (chosen.action !== 'resume' && chosen.action !== 'restore-start') {
    return fail('contract', `the decision is ${chosen.action}, not a restore`);
  }
  const m = chosen.manifest;
  if (m.truncated === true) return fail('truncated', 'checkpoint is truncated: surfaced to a human, never resumed automatically');

  // Bytes on disk against the sealed manifest. The seal itself was checked by the resolver in this same job.
  let bundle;
  try { bundle = readFileSync(join(chosen.dir, 'branch.bundle')); } catch { return fail('integrity', 'bundle is missing'); }
  if (sha256(bundle) !== m.bundle_sha256) return fail('integrity', 'bundle hash does not match the manifest');
  const patchPath = join(chosen.dir, 'uncommitted.patch');
  let patchBytes = null;
  if (m.patch_sha256) {
    try { patchBytes = readFileSync(patchPath); } catch { return fail('integrity', 'patch is missing'); }
    if (sha256(patchBytes) !== m.patch_sha256) return fail('integrity', 'patch hash does not match the manifest');
  } else if (existsSync(patchPath)) {
    return fail('integrity', 'a patch is present that the manifest does not describe');
  }

  // The subject's checkout. A PR's branch must be the one the checkpoint was made on, at the head it started from.
  const branch = m.branch;
  if (subject.type === 'pr' && subject.headRef !== branch) return fail('branch', `checkpoint branch ${branch} is not the PR head branch`);
  const head = git(repo, ['rev-parse', '--verify', '-q', 'HEAD']);
  if (head.status !== 0) return fail('checkout', 'HEAD does not resolve');
  const headSha = head.stdout.trim();
  if (subject.type === 'pr' && headSha !== m.base_sha) {
    return fail('base', 'the PR head moved since the checkpoint: starting fresh from the PR head');
  }
  // Only the checkout's own state may be in the way. Anything else uncommitted means a human must look first.
  const dirty = git(repo, ['status', '--porcelain', '--untracked-files=all', '--', '.', ':(exclude)out', ':(exclude)transcript']);
  if (dirty.status !== 0) return fail('checkout', text(dirty));
  if (dirty.stdout.trim() !== '') return fail('checkout', 'the working tree is not clean: starting fresh');

  const sym = git(repo, ['symbolic-ref', '-q', '--short', 'HEAD']);
  const prior = { head: headSha, branch: sym.status === 0 ? sym.stdout.trim() : null };
  const putBack = () => {
    if (prior.branch) git(repo, ['switch', '-C', prior.branch, prior.head]);
    else git(repo, ['switch', '--detach', prior.head]);
  };

  // The bundle's commits come into this repository under a scratch ref, which is removed before returning.
  const f = d.fetchBundle(join(chosen.dir, 'branch.bundle'), branch);
  if (!f.ref) return fail('bundle', `could not fetch the bundle: ${f.error}`);
  try {
    if (f.sha !== m.tip_sha) return fail('bundle', 'the fetched tip does not match tip_sha');
    const anc = git(repo, ['merge-base', '--is-ancestor', m.base_sha, m.tip_sha]);
    if (anc.status !== 0) return fail('base', 'the checkpoint tip does not descend from its base');
    const count = git(repo, ['rev-list', '--count', `${m.base_sha}..${m.tip_sha}`]);
    if (count.status !== 0) return fail('bundle', text(count));

    const sw = git(repo, ['switch', '-C', branch, m.tip_sha]);
    if (sw.status !== 0) return fail('switch', text(sw));

    if (patchBytes) {
      const chk = git(repo, ['apply', '--check', patchPath]);
      if (chk.status !== 0) { putBack(); return fail('patch', `the uncommitted patch does not apply: ${text(chk)}`); }
      const ap = git(repo, ['apply', patchPath]);
      if (ap.status !== 0) { putBack(); return fail('patch', `the uncommitted patch failed to apply: ${text(ap)}`); }
    }
    return {
      ok: true,
      resumed: {
        run: String(chosen.pointer.runId),
        artifact: chosen.pointer.artifact,
        action: chosen.action,
        changed: chosen.changed ?? [],
        drift: chosen.drift ?? [],
      },
      prior: priorFrom(m),
      saved_commits: Number(count.stdout.trim()),
      patch: patchBytes !== null,
    };
  } finally {
    d.dropRef(f.ref);
  }
}
