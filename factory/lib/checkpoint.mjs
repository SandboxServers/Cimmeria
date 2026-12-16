// Checkpoints: what an implementer leaves behind when its run ends without a published, ready result
// (blocked, interrupted, or out of budget). Pure functions only: git capture and GitHub writes live elsewhere.
//
// A checkpoint is evidence, never publication authority. It is a starting point for a later run and is
// restored only when the contract rules below allow it. The current pin always stays authoritative.
import { createHash } from 'node:crypto';
import { IMPLEMENTERS } from './effects.mjs';
import { RUNNER_CONFIG_PATHS } from './config.mjs';
import { WORKFLOW_PATH } from './republish.mjs';

export const LIMITS = Object.freeze({
  bundleBytes: 25 * 1024 * 1024,
  bundleCommits: 200,
  patchBytes: 512 * 1024,
  progressChars: 8000,
});
export const RETENTION_DAYS = 30;
export const KEEP_POINTERS = 5;

export const CHECKPOINT_MARKER = /<!-- cimmeria-factory:checkpoint run=(\S+) artifact=(\S+) integrity=([0-9a-f]{64}) -->/;

/** Only implementers can leave a checkpoint, and only when there is work to keep: commits ahead of base or a dirty tree. */
export function shouldPreserve(agent, { commitsAhead = 0, dirty = false } = {}) {
  return IMPLEMENTERS.includes(agent) && (commitsAhead > 0 || dirty === true);
}

