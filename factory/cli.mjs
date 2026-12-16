#!/usr/bin/env node
// cimmeria-factory CLI. Workflows call this; so can you, for dry runs.
//
//   node factory/cli.mjs route                         decide who wakes (reads GITHUB_EVENT_NAME/PATH)
//   node factory/cli.mjs run   --agent A --wake JSON   run the agent headless, write result.json
//   node factory/cli.mjs apply --agent A --wake JSON --result result.json [--dry-run]
//   node factory/cli.mjs bundle --wake JSON --result result.json --out branch.bundle   (agent job)
//   node factory/cli.mjs checkpoint --wake JSON --result result.json --out out/checkpoint --ended OUTCOME   (agent job, #91: best effort)
//   node factory/cli.mjs checkpoint-resolve --wake JSON [--artifacts DIR] [--out out]   (apply job, #91: GET only; writes out/checkpoint-resolution.json)
//   node factory/cli.mjs checkpoint-pointer --wake JSON [--out out/checkpoint]          (apply job, #91: posts the bot pointer; best effort)
//   node factory/cli.mjs push   --wake JSON --result result.json --bundle branch.bundle (apply job)
//   node factory/cli.mjs finalize --out out            record a run's outcome (always runs, last)
//   node factory/cli.mjs ready --wake <json>            announce a PR is ready (its own job, serialized per PR)
//   node factory/cli.mjs republish --run ID [--agent A] [--out out] [--resume] [--dry-run]   human-only re-publish of a preserved run
//   node factory/cli.mjs dispatch --type build.failed --payload JSON
//   node factory/cli.mjs decompose --issue N [--dry-run]   create and link the sub-issues of an approved decomposed plan (apply lane)
//   node factory/cli.mjs dispatch --type playtest.reported --file notes.txt --build <sha>
//   node factory/cli.mjs reconcile --mode scan|write [--dir out/reconcile]   find stuck work; write repairs (factory-reconcile.yml)
//   node factory/cli.mjs labels                        sync factory labels to the repository
//   node factory/cli.mjs --commands                    print the subcommand names, one per line (the finalize step asks the default branch's copy)

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { candidates } from './lib/escape.mjs';
import { setDependencyEffects, probeLore, staleNote } from './lib/dependency.mjs';
import { route, classifySender, ROSTER } from './lib/routes.mjs';
import { marker, latestHop, latestRound } from './lib/hop.mjs';
import { validate } from './lib/validate.mjs';
import { planEffects, pushPlan, pushMode, stopEffects, IMPLEMENTERS, docsDuplicateEffects } from './lib/effects.mjs';
import { findingCounts, judgeFindings } from './lib/policy.mjs';
import { captureFiles, publishEvidence } from './lib/evidence-gh.mjs';
import { requestVerifyIfGreen, specForPr, evidenceCommentOf } from './lib/verify-gh.mjs';
import { validateCapture, placeEvidenceComment } from './lib/verify.mjs';
import { checkCaptureManifest, compareRuns, calibrate } from './lib/capture.mjs';
import { threadTexts, execute, issueContext, linkedIssueNumber, note, readThreads, openDocsPrs } from './lib/github.mjs';
import { REVIEW_AGENTS, threadEvents } from './lib/threads.mjs';
import { readSnapshot } from './lib/reconcile-gh.mjs';
import { nextWatermark, reconcile, renderTracking, scanNote, trackingSignature, watermarkDue } from './lib/reconcile.mjs';
import { resolveContract } from './lib/contract.mjs';
import { LABELS, PERF_PATHS, VERIFY_ENABLED, factoryBotLogin, DOCS_WATERMARK, DOCS_BRANCH } from './lib/config.mjs';
import { docsPathViolations, watermarkProblem } from './lib/docs.mjs';
import { LABEL_SPECS } from './lib/labels.mjs';
import { announceIfReady } from './lib/ready.mjs';
import { recordRun, finalizeCard, collect } from './lib/scorecard-gh.mjs';
import { REVIEW_MODES } from './lib/scorecard.mjs';
import { droppedFields, appliedFields, modulesOf, finishedUnattended } from './lib/recording.mjs';
import { loadPath, readLoad, reportOutputs, writeReportFiles, ignoredIn, appendSummary } from './lib/report-files.mjs';
import { finalizeRun } from './lib/finalize.mjs';
import { decompose } from './lib/decompose.mjs';
import { baseRecord, failureRecord } from './lib/recorded.mjs';
import { captureCheckpoint } from './lib/checkpoint-capture.mjs';
import { gitDeps } from './lib/checkpoint-resolve.mjs';
import { resolveForSubject, postPointer, ghRunDownload } from './lib/checkpoint-gh.mjs';
import { tmpdir } from 'node:os';
import { reviewRecordWrite } from './lib/review-wiring.mjs';
import { auditDispatch, compareAudit, reviewerEscalation, roundFindings } from './lib/review-round.mjs';
import { startBody, useStartComment, finishedBody } from './lib/progress.mjs';
import { permissionDenied, sanitize } from './lib/outcome.mjs';
import { classifyPreflight, classifyText, runnerSlot } from './lib/infra.mjs';
import { republishedMarker, alreadyRepublished, runRefusal, workflowRefusal, workflowsAllowed, republishedTelemetry, REPUBLISH_STALE_MS, republishState, parseRepublishing, claimedBody, republishEffectTag, resumeRefusal } from './lib/republish.mjs';
import { ROOT, args, setOutput, summary, readJson, parseWake, runUrlOf, git, remoteTip, changedVsMain, recordingFailures } from './commands/shared.mjs';
import { openDocsPrNumber, docsPushRefusal, dryOpenDocsPr, readLivePr, prDependencyContext, nitsNumber } from './commands/route-context.mjs';
import { cmdRoute, cmdDecompose } from './commands/route.mjs';
import { THREAD_READERS, telemetry, cmdRun, acceptResult, staleReason } from './commands/run.mjs';
export { dispatchPrNumber, infraRetryPr, closeHooks, openDocsPrNumber, docsPushRefusal, docsFacts, amendmentsFor, routeComment } from './commands/route-context.mjs';
export { SPEC_READERS, telemetry, resumeImplementer, cmdRun, compactWindow, runArgs, finishRun, extractStructured, staleReason } from './commands/run.mjs';

/** Fold this run's telemetry, and what it did to review threads, into the subject's scorecard. Measuring must never fail the job. */
async function scorecard(gh, subject, outDir, events = []) {
  const f = join(outDir, 'run.json');
  if (!subject?.number || !existsSync(f)) return;
  try { await recordRun(gh, subject, readJson(f), { events }); } catch (e) { console.error(`scorecard not updated: ${e.message}`); }
}

/**
 * The PR's review threads as apply sees them before it plans, or undefined for a subject with none to read.
 * A reviewer must not decide the PR's status without knowing its threads: if they cannot be read, the run fails
 * and the status stays pending. A fixer without them simply gets no replies.
 */
async function snapshotThreads(gh, subject, agent) {
  if (subject?.type !== 'pr' || !THREAD_READERS.has(agent)) return undefined;
  try { return await readThreads(gh, subject.number); }
  catch (e) {
    if (REVIEW_AGENTS.includes(agent)) throw new Error(`could not read the review threads of PR #${subject.number}; nothing was applied: ${e.message}`);
    console.error(`could not read the review threads of PR #${subject.number}; no replies posted: ${e.message}`);
    return undefined;
  }
}

/** The threads after this run's effects, for the scorecard's events. Null when they cannot be read. */
async function threadsAfter(gh, subject) {
  try { return await readThreads(gh, subject.number); }
  catch (e) { console.error(`review threads not re-read for the scorecard: ${e.message}`); return null; }
}

/** `scorecard --pr N | --issue N` publishes one card's roll-up now (it happens on close anyway); `scorecard report [--limit N] [--json]` adds them up for a retro. */
async function cmdScorecard(a) {
  if (a._[1] === 'report') return cmdReport(a);
  const gh = ghClient();
  const n = Number(a.pr ?? a.issue);
  if (!n) throw new Error('usage: scorecard --pr <n> | --issue <n> | report');
  const body = await finalizeCard(gh, { type: a.pr ? 'pr' : 'issue', number: n });
  console.log(body ?? `#${n} has no scorecard yet`);
}

/**
 * `scorecard report`: the roll-up for a retro. With no output flag it prints to stdout (markdown, or JSON with --json).
 * `--summary` appends the markdown to the workflow summary; `--out <dir>` writes factory-metrics.md and
 * factory-metrics.json there; `--load <path>` reads the runner's load CSV. A missing input is reported in the
 * output and never fails the report.
 */
async function cmdReport(a) {
  if (a.out === true) throw new Error('usage: scorecard report --out <dir>');
  if (a.load === true) throw new Error('usage: scorecard report --load <path>');
  const gh = ghClient();
  const items = await collect(gh, { limit: a.limit === undefined ? 100 : Number(a.limit) });
  const outputs = reportOutputs(items, { load: readLoad(loadPath(a.load)) });
  const writing = a.out !== undefined || a.summary === true;
  if (a.out !== undefined) {
    const written = writeReportFiles(String(a.out), outputs, { root: ROOT, isIgnored: ignoredIn(ROOT) });
    console.log(`wrote ${written.join(' and ')}`);
  }
  if (a.summary === true) {
    if (!appendSummary(outputs.md)) console.log('GITHUB_STEP_SUMMARY is not set: nothing appended to the workflow summary');
  }
  if (!writing) console.log(a.json ? outputs.json : outputs.md);
}

