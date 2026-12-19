// Incremental review, part 2a-i (#122): the GitHub reads and the record write that feed review-round.mjs.
// Every function takes an injected `gh` client (req, paged, gql, repo), so tests run with a fake. Nothing here is
// called by cmdRun or cmdApply yet, and with INCREMENTAL_REVIEW_ENABLED false reviewRoundContext makes no calls.
// Design and trigger list: docs/factory.md#incremental-review.

import { factoryBotLogin, INCREMENTAL_REVIEW_ENABLED, REVIEW_BOUNDARY_PATHS, INCREMENTAL_THRESHOLDS } from './config.mjs';
import { readThreads } from './github.mjs';
import { ownerOf, threadText } from './threads.mjs';
import {
  buildRecord, decideReviewMode, incrementalPackage, pinHashes, readRecord, recordCommentId, RECORD_MAX_CHARS,
} from './review-round.mjs';

/** Is `ancestor` an ancestor of `head`? A 404 (an unknown or rewritten SHA) is "no"; other errors propagate. */
export async function isAncestor(gh, ancestor, head) {
  if (!ancestor || !head) return false;
  const cmp = await gh.req('GET', `/repos/{repo}/compare/${ancestor}...${head}`).catch((e) => {
    if (/ -> 404\b/.test(String(e?.message ?? ''))) return null;
    throw e;
  });
  return cmp?.status === 'ahead' || cmp?.status === 'identical';
}

/** The PR's issue comments, oldest first: { id, author, body }. */
export async function prComments(gh, number) {
  const rows = await gh.paged(`/repos/{repo}/issues/${number}/comments`);
  return rows.map((c) => ({ id: c.id, author: c.user?.login ?? '', body: c.body ?? '' }));
}

/** The PR's own files against its merge-base, with patches: { path, status, sha, patch }. */
export async function prPatches(gh, number) {
  const rows = await gh.paged(`/repos/{repo}/pulls/${number}/files`);
  return rows.map((f) => ({ path: f.filename, status: f.status ?? 'modified', sha: f.sha ?? null, patch: f.patch ?? null }));
}

const FAILING_STATES = new Set(['failure', 'error']);
// A completed check run that did not succeed, skip or stay neutral is a failure. In-progress runs are not failures yet.
const PASSING_CONCLUSIONS = new Set(['success', 'neutral', 'skipped']);

/**
 * The names of the failing checks on a head SHA: the legacy commit statuses (the latest per context) and the check
 * runs (the latest per name). Both are read, because Actions reports as check runs and the legacy endpoint is empty
 * for them. A list that GitHub truncates throws, so the round is full rather than blind.
 */
export async function failingChecks(gh, sha) {
  const combined = await gh.req('GET', `/repos/{repo}/commits/${sha}/status?per_page=100`);
  const statuses = combined?.statuses ?? [];
  if ((combined?.total_count ?? statuses.length) > statuses.length) throw new Error('commit statuses truncated');
  const runs = await gh.req('GET', `/repos/{repo}/commits/${sha}/check-runs?per_page=100`);
  const checkRuns = runs?.check_runs ?? [];
  if ((runs?.total_count ?? checkRuns.length) > checkRuns.length) throw new Error('check runs truncated');
  const failingStatus = statuses.filter((s) => FAILING_STATES.has(s.state)).map((s) => String(s.context));
  const failingRun = checkRuns
    .filter((r) => r.status === 'completed' && !PASSING_CONCLUSIONS.has(r.conclusion))
    .map((r) => String(r.name));
  return [...new Set([...failingStatus, ...failingRun])];
}

/**
 * What a review round needs to decide its mode. With the switch off it returns the full decision and makes no
 * GitHub calls at all. With the switch on, every read that fails makes the record untrusted (or the threads
 * unreadable), so the round is full. `pins` is the run's pins record ({brief, plan, amendments}).
 */
export async function reviewRoundContext({
  gh,
  pr,
  head,
  pins = {},
  bot = factoryBotLogin(),
  enabled = INCREMENTAL_REVIEW_ENABLED,
  thresholds = INCREMENTAL_THRESHOLDS,
  boundary = REVIEW_BOUNDARY_PATHS,
  auditSample = false,
} = {}) {
  if (!enabled) {
    return { decision: decideReviewMode({ enabled: false }), record: null, threads: [], files: [], threadsReadable: true };
  }
  let record;
  try {
    record = readRecord({ comments: await prComments(gh, pr), bot, pr });
  } catch {
    record = { status: 'untrusted', reason: 'comments-unreadable' };
  }

  let threads = [];
  let threadsReadable = true;
  try {
    threads = await readThreads(gh, pr, bot);
  } catch {
    threadsReadable = false;
  }

  let files = [];
  try {
    files = await prPatches(gh, pr);
  } catch {
    // Without the files the changed set is unknown: the round is full.
    record = { status: 'untrusted', reason: 'files-unreadable' };
  }

  let ancestor = null;
  if (record.status === 'ok') {
    try {
      ancestor = await isAncestor(gh, record.record.head, head);
    } catch {
      ancestor = null;
    }
  }

  const decision = decideReviewMode({
    enabled: true,
    record,
    head,
    ancestor,
    threadsReadable,
    pins: pinHashes(pins),
    files,
    thresholds,
    boundary,
    auditSample,
  });
  return { decision, record, threads, files, threadsReadable };
}

