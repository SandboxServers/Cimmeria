// Checkpoint GitHub side (#91, part 2b-i): the live `current` a resolver decides on, the resolve pass for one subject,
// and the pointer the apply job posts for a kept checkpoint. Every read is a GET. The only writes are the pointer
// comment, and the edits that supersede older pointers, made by `postPointer`. All of it takes `gh` as a parameter
// so tests can run it against a fake API.
import { CHECKPOINT_MARKER, KEEP_POINTERS, RETENTION_DAYS, pinFromContract, pointerComment, verifyManifest } from './checkpoint.mjs';
import { parsePointers, planRetention, resolveCheckpoint, supersededBody, gitDeps as realGitDeps } from './checkpoint-resolve.mjs';
import { findAmendments, isAmendment, resolveContract } from './contract.mjs';
import { factoryBotLogin, LABELS } from './config.mjs';
import { issueContext, linkedIssueNumber, resolveAmendPermissions } from './github.mjs';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, dirname, join } from 'node:path';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * A raw GitHub comment as the trusted-side checks read it: the author's login (a pointer counts only when it equals the
 * factory bot's login), the body, and the creation time (`created_at`, which `parsePointers` sorts by). `gh.paged` returns
 * the raw shape, so every list read here goes through this first.
 */
export function normaliseComment(c) {
  return {
    id: c?.id,
    author: c?.user?.login ?? c?.author,
    authorType: c?.user?.type ?? c?.authorType,
    body: c?.body ?? '',
    created_at: c?.created_at ?? c?.createdAt ?? '',
  };
}
// An artifact name is one directory name: no separators, no parent references, nothing a path could escape with.
export const SAFE_ARTIFACT = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

const existsFile = (p) => { try { return existsSync(p) && statSync(p).isFile(); } catch { return false; } };

/**
 * The directory one run's artifact is downloaded to: `<artifactsDir>/<run id>/<artifact>`. Each run has its own
 * directory, so two runs that share an artifact name (every implementer run uses the same one) never share a path.
 * Null when the run id or the artifact name is not safe to use as a path.
 */
export function checkpointDir(artifactsDir, runId, artifact) {
  if (!/^\d{1,20}$/.test(String(runId ?? '')) || !SAFE_ARTIFACT.test(String(artifact ?? '')) || String(artifact).includes('..')) return null;
  return join(artifactsDir, String(runId), String(artifact));
}

/**
 * The directory holding a pointer's checkpoint, or null. A directory already holding a manifest is used as it is;
 * otherwise `download(runId, artifact, dir)` fills it, and the directory counts only if the manifest is there after.
 */
export function loadCheckpointDir(artifactsDir, pointer, download = null) {
  const dir = checkpointDir(artifactsDir, pointer?.runId, pointer?.artifact);
  if (!dir) return null;
  if (existsFile(join(dir, 'manifest.json'))) return dir;
  if (!download) return null;
  download(String(pointer.runId), String(pointer.artifact), dir);
  return existsFile(join(dir, 'manifest.json')) ? dir : null;
}

/**
 * The real download: `gh run download <run> --name <artifact> --dir <dir>`, into the run's own directory. Returns
 * whether the download succeeded. Only the GitHub CLI runs here, with the job's read-only token.
 */
export function ghRunDownload(runId, artifact, dir) {
  const args = ['run', 'download', runId, '--name', artifact, '--dir', dir];
  const repo = process.env.GITHUB_REPOSITORY ?? '';
  if (/^[\w.-]+\/[\w.-]+$/.test(repo)) args.push('--repo', repo);
  mkdirSync(dir, { recursive: true });
  const r = spawnSync('gh', args, { cwd: process.cwd(), encoding: 'utf8', stdio: ['ignore', 'ignore', 'pipe'] });
  return !r.error && r.status === 0;
}

/**
 * The contract as it stands now, mapped onto the pins a checkpoint recorded (see restoreDecision). A contract that does
 * not resolve leaves the pins unset, so the decision refuses. Each amendment's author is checked for triage or higher
 * by the live permission, and a comment that is gone counts as not permitted.
 */