/**
 * The last step of the apply job, always run. It reads what the run left in out/ and the outcome of each step,
 * decides the run's one outcome and publishes it (start comment, run.json, ledger, summary, `::error::`). It never
 * fails the job: every write is best effort inside finalizeRun. Sets `outcome` and `preserve` as step outputs.
 */
async function cmdFinalize(a) {
  const outDir = String(a.out ?? 'out');
  let wake = {};
  try { wake = parseWake(a) ?? {}; } catch (e) { console.error(`finalize: no usable wake: ${e.message}`); }
  let gh = null;
  try { gh = ghClient(); } catch { gh = null; }   // no token: the outcome is still decided and written to the summary
  const { outcome, preserve } = await finalizeRun({ wake, outDir, env: process.env, gh, log: summary, annotate: (m) => console.log(m), now: new Date() });
  try { setOutput('outcome', outcome); setOutput('preserve', preserve ? 'true' : 'false'); }
  catch (e) { console.error(`finalize: step outputs not written: ${e.message}`); }
}

/** Add fields to out/run.json when it exists, so the finalizer can name what landed or was dropped. Never throws. */
function mergeRunJson(outDir, fields) {
  try {
    const f = join(outDir, 'run.json');
    if (existsSync(f)) writeFileSync(f, JSON.stringify({ ...readJson(f), ...fields }, null, 2));
  } catch (e) { console.error(`run.json not updated: ${e.message}`); }
}

/**
 * The scope of this round's review as the run wrote it (#122 part 2b): an incremental round may close only the threads
 * on the files it was given. A full round, or a run with no run.json, has no scope and closes as before.
 */
export function reviewScope(outDir) {
  const run = readIfExists(join(outDir, 'run.json')) ?? {};
  if (run.review_mode !== 'incremental') return undefined;
  return { mode: 'incremental', changed: Array.isArray(run.review_changed) ? run.review_changed : [] };
}

/** The review mode this run recorded in run.json ('full' or 'incremental'), or null when it recorded none. */
export function runReviewMode(outDir) {
  const mode = (readIfExists(join(outDir, 'run.json')) ?? {}).review_mode;
  return REVIEW_MODES.includes(mode) ? mode : null;
}

/**
 * The round record a full code-reviewer review leaves on its PR (#122). An incremental round does not rewrite it: the
 * record stays the last full review's. Returns no effects for other agents, other subjects and an incremental round.
 */
export async function roundRecordEffects({ gh, agent, w, result, outDir }) {
  if (agent !== 'code-reviewer' || w.subject?.type !== 'pr' || !w.subject.number || !w.subject.headSha) return [];
  const run = readIfExists(join(outDir, 'run.json')) ?? {};
  if (run.review_mode === 'incremental') return [];
  return reviewRecordWrite({
    gh,
    pr: w.subject.number,
    head: w.subject.headSha,
    pins: readIfExists(join(outDir, 'pins.json')) ?? {},
    result,
  });
}

/**
 * Writes the round record after the review's own effects have landed. Best-effort: a failed write is logged and the
 * apply carries on, so thread events, verify and the summary still run. The next round then reads the older record,
 * which at worst asks for a full review. Returns whether a record was written.
 */
export async function storeRoundRecord({ gh, agent, w, result, outDir }) {
  try {
    const effects = await roundRecordEffects({ gh, agent, w, result, outDir });
    if (!effects.length) return false;
    await execute(gh, effects);
    return true;
  } catch (e) {
    console.error(`round record not written: ${e.message}`);
    return false;
  }
}

/** Whether these effects open the docs batch's pull request. */
function docsOpened(effects) {
  return effects.some((e) => e.op === 'createPr' && e.head === DOCS_BRANCH && Number.isInteger(e.result?.number));
}

/**
 * Closes any factory/docs duplicate the factory opened, keeping the lowest-numbered one (docsDuplicateEffects). A
 * failure is logged, not thrown: the pull request this run opened is already published.
 */
export async function closeDocsDuplicates(gh) {
  try {
    const fx = docsDuplicateEffects(await openDocsPrs(gh), factoryBotLogin());
    if (fx.length) await execute(gh, fx);
  } catch (e) { console.error(`docs duplicate check: ${sanitize(e.message)}`); }
}

/**
 * The audit of a sampled incremental round (#165), queued by that round's apply. It sends one review.audit dispatch to
 * wake the code-reviewer in full mode on the same head. Nothing else: the round's own verdict, threads and status are
 * as they were. A round that cannot be audited records why in run.json (skipped, never a miss and never a pass).
 * Best effort: a failed dispatch is logged and the apply carries on.
 */
export async function dispatchAudit({ gh, w, result, outDir, threads }) {
  const run = readIfExists(join(outDir, 'run.json')) ?? {};
  if (run.review_mode !== 'incremental' || run.review_audit !== true) return;
  if (!w.subject || w.subject.type !== 'pr' || !w.subject.number || !w.subject.headSha) return;
  const planned = auditDispatch({
    mode: run.review_mode,
    audit: run.review_audit,
    escalated: Boolean(reviewerEscalation(result, 'incremental')),
    hop: w.hop,
    round: w.round ?? 0,
    subject: w.subject,
    runId: process.env.GITHUB_RUN_ID ?? null,
    findings: roundFindings({ judged: judgeFindings(result.comments ?? [], 'code-reviewer'), resolutions: result.thread_resolutions ?? [], threads: threads ?? [] }),
    changed: Array.isArray(run.review_changed) ? run.review_changed : [],
  });
  if (!planned) return;
  if (planned.skip) {
    mergeRunJson(outDir, { audit_result: 'skipped', audit_skip: planned.skip, audit_reason: planned.reason });
    summary(`Audit of this round not run: ${planned.reason}. Not a miss and not a pass.`);
    return;
  }
  try {
    await execute(gh, [{ op: 'dispatch', type: planned.dispatch.type, payload: planned.dispatch.payload }]);
    summary(`Shadow full review of ${String(w.subject.headSha).slice(0, 12)} queued (review.audit). It is measured, not posted.`);
  } catch (e) {
    console.error(`audit not queued: ${e.message}`);
    mergeRunJson(outDir, { audit_result: 'skipped', audit_skip: 'not-sent', audit_reason: String(e.message ?? e).slice(0, 200) });
  }
}

/**
 * The shadow full review of a sampled incremental round (#165). It is read-only toward the PR: no review, comment,
 * thread, status, round record, verify or start comment. It compares its findings with the incremental round's, which
 * the dispatch carried, and records the result in run.json and the scorecard. A head that moved or a PR that closed
 * while it ran drops the audit: not a miss, not a pass.
 */
export async function applyAudit({ w, result, outDir, dry, given }) {
  const shadow = roundFindings({ judged: judgeFindings(result.comments ?? [], 'code-reviewer') });
  const compared = compareAudit({
    shadow,
    incremental: Array.isArray(w.data?.findings) ? w.data.findings : [],
    changed: Array.isArray(w.data?.changed) ? w.data.changed : [],
  });
  if (dry) { console.log(JSON.stringify(compared, null, 2)); return; }
  const gh = given ?? ghClient();
  const stale = await staleReason(gh, w.subject, null).catch((e) => `the pull request could not be read (${e.message})`);
  if (stale) {
    mergeRunJson(outDir, { audit_result: 'skipped', audit_skip: 'dropped', audit_reason: stale });
    summary(`Audit dropped: ${stale}. Not a miss and not a pass.`);
    await scorecard(gh, w.subject, outDir);
    return;
  }
  mergeRunJson(outDir, compared);
  summary(`Audit of the incremental round (run ${w.data?.run_id ?? '?'}): ${compared.audit_result}; ${compared.audit_findings} finding(s), ${compared.audit_misses} miss(es), ${compared.audit_missed_in_unchanged} in unchanged files. Shadow only: nothing was posted.`);
  await scorecard(gh, w.subject, outDir);
}

/**
 * execute, recording in run.json what reached GitHub and whether the publish held. A failure part-way writes the
 * scorecard before the original error is rethrown unchanged: the run is measured even though it did not finish.
 */
async function executeRecording(gh, effects, outDir, subject) {
  const landed = [];
  try {
    const out = await execute(gh, effects, { onEffect: (e) => landed.push(e.op) });
    // A pull request opened already awaiting Lore gets its dependency comment now that its number exists.
    for (const e of effects) {
      if (e.op !== 'createPr' || !e.dependency || !e.result?.number) continue;
      const existing = await prDependencyContext(gh, e.result.number);
      await execute(gh, setDependencyEffects({ issue: e.result.number, record: e.dependency, existingCommentId: existing.dependency.commentId ?? null, headSha: e.result.head?.sha ?? null, runUrl: runUrlOf() }));
    }
    mergeRunJson(outDir, appliedFields(effects, landed, false));
    return out;
  } catch (e) {
    mergeRunJson(outDir, { landed, ...appliedFields(effects, landed, true) });
    await scorecard(gh, subject, outDir);
    throw e;
  }
}


/**
 * What an implementer's change did, added to its run's work package: the modules and files added (against main),
 * and whether it finished with no human step (see finishedUnattended: pushed, ready, and no Lore assets for a human to submit). Best effort: a git read
 * that fails leaves those figures null, and nothing here fails the job.
 */
