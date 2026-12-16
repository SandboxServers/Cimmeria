// Reconcile: find stuck factory work from plain data and plan the few repairs that are safe to make
// without a model. Pure: no network, no clock (the caller passes `now`). The GitHub reader is
// reconcile-gh.mjs; the writes are executed by cli.mjs `reconcile --mode write`.
//
// Snapshot shape (all fields optional unless noted; times are ISO strings):
//   trackingIssue: number|null          the issue that carries the summary (repo variable FACTORY_RECONCILE_ISSUE)
//   tracking: { id, body }|null         its hidden-marker comment
//   issues:  [{ number, state, labels[], bot, member, fork:false, texts[] (body+comments, oldest first),
//              comments:[{ id, body, createdAt }], approvedAt, approvedBot, hasBrief, hasPlan,
//              mergedPrs:[{ number, merged:true, mergedAt, linked }]|null }]
//            mergedPrs: merged pull requests GitHub links to the issue, read only for approved issues at the
//            wake point (see MERGED_LOOKUP_CAP); null when that lookup failed or was not made.
//   prs:     [{ number, state, merged, mergedAt, draft, fork, bot, member, labels[], linked, agent, autofix,
//              factoryBranch, headRef, headSha, headAt, closedAt, texts[], comments[],
//              reviews:[{ state, commitId, submittedAt }], files[], statuses:[{ context, state }] }]
//   runs:    [{ id, runAttempt, name, status, conclusion, headSha, createdAt, updatedAt, url }]
//            every attempt of every run created in runWindow (plus runs a started comment links to)
//   runWindow: { since, until, mode:'window'|'full', note, watermark }|null  what the reader was asked to read
//   applyFailures: [{ runId, attempt, url, agent, artifactExpiresAt }]
//   milestone: { id, items:[{ file, ordinal, opened, merged, needs:[ordinals] }] }|null

import { createHash } from 'node:crypto';
import { CI_WORKFLOW_NAME, LABELS, MAX_FIX_ROUNDS, MAX_HOPS, ORIGINALITY_PATHS, PERF_PATHS, STATUS } from './config.mjs';
import { latestHop, latestRound, nextHop, marker } from './hop.mjs';
import { IMPLEMENTER_FOR, kindsOf } from './routes.mjs';

/** An item is repaired only after this long without activity: the factory's own writes lag a few seconds. */
export const GRACE_MS = 30 * 60 * 1000;
/** At most this many repair attempts per item per state (the state is part of the item key). */
export const ATTEMPTS_PER_ITEM = 2;
/** Apply job artifacts are kept for 14 days; a failed apply is only worth reporting while it can be re-run. */
export const ARTIFACT_RETENTION_MS = 14 * 24 * 60 * 60 * 1000;
/**
 * Runs are listed by creation time, so the scan reads from this long before the stored watermark: a run created
 * just before the last scan may have finished only after it.
 */
export const OVERLAP_MS = 60 * 60 * 1000;
/** How far back the scan reads when it has no usable watermark (and the oldest a watermark may be). */
export const LOOKBACK_MS = 14 * 24 * 60 * 60 * 1000;
/** The stored watermark moves at most this often, so a quiet repo does not edit the tracking comment. */
export const WATERMARK_EVERY_MS = 24 * 60 * 60 * 1000;
/** Repair dispatches are counted over this window. */
export const DISPATCH_WINDOW_MS = 24 * 60 * 60 * 1000;
/**
 * At most this many approved issues per sweep have their timeline read for merged pull requests (one timeline and
 * one pull request GET per cross-reference). Candidates past the cap are not looked up.
 */
export const MERGED_LOOKUP_CAP = 5;

const ACTIVE = new Set(['queued', 'in_progress']);
/** Why a repair is report-only when there is no tracking comment: the attempt guard lives only in that comment. */
export const NO_TRACKING_WHY = 'FACTORY_RECONCILE_ISSUE is not set, so the attempt guard has nowhere to live and no repair is made';
/** The scan itself runs in this workflow; its own run must never hold back a repair. */
const SCAN_WORKFLOW = 'Factory reconcile';
const STARTED_RE = /^⏳ \*\*([\w-]+)\*\* started(?: · \[watch the run\]\(([^)\s]+)\))?/m;
const ITEM_RE = /<!-- cimmeria-factory:reconcile item=(\S+) n=(\d+)(?: at=(\S+))? -->/g;
const SIG_RE = /<!-- cimmeria-factory:reconcile-sig=([0-9a-f]+) -->/;
const WATERMARK_RE = /<!-- cimmeria-factory:reconcile-watermark=(\S+) -->/;
const DISPATCH_RE = /<!-- cimmeria-factory:reconcile-dispatch at=(\S+) key=(\S+) -->/g;