/**
 * The effects that store a review-round record after a full review. The marker is the buildRecord() marker; when it
 * is null an invalid marker is written instead, saying why (`reason`), so the next round reads it as untrusted and
 * runs in full. An existing bot record comment is edited in place; a second one is never posted.
 */
export function reviewRecordEffects({
  pr,
  marker,
  comments = [],
  bot = factoryBotLogin(),
  summary = '',
  reason = `it is over ${RECORD_MAX_CHARS} characters`,
}) {
  const existing = recordCommentId({ comments, bot });
  const body = marker
    ? `Review-round record${summary ? `: ${summary}` : ''}\n\n${marker}`
    : `Review-round record not stored: ${reason}, so the next round runs in full.\n\n<!-- cimmeria-factory:review-round v=1 data= -->`;
  return existing
    ? [{ op: 'updateComment', id: existing, body }]
    : [{ op: 'comment', issue: pr, body }];
}

const reviewFields = (mode, triggers, changed, audit) => ({
  review_mode: mode,
  review_triggers: triggers,
  review_changed: changed,
  review_audit: audit,
});

/** What the PR's requirements are for a round that carries the previous findings: the pins are checked, not repeated. */
const REQUIREMENTS = 'The pinned brief, plan and amendments are unchanged since the last full review (the round checked their pins against the record). They are in the spec above.';

/**
 * What cmdRun adds to a code-reviewer's prompt for this round (#122). With the switch off it returns no package and
 * no review fields, and makes no GitHub call. With it on, the round is incremental only when the record allows it
 * (reviewRoundContext); then the package carries the previous findings, the carried contract, the changed files, the
 * failing checks and the open threads. A round whose checks cannot be read is full. `head` is the SHA being reviewed.
 */
export async function reviewRoundPlan({
  gh,
  pr,
  head = null,
  pins = {},
  bot = factoryBotLogin(),
  enabled = INCREMENTAL_REVIEW_ENABLED,
  thresholds,
  boundary,
  auditSample,
  nonce,
  requested = null,
} = {}) {
  // A reviewer's request for a full review (a review.rerun dispatch, #122) makes this round full, whatever the record says.
  if (requested) return { incremental: undefined, review: reviewFields('full', [requested], [], null) };
  // Switched off, every review is full. The triggers are null: the decision never ran, so the metrics do not count it.
  if (!enabled) return { incremental: undefined, review: reviewFields('full', null, null, null) };
  const ctx = await reviewRoundContext({ gh, pr, head, pins, bot, enabled, thresholds, boundary, auditSample });
  const { decision } = ctx;
  const triggers = [...decision.triggers];
  if (decision.mode !== 'incremental') {
    return { incremental: undefined, review: reviewFields('full', triggers, [], null) };
  }
  let tests;
  try {
    tests = await failingChecks(gh, head);
  } catch {
    // Without the checks the round would miss what is failing: it is full.
    return { incremental: undefined, review: reviewFields('full', [...triggers, { trigger: 'untrusted-record', detail: 'checks-unreadable' }], [], null) };
  }
  const prev = ctx.record.record;
  const patches = new Map(ctx.files.map((f) => [f.path, f.patch]));
  const changed = decision.changed.map((path) => ({ path, patch: patches.get(path) ?? null }));
  // The package carries the threads this reviewer opened, as the text it wrote (normalizeThread keeps the first
  // comment as firstBody). Human threads and other reviewers' threads are not the code-reviewer's to judge.
  const threads = ctx.threads
    .filter((t) => t.factory && !t.resolved && ownerOf(t) === 'code-reviewer')
    .map((t) => ({ id: t.id, path: t.path, line: t.line, body: threadText(t) }));
  const pkg = incrementalPackage({
    previous: prev,
    requirements: REQUIREMENTS,
    contract: prev.contract,
    changed,
    tests,
    threads,
    nonce,
  });
  return { incremental: pkg.text, review: reviewFields('incremental', triggers, decision.changed, decision.audit) };
}

/**
 * The effects that store the round record after a full code-reviewer review of `head` (#122). The PR's comments and
 * files are read here. The record keeps the verdict, the findings, the carried contract and the pins reviewed
 * against; the areas it has seen carry over from the previous valid record. When something cannot be read or built,
 * an invalid marker is written instead, so the next round runs in full. Never a second bot record: an existing one
 * is edited in place.
 */
export async function reviewRecordWrite({ gh, pr, head, pins = {}, bot = factoryBotLogin(), result, at = new Date().toISOString() }) {
  const summary = `verdict ${result.verdict}`;
  let comments;
  try {
    comments = await prComments(gh, pr);
  } catch {
    return reviewRecordEffects({ pr, marker: null, comments: [], bot, reason: 'the PR comments could not be read' });
  }
  const prior = readRecord({ comments, bot, pr });
  let files;
  try {
    files = await prPatches(gh, pr);
  } catch {
    return reviewRecordEffects({ pr, marker: null, comments, bot, reason: 'the PR files could not be read' });
  }
  let built;
  try {
    built = buildRecord({
      pr,
      head,
      mode: 'full',
      verdict: result.verdict,
      summary: result.summary_markdown ?? '',
      contract: result.contract ?? [],
      comments: result.comments ?? [],
      files,
      pins: pinHashes(pins),
      previous: prior.status === 'ok' ? prior.record : null,
      at,
    });
  } catch (e) {
    return reviewRecordEffects({ pr, marker: null, comments, bot, reason: `it could not be built (${String(e?.message ?? e).slice(0, 200)})` });
  }
  return reviewRecordEffects({ pr, marker: built.marker, comments, bot, summary });
}