export function recordPackage(outDir, pushedSha, result) {
  const f = join(outDir, 'run.json');
  try {
    if (!existsSync(f)) return;
    const t = readJson(f);
    const figures = { unattended: finishedUnattended(pushedSha, result), modules: null, files_added: null };
    if (!pushedSha) { figures.modules = []; figures.files_added = 0; }
    else {
      try {
        figures.modules = modulesOf(changedVsMain(pushedSha));
        figures.files_added = git(['diff', '--name-only', '--no-renames', '--diff-filter=A', `refs/remotes/origin/main...${pushedSha}`]).split('\n').filter(Boolean).length;
      } catch (e) { console.error(`work package files not read: ${e.message}`); }
    }
    writeFileSync(f, JSON.stringify({ ...t, work: { ...(t.work ?? {}), ...figures } }, null, 2));
  } catch (e) { console.error(`work package not recorded: ${e.message}`); }
}

/** The reviewers whose findings can be non-blocking nits for the bulk-fix issue. */
const REVIEWERS_WITH_NITS = new Set(['code-reviewer', 'originality-reviewer']);

/**
 * The scorecard's review counts: blocking, nits, demoted and each blocking reason, as the policy judged
 * them. Written beside the run's telemetry, so the scorecard can total them with the rest of the run.
 */
function recordFindings(outDir, agent, result) {
  const f = join(outDir, 'run.json');
  if (!existsSync(f)) return;
  const list = agent === 'code-reviewer' ? result.comments : result.findings;
  const findings = findingCounts(judgeFindings(list ?? [], agent));
  writeFileSync(f, JSON.stringify({ ...readJson(f), findings }, null, 2));
}

export async function cmdApply(a, { gh: given } = {}) {
  const w = parseWake(a);
  const agent = a.agent ?? w.agent;
  const resultPath = String(a.result ?? 'result.json');
  const outDir = dirname(resultPath) || '.';
  const dry = Boolean(a['dry-run']);
  const runUrl = process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}` : undefined;
  const ctxBase = { hop: w.hop, round: w.round ?? 0, subject: w.subject, data: w.data, runUrl, defaultBranch: a.base ?? 'main' };

  // The shadow full review of a sampled incremental round (#165) that produced no result is measured as skipped, and
  // never posted: a stop on the PR would be a comment the audit is not allowed to make.
  if (agent === 'code-reviewer' && w.data?.audit === true && !existsSync(resultPath)) {
    mergeRunJson(outDir, { audit_result: 'skipped', audit_skip: 'dropped', audit_reason: 'the shadow review produced no result' });
    if (!dry) await scorecard(given ?? ghClient(), w.subject, outDir);
    summary('Audit of a sampled incremental round produced no result: not a miss and not a pass.');
    return;
  }

  const stopFile = join(outDir, 'stop.json');
  if (!existsSync(resultPath) && existsSync(stopFile)) {
    const effects = useStartComment(stopEffects(agent, readJson(stopFile), ctxBase), w.start, w.subject?.number, agent, runUrl);
    if (dry) { console.log(JSON.stringify(effects, null, 2)); return; }
    const gh0 = given ?? ghClient();
    await execute(gh0, effects);
    mergeRunJson(outDir, { disposition: 'none' });   // stopped before a result: nothing was published
    await scorecard(gh0, w.subject, outDir);
    summary(`${agent} was stopped before starting; said why on the thread`);
    return;
  }

  const result = acceptResult(agent, readJson(resultPath), 'apply');
  if (agent === 'verify') return applyVerify({ w, result, outDir, ctxBase, runUrl, dry });
  if (agent === 'code-reviewer' && w.data?.audit === true) return applyAudit({ w, result, outDir, dry, given });
  // perf.json is written by the factory before perf-sentinel runs; the agent cannot write it.
  const perfFile = join(outDir, 'perf.json');
  const perf = agent === 'perf-sentinel' && existsSync(perfFile) ? readJson(perfFile) : undefined;
  // pushed.json is written by `push` in this job when it pushed the agent's commits.
  const pushedFile = join(outDir, 'pushed.json');
  const pushed = existsSync(pushedFile) ? readJson(pushedFile) : null;
  if (dry) {
    // A dry run plans against the threads in --threads (a JSON array of threads as threads.mjs normalises them), or none.
    const threads = a.threads ? readJson(String(a.threads)) : [];
    // A dry docs-keeper plan takes the open docs pull request as `--open-docs-pr N` (or `none`); it is not read from GitHub here.
    const openDocsPr = agent === 'docs-keeper' ? dryOpenDocsPr(a['open-docs-pr']) : undefined;
    const planned = planEffects(agent, result, { ...ctxBase, perf, nitsIssue: undefined, pushed: undefined, threads, openDocsPr });
    console.log(JSON.stringify(useStartComment(planned, w.start, w.subject?.number, agent, runUrl), null, 2));
    return;
  }
  const gh = given ?? ghClient();
  const stale = await staleReason(gh, w.subject, pushed?.sha);
  if (stale) {
    summary(`Not applying ${agent}'s result: ${stale}. The new head gets its own run.`);
    mergeRunJson(outDir, droppedFields(stale));
    if (w.start) await execute(gh, [{ op: 'updateComment', id: w.start, body: finishedBody(agent, `result dropped: ${stale}`, runUrl) }]);
    await scorecard(gh, w.subject, outDir);   // the model calls were paid for even though the result was dropped
    return;
  }
  const threads = await snapshotThreads(gh, w.subject, agent);
  // A review says where its nits went: the bulk-fix issue's number, when it exists yet.
  const nitsIssue = REVIEWERS_WITH_NITS.has(agent) ? await nitsNumber(gh) : undefined;
  // The docs batch opens its pull request only when none is open: read that now, unknown means refuse (see planEffects).
  // This apply job runs after the push job, so the read is after the push (the push refuses while one is open, see pushBundle).
  const openDocsPr = agent === 'docs-keeper' ? await openDocsPrNumber(gh) : undefined;
  // A build doctor's awaiting record edits the PR's dependency comment in place: its current state is read here.
  const dependency = agent === 'build-doctor' && gh && w.subject?.number ? (await prDependencyContext(gh, w.subject.number)).dependency : undefined;
  // A fix run that states closes reads its pull request's live body: updatePrBody is planned only if the closing line would change (#118).
  const livePr = IMPLEMENTERS.includes(agent) && w.subject?.type === 'pr' && w.subject.number && typeof result.closes === 'boolean'
    ? await readLivePr(gh, w.subject.number) : undefined;
  const planned = planEffects(agent, result, { ...ctxBase, perf, nitsIssue, pushed: Boolean(pushed), threads, openDocsPr, dependency, livePr, review: reviewScope(outDir) });
  const effects = useStartComment(planned, w.start, w.subject?.number, agent, runUrl);
  if (REVIEWERS_WITH_NITS.has(agent)) recordFindings(outDir, agent, result);
  await executeRecording(gh, effects, outDir, w.subject);
  // Two batches can both read no open docs pull request: a duplicate the factory opened is closed, the lowest number kept.
  if (docsOpened(effects)) await closeDocsDuplicates(gh);
  // The round record goes after the review's own effects and is read back by the next round, never by this one.
  // It is not behind the incremental switch: a full review always leaves one (#122 amendment 7767434209).
  const recorded = await storeRoundRecord({ gh, agent, w, result, outDir });
  // A sampled incremental round queues its shadow full review (#165). Best effort: it never fails this apply.
  if (agent === 'code-reviewer') await dispatchAudit({ gh, w, result, outDir, threads });
  if (IMPLEMENTERS.includes(agent)) recordPackage(outDir, pushed?.sha, result);
  summary(`Applied ${effects.length} effect(s) for ${agent}: ${effects.map((e) => e.op).join(', ')}${recorded ? '; round record written' : ''}`);
  // Reviewers' thread work, counted: what this run opened and resolved, from the threads before and after.
  const after = threads && REVIEW_AGENTS.includes(agent) ? await threadsAfter(gh, w.subject) : null;
  const events = after ? threadEvents(threads, after, { round: ctxBase.round, mode: runReviewMode(outDir) }) : [];
  await scorecard(gh, w.subject, outDir, events);
  // Once everything else is green on this commit, verify captures it (and the ready ping waits for verify).
  if (VERIFY_ENABLED && w.subject?.type === 'pr' && VERIFY_TRIGGERS.has(agent)) await requestVerify(gh, w);
}

/** Steps whose result can complete a PR's checks: after each, see whether verify may run. */
const VERIFY_TRIGGERS = new Set(['code-reviewer', 'originality-reviewer', 'perf-sentinel', 'test-engineer']);

/** Ask for verify when the PR's checks are green. Never fails the apply: a missed request is logged. */
async function requestVerify(gh, w) {
  try {
    const runUrl = process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}` : undefined;
    const r = await requestVerifyIfGreen(gh, w.subject.number, { hop: w.hop, round: w.round ?? 0, execute, runUrl });
    summary(r.requested ? `#${w.subject.number}: verify requested for ${String(w.subject.headSha ?? '').slice(0, 12)}` : `#${w.subject.number}: verify not requested: ${r.reason}`);
  } catch (e) { console.error(`verify request for #${w.subject.number} failed: ${e.message}`); }
}

/**
 * verify's result. The commit is checked first: a capture of an old head must not publish evidence, or
 * prune the evidence of the head that replaced it. Then the images are published (vetted by apply), the
 * brief's criteria are checked against the verdicts, and the comment and status are applied.
 */