const time = (iso) => (iso ? Date.parse(iso) : NaN);
const DAYS = (ms) => Math.round(ms / (24 * 60 * 60 * 1000));
const older = (iso, now) => Number.isFinite(time(iso)) && now - time(iso) >= GRACE_MS;
const touches = (files, res) => (files ?? []).some((f) => res.some((re) => re.test(f)));
const halted = (x) => (x.labels ?? []).includes(LABELS.halted);
/** Forks never get repairs; bot-authored items by non-members are not the factory's to touch. */
/** The fixer posts a started comment, and an outcome comment (done or blocked), on the PR itself; neither needs a run. */
const FIXER_NAMES = [...new Set([...Object.values(IMPLEMENTER_FOR), 'review-fixer'])];
const fixerCommentedAfter = (x, since) => {
  const after = time(since);
  return (x.comments ?? []).some((c) => time(c.createdAt) >= after && FIXER_NAMES.some((n) => String(c.body ?? '').includes(`**${n}**`)));
};
const ignored = (x) => Boolean(x.fork) || (Boolean(x.bot) && !x.member);
const runIdOf = (url) => { const m = /\/actions\/runs\/(\d+)/.exec(url ?? ''); return m ? Number(m[1]) : null; };
const isScanRun = (r) => r.name === SCAN_WORKFLOW || r.path === '.github/workflows/factory-reconcile.yml';
const short = (sha) => String(sha ?? '').slice(0, 7);

/** Attempts recorded in the tracking comment: item key -> { n, at }. */
export function parseAttempts(body) {
  const out = new Map();
  for (const m of String(body ?? '').matchAll(ITEM_RE)) out.set(m[1], { n: Number(m[2]), at: m[3] ?? null });
  return out;
}

/** The stored watermark (ISO text as written, possibly malformed), or null when there is none. */
export function parseWatermark(body) {
  return WATERMARK_RE.exec(String(body ?? ''))?.[1] ?? null;
}

/** Repair dispatches recorded in the tracking comment: [{ at, key }]. */
export function parseDispatches(body) {
  return [...String(body ?? '').matchAll(DISPATCH_RE)].map((m) => ({ at: m[1], key: m[2] }));
}

/**
 * The creation-time window the scan reads: from the watermark (less the overlap) to now. Falls back to the full
 * lookback, and says why, when there is no tracking comment, no watermark, a malformed or future one, or one older
 * than the lookback. `mode` is 'window' or 'full'; `since` is epoch milliseconds.
 */
export function windowFor({ watermark, now, tracked }) {
  const floor = now - LOOKBACK_MS;
  const full = (why) => ({ since: floor, mode: 'full', note: `${why}: the last ${DAYS(LOOKBACK_MS)} days are read` });
  if (!tracked) return full('FACTORY_RECONCILE_ISSUE is not set, so there is no watermark');
  if (watermark === null || watermark === undefined) return full('there is no watermark yet');
  const wm = Date.parse(watermark);
  if (!Number.isFinite(wm)) return full(`the watermark ${JSON.stringify(watermark)} is malformed`);
  if (wm > now) return full('the watermark is in the future');
  if (wm < floor) return full('the watermark is older than the lookback');
  return { since: Math.max(floor, wm - OVERLAP_MS), mode: 'window', note: `runs created since the watermark ${new Date(wm).toISOString()}, with a ${OVERLAP_MS / 60000}-minute overlap` };
}

/**
 * The watermark a clean read may advance to: the scan's start, held back to the oldest run still queued or in
 * progress (it may finish after the scan, and must be read again next time).
 */
export function nextWatermark({ scanStart, runs = [] }) {
  const open = runs.filter((r) => ACTIVE.has(r.status)).map((r) => time(r.createdAt)).filter(Number.isFinite);
  return new Date(Math.min(scanStart, ...open)).toISOString();
}

/**
 * Whether the stored watermark is to be moved to `next`. It moves at most every WATERMARK_EVERY_MS; a missing,
 * malformed or future one is replaced at once. A move back is never made.
 */
export function watermarkDue({ stored, next, now }) {
  const s = Date.parse(stored);
  if (!Number.isFinite(s) || s > now) return true;
  return Date.parse(next) - s >= WATERMARK_EVERY_MS;
}

