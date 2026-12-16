// Pure checks for `republish --run N`. Each returns null when the republish may go on, or { outcome, reason }
// when it must stop. The CLI turns a refusal into a Refused error before anything reaches GitHub.
import { isPreserved, normalizeOutcome } from './outcome.mjs';

/** Written into the run's start comment once a republish has published, so a second republish of the same run is refused. */
export const republishedMarker = (runId) => `<!-- cimmeria-factory:republished run=${Number(runId)} -->`;

/** True when the start comment body already records a republish of this run. */
export function alreadyRepublished(body, runId) {
  return String(body ?? '').includes(republishedMarker(runId));
}

/**
 * The run.json kept with the preserved artifact. It is required: it is the only record that the publish failed
 * (an agent job's own run.json would show the agent's outcome, and that artifact expires before a human acts).
 */
export function runRefusal(run, runId) {
  if (!run) return { outcome: 'validation_failed', reason: 'the run kept no run.json' };
  const outcome = String(normalizeOutcome(run.outcome));
  if (!isPreserved(outcome)) return { outcome, reason: 'only a run whose publish failed can be republished' };
  if (String(run.run_id) !== String(runId)) return { outcome: 'validation_failed', reason: `the artifact is for run ${run.run_id}, not ${runId}` };
  return null;
}

/** Pushing a branch that changes .github/workflows/** needs the workflows permission, which the App may lack. */
export const WORKFLOW_PATH = /^\.github\/workflows\//;

export function workflowRefusal(changedPaths, { allowed = false } = {}) {
  const touched = changedPaths.filter((p) => WORKFLOW_PATH.test(p));
  if (touched.length === 0 || allowed) return null;
  return {
    outcome: 'permission_denied',
    reason: `the branch changes ${touched.slice(0, 5).join(', ')}; pushing workflow files needs the workflows permission. `
      + 'Grant it to the App, then set the repository variable FACTORY_CAN_WRITE_WORKFLOWS to true and run republish again.',
  };
}

/** The workflow switch is read from the environment only; the republish job passes it from a repository variable. */
export const workflowsAllowed = (env) => String(env.FACTORY_CAN_WRITE_WORKFLOWS ?? '').toLowerCase() === 'true';

/**
 * The telemetry record a republish writes. It costs nothing and makes no model call: the publish is the only work,
 * and the original run's record (publication_failed) is left as it was.
 */
export function republishedTelemetry({ agent, hop, event, subject, head, runId, runAttempt, runIdNow, now = new Date() }) {
  return {
    agent, hop, event,
    subject: { type: subject.type, number: subject.number, head_sha: head },
    run_id: Number(runIdNow ?? 0), run_attempt: Number(runAttempt ?? 1), started_at: now.toISOString(),
    wall_ms: 0, model_calls: 0, num_turns: 0, cost_usd: 0, usage: {}, outcome: 'completed', republished_from: Number(runId),
  };
}

/**
 * A claim older than this is stale: the republish job's timeout is 15 minutes, so a live job cannot still hold a claim
 * this old. A stale claim is refused unless a person passes --resume.
 */
export const REPUBLISH_STALE_MS = 30 * 60 * 1000;

/** Written into the start comment before a republish pushes or posts anything: a crash after this leaves it behind. */
export function republishingMarker(runId, { by, at, job }) {
  return `<!-- cimmeria-factory:republishing run=${Number(runId)} by=${by} at=${at} job=${job} -->`;
}

const claimsIn = /<!-- cimmeria-factory:republishing run=(\d+)([^>]*?)\s*-->/g;

/** The claim for this run in a body (the last one, if several), as { by, at, job } with null for a missing field; null when there is none. */
export function parseRepublishing(body, runId) {
  let found = null;
  for (const m of String(body ?? '').matchAll(claimsIn)) {
    if (Number(m[1]) !== Number(runId)) continue;
    const field = (k) => m[2].match(new RegExp(`(?:^|\\s)${k}=(\\S+)`))?.[1] ?? null;
    found = { by: field('by'), at: field('at'), job: field('job') };
  }
  return found;
}

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/**
 * The state of a run's republish claim, read from its start comment body:
 *   done         the body records a republish of this run (wins over any claim)
 *   none         no claim
 *   in_progress  a claim younger than staleAfterMs
 *   stale        a claim older than staleAfterMs, or one whose `at` is missing or malformed (never trusted as fresh)
 */
export function republishState(body, runId, now, staleAfterMs = REPUBLISH_STALE_MS) {
  if (alreadyRepublished(body, runId)) return 'done';
  const claim = parseRepublishing(body, runId);
  if (!claim) return 'none';
  if (!ISO_UTC.test(claim.at ?? '')) return 'stale';
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  const age = nowMs - Date.parse(claim.at);
  return age >= 0 && age < staleAfterMs ? 'in_progress' : 'stale';
}

/** The body with this run's claim (any earlier one) replaced by `claim` at the end. Other text is kept as it was. */
export function claimedBody(body, runId, claim) {
  const kept = String(body ?? '').replace(new RegExp(`<!-- cimmeria-factory:republishing run=${Number(runId)}(?=[\\s>])[^>]*?\\s*-->\\n?`, 'g'), '').replace(/\s+$/, '');
  return `${kept}${kept ? '\n\n' : ''}${republishingMarker(runId, claim)}`;
}

/** Hidden tag on each comment a republish posts, so a --resume can tell a comment that already landed from one that did not. */
export const republishEffectTag = (runId, index) => `<!-- cimmeria-factory:republish-effect run=${Number(runId)} i=${index} -->`;

/** Ops a --resume cannot prove landed and cannot safely post twice. A republish that plans one refuses to resume. */
export const NON_IDEMPOTENT_OPS = new Set(['review', 'replyThread', 'recordNits']);

/** null when every planned effect can be resumed; otherwise the refusal (blocked) naming the effect that cannot. */
export function resumeRefusal(effects) {
  const e = effects.find((x) => NON_IDEMPOTENT_OPS.has(x.op) || (x.op === 'createIssue' && !x.dedupe));
  if (!e) return null;
  return {
    outcome: 'blocked',
    reason: `--resume cannot tell whether the ${e.op} effect already landed, and it is not safe to post twice. `
      + 'Check GitHub by hand and finish the rest by hand; this run stays refused.',
  };
}