export async function applyVerify({ w, result, outDir, ctxBase, runUrl, dry, gh: given }) {
  const n = w.subject?.number;
  const sha = w.subject?.headSha;
  const gh = dry ? null : (given ?? ghClient());
  if (!dry) {
    const stale = await staleReason(gh, w.subject);
    if (stale) {
      summary(`Not applying verify's result: ${stale}. The new head gets its own run.`);
      mergeRunJson(outDir, droppedFields(stale));
      if (w.start) await execute(gh, [{ op: 'updateComment', id: w.start, body: finishedBody('verify', `result dropped: ${stale}`, runUrl) }]);
      await scorecard(gh, w.subject, outDir);
      return;
    }
  }
  // The brief's criteria are read from the pinned contract; if that read fails, the verdicts stand alone.
  const spec = dry ? { criteria: [] } : await specForPr(gh, n).catch((e) => { console.error(`could not read the contract of #${n}: ${e.message}`); return { criteria: [] }; });
  let evidence = { uploaded: [], dropped: [] };
  if (result.status === 'captured' && !w.skip && !dry) {
    const cf = captureFiles(outDir);
    const pub = await publishEvidence(gh, { pr: n, sha, files: cf.files, preDropped: cf.preDropped });
    evidence = { uploaded: pub.uploaded, dropped: pub.dropped };
    if (cf.problem) evidence.dropped.push({ name: 'capture', reason: cf.problem });
  }
  const reported = new Set((result.criteria ?? []).map((c) => c.criterion));
  const briefMissing = spec.criteria.filter((c) => !reported.has(c)).length;
  const planned = planEffects('verify', result, { ...ctxBase, skip: w.skip, evidence, briefCriteria: spec.criteria, briefMissing });
  // The PR keeps one evidence comment: a new head edits it in place, and only the run's own start comment is removed.
  const existing = dry ? null : await evidenceCommentOf(gh, n);
  const effects = placeEvidenceComment(planned, { startId: w.start, existingId: existing?.id, number: n, agent: 'verify', runUrl });
  if (dry) { console.log(JSON.stringify(effects, null, 2)); return; }
  await executeRecording(gh, effects, outDir, w.subject);
  summary(`Applied ${effects.length} effect(s) for verify: ${effects.map((e) => e.op).join(', ')}; ${evidence.uploaded.length} image(s) published, ${evidence.dropped.length} dropped`);
  await scorecard(gh, w.subject, outDir);
}

// The ready ping runs in its own workflow job (`ready`), serialized per PR, after apply. Apply
// never runs it, so a burst of applies on one PR cannot race the ping.
const READY_AGENTS = new Set(['code-reviewer', 'originality-reviewer', 'perf-sentinel', 'verify']);
export async function cmdReady(a) {
  const w = parseWake(a) ?? {};
  if (w.subject?.type !== 'pr' || !READY_AGENTS.has(w.agent)) { summary(`ready: no check for ${w.agent ?? 'unknown agent'}`); return; }
  const ready = await announceIfReady(ghClient(), w.subject.number, { execute });
  summary(ready.ready ? `#${w.subject.number} is ready for review; reviewers notified` : `#${w.subject.number} not announced: ${ready.reason}`);
}