/** The run attempt the latest of `runs` with this id reports (a re-run is a later attempt of the same run). */
export function latestAttempt(runs, id) {
  return runs.filter((r) => r.id === id).sort((a, b) => (b.runAttempt ?? 1) - (a.runAttempt ?? 1))[0];
}

/** Signature of a summary: sorted finding keys with their outcomes. The tracking comment is edited only when it changes. */
export function signature(findings, repairs) {
  const parts = [
    ...findings.map((f) => `${f.key}|${f.action}`),
    ...repairs.map((r) => `repair|${r.key}|${r.attempt}`),
  ].sort();
  return createHash('sha256').update(parts.join('\n')).digest('hex').slice(0, 12);
}

function allowance(key, attempts, now) {
  const a = attempts.get(key);
  if (!a) return { ok: true, attempt: 1 };
  if (a.n >= ATTEMPTS_PER_ITEM) return { ok: false, why: `already attempted ${a.n} times` };
  if (!older(a.at, now)) return { ok: false, why: 'the last attempt is inside the grace period' };
  return { ok: true, attempt: a.n + 1 };
}

/**
 * Record a finding, and, if there is a repair and the guard allows it, plan the repair.
 * `build(attempt)` returns the effect (execute shape) to run, or null for report-only.
 */
function fix(ctx, { key, check, message, texts = [], build }) {
  const finding = { key, check, message, action: 'reported' };
  ctx.findings.push(finding);
  if (!build) return finding;
  // Without the tracking comment nothing records attempts, so a repair would repeat on every sweep. Keep the finding only.
  if (!ctx.persistent) { finding.action = 'report-only'; finding.why = NO_TRACKING_WHY; return finding; }
  const allow = allowance(key, ctx.attempts, ctx.now);
  if (!allow.ok) { finding.action = 'skipped'; finding.why = allow.why; return finding; }
  const effect = build(allow.attempt);
  if (!effect) return finding;
  finding.action = 'repair';
  ctx.repairs.push({ key, check, attempt: allow.attempt, effect });
  return finding;
}

/**
 * Whether an agent run is working on this item: a run that one of the item's started comments links to, or,
 * for a pull request, a run on its head. The reconcile scan never counts, and an unrelated run never holds an
 * item back (so an issue, which has no head, waits only on its own linked run).
 */
function activeFor(runs, item) {
  const linked = new Set((item.comments ?? []).map((c) => STARTED_RE.exec(c.body ?? '')?.[2]).map(runIdOf).filter((id) => id !== null));
  return runs.some((r) => ACTIVE.has(r.status) && !isScanRun(r) && (linked.has(r.id) || (Boolean(item.headSha) && r.headSha === item.headSha)));
}

/** A repair that wakes an agent: only through route (factory.reconcile), with hop = next step of the chain. */
function wakeRepair(ctx, { key, check, message, item, texts, subject, wake, round }) {
  if (!wake) return fix(ctx, { key, check, message });
  if (ctx.active(item)) { const f = fix(ctx, { key, check, message }); f.action = 'waiting'; f.why = 'an agent run is active'; return f; }
  const hop = nextHop(latestHop(texts));
  if (hop === null) {
    const f = fix(ctx, { key, check, message }); f.action = 'halted'; f.why = `the chain has used its ${MAX_HOPS} steps`; return f;
  }
  return fix(ctx, {
    key, check, message, texts,
    build: () => ({ op: 'dispatch', type: 'factory.reconcile', payload: { subject, wake, hop, round } }),
  });
}

/** Replace a started comment with its one-line outcome, keeping a reconcile marker at the current hop and round. */
function endedBody(agent, outcome, texts) {
  return `**${agent}** run ended: ${outcome} ${marker(latestHop(texts), 'reconcile', latestRound(texts))}`;
}

/**
 * The comments on an approved issue since its approval, as bodies. A comment with no timestamp counts as after
 * (the safe side: no repair).
 */
export function afterApproval(i) {
  return (i.comments ?? []).filter((c) => !c.createdAt || time(c.createdAt) >= time(i.approvedAt)).map((c) => c.body ?? '');
}

/**
 * Whether check 1 looks at this issue as one that may need a wake: open, approved, not halted or ignored, past the
 * grace period, no factory step since the approval, and no open pull request linked to it. Shared by the planner
 * and the reader, which reads merged pull requests only for these issues.
 */
