// `apply`: plan and execute the effects of an agent result, the review audit, verify and the run record.
import { writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { setDependencyEffects } from '../lib/dependency.mjs';
import { planEffects, stopEffects, IMPLEMENTERS, docsDuplicateEffects } from '../lib/effects.mjs';
import { findingCounts, judgeFindings } from '../lib/policy.mjs';
import { loadPolicy } from '../cimmeria/policy.mjs';
import { overlayResult } from '../cimmeria/form-overlay.mjs';
import { publishEffects, triageKind } from '../cimmeria/pipeline.mjs';
import { captureFiles, publishEvidence } from '../lib/evidence-gh.mjs';
import { requestVerifyIfGreen, specForPr, evidenceCommentOf } from '../lib/verify-gh.mjs';
import { placeEvidenceComment } from '../lib/verify.mjs';
import { execute, readThreads, openDocsPrs } from '../lib/github.mjs';
import { REVIEW_AGENTS, threadEvents } from '../lib/threads.mjs';
import { VERIFY_ENABLED, factoryBotLogin, DOCS_BRANCH } from '../lib/config.mjs';
import { recordRun } from '../lib/scorecard-gh.mjs';
import { REVIEW_MODES } from '../lib/scorecard.mjs';
import { droppedFields, appliedFields, modulesOf, finishedUnattended } from '../lib/recording.mjs';
import { reviewRecordWrite } from '../lib/review-wiring.mjs';
import { auditDispatch, compareAudit, reviewerEscalation, roundFindings } from '../lib/review-round.mjs';
import { useStartComment, finishedBody } from '../lib/progress.mjs';
import { sanitize } from '../lib/outcome.mjs';
import { openDocsPrNumber, dryOpenDocsPr, readLivePr, prDependencyContext, nitsNumber } from './route-context.mjs';
import { THREAD_READERS, acceptResult, staleReason } from './run.mjs';
import { ghClient, setOutput, summary, readJson, parseWake, runUrlOf, git, changedVsMain, readIfExists, mergeRunJson } from './shared.mjs';

/** A refused effect is logged, not silent: the rest of the plan still goes out (FR-31). */
const say = (r) => console.error(`factory rejected ${r.code}: ${r.reason}`);

/** Fold this run's telemetry, and what it did to review threads, into the subject's scorecard. Measuring must never fail the job. */
export async function scorecard(gh, subject, outDir, events = []) {
  const f = join(outDir, 'run.json');
  if (loadPolicy().mode !== 'pilot') return;   // the ledger is a pilot-class write (C12, FR-31)
  if (!subject?.number || !existsSync(f)) return;
  try { await recordRun(gh, subject, readJson(f), { events }); } catch (e) { console.error(`scorecard not updated: ${e.message}`); }
}

/**
 * The PR's review threads as apply sees them before it plans, or undefined for a subject with none to read.
 * A reviewer must not decide the PR's status without knowing its threads: if they cannot be read, the run fails
 * and the status stays pending. A fixer without them simply gets no replies.
 */
export async function snapshotThreads(gh, subject, agent) {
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
export function docsOpened(effects) {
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
async function executeRecording(gh, effects, outDir, subject, agent, kind = null) {
  const landed = [];
  const execd = [];
  let sent = effects;
  try {
    // The publication pipeline (FR-31): the policy gate, then convergence (FR-33), then each write under the live check.
    const out = await publishEffects(gh, effects, { subject, policy: loadPolicy(), onReject: say, agent, kind }, (g, kept) => {
      execd.push(...kept);
      sent = execd;
      return execute(g, kept, { onEffect: (e) => landed.push(e.op) });
    });
    // A pull request opened already awaiting Lore gets its dependency comment now that its number exists.
    for (const e of effects) {
      if (e.op !== 'createPr' || !e.dependency || !e.result?.number) continue;
      const existing = await prDependencyContext(gh, e.result.number);
      await execute(gh, setDependencyEffects({ issue: e.result.number, record: e.dependency, existingCommentId: existing.dependency.commentId ?? null, headSha: e.result.head?.sha ?? null, runUrl: runUrlOf() }));
    }
    if (!out.deferred) mergeRunJson(outDir, appliedFields(effects, landed, false));
    return out;
  } catch (e) {
    // The ops that reached exec (after convergence), not the planned ones: converge may have dropped some (FR-33).
    // FR-50: a refused completion check records the partial progress (what landed before the stop). No atomicity is claimed.
    mergeRunJson(outDir, { landed, ...appliedFields(sent, landed, true), publication: { sent: landed.length, stoppedAt: e.stoppedAt ?? 'write', reason: e.rejection?.reason ?? e.message } });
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
  const pilot = loadPolicy().mode === 'pilot';
  const startId = pilot ? w.start : undefined;   // outside pilot the start comment is left as it is (FR-31)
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
    const stop = readJson(stopFile);
    // A deferred stop (paused or refused before the run) publishes nothing and writes nothing (C27, D-FR33): the work waits for a later run.
    if (typeof stop.reason === 'string' && stop.reason.startsWith('deferred:')) {
      mergeRunJson(outDir, { disposition: 'deferred', stop_reason: stop.reason });
      setOutput('disposition', 'deferred');
      summary(`${agent} stop deferred: ${stop.reason}; nothing published`);
      return;
    }
    const effects = useStartComment(stopEffects(agent, stop, ctxBase), startId, w.subject?.number, agent, runUrl);
    // Outside pilot a stop posts its reason only: blocker and its clearing belong to pilot's retry protocol, and blocker is not addable (D-FR25, FR-34).
    // A stop's comment is a notice, keyed apart from a result comment so it never hides the summary (C27, D-FR33).
    const kept = pilot ? effects : effects.filter((e) => e.op === 'comment');
    const stopFx = kept.map((e) => (e.op === 'comment' ? { ...e, notice: true } : e));
    if (dry) { console.log(JSON.stringify(stopFx, null, 2)); return; }
    const gh0 = given ?? ghClient();
    const sent0 = await publishEffects(gh0, stopFx, { subject: w.subject, policy: loadPolicy(), onReject: say, agent, claim: false });
    if (sent0?.deferred) { setOutput('disposition', 'deferred'); mergeRunJson(outDir, { disposition: 'deferred', deferred_reason: sent0.deferred }); summary(`${agent}: stop notice deferred: ${sent0.deferred}; nothing published`); return; }
    mergeRunJson(outDir, { disposition: 'none' });   // stopped before a result: nothing was published
    await scorecard(gh0, w.subject, outDir);
    summary(`${agent} was stopped before starting; said why on the thread`);
    return;
  }

  const result = overlayResult(agent, acceptResult(agent, readJson(resultPath), 'apply'), w.subject);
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
    console.log(JSON.stringify(useStartComment(planned, startId, w.subject?.number, agent, runUrl), null, 2));
    return;
  }
  const gh = given ?? ghClient();
  const stale = await staleReason(gh, w.subject, pushed?.sha);
  if (stale) {
    summary(`Not applying ${agent}'s result: ${stale}. The new head gets its own run.`);
    mergeRunJson(outDir, droppedFields(stale));
    if (startId) await publishEffects(gh, [{ op: 'updateComment', id: startId, body: finishedBody(agent, `result dropped: ${stale}`, runUrl) }], { subject: w.subject, policy: loadPolicy(), onReject: say });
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
  const effects = useStartComment(planned, startId, w.subject?.number, agent, runUrl);
  if (REVIEWERS_WITH_NITS.has(agent)) recordFindings(outDir, agent, result);
  const out = await executeRecording(gh, effects, outDir, w.subject, agent, triageKind(agent, result));
  if (out?.deferred) { setOutput('disposition', 'deferred'); mergeRunJson(outDir, { disposition: 'deferred', deferred_reason: out.deferred }); summary(`${agent}: publication deferred: ${out.deferred}`); return; }
  // shadow and triage stop once the effects are published: the round record, audit and package steps are pilot only.
  if (!pilot) return;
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
  await executeRecording(gh, effects, outDir, w.subject, 'verify');
  summary(`Applied ${effects.length} effect(s) for verify: ${effects.map((e) => e.op).join(', ')}; ${evidence.uploaded.length} image(s) published, ${evidence.dropped.length} dropped`);
  await scorecard(gh, w.subject, outDir);
}