// Matched case-insensitively: the workstation is Windows, where `.GitHub` and `.github` are the same folder.
const ci = (re) => new RegExp(re.source, 'i');
const WORKFLOW = ci(WORKFLOW_PATH);
const STORY = ci(/^Content\/Data\/Story\//);
const BINARY = /\.(uasset|umap)$/i;
const RUNNER_CONFIG = RUNNER_CONFIG_PATHS.map(ci);

/**
 * The repo-relative form of a path from a patch or bundle, as Windows would resolve it: backslashes become slashes,
 * `.` and empty segments go, a trailing dot or space on a segment goes (`.github.` is `.github` there), and a
 * `:stream` suffix goes (`x.uasset:stream` is `x.uasset`). `escapes` is true for absolute paths, drive letters,
 * `..` (or any dots-only segment), and empty paths.
 */
export function normalisePath(path) {
  const raw = String(path ?? '').replace(/\\/g, '/');
  const segments = raw.split('/').filter((s) => s !== '' && s !== '.');
  const escapes = raw.startsWith('/') || segments.length === 0 || /^[A-Za-z]:$/.test(segments[0])
    || segments.some((s) => /^[. ]+$/.test(s));
  const clean = segments.map((s) => s.split(':')[0].replace(/[. ]+$/, '')).filter((s) => s !== '');
  return { path: clean.join('/'), escapes };
}

/** Why a path may not travel in a checkpoint patch, or null when it may. Story CSVs are refused for everyone but story-writer. */
export function refusePath(path, agent = '') {
  const { path: p, escapes } = normalisePath(path);
  if (escapes) return `path leaves the repository: ${String(path)}`;
  if (WORKFLOW.test(p)) return `workflow files are never carried in a checkpoint: ${p}`;
  if (RUNNER_CONFIG.some((re) => re.test(p))) return `runner setup is never carried in a checkpoint: ${p}`;
  if (BINARY.test(p)) return `binary assets are edited only in the editor: ${p}`;
  if (STORY.test(p) && agent !== 'story-writer') return `story data is written only by story-writer: ${p}`;
  return null;
}

const SECRET_PATTERNS = [
  ['github token', /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b/],
  ['github fine-grained token', /\bgithub_pat_[A-Za-z0-9_]{60,}\b/],
  ['aws access key', /\bAKIA[0-9A-Z]{16}\b/],
  ['private key block', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
  ['slack token', /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/],
];

/** Names of the secret patterns found in `text`. An empty list means the scan found nothing; it is not a guarantee. */
export function scanSecrets(text) {
  const s = String(text ?? '');
  return SECRET_PATTERNS.filter(([, re]) => re.test(s)).map(([name]) => name);
}

/** Stable JSON: keys sorted at every depth, so the same content always hashes the same. */
export function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().filter((k) => value[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

/** Integrity hash over the manifest without its own `integrity` field. */
export function integrityOf(manifest) {
  const { integrity, ...rest } = manifest;
  return createHash('sha256').update(canonical(rest)).digest('hex');
}

/** Seal a manifest: the returned object carries `integrity`, and verifying recomputes it. */
export function sealManifest(manifest) {
  return { ...manifest, integrity: integrityOf(manifest) };
}

export function verifyManifest(manifest) {
  return Boolean(manifest && typeof manifest.integrity === 'string' && manifest.integrity === integrityOf(manifest));
}

/** The mechanical summary used when an agent ended without giving a result. It says so plainly; it does not claim progress. */
export function mechanicalSummary(agent, outcome) {
  return `${agent} ended with outcome \`${outcome}\` and gave no structured result. This checkpoint records the commits and tree it left, not an account of its work.`;
}

/** The pointer comment posted on the subject. It names the artifact and the integrity hash, and carries no content. */
export function pointerComment({ runId, artifact, integrity, expires }) {
  return [
    `<!-- cimmeria-factory:checkpoint run=${runId} artifact=${artifact} integrity=${integrity} -->`,
    `Checkpoint saved for run ${runId}. Artifact \`${artifact}\` (integrity \`${integrity.slice(0, 12)}\`) expires ${expires}.`,
    'A checkpoint is evidence only. It confers no publication authority and is restored only under the contract rules.',
  ].join('\n');
}

const isPin = (v) => typeof v === 'string' && v.length > 0;

/**
 * The restore-decision pin for a pins.json contract record `{brief:{id,sha256}, plan:{id,sha256}|null,
 * amendments:[{id,sha256}]}`. Each pin becomes `id:sha`. A contract with no plan (plan null) becomes the sentinel
 * `none`, so "no plan" is an explicit pin and matches only "no plan". A missing key stays missing and refuses.
 */
export function pinFromContract(contract) {
  if (!contract || typeof contract !== 'object') return {};
  const pair = (p) => (p && (Number.isInteger(p.id) || typeof p.id === 'string') && typeof p.sha256 === 'string' ? `${p.id}:${p.sha256}` : undefined);
  let plan;
  if ('plan' in contract) plan = contract.plan === null ? 'none' : pair(contract.plan);
  return {
    brief: pair(contract.brief),
    plan,
    amend: (Array.isArray(contract.amendments) ? contract.amendments : []).map(pair).filter(Boolean),
  };
}

/** Amendment entries are `id:sha`. Maps each id to its sorted shas, so an edited amendment shows as changed. */
function amendmentsById(entries) {
  const byId = new Map();
  for (const entry of entries ?? []) {
    const [id, ...rest] = String(entry).split(':');
    byId.set(id, [...(byId.get(id) ?? []), rest.join(':')].sort());
  }
  return byId;
}

/** Ids of amendments that were added, changed or withdrawn between the recorded and the current pin. Computed here, never supplied. */
export function changedAmendmentIds(recorded, current) {
  const before = amendmentsById(recorded);
  const after = amendmentsById(current);
  const ids = new Set([...before.keys(), ...after.keys()]);
  return [...ids].filter((id) => (before.get(id) ?? []).join('|') !== (after.get(id) ?? []).join('|')).sort();
}

/**
 * The contract decision for restoring a checkpoint (brief §4, amendment 7757627654).
 * 1. Identical pin: resume after validation. Both pins must be present and equal; a missing pin refuses.
 * 2. Brief and plan unchanged, amendments added, changed or withdrawn: restore as a starting point only, and only
 *    if the caller reports every changed amendment as added by someone with triage or higher, through
 *    `current.addedByTriagePlus` (amendment id → boolean, from the live permission check). The current pin stays
 *    authoritative. The changed ids come from the two amendment lists, not from the caller.
 * 3. Brief or plan edited, spec:approved gone, or integrity or bundle checks failing: refuse.
 */
export function restoreDecision({ manifest, current }) {
  if (!verifyManifest(manifest)) return { action: 'refuse', reason: 'checkpoint integrity check failed' };
  if (!current || current.specApproved !== true) return { action: 'refuse', reason: 'spec:approved is no longer set' };
  // A manifest written by the capture step carries `contract` (the pins.json record); older or hand-made fixtures carry `pin`.
  const recorded = manifest.contract !== undefined ? pinFromContract(manifest.contract) : manifest.pin;
  if (!isPin(recorded?.brief) || !isPin(recorded?.plan) || !isPin(current.briefSha) || !isPin(current.planSha)) {
    return { action: 'refuse', reason: 'the brief or plan pin is missing from the checkpoint or the current contract' };
  }
  if (current.briefSha !== recorded.brief || current.planSha !== recorded.plan) {
    return { action: 'refuse', reason: 'the brief or plan was edited since the checkpoint' };
  }
  if (current.bundleOk !== true) return { action: 'refuse', reason: 'the bundle check failed' };
  const changed = changedAmendmentIds(recorded.amend, current.amend);
  if (changed.length === 0) return { action: 'resume', reason: 'pin unchanged' };
  const permitted = current.addedByTriagePlus ?? {};
  const unpermitted = changed.filter((id) => permitted[id] !== true);
  if (unpermitted.length > 0) {
    return { action: 'refuse', reason: `amendment(s) ${unpermitted.join(', ')} were not added by triage or higher` };
  }
  return {
    action: 'restore-start',
    reason: `amendments changed (${changed.join(', ')}); restore as a starting point only, the current pin stays authoritative`,
    changed,
  };
}

/** Claude's run subtypes that mean the run used up its turns or its budget. */
export const BUDGET_SUBTYPES = Object.freeze(['error_max_turns', 'error_max_budget_usd']);

/** Caps on the agent-written lists a checkpoint carries: they are data, length-capped, never instructions. */
export const LIST_CAPS = Object.freeze({ items: 50, itemChars: 500, subjectChars: 200 });

/**
 * Why a run ended, as a manifest status, or null when there is no checkpoint to keep. A `ready` result is not a
 * checkpoint: it is published, or its push fails and the #88 preserved artifact covers it. `ended` is what the
 * workflow knows: `outcome` (cancelled, failure, success), `subtype` and `exit` from out/run-end.json.
 */
export function checkpointStatus({ result = null, ended = {} } = {}) {
  if (result) return result.status === 'ready' ? null : 'blocked';
  if (BUDGET_SUBTYPES.includes(ended?.subtype)) return 'budget_exhausted';
  if (ended?.outcome === 'cancelled') return 'timed_out';
  if (ended?.outcome === 'failure' || (Number.isInteger(ended?.exit) && ended.exit !== 0)) return 'agent_failed';
  return 'no_result';
}

/** Strings from an agent or a commit, filtered and capped. Anything that is not a string is dropped. */
export function capList(items, { count = LIST_CAPS.items, chars = LIST_CAPS.itemChars } = {}) {
  return (Array.isArray(items) ? items : []).filter((x) => typeof x === 'string').slice(0, count).map((x) => x.slice(0, chars));
}

/**
 * The progress fields of a checkpoint. With a result they come from the agent (capped). Without one they are a
 * mechanical summary of facts the factory can check: commit subjects, the diffstat and uncommitted paths. The
 * factory never asks a model to write them, and the summary says plainly that the agent gave no summary.
 */
export function progressFrom({ agent, status, result = null, facts = {} } = {}) {
  if (result) {
    return {
      progress: { summary: String(result.body_markdown ?? '').slice(0, LIMITS.progressChars), agent_gave_result: true },
      remaining_criteria: capList(result.remaining_criteria),
      tests_run: capList(result.tests_run),
      open_decisions: capList(result.open_decisions),
    };
  }
  const lines = [mechanicalSummary(agent, status)];
  const subjects = capList(facts.subjects, { chars: LIST_CAPS.subjectChars });
  if (subjects.length) lines.push('Commits (newest first):', ...subjects.map((s) => `- ${s}`));
  if (facts.diffstat) lines.push(`Diffstat: ${String(facts.diffstat).slice(0, 300)}`);
  if (facts.uncommitted > 0) lines.push(`Uncommitted: ${facts.uncommitted} path(s) in the working tree.`);
  lines.push('No acceptance criteria were checked against these commits: the factory does not read them at capture.');
  return {
    progress: { summary: lines.join('\n').slice(0, LIMITS.progressChars), agent_gave_result: false },
    remaining_criteria: [],
    tests_run: [],
    open_decisions: [],
  };
}

/**
 * The sealed manifest (brief §2). The caller supplies facts it has checked: shas, the file lists, the two file
 * hashes and `progress`, which is the whole progressFrom result. `contract` is the pins.json record: brief, plan and
 * amendments, each `{ id, sha256 }`. The branch is the wake's, never the agent's result.
 */
export function buildManifest({
  runId = null, agent, hop = null, round = 0, subject = {}, baseSha, prerequisiteSha, tipSha, branch,
  commits = [], commitsTotal = commits.length, files = [], contract = {}, status, progress,
  bundleSha256 = null, patchSha256 = null,
  truncated = false, truncation = null, createdAt = new Date().toISOString(),
}) {
  return sealManifest({
    v: 1,
    run_id: runId === null ? null : String(runId),
    agent,
    hop: Number.isInteger(hop) ? hop : null,
    round: Number.isInteger(round) ? round : 0,
    subject: { type: subject.type ?? null, number: Number.isInteger(subject.number) ? subject.number : null },
    base_sha: baseSha,
    prerequisite_sha: prerequisiteSha,
    tip_sha: tipSha,
    branch,
    commits: commits.map((c) => ({ sha: c.sha, subject: String(c.subject ?? '').slice(0, LIST_CAPS.subjectChars) })),
    commits_total: commitsTotal,
    files: files.map((f) => ({ path: String(f.path), status: String(f.status) })),
    contract: contract ?? {},
    status,
    progress: progress.progress,
    remaining_criteria: progress.remaining_criteria,
    tests_run: progress.tests_run,
    open_decisions: progress.open_decisions,
    bundle_sha256: bundleSha256,
    patch_sha256: patchSha256,
    truncated: truncated === true,
    truncation,
    created_at: createdAt,
  });
}