export function atWakePoint(i, prs, now) {
  if (i.state !== 'open' || !(i.labels ?? []).includes(LABELS.specApproved) || halted(i) || ignored(i)) return false;
  if (!older(i.approvedAt, now)) return false;
  if (latestHop(afterApproval(i)) > 0) return false;
  return !prs.some((p) => p.linked === i.number && p.state === 'open');
}

/**
 * The number of a pull request that merged after this issue was approved and is linked to it, or null. Looks at the
 * closed pull requests the snapshot holds, then at the merged pull requests the reader found for the issue.
 */
export function deliveredPr(i, prs) {
  const at = time(i.approvedAt);
  const listed = prs.find((p) => p.linked === i.number && p.merged && time(p.mergedAt) >= at);
  if (listed) return listed.number;
  const found = (i.mergedPrs ?? []).find((p) => time(p.mergedAt) >= at);
  return found ? found.number : null;
}

/** Plan every check over a snapshot. Returns { findings, repairs }, both sorted by key. */
export function reconcile(s, now) {
  const nowMs = typeof now === 'number' ? now : Date.parse(now);
  const ctx = {
    now: nowMs,
    // Repairs need the tracking comment for their per-item guard; without it every repair is report-only.
    persistent: Boolean(s.trackingIssue),
    findings: [],
    repairs: [],
    attempts: parseAttempts(s.tracking?.body),
    active: (item) => activeFor(s.runs ?? [], item),
  };
  const issues = s.issues ?? [];
  const prs = s.prs ?? [];
  const runs = s.runs ?? [];
  const started = (x) => (x.comments ?? []).filter((c) => STARTED_RE.test(c.body ?? ''));

  // 1. Approved issue with no run and no PR (approval by a human, brief and plan present).
  for (const i of issues) {
    if (!atWakePoint(i, prs, nowMs)) continue;
    // Only factory activity after this approval counts: a spec-writer's hop from before it is the chain the
    // approval restarts.
    const texts = afterApproval(i);
    const key = `approved:${i.number}`;
    const kind = kindsOf(i.labels ?? [])[0];
    const subject = { type: 'issue', number: i.number };
    if (i.approvedBot) { fix(ctx, { key, check: 1, message: `#${i.number} is approved by a bot; a human must approve it` }); continue; }
    if (!i.hasBrief || (kind === 'systems' && !i.hasPlan)) {
      fix(ctx, { key, check: 1, message: `#${i.number} is approved but has no brief${kind === 'systems' ? ' or plan' : ''}` });
      continue;
    }
    // The work already merged after approval and only human acceptance remains: report it, never wake.
    const merged = deliveredPr(i, prs);
    if (merged !== null) {
      ctx.findings.push({ key: `delivered:${i.number}`, check: 1, message: `#${i.number} is approved, its work merged in #${merged}, and it awaits human acceptance; no wake`, action: 'report' });
      continue;
    }
    wakeRepair(ctx, {
      // No factory marker since the approval, so the next step is hop 1: the approval restarts the chain.
      key, check: 1, item: i, texts, subject, wake: IMPLEMENTER_FOR[kind],
      round: 0, message: `#${i.number} is approved with no run and no PR after ${GRACE_MS / 60000} minutes`,
    });
  }

  // 2. Started comment on an open subject whose run has completed: edit it in place to its outcome.
  for (const x of [...issues, ...prs].filter((y) => y.state === 'open' && !halted(y) && !ignored(y))) {
    for (const c of started(x)) {
      const m = STARTED_RE.exec(c.body);
      const run = latestAttempt(runs, runIdOf(m[2]));
      if (!run || run.status !== 'completed' || !older(run.updatedAt, nowMs)) continue;
      fix(ctx, {
        key: `orphan-started:${x.number}:${c.id}`, check: 2,
        message: `#${x.number} still says "${m[1]} started" but its run ended (${run.conclusion})`,
        texts: x.texts,
        build: () => ({ op: 'updateComment', id: c.id, body: endedBody(m[1], run.conclusion, x.texts ?? []) }),
      });
    }
  }

  // 3. Open pull request missing a required status, or its Factory CI run for the head SHA.
  for (const p of prs) {
    if (p.state !== 'open' || p.draft || halted(p) || ignored(p) || !older(p.headAt, nowMs)) continue;
    const have = new Set((p.statuses ?? []).map((x) => x.context));
    const required = [{ ctx: STATUS.codeReview, reviewer: 'code-reviewer' }];
    if (touches(p.files, ORIGINALITY_PATHS)) required.push({ ctx: STATUS.originality, reviewer: 'originality-reviewer' });
    // perf-sentinel runs only on a regression, so a missing perf status is reported, never woken.
    if (touches(p.files, PERF_PATHS)) required.push({ ctx: STATUS.perf });
    for (const r of required) {
      if (have.has(r.ctx)) continue;
      wakeRepair(ctx, {
        key: `pr-missing:${p.number}:${short(p.headSha)}:${r.ctx}`, check: 3, item: p, texts: p.texts ?? [],
        subject: { type: 'pr', number: p.number, headRef: p.headRef, headSha: p.headSha },
        wake: r.reviewer, round: latestRound(p.texts ?? []),
        message: `#${p.number} has no \`${r.ctx}\` status for ${short(p.headSha)}`,
      });
    }
    if (!runs.some((r) => r.name === CI_WORKFLOW_NAME && r.headSha === p.headSha)) {
      fix(ctx, { key: `pr-missing:${p.number}:${short(p.headSha)}:ci`, check: 3, message: `#${p.number} has no ${CI_WORKFLOW_NAME} run for ${short(p.headSha)}` });
    }
  }

  // 4. Closed work still marked as in a PR.
  for (const p of prs.filter((y) => y.state === 'closed' && older(y.closedAt, nowMs))) {
    if ((p.labels ?? []).includes(LABELS.inPr)) {
      fix(ctx, {
        key: `closed-pr-in-pr:${p.number}`, check: 4, message: `closed #${p.number} still carries ${LABELS.inPr}`,
        build: () => ({ op: 'removeLabel', issue: p.number, label: LABELS.inPr }),
      });
    }
    for (const c of started(p)) {
      if (ctx.active(p)) continue;
      const m = STARTED_RE.exec(c.body);
      fix(ctx, {
        key: `closed-pr-started:${p.number}:${c.id}`, check: 4,
        message: `closed #${p.number} still says "${m[1]} started"`, texts: p.texts,
        build: () => ({ op: 'updateComment', id: c.id, body: endedBody(m[1], 'pull request closed', p.texts ?? []) }),
      });
    }
  }
  for (const i of issues.filter((y) => (y.labels ?? []).includes(LABELS.inPr) && !halted(y))) {
    const linkedOpen = prs.some((p) => p.linked === i.number && p.state === 'open');
    const linkedClosed = prs.some((p) => p.linked === i.number && p.state === 'closed' && older(p.closedAt, nowMs));
    if (linkedOpen || !linkedClosed) continue;
    fix(ctx, {
      key: `linked-in-pr:${i.number}`, check: 4, message: `#${i.number} still carries ${LABELS.inPr} after its pull request closed`,
      build: () => ({ op: 'removeLabel', issue: i.number, label: LABELS.inPr }),
    });
  }

  // 5. Failed apply job whose artifact is still within retention: report with the re-run command. One finding per
  // attempt: a re-run that fails again is a new failure, and the attempt is what the re-run command names.
  for (const f of s.applyFailures ?? []) {
    if (!f.artifactExpiresAt || time(f.artifactExpiresAt) <= nowMs) continue;
    fix(ctx, {
      key: `apply-failed:${f.runId}:${f.attempt ?? 1}`, check: 5,
      message: `apply failed for ${f.agent ?? 'an agent'} (${f.url}); re-run with \`gh run rerun ${f.runId} --failed\` before ${f.artifactExpiresAt}`,
    });
  }

  // 6. Next milestone issue whose dependencies have merged: report only.
  const ms = s.milestone;
  if (ms?.items?.length) {
    const next = [...ms.items].sort((a, b) => a.ordinal - b.ordinal).find((x) => !x.opened);
    if (next) {
      const deps = next.needs?.length ? next.needs : (next.ordinal > 1 ? [next.ordinal - 1] : []);
      if (deps.every((o) => ms.items.find((x) => x.ordinal === o)?.merged)) {
        fix(ctx, { key: `milestone-ready:${next.file}`, check: 6, message: `ready to open ${next.file}` });
      }
    }
  }

  // 7. Blocking review on the current head with no fixer started after it.
  for (const p of prs.filter((y) => y.state === 'open' && !y.draft && !halted(y) && !ignored(y))) {
    const blocking = (p.reviews ?? []).filter((r) => r.state === 'CHANGES_REQUESTED' && r.commitId === p.headSha);
    const review = blocking.sort((a, b) => time(b.submittedAt) - time(a.submittedAt))[0];
    if (!review || !older(review.submittedAt, nowMs)) continue;
    // A blocked fixer or a human opt-out is not the factory's to retry; a fixer that started is on the PR's own comments.
    if ((p.labels ?? []).some((l) => l === LABELS.blocker || l === LABELS.noAutofix)) continue;
    if (fixerCommentedAfter(p, review.submittedAt)) continue;
    const round = latestRound(p.texts ?? []);
    const key = `review-stalled:${p.number}:${short(p.headSha)}`;
    const wake = p.factoryBranch ? p.agent : (p.autofix ? 'review-fixer' : null);
    if (round >= MAX_FIX_ROUNDS) {
      fix(ctx, { key, check: 7, message: `#${p.number} has used its ${MAX_FIX_ROUNDS} fix rounds; a human addresses the review` });
      continue;
    }
    wakeRepair(ctx, {
      key, check: 7, item: p, texts: p.texts ?? [], round,
      subject: { type: 'pr', number: p.number, headRef: p.headRef, headSha: p.headSha }, wake,
      message: `#${p.number} has a blocking review on ${short(p.headSha)} and no fixer started for 30 minutes`,
    });
  }

  const findings = ctx.findings.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  const repairs = ctx.repairs.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  // Repairs that are dispatches carry the plain payload; the effect is what the write job executes.
  return { findings, repairs };
}