export async function liveContract(gh, ctx) {
  const live = resolveContract(ctx, {});
  if (!live.ok) return {};
  const perms = await resolveAmendPermissions(gh, ctx.comments);
  const denied = { allowed: false, permission: 'unknown' };
  const found = findAmendments(ctx, { canAmend: (c) => perms.get(c.author) ?? denied, bot: factoryBotLogin() });
  // The current pin stays authoritative: the live list is the pinned amendments (`live.amendments`, already checked
  // against their hashes) that are still live. An amendment added after approval but not yet pinned is not part of
  // the contract, so it is not a change; a pinned one that was withdrawn is.
  const liveIds = new Set(found.amendments.map((a) => Number(a.id)));
  const pinnedLive = (live.amendments ?? []).filter((a) => liveIds.has(Number(a.id))).map((a) => ({ id: a.id, sha256: a.sha256 }));
  const pin = pinFromContract({ brief: live.brief, plan: live.plan, amendments: pinnedLive });
  // Every amendment comment on the issue, keyed by its id as a string: the ids a checkpoint can record or the
  // live list can change. An id with no comment, or whose author the live check does not allow, stays unpermitted.
  const addedByTriagePlus = {};
  for (const c of ctx.comments ?? []) {
    if (!isAmendment(c.body ?? '')) continue;
    addedByTriagePlus[String(c.id)] = perms.get(c.author)?.allowed === true;
  }
  return { briefSha: pin.brief, planSha: pin.plan, amend: pin.amend ?? [], addedByTriagePlus };
}

/**
 * The live state of a subject: whether it is still open, the PR head (a PR only), whether spec:approved is set on the
 * issue it implements, and the live contract. An issue subject is its own issue; a PR subject's is the issue it links.
 */
export async function liveCurrent(gh, subject) {
  const number = subject?.number;
  let subjectOpen = false;
  let prHead;
  let issueNumber;
  if (subject?.type === 'pr') {
    const pr = await gh.req('GET', `/repos/{repo}/pulls/${number}`);
    subjectOpen = pr.state === 'open';
    prHead = pr.head?.sha;
    issueNumber = linkedIssueNumber(pr.body, pr.head?.ref);
  } else {
    const issue = await gh.req('GET', `/repos/{repo}/issues/${number}`);
    subjectOpen = issue.state === 'open';
    issueNumber = number;
  }
  let specApproved = false;
  let contract = {};
  if (Number.isInteger(issueNumber)) {
    const ctx = await issueContext(gh, issueNumber);
    specApproved = ctx.labels.includes(LABELS.specApproved);
    contract = await liveContract(gh, ctx);
  }
  return { subjectOpen, prHead, specApproved, contract };
}

/**
 * Resolve the checkpoint for a subject: its bot-posted pointers (newest first), the live state, and each pointer's
 * artifact, read from its run's directory under `artifactsDir` or downloaded there with `download`. Never throws: any
 * failure is a fresh start, recorded as the reason.
 */
export async function resolveForSubject({ gh, subject, artifactsDir, deps, defaultTip = null, bot = factoryBotLogin(), now = new Date(), download = null }) {
  try {
    const comments = (await gh.paged(`/repos/{repo}/issues/${subject.number}/comments`)).map(normaliseComment);
    const pointers = parsePointers(comments, { bot, now });
    if (pointers.length === 0) return { chosen: null, skipped: [] };
    const current = await liveCurrent(gh, subject);
    return resolveCheckpoint({
      pointers,
      load: (p) => loadCheckpointDir(artifactsDir, p, download),
      subject,
      defaultTip,
      current,
      deps: deps ?? realGitDeps(process.cwd()),
      now,
    });
  } catch (e) {
    return { chosen: null, skipped: [{ run: null, step: 'resolve', reason: `could not resolve: ${String(e?.message ?? e).split('\n')[0].slice(0, 200)}` }] };
  }
}

/**
 * The resolver's pick, read back from a resolution file for `restoreCheckpoint` (#91, part 2b-ii). The artifact
 * directory the pick names is read again and its seal checked, and its run id and artifact name must match the file.
 * Returns the chosen shape `restoreCheckpoint` takes, or null when the artifact no longer verifies.
 */