/** Paths a nit-sweep may not touch: story data (the write-scene path) and binary assets (Lore). */
const SWEEP_REFUSED = [/^Content\/Data\/Story\//, /\.(uasset|umap)$/i];

/**
 * Agent job (#91, part 2a): after the agent exits, keep what an unfinished run left: commits ahead of origin and any
 * uncommitted changes, as out/checkpoint/ (bundle, patch, manifest). Best effort: it never fails the job. A ready
 * result writes nothing. Nothing is posted and nothing wakes an agent; the trusted side validates a checkpoint before use.
 */
function cmdCheckpoint(a) {
  const w = parseWake(a);
  const agent = a.agent ?? w.agent;
  const resultPath = String(a.result ?? 'result.json');
  const runDir = dirname(resultPath) || '.';
  const out = String(a.out ?? join('out', 'checkpoint'));
  const subject = w.subject ?? {};
  // The branch comes from the wake, never from the agent's result: a run with no result, or a hostile one, has the same branch.
  const branch = subject.type === 'pr' ? subject.headRef : `factory/issue-${subject.number}`;
  let result = null;
  try {
    const parsed = existsSync(resultPath) ? readJson(resultPath) : null;
    // Only a result that passes the schema is read at all; anything else counts as no result.
    if (parsed && validate(readJson(join(ROOT, 'factory', 'schemas', `${agent}.json`)), parsed).length === 0) result = parsed;
  } catch { result = null; }
  // A missing or unreadable run-end.json only drops the telemetry fields; it never stops the capture.
  let runEnd = {};
  try { if (existsSync(join(runDir, 'run-end.json'))) runEnd = readJson(join(runDir, 'run-end.json')) ?? {}; } catch { runEnd = {}; }
  const ended = { ...runEnd, outcome: a.ended ? String(a.ended) : null };
  try {
    const r = captureCheckpoint({
      repo: String(a.repo ?? ROOT), out, agent, runId: process.env.GITHUB_RUN_ID ?? null, hop: Number.isInteger(w.hop) ? w.hop : null,
      round: Number.isInteger(w.round) ? w.round : 0, subject, branch, result, ended,
      pins: readIfExists(join(runDir, 'pins.json')) ?? {},
    });
    summary(r.written ? `${agent}: checkpoint kept (${r.status}): ${r.commits} of ${r.commitsTotal} commit(s), ${r.uncommitted ? 'uncommitted changes' : 'no uncommitted changes'}${r.truncated ? ', truncated' : ''}` : `${agent}: no checkpoint: ${r.reason}`);
  } catch (e) {
    // Capture must never fail the job: it would recreate the loss it exists to prevent.
    console.error(`checkpoint not captured: ${String(e?.message ?? e).split('\n')[0].slice(0, 200)}`);
  }
}

/** The short reason a checkpoint step gives in its log line: the first line of the message, capped. */
const briefReason = (e) => String(e?.message ?? e).split('\n')[0].slice(0, 200);

/**
 * `checkpoint-resolve --wake JSON [--artifacts DIR] [--out out]` (#91, trusted side): find the newest checkpoint
 * that validates for this subject and write out/checkpoint-resolution.json. GET requests only: it posts no comment,
 * sets no label and dispatches nothing. Its git work writes no branch; the bundle is fetched under a scratch ref that
 * is removed before it returns. Any failure is a fresh start, and the file says why.
 */
async function cmdCheckpointResolve(a) {
  const w = parseWake(a);
  const subject = w.subject ?? {};
  const agent = a.agent ?? w.agent;
  // Only implementers resume (#91). Anyone else exits before any GitHub call.
  if (!IMPLEMENTERS.includes(agent)) { summary(`checkpoint: none for ${agent ?? 'unknown agent'} (only implementers resume)`); return; }
  const out = String(a.out ?? 'out');
  const artifactsDir = String(a.artifacts ?? join(process.env.RUNNER_TEMP || tmpdir(), 'checkpoint-artifacts'));
  const tip = spawnSync('git', ['rev-parse', '--verify', '-q', 'origin/main'], { cwd: process.cwd(), encoding: 'utf8' });
  const defaultTip = tip.status === 0 ? tip.stdout.trim() : null;
  let r;
  try {
    r = await resolveForSubject({ gh: ghClient(), subject, artifactsDir, deps: gitDeps(process.cwd()), defaultTip, download: ghRunDownload });
  } catch (e) {
    r = { chosen: null, skipped: [{ run: null, step: 'resolve', reason: briefReason(e) }] };
  }
  const chosen = r.chosen
    ? { run: r.chosen.pointer.runId, artifact: r.chosen.pointer.artifact, dir: r.chosen.dir, action: r.chosen.action, changed: r.chosen.changed, drift: r.chosen.drift, reason: r.chosen.reason }
    : null;
  mkdirSync(out, { recursive: true });
  const body = { v: 1, subject: { type: subject.type ?? null, number: subject.number ?? null }, chosen, skipped: r.skipped };
  writeFileSync(join(out, 'checkpoint-resolution.json'), `${JSON.stringify(body, null, 2)}\n`);
  summary(chosen ? `checkpoint ${chosen.run}: ${chosen.action}` : `no checkpoint used: ${r.skipped.map((s) => `${s.run ?? '-'} ${s.step}`).join('; ') || 'none on this subject'}`);
}

/**
 * `checkpoint-pointer --wake JSON [--out out/checkpoint]` (apply job, #91): post the bot pointer for a kept
 * checkpoint, and edit the pointers beyond the newest few to superseded. Best effort: it never fails the job. It
 * writes nothing else: no label, no dispatch, no hop.
 */
async function cmdCheckpointPointer(a) {
  const w = parseWake(a);
  const dir = String(a.out ?? join('out', 'checkpoint'));
  try {
    const agent = String(w.agent ?? '');
    if (!agent) throw new Error('the wake names no agent');
    const r = await postPointer({
      gh: ghClient(), subject: w.subject ?? {}, agent, artifact: `factory-${agent}-checkpoint`,
      manifest: readIfExists(join(dir, 'manifest.json')), notKept: existsSync(join(dir, 'not-kept.json')),
      runId: process.env.GITHUB_RUN_ID || null, bot: factoryBotLogin(),
    });
    summary(r.posted ? `${agent}: checkpoint pointer posted${r.superseded.length ? `; superseded ${r.superseded.join(', ')}` : ''}` : `${agent}: no checkpoint pointer: ${r.reason}`);
  } catch (e) {
    // A pointer that fails to post leaves the run's outcome unchanged: the checkpoint is simply not offered for resume.
    console.error(`checkpoint pointer not posted: ${briefReason(e)}`);
  }
}

/** Agent job: package the agent's commits (only what origin lacks) for the trusted apply job. */
function cmdBundle(a) {
  const w = parseWake(a);
  const agent = a.agent ?? w.agent;
  const resultPath = String(a.result ?? 'result.json');
  if (!existsSync(resultPath)) { summary(`${agent}: no result, nothing to bundle`); return; }
  const result = readJson(resultPath);
  const plan = pushPlan(agent, result, w.subject);
  const out = String(a.out ?? 'branch.bundle');
  if (!plan) { summary(`${agent}: nothing to push`); return; }
  // The tip the bundle was cut against: what the push must fast-forward from, recorded for a later republish.
  writeFileSync(join(dirname(resultPath) || '.', 'base.json'), JSON.stringify(baseRecord(plan.remote, remoteTip(plan.remote)), null, 2));
  const ahead = git(['rev-list', '--count', `refs/heads/${plan.local}`, '--not', '--remotes=origin']);
  if (ahead === '0') { summary(`${agent}: ${plan.local} has no new commits`); return; }
  if (agent === 'nit-sweeper') {
    // A sweep tidies text and code. Story data and binary assets are never swept: they go through their own paths.
    const touched = changedVsMain(`refs/heads/${plan.local}`);
    const refused = [...new Set(touched.filter((f) => SWEEP_REFUSED.some((re) => re.test(f))))];
    if (refused.length) throw new Error(`nit-sweeper may not change ${refused.join(', ')}: story data and binary assets are not swept`);
  }
  if (agent === 'docs-keeper') {
    // The docs batch changes docs/, CLAUDE.md and the watermark only: no code, story data or binaries.
    const bad = docsPathViolations(changedVsMain(`refs/heads/${plan.local}`));
    if (bad.length) throw new Error(`docs-keeper may only change docs/, CLAUDE.md and ${DOCS_WATERMARK}; refused: ${bad.join(', ')}`);
  }
  git(['bundle', 'create', out, `refs/heads/${plan.local}`, '--not', '--remotes=origin']);
  summary(`${agent}: bundled ${ahead} commit(s) on ${plan.local} for ${plan.remote}`);
}

/**
 * Apply job, docs batch: the fetched branch must change only docs paths, and its watermark must hold the main SHA
 * the run documented up to. That SHA must be on origin/main, so a watermark can never point past what was merged.
 */
function checkDocsBatch(ref, result) {
  const bad = docsPathViolations(changedVsMain(ref));
  if (bad.length) throw new Error(`docs-keeper may only change docs/, CLAUDE.md and ${DOCS_WATERMARK}; refused: ${bad.join(', ')}`);
  const shown = spawnSync('git', ['show', `${ref}:${DOCS_WATERMARK}`], { cwd: ROOT, encoding: 'utf8' });
  const problem = watermarkProblem(shown.status === 0 ? shown.stdout : null, result.watermark_to);
  if (problem) throw new Error(`docs-keeper: ${problem}`);
  const onMain = spawnSync('git', ['merge-base', '--is-ancestor', result.watermark_to, 'refs/remotes/origin/main'], { cwd: ROOT, encoding: 'utf8' });
  if (onMain.status !== 0) throw new Error(`docs-keeper: watermark ${result.watermark_to.slice(0, 12)} is not on origin/main (or main cannot be read)`);
}

/**
 * Apply job (trusted checkout): push an agent's branch. The branch is recomputed here from the
 * agent's validated result, never taken from the agent's workspace.
 */
async function cmdPush(a) {
  const w = parseWake(a);
  const agent = a.agent ?? w.agent;
  const resultPath = String(a.result ?? 'result.json');
  const result = acceptResult(agent, readJson(resultPath), 'push for');
  const plan = pushPlan(agent, result, w.subject);
  if (!plan) { summary(`${agent}: no branch to push`); return; }
  // Commits made on a PR's head only go out if that head is still the one the agent started from.
  const gh = ghClient();
  const stale = await staleReason(gh, w.subject);
  if (stale) { summary(`${agent}: not pushing: ${stale}`); return; }
  const sha = await pushBundle({ bundle: String(a.bundle ?? 'branch.bundle'), plan, agent, result, subject: w.subject, gh });
  if (sha === null) return;   // refused and said so in the summary: no pushed.json, so apply records no push
  writeFileSync(join(dirname(resultPath) || '.', 'pushed.json'), JSON.stringify({ remote: plan.remote, sha }, null, 2));
  summary(`${agent}: pushed ${plan.remote} at ${sha.slice(0, 12)}`);
}

/**
 * The push core, shared by `push` and `republish`: verify the bundle, fetch its branch under refs/factory-incoming,
 * check a docs batch, push to origin and return the pushed sha, or null when a docs push is refused. Review fixes add
 * to an existing branch, so they must fast-forward; a fresh branch may be replaced.
 *
 * A docs batch is refused before anything is fetched when a docs pull request is open or cannot be read. This is the
 * check before the push; the apply job reads again after it and closes any duplicate (see cmdApply). The window
 * between this read and the push is still open: a concurrent batch can replace the branch in those seconds.
 */
export async function pushBundle({ bundle, plan, agent, result, subject, gh }) {
  if (agent === 'docs-keeper') {
    const why = await docsPushRefusal(gh);
    if (why) { summary(`${agent}: not pushing: ${why}`); return null; }
  }
  git(['bundle', 'verify', bundle]);
  git(['fetch', '--no-tags', bundle, `refs/heads/${plan.local}:refs/factory-incoming/${plan.remote}`]);
  if (agent === 'docs-keeper') checkDocsBatch(`refs/factory-incoming/${plan.remote}`, result);
  const fastForwardOnly = plan.local === plan.remote && pushMode(agent, subject) === 'ff';
  git(['push', ...(fastForwardOnly ? [] : ['--force-with-lease']), 'origin', `refs/factory-incoming/${plan.remote}:refs/heads/${plan.remote}`]);
  return git(['rev-parse', `refs/factory-incoming/${plan.remote}`]);
}


async function cmdDispatch(a) {
  const payload = typeof a.payload === 'string' ? JSON.parse(a.payload) : {};
  if (a.file) payload.notes = readFileSync(String(a.file), 'utf8').slice(0, 60000);
  if (a.build) payload.build = String(a.build);
  const gh = ghClient();
  if (!Number.isInteger(payload.hop)) {
    // A CI failure on an agent's push continues that chain's hop count; a human's push starts at 0.
    const actor = a.actor ? { login: String(a.actor), type: String(a.actor).endsWith('[bot]') ? 'Bot' : 'User' } : null;
    if (a.thread && actor && classifySender(actor) !== 'human') {
      const texts = await threadTexts(gh, Number(a.thread));
      payload.hop = latestHop(texts);
      if (!Number.isInteger(payload.round)) payload.round = latestRound(texts);
    }
    else payload.hop = Number(process.env.CIM_FACTORY_HOP ?? 0);
  }
  await execute(gh, [{ op: 'dispatch', type: a.type, payload }]);
  summary(`Dispatched ${a.type} (hop ${payload.hop})`);
}

/**
 * `scope --base A --head B`: does the change reach the game (runtime=true) or only docs, the factory and
 * story text (runtime=false)? CI skips the Windows build and Unreal tests when it doesn't. Anything it
 * can't work out counts as runtime. Content/Data/Story is runtime here: Unreal tests may read it.
 */
function cmdScope(a) {
  const r = a.base && a.head && !/^0+$/.test(String(a.base)) ? spawnSync('git', ['diff', '--name-only', String(a.base), String(a.head)], { cwd: ROOT, encoding: 'utf8' }) : null;
  const files = r && r.status === 0 ? r.stdout.split('\n').map((l) => l.trim()).filter(Boolean) : [];
  const runtime = files.length === 0 || files.some((f) => PERF_PATHS.some((re) => re.test(f)) || /^Content\//.test(f));
  setOutput('runtime', String(runtime));
  console.log(`scope: ${files.length} changed file(s); runtime=${runtime}`);
}

/**
 * `reconcile --mode scan|write`: find stuck factory work and plan the repairs. No model call.
 * scan: reads GitHub with the read-only token, plans, and writes findings.json, repairs.json and tracking.json
 *       to the directory (default out/reconcile) plus the job summary. It writes nothing to GitHub.
 * write: with the App token, executes the planned repairs and the summary edit. It reads only that directory.
 * The summary comment is edited only when its signature changes; a repair that throws is reported and fails the job.
 */
async function cmdReconcile(a) {
  const dir = resolve(String(a.dir ?? join(ROOT, 'out', 'reconcile')));
  mkdirSync(dir, { recursive: true });
  if (a.mode === 'scan') return reconcileScan(dir);
  if (a.mode === 'write') return reconcileWrite(dir);
  throw new Error('reconcile needs --mode scan or --mode write');
}

async function reconcileScan(dir) {
  const now = Date.now();
  const snapshot = await readSnapshot(ghClient(), { env: process.env, root: ROOT, now });
  const plan = reconcile(snapshot, now);
  const prev = snapshot.tracking?.body ?? null;
  // The watermark is only kept in the tracking comment, so without one nothing is stored. It moves to the scan's
  // start (held back to the oldest run still open) at most once a day; a quiet repo does not edit the comment.
  const trackingIssue = snapshot.trackingIssue;
  const stored = snapshot.runWindow?.watermark ?? null;
  const next = nextWatermark({ scanStart: now, runs: snapshot.runs });
  const due = Boolean(trackingIssue) && watermarkDue({ stored, next, now });
  const watermark = trackingIssue ? (due ? next : stored) : null;
  const { sig, body, dispatches } = renderTracking({ findings: plan.findings, repairs: plan.repairs, prev, now, watermark });
  const changed = trackingSignature(prev) !== sig || due;
  writeFileSync(join(dir, 'findings.json'), JSON.stringify(plan.findings, null, 2));
  writeFileSync(join(dir, 'repairs.json'), JSON.stringify(plan.repairs, null, 2));
  writeFileSync(join(dir, 'tracking.json'), JSON.stringify({ issue: trackingIssue, id: snapshot.tracking?.id ?? null, changed, body, sig, watermark }, null, 2));
  summary(`${body}\n\n${scanNote({ trackingIssue, changed, window: snapshot.runWindow, dispatches })}`);
  console.log(`reconcile: ${plan.findings.length} finding(s), ${plan.repairs.length} repair(s), summary ${changed ? 'changed' : 'unchanged'}`);
}

async function reconcileWrite(dir) {
  const repairs = JSON.parse(readFileSync(join(dir, 'repairs.json'), 'utf8'));
  const tracking = JSON.parse(readFileSync(join(dir, 'tracking.json'), 'utf8'));
  const gh = ghClient();
  const failed = [];
  for (const r of repairs) {
    try {
      await execute(gh, [r.effect]);
    } catch (e) {
      // The attempt stays recorded in the summary, so the guard counts it: a failed write is not retried at once.
      failed.push(`${r.key}: ${e.message}`);
      console.error(`reconcile repair ${r.key} failed: ${e.message}`);
    }
  }
  if (tracking.changed && tracking.issue) {
    const body = `${tracking.body}\n${marker(0, 'reconcile', 0)}`;
    const effect = tracking.id ? { op: 'updateComment', id: tracking.id, body } : { op: 'comment', issue: tracking.issue, body };
    await execute(gh, [effect]);
  }
  summary(`Reconcile wrote ${repairs.length - failed.length}/${repairs.length} repair(s)${failed.length ? `; failed: ${failed.join('; ')}` : ''}.`);
  if (failed.length) throw new Error(`${failed.length} reconcile repair(s) failed`);
}

/**
 * `dependency-probe --pr N`: the read-only check the unreal job runs before it compiles. It reads the PR's
 * dependency (labels and bot comments), its changed files, lore-manifest.json and the CI Lore workspace
 * (CIM_LORE_WORKSPACE). It writes no labels, comments or statuses; the dispatch job records a clear.
 * Outputs: `waiting` (skip the integrated checks), `cleared` (the wait clears now), `reason`, `waiting_for`.
 * CIM_LORE_REVISIONS (comma-separated) lists the revisions the workspace reports present. Without it the
 * revision check fails closed: a Lore wait then clears only by a person removing the label (open question 5, #63).
 */
async function cmdDependencyProbe(a) {
  const number = Number(a.pr ?? process.env.PR_NUMBER);
  const out = (waiting, cleared, reason, waitingFor = '') => {
    const clean = (s) => String(s ?? '').replace(/[\r\n]+/g, ' ').slice(0, 300);
    setOutput('waiting', String(waiting));
    setOutput('cleared', String(cleared));
    setOutput('reason', clean(reason));
    setOutput('waiting_for', clean(waitingFor));
    console.log(`dependency: ${cleared ? 'cleared' : waiting ? 'waiting' : 'none'}${reason ? `: ${reason}` : ''}`);
  };
  if (!Number.isInteger(number)) return out(false, false, 'no pull request');
  const gh = ghClient();
  const { dependency: dep, changedShas } = await prDependencyContext(gh, number);
  if (!dep.set) return out(false, false, 'no dependency is set');
  const changedPaths = changedShas.map((f) => f.path);
  const stale = staleNote(dep, changedPaths);
  if (stale) return out(false, true, stale);
  if (dep.generic) return out(true, false, 'a label with no dependency record; a person removes it to clear', dep.waitingFor);
  const manifestPath = join(ROOT, 'lore-manifest.json');
  const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : null;
  const workspace = process.env.CIM_LORE_WORKSPACE ? String(process.env.CIM_LORE_WORKSPACE) : '';
  const present = new Set(String(process.env.CIM_LORE_REVISIONS ?? '').split(',').map((s) => s.trim()).filter(Boolean));
  const probe = probeLore({
    manifest,
    changedPaths,
    readFile: (p) => (workspace && existsSync(join(workspace, p)) ? readFileSync(join(workspace, p)) : null),
    sha256: (bytes) => createHash('sha256').update(bytes).digest('hex'),
    revisionPresent: (r) => present.has(r),
  });
  return out(!probe.clear, probe.clear, probe.reason, dep.waitingFor);
}

async function cmdLabels() {
  const gh = ghClient();
  const existing = new Map((await gh.paged('/repos/{repo}/labels')).map((l) => [l.name, l]));
  for (const l of LABEL_SPECS) {
    const cur = existing.get(l.name);
    if (!cur) { await gh.req('POST', '/repos/{repo}/labels', l); console.log(`created ${l.name}`); }
    else if (cur.color !== l.color || (cur.description ?? '') !== l.description) {
      await gh.req('PATCH', `/repos/{repo}/labels/${encodeURIComponent(l.name)}`, { color: l.color, description: l.description });
      console.log(`updated ${l.name}`);
    }
  }
}

/** `capture-check --file out/verify/capture.json`: the capture script's input contract. Exit 1 with the problems. */
function cmdCaptureCheck(a) {
  const file = String(a.file ?? join('out', 'verify', 'capture.json'));
  const errs = validateCapture(readJson(file));
  if (errs.length) { for (const e of errs) console.error(e); process.exit(1); }
  console.log(`${file} is a valid capture request`);
}

/** `capture-manifest-check --request out/verify/capture.json --dir out/verify`: the manifest against its request. Exit 1 with the problems. */
function cmdCaptureManifestCheck(a) {
  const request = String(a.request ?? join('out', 'verify', 'capture.json'));
  const dir = String(a.dir ?? join('out', 'verify'));
  const errs = checkCaptureManifest(readJson(join(dir, 'manifest.json')), readJson(request), dir);
  if (errs.length) { for (const e of errs) console.error(e); process.exit(1); }
  console.log(`${join(dir, 'manifest.json')} matches ${request}`);
}

/** `capture-compare --a <dir> --b <dir>`: two runs of one request. Sim state must match exactly and every shot must be inside the tolerance. */
function cmdCaptureCompare(a) {
  if (!a.a || !a.b) { console.error('usage: capture-compare --a <dir> --b <dir>'); process.exit(64); }
  const r = compareRuns(String(a.a), String(a.b));
  for (const p of r.pixels) console.log(`${p.name}: ${p.match ? 'match' : 'DIFFERS'} meanDiff=${p.meanDiff} fracOver=${p.fracOver}${p.reason ? ` (${p.reason})` : ''}`);
  if (!r.sim.same) console.error(`sim state differs: ${r.sim.differing.join(', ') || '(no shots)'}`);
  const bad = r.pixels.filter((p) => !p.match).length;
  if (!r.sim.same || bad) process.exit(1);
  console.log(`${r.pixels.length} shots match; sim state identical`);
}

/** `capture-calibrate --dirs a,b[,c...]`: a measurement across runs on one machine. It does not set TOLERANCE. */
function cmdCaptureCalibrate(a) {
  const dirs = String(a.dirs ?? '').split(',').map((d) => d.trim()).filter(Boolean);
  if (dirs.length < 2) { console.error('usage: capture-calibrate --dirs <dir1,dir2[,dir3...]>'); process.exit(64); }
  const c = calibrate(dirs);
  console.log(JSON.stringify({ runs: c.runs, maxMean: c.maxMean, maxFrac: c.maxFrac, worstMean: c.worstMean, worstFrac: c.worstFrac, margin: c.margin, withMargin: c.withMargin, simMismatch: c.simMismatch, incomparable: c.incomparable, calibrated: c.calibrated }, null, 2));
  if (c.simMismatch || c.incomparable) process.exit(1);
}

/** A refusal a human can read: the outcome it lands on, then why. Nothing was written to GitHub. */
class Refused extends Error {
  constructor(outcome, reason) { super(`republish refused: ${outcome}: ${reason}`); this.outcome = outcome; }
}

const readIfExists = (f) => (existsSync(f) ? readJson(f) : null);

/** The sha a bundle carries for `refs/heads/<local>`, or null. */
function bundleHead(bundle, local) {
  const line = git(['bundle', 'list-heads', bundle]).split('\n').find((l) => l.endsWith(` refs/heads/${local}`));
  return line ? line.split(' ')[0] : null;
}

/** The live sha of the remote branch (ls-remote, not local refs), or null when it does not exist. */
function liveTip(branch) {
  const out = git(['ls-remote', 'origin', `refs/heads/${branch}`]);
  return out ? out.split(/\s+/)[0] : null;
}

/** The issue a subject belongs to: the issue itself, or the one a PR links to. */
async function subjectIssue(gh, subject) {
  if (subject?.type === 'issue') return subject.number;
  if (subject?.type !== 'pr') return null;
  const pr = await gh.req('GET', `/repos/{repo}/pulls/${subject.number}`);
  return linkedIssueNumber(pr.body, pr.head?.ref);
}

/**
 * A --resume skips what already landed: an open pull request for the head (the one GitHub would refuse to open again)
 * and a comment already carrying its republish-effect tag. Marks each such effect `landed` and keeps its result.
 */
async function markLanded(gh, effects, runId, repo) {
  const comments = new Map();
  const commentsOf = async (n) => {
    if (!comments.has(n)) comments.set(n, await gh.paged(`/repos/{repo}/issues/${n}/comments`));
    return comments.get(n);
  };
  for (const [i, e] of effects.entries()) {
    if (e.op === 'createPr') {
      const owner = String(repo ?? gh.repo).split('/')[0];
      const [open] = await gh.req('GET', `/repos/{repo}/pulls?state=open&head=${encodeURIComponent(`${owner}:${e.head}`)}&base=${encodeURIComponent(e.base)}`);
      if (open) { e.result = open; e.landed = 'an open pull request for the head already exists'; }
    } else if (e.op === 'comment') {
      const tag = republishEffectTag(runId, i);
      if ((await commentsOf(e.issue)).some((c) => String(c.body ?? '').includes(tag))) e.landed = 'the comment is already posted';
    }
  }
  for (const e of effects) if (e.landed) console.log(`--resume: skipped ${e.op} (${e.landed})`);
}

/** The final start-comment write, retried: the claim stays behind if it never lands. */
async function writeFinalMarker(gh, id, body, { attempts = 3, pauseMs = 500 } = {}) {
  for (let i = 1; i <= attempts; i++) {
    try { await execute(gh, [{ op: 'updateComment', id, body }]); return true; }
    catch (e) {
      console.error(`start comment not updated (attempt ${i} of ${attempts}): ${e.message}`);
      if (i < attempts) await new Promise((r) => setTimeout(r, pauseMs * i));
    }
  }
  return false;
}

/**
 * `republish --run N`: a person re-runs the publish of a run whose push or apply failed, from the bundle, result
 * and pins its artifact kept. Every check runs before anything reaches GitHub, and a refusal names the outcome it
 * lands on. Never adds spec:approved, never merges. `--dry-run` reads and prints the plan only.
 */
async function cmdRepublish(a) {
  const runId = String(a.run ?? '');
  if (!/^\d+$/.test(runId)) throw new Refused('validation_failed', '--run must be the numeric id of the run');
  if (String(process.env.GITHUB_ACTOR ?? '').endsWith('[bot]')) throw new Refused('permission_denied', 'republish is for a person, not a bot');
  const outDir = String(a.out ?? 'out');
  const wake = readIfExists(join(outDir, 'wake.json'));
  if (!wake?.agent) throw new Refused('validation_failed', `no wake.json in ${outDir}`);
  const agent = wake.agent;
  if (a.agent !== undefined && String(a.agent) !== agent) throw new Refused('validation_failed', `--agent ${a.agent} is not this run's agent (${agent})`);
  if (!ROSTER[agent]) throw new Refused('validation_failed', `unknown agent ${agent}`);
  // The preserved artifact carries the finalized run.json: the publish outcome of this apply run.
  const refusal = runRefusal(readIfExists(join(outDir, 'run.json')), runId);
  if (refusal) throw new Refused(refusal.outcome, refusal.reason);

  const resultPath = join(outDir, 'result.json');
  const bundle = resolve(outDir, 'branch.bundle');
  if (!existsSync(resultPath) || !existsSync(bundle)) throw new Refused('validation_failed', 'the run kept no result.json or branch.bundle');
  let result;
  try { result = acceptResult(agent, readJson(resultPath), 'republish'); }
  catch (e) { throw new Refused('validation_failed', sanitize(e.message)); }
  try { git(['bundle', 'verify', bundle]); }
  catch (e) { throw new Refused('validation_failed', `the bundle does not verify: ${sanitize(e.message)}`); }
  const plan = pushPlan(agent, result, wake.subject);
  if (!plan) throw new Refused('validation_failed', 'this run has no branch to publish');
  const head = bundleHead(bundle, plan.local);
  if (!head) throw new Refused('validation_failed', `the bundle has no branch ${plan.local}`);
  const base = readIfExists(join(outDir, 'base.json'));
  if (!base) throw new Refused('validation_failed', 'the run kept no base.json');
  const pins = readIfExists(join(outDir, 'pins.json')) ?? {};

  const gh = ghClient();
  // A second republish of the same run would publish again: the start comment says whether one already went out, and
  // whether another republish is still working on it (a claim). A dry run reports the claim state and refuses nothing.
  const resume = Boolean(a.resume);
  const dryRun = Boolean(a['dry-run']);
  let startBody = null;
  let claim = null;
  let markerState = 'none';
  if (wake.start) {
    const start = await gh.req('GET', `/repos/{repo}/issues/comments/${wake.start}`);
    startBody = String(start.body ?? '');
    if (alreadyRepublished(startBody, runId)) throw new Refused('completed', `run ${runId} was already republished`);
    markerState = republishState(startBody, runId, new Date());
    claim = parseRepublishing(startBody, runId);
  }
  if (!dryRun && markerState === 'in_progress') {
    throw new Refused('blocked', `run ${runId} is being republished by ${claim.by ?? 'someone'} (job ${claim.job ?? 'unknown'}, started ${claim.at}); `
      + `try again after ${new Date(Date.parse(claim.at) + REPUBLISH_STALE_MS).toISOString()}. Nothing was written.`);
  }
  if (!dryRun && markerState === 'stale' && !resume) {
    throw new Refused('blocked', `an earlier republish of run ${runId} did not finish, so some of its effects may have landed. `
      + 'Re-run with `republish_resume=true` (or --resume) to apply only what is missing. Nothing was written.');
  }
  if (resume && markerState !== 'stale') {
    console.log(`--resume ignored: run ${runId} has ${markerState === 'none' ? 'no republish claim' : `a republish claim that is not stale (${markerState})`}; only a stale claim is resumed.`);
  }
  // The bundle's own head counts as current: a push that landed before the failure is not stale.
  const stale = await staleReason(gh, wake.subject, head);
  if (stale) throw new Refused('stale', stale);
  if (wake.subject?.type === 'issue') {
    const issue = await gh.req('GET', `/repos/{repo}/issues/${wake.subject.number}`);
    if (issue.state !== 'open') throw new Refused('stale', `issue #${wake.subject.number} is ${issue.state}`);
  }
  const live = liveTip(plan.remote);
  if (live !== head && live !== (base.tip || null)) throw new Refused('stale', `${plan.remote} moved since the run started (now ${String(live).slice(0, 12)}, run started at ${String(base.tip).slice(0, 12)})`);

  const hasPins = Boolean(pins.brief || pins.plan || pins.amendments?.length);
  if (hasPins) {
    const issueNumber = await subjectIssue(gh, wake.subject);
    if (!issueNumber) throw new Refused('blocked', 'the pinned spec has no linked issue to check');
    const ctx = await issueContext(gh, issueNumber);
    if (!ctx.labels.includes(LABELS.specApproved)) throw new Refused('blocked', `issue #${issueNumber} no longer carries ${LABELS.specApproved}`);
    const contract = resolveContract(ctx, { pin: { brief: pins.brief ?? null, plan: pins.plan ?? null, amendments: pins.amendments ?? [] }, requireBrief: Boolean(pins.brief) });
    if (!contract.ok) throw new Refused('blocked', contract.reason);
  }

  const threads = await snapshotThreads(gh, wake.subject, agent);
  const runUrl = process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_SERVER_URL ?? 'https://github.com'}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}` : null;
  const openDocsPr = agent === 'docs-keeper' ? await openDocsPrNumber(gh) : undefined;
  const effects = planEffects(agent, result, { hop: wake.hop, round: wake.round ?? 0, subject: wake.subject, data: wake.data, runUrl, defaultBranch: 'main', pushed: true, threads, openDocsPr });
  // Each comment this republish posts carries a tag naming the run and the effect, so a --resume can see it landed.
  effects.forEach((e, i) => { if (e.op === 'comment') e.body = `${e.body}\n\n${republishEffectTag(runId, i)}`; });
  if (resume && markerState === 'stale') {
    const refused = resumeRefusal(effects);
    if (refused) throw new Refused(refused.outcome, refused.reason);
    await markLanded(gh, effects, runId, process.env.GITHUB_REPOSITORY);
  }
  let toRun = effects.filter((e) => !e.landed);
  if (live !== head) {
    // A push is about to happen: refuse before it if it would change workflow files this App may not be allowed to write.
    // Fetched locally only; the push itself is still pushBundle's.
    const incoming = `refs/factory-incoming/${plan.remote}`;
    let changed;
    try {
      git(['fetch', '--no-tags', bundle, `+refs/heads/${plan.local}:${incoming}`]);   // a scratch ref: always the bundle's head
      changed = git(['diff', '--name-only', `refs/remotes/origin/main...${incoming}`]).split('\n').filter(Boolean);
    } catch (e) { throw new Refused('validation_failed', `cannot compare the branch with origin/main: ${sanitize(e.message)}`); }
    const wf = workflowRefusal(changed, { allowed: workflowsAllowed(process.env) });
    if (wf) throw new Refused(wf.outcome, wf.reason);
  }
  if (dryRun) {
    console.log(JSON.stringify({ dry_run: true, agent, branch: plan.remote, head, live, marker_state: markerState, effects: toRun }, null, 2));
    return;
  }

  // The claim goes in before anything is pushed or posted. If it cannot be written, nothing has landed and the run stops.
  if (wake.start) {
    const by = /^[A-Za-z0-9-]+$/.test(process.env.GITHUB_ACTOR ?? '') ? process.env.GITHUB_ACTOR : 'unknown';
    const job = /^\d+$/.test(process.env.GITHUB_RUN_ID ?? '') ? process.env.GITHUB_RUN_ID : 'local';
    const body = claimedBody(startBody, runId, { by, at: new Date().toISOString(), job });
    try { await execute(gh, [{ op: 'updateComment', id: wake.start, body }]); }
    catch (e) { throw new Refused('publication_failed', `the republish claim could not be written, so nothing was published: ${sanitize(e.message)}`); }
  }

  if (live !== head) {
    let sha;
    try { sha = await pushBundle({ bundle, plan, agent, result, subject: wake.subject, gh }); }
    catch (e) {
      try {
        mkdirSync(join(outDir, 'republish'), { recursive: true });
        writeFileSync(join(outDir, 'republish', 'failure.json'), JSON.stringify(failureRecord('republish', e), null, 2));
      } catch (werr) { console.error(`failure not recorded: ${werr.message}`); }
      throw new Refused(permissionDenied(e.message) ? 'permission_denied' : 'publication_failed', sanitize(e.message));
    }
    if (sha === null) throw new Refused('publication_failed', `the ${DOCS_BRANCH} branch was not pushed: a docs pull request is open or could not be read; nothing was published`);
  }
  if (agent === 'docs-keeper') {
    // The read before the push is not the last word: a docs pull request opened since then is adopted, not duplicated.
    const n = await openDocsPrNumber(gh);
    if (n === undefined) throw new Refused('publication_failed', `the open ${DOCS_BRANCH} pull request could not be read after the push; no pull request was opened`);
    const i = n === null ? -1 : toRun.findIndex((e) => e.op === 'createPr' && e.head === DOCS_BRANCH);
    if (i >= 0) toRun = toRun.map((e, j) => (j === i ? { op: 'note', message: `docs-keeper: pull request #${n} from ${DOCS_BRANCH} is open; no new docs pull request` } : e));
  }

  await execute(gh, toRun, {});
  if (docsOpened(toRun)) await closeDocsDuplicates(gh);
  const pr = effects.find((e) => e.op === 'createPr')?.result?.number ?? null;
  const login = process.env.GITHUB_ACTOR ?? '';
  const actor = /^[A-Za-z0-9-]+$/.test(login) ? '`' + login + '`' : 'a person';
  if (wake.start) {
    const note = finishedBody(agent, `republished by ${actor} as run ${runId}${pr ? ` (PR #${pr})` : ''}`, runUrl);
    const finished = `${note}\n\n${marker(wake.hop, agent, wake.round ?? 0)}\n${republishedMarker(runId)}`;
    if (!await writeFinalMarker(gh, wake.start, finished)) console.error(`the claim stays on the start comment: a later republish of run ${runId} sees it as stale`);
  }
  // The republish's own record. The original run.json (publication_failed) is left as it was.
  const telemetry = republishedTelemetry({
    agent, hop: wake.hop, event: wake.event, subject: wake.subject, head, runId,
    runAttempt: process.env.GITHUB_RUN_ATTEMPT, runIdNow: process.env.GITHUB_RUN_ID,
  });
  try {
    mkdirSync(join(outDir, 'republish'), { recursive: true });
    writeFileSync(join(outDir, 'republish', 'run.json'), JSON.stringify(telemetry, null, 2));
  } catch (e) { console.error(`republish record not written: ${e.message}`); }
  try { await recordRun(gh, wake.subject, telemetry, { events: [] }); }
  catch (e) { console.error(`scorecard not updated: ${e.message}`); }
  summary(`### Republished run ${runId}\n\n- agent: ${agent}\n- branch: ${plan.remote}\n- PR: ${pr ? `#${pr}` : 'none'}\n`);
}

/**
 * `infra`: classify a preflight output file into out/infra.json (the class, check, runner, slot, attempt and the
 * retry decision). Exit 0 when healthy (no infra.json is written), 2 when a check failed, so the workflow can stop.
 * `--cleaned-from FILE` is the first preflight's output, given when the re-check passed after a guarded clean: the
 * healthy runner is then stamped `recovery: cleaned` (only for a workspace_corrupt first failure), and no retry runs.
 * `--log FILE` classifies a failed job's log instead of a preflight: exit 2 when the log carries an infrastructure
 * signature (a locked DLL, a broken checkout), so CI does not send build.failed for it (#93). It writes nothing
 * for a log that matches no signature, and never stamps a runner.
 * Usage: cli.mjs infra --text out/preflight.txt [--cleaned-from out/preflight-first.txt] [--runner NAME] [--slot ID] [--attempt 1] [--out out]
 *        cli.mjs infra --log logs/ci-build-win64.log [--out out]
 */
async function cmdInfra(a) {
  const logMode = a.log !== undefined;
  const textFile = String(logMode ? a.log : (a.text ?? ''));
  const text = textFile && existsSync(textFile) ? readFileSync(textFile, 'utf8') : '';
  const outDir = String(a.out ?? 'out');
  // The slot is resolved once, here, so the failure path and the healthy stamp read the same value (#93).
  const ctx = { runner: a.runner ? String(a.runner) : (process.env.RUNNER_NAME ?? null), slot: runnerSlot(a.slot, process.env), infraAttempt: Number(a.attempt ?? 1) || 1 };
  if (logMode) {
    const hit = classifyText(text, ctx);
    if (!hit) { console.log('infra: no infrastructure signature in the log'); return; }
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, 'infra.json'), JSON.stringify(hit, null, 2));
    console.log(`infra: log matches ${hit.class} (${hit.check ?? 'no check'})`);
    process.exitCode = 2;
    return;
  }
  const cls = classifyPreflight(text, ctx);
  mkdirSync(outDir, { recursive: true });
  if (!cls) {
    // Healthy: record which runner passed, so finalize stamps this run with it (runner, slot, attempt). A pass after
    // the guarded clean is a recovery that worked: the same runner ran the job, so nothing is retried (#93).
    const slot = ctx.slot;
    let recovery = null;
    if (a['cleaned-from'] && existsSync(String(a['cleaned-from']))) {
      const first = classifyPreflight(readFileSync(String(a['cleaned-from']), 'utf8'), ctx);
      if (first?.class === 'workspace_corrupt') recovery = 'cleaned';
    }
    writeFileSync(join(outDir, 'runner.json'), JSON.stringify({ runner: ctx.runner, slot, infra_attempt: ctx.infraAttempt, ok: true, recovery }, null, 2));
    if (recovery) console.log('infra: preflight healthy after the clean (recovery: cleaned)');
    console.log('infra: preflight healthy');
    return;
  }
  writeFileSync(join(outDir, 'infra.json'), JSON.stringify(cls, null, 2));
  console.log(`infra: ${cls.class} (${cls.check ?? 'no check'}), recovery ${cls.recovery}`);
  process.exitCode = 2;
}