const cell = (text) => String(text).replace(/\|/g, '\\|').replace(/\n/g, ' ');

/**
 * The tracking comment: a readable table and hidden markers (signature, and one attempt marker per item)
 * so the next run keeps the guard. `prev` is the existing comment body, if any.
 */
export function renderTracking({ findings, repairs, prev, now, watermark = null }) {
  const sig = signature(findings, repairs);
  const at = new Date(now).toISOString();
  const attempts = parseAttempts(prev);
  for (const r of repairs) attempts.set(r.key, { n: r.attempt, at });
  // A dispatch is a repair that wakes an agent; the ones older than the window fall away.
  const sweep = repairs.filter((r) => r.effect?.op === 'dispatch');
  const dispatches = [
    ...parseDispatches(prev).filter((d) => now - time(d.at) < DISPATCH_WINDOW_MS),
    ...sweep.map((r) => ({ at, key: r.key })),
  ];
  const rows = findings.map((f) => `| ${f.check} | \`${f.key}\` | ${f.action}${f.why ? ` (${cell(f.why)})` : ''} | ${cell(f.message)} |`);
  const lines = [
    '### Factory reconcile',
    '',
    `Checked ${at}: ${findings.length} finding${findings.length === 1 ? '' : 's'}, ${repairs.length} repair${repairs.length === 1 ? '' : 's'}; ${dispatches.length} repair dispatch${dispatches.length === 1 ? '' : 'es'} in the last 24 h.`,
    '',
    findings.length ? '| Check | Finding | Action | Detail |\n|---|---|---|---|' : 'Nothing is stuck.',
    ...rows,
    '',
    ...(watermark ? [`<!-- cimmeria-factory:reconcile-watermark=${watermark} -->`] : []),
    `<!-- cimmeria-factory:reconcile-sig=${sig} -->`,
    ...[...attempts.entries()].map(([k, a]) => `<!-- cimmeria-factory:reconcile item=${k} n=${a.n}${a.at ? ` at=${a.at}` : ''} -->`),
    ...dispatches.map((d) => `<!-- cimmeria-factory:reconcile-dispatch at=${d.at} key=${d.key} -->`),
  ];
  return { sig, body: lines.join('\n'), dispatches: { sweep: sweep.length, day: dispatches.length } };
}

/**
 * The line the job summary ends with: what the scan read, what the write job will do, and why repairs may be
 * report-only. `window` is the snapshot's runWindow; `dispatches` the counts renderTracking returned.
 */
export function scanNote({ trackingIssue, changed, window, dispatches }) {
  const read = window ? `Runs read: ${window.note}.` : '';
  const counted = dispatches ? `Repair dispatches: ${dispatches.sweep} this sweep, ${dispatches.day} in the last 24 h.` : '';
  if (!trackingIssue) return `${read} FACTORY_RECONCILE_ISSUE is not set: every repair is report-only, so this run writes nothing to GitHub. Set the variable to the tracking issue to enable repairs.`;
  const write = changed ? 'The summary comment is updated by the write job.' : 'The summary is unchanged; the write job will not edit it.';
  return [read, counted, write].filter(Boolean).join(' ');
}

/** The signature of a previously rendered tracking body (null when it has none). */
export function trackingSignature(body) {
  return SIG_RE.exec(String(body ?? ''))?.[1] ?? null;
}