export function chosenFromResolution(resolution) {
  const c = resolution?.chosen;
  if (!c || typeof c !== 'object' || typeof c.dir !== 'string' || !c.dir) return null;
  const artifact = String(c.artifact ?? '');
  const dir = c.dir;
  const runDir = dirname(dir);
  if (!SAFE_ARTIFACT.test(artifact) || basename(dir) !== artifact || basename(runDir) !== String(c.run)) return null;
  if (!existsFile(join(dir, 'manifest.json'))) return null;
  let manifest;
  try { manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')); } catch { return null; }
  if (!verifyManifest(manifest) || String(manifest.run_id) !== String(c.run)) return null;
  return {
    pointer: { runId: String(c.run), artifact },
    dir,
    manifest,
    action: c.action,
    changed: Array.isArray(c.changed) ? c.changed : [],
    drift: Array.isArray(c.drift) ? c.drift : [],
  };
}

/** The calendar day (UTC, YYYY-MM-DD) a pointer expires: RETENTION_DAYS after the checkpoint was made. Null if unreadable. */
export function expiryOf(createdAt, days = RETENTION_DAYS) {
  const t = Date.parse(String(createdAt ?? ''));
  return Number.isFinite(t) ? new Date(t + days * DAY_MS).toISOString().slice(0, 10) : null;
}

/**
 * Decide whether a kept checkpoint gets a pointer, from its manifest alone. `notKept` is true when capture refused.
 * The manifest must be sealed, belong to this subject and agent, and (when the run id is known) to this run.
 */
export function pointerFor({ manifest, notKept = false, subject, agent, runId = null }) {
  if (notKept) return { ok: false, reason: 'capture refused: no checkpoint was kept' };
  if (!manifest || typeof manifest !== 'object') return { ok: false, reason: 'no manifest' };
  if (!verifyManifest(manifest)) return { ok: false, reason: 'manifest integrity check failed' };
  if (manifest.agent !== agent) return { ok: false, reason: `manifest agent ${manifest.agent} is not ${agent}` };
  if (manifest.subject?.type !== subject?.type || manifest.subject?.number !== subject?.number) {
    return { ok: false, reason: 'manifest subject does not match the wake subject' };
  }
  if (runId !== null && runId !== undefined && runId !== '' && String(manifest.run_id) !== String(runId)) {
    return { ok: false, reason: 'manifest run does not match this run' };
  }
  const expires = expiryOf(manifest.created_at);
  if (!expires) return { ok: false, reason: 'manifest created_at is not a date' };
  return { ok: true, runId: String(manifest.run_id), integrity: manifest.integrity, expires, truncated: manifest.truncated === true };
}

/**
 * Post the bot pointer for a kept checkpoint on its subject, then keep the newest KEEP_POINTERS live and edit the
 * rest to superseded. Idempotent: a run that already has a bot pointer is not posted twice. A truncated checkpoint
 * is surfaced in the pointer for a human, and is never resumed (the resolver refuses it).
 */
export async function postPointer({ gh, subject, manifest, notKept = false, agent, artifact, runId = null, bot = factoryBotLogin(), now = new Date() }) {
  const plan = pointerFor({ manifest, notKept, subject, agent, runId });
  if (!plan.ok) return { posted: false, superseded: [], reason: plan.reason };
  const path = `/repos/{repo}/issues/${subject.number}/comments`;
  const before = (await gh.paged(path)).map(normaliseComment);
  // Only the factory bot's own pointer for this run counts: a third-party bot or a human who pastes the marker does not.
  const already = before.some((c) => c?.author === bot && (CHECKPOINT_MARKER.exec(String(c.body ?? ''))?.[1] === plan.runId));
  if (!already) {
    const lines = [pointerComment({ runId: plan.runId, artifact, integrity: plan.integrity, expires: plan.expires })];
    if (plan.truncated) lines.push(`Checkpoint for run ${plan.runId} is truncated. Surfaced for a human to read: it is never resumed automatically.`);
    await gh.req('POST', path, { body: lines.join('\n') });
  }
  const after = (await gh.paged(path)).map(normaliseComment);
  const { supersede } = planRetention(parsePointers(after, { bot, now }), KEEP_POINTERS);
  for (const p of supersede) {
    await gh.req('PATCH', `/repos/{repo}/issues/comments/${p.commentId}`, { body: supersededBody(p.runId) });
  }
  return { posted: !already, superseded: supersede.map((p) => p.runId), reason: already ? 'pointer already posted for this run' : null };
}