/** escape candidates --paths <a,b> [...] [--since <ref>] [--limit 5]: read-only attribution for a defect. No model, no writes. */
async function cmdEscape(a) {
  const [sub] = a._.slice(1);
  if (sub !== 'candidates' || a.paths === undefined && a._.length < 3) throw new Error('usage: escape candidates --paths <p,...> [--since <ref>] [--limit 5]');
  const paths = [...(typeof a.paths === 'string' ? a.paths.split(',') : []), ...a._.slice(2)].map((p) => p.trim()).filter(Boolean);
  const limit = Math.min(Number(a.limit ?? 5) || 5, 5);
  const issuePr = a.issue_pr === undefined || a.issue_pr === true ? null : Number(a.issue_pr);
  const result = candidates({
    repoDir: resolve(a.repo ?? '.'),
    ref: typeof a.since === 'string' ? a.since : 'origin/main',
    paths,
    issuePr,
    defectIsSource: paths.some((p) => p.startsWith('Source/')),
    limit,
  });
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

export const COMMANDS = { escape: cmdEscape, route: cmdRoute, decompose: cmdDecompose, republish: cmdRepublish, run: cmdRun, apply: recordingFailures('apply', cmdApply), checkpoint: cmdCheckpoint, 'checkpoint-resolve': cmdCheckpointResolve, 'checkpoint-pointer': cmdCheckpointPointer, bundle: cmdBundle, push: recordingFailures('push', cmdPush), dispatch: cmdDispatch, labels: cmdLabels, scope: cmdScope, scorecard: cmdScorecard, finalize: cmdFinalize, finish: cmdFinalize, ready: cmdReady, 'capture-check': cmdCaptureCheck, 'capture-manifest-check': cmdCaptureManifestCheck, 'capture-compare': cmdCaptureCompare, 'capture-calibrate': cmdCaptureCalibrate, 'dependency-probe': cmdDependencyProbe, reconcile: cmdReconcile, infra: cmdInfra };

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = args(process.argv.slice(2));
  if (a.commands === true) { process.stdout.write(`${Object.keys(COMMANDS).join('\n')}\n`); process.exit(0); }
  const cmd = COMMANDS[a._[0]];
  if (!cmd) { console.error(`usage: factory/cli.mjs <${Object.keys(COMMANDS).join('|')}>`); process.exit(64); }
  Promise.resolve(cmd(a)).catch((e) => { console.error(e.message); process.exit(1); });
}
