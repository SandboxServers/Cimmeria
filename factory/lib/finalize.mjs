// The finalizer: the last step of an apply job. It reads what the run left in out/ and the outcome of each
// step, decides the run's one outcome, and writes it where a reader looks: the start comment, out/run.json,
// the scorecard ledger, the job summary and, for a run that did not complete, a `::error::` line.
//
// Best effort by design: every write has its own try/catch and nothing here throws, so the finalizer never
// fails the job it reports on. Pure decisions live here; GitHub, the filesystem and the log are injected.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decideOutcome, describe, isCompleted, isPreserved, normalizeOutcome, sanitize } from './outcome.mjs';
import { marker } from './hop.mjs';
import { validate, stripUnknown, readyErrors } from './validate.mjs';
import { recordRun } from './scorecard-gh.mjs';
import { CHECK_CLASS, INFRA_CLASSES, describeClass, infraTelemetry, renderInfraComment, retryDecision, runnerStamp } from './infra.mjs';
import { execute } from './github.mjs';
import { STATUS } from './config.mjs';

/** Days a preserved bundle is kept (artifact retention for `factory-<agent>-preserved`). */
export const RETENTION_DAYS = 30;

/** The text a permission refusal carries; decideOutcome reads it to tell permission_denied from publication_failed. */
const WORKFLOWS_REFUSAL = 'without workflows permission';

/** What each landed GitHub write is called in a reader's words. */
const LANDED_WORDS = {
  comment: 'comment posted', updateComment: 'start comment updated', deleteComment: 'comment deleted',
  addLabels: 'labels added', removeLabel: 'label removed', close: 'issue or pull request closed',
  createIssue: 'issue opened', createPr: 'pull request opened', recordNits: 'nits recorded',
  review: 'review posted', note: 'note recorded', replyThread: 'thread reply posted', resolveThread: 'thread resolved',
  dismissReviews: 'reviews dismissed', requestReviewers: 'reviewers requested', status: 'status set',
  draftRelease: 'draft release created', dispatch: 'event dispatched',
};

const SCHEMA_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'schemas');

/** The date a preserved bundle expires: `now` plus the retention, as YYYY-MM-DD. */
export function expiryDate(now = new Date()) {
  const d = new Date(now.getTime());
  d.setUTCDate(d.getUTCDate() + RETENTION_DAYS);
  return d.toISOString().slice(0, 10);
}

/** Parse a JSON file in out/, or null when it is absent or unreadable. Never throws. */
export function readOptional(path) {
  try { return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null; }
  catch { return null; }
}

/**
 * Is result.json a result the trusted schema accepts? The schema is the default branch's, not the agent's.
 * A missing schema counts as invalid: nothing is published without one.
 */
function resultIsValid(agent, value) {
  try {
    const schema = JSON.parse(readFileSync(join(SCHEMA_DIR, `${agent}.json`), 'utf8'));
    const { value: kept } = stripUnknown(schema, value);
    // A ready result must still name its branch and title: the schema leaves them out so a blocked run can omit them (#91).
    return validate(schema, kept).length === 0 && readyErrors(agent, kept).length === 0;
  } catch { return false; }
}

/**
 * The infrastructure facts for this run: a preflight classification (out/infra.json, written by `cli.mjs infra`), or
 * the check id a mid-run failure recorded (recorded.mjs). Returns the classification or undefined. A failure with no infra
 * signature keeps its game or agent outcome.
 */
export function infraFacts({ outDir, failure, wake = {} }) {
  const pre = readOptional(join(outDir, 'infra.json'));
  // The runner is the one that ran the job, recorded by the job itself (runner.json or infra.json). The apply job's
  // RUNNER_NAME is a different machine (GitHub-hosted), so it is never used here.
  const who = runnerFacts(outDir);
  if (pre && INFRA_CLASSES.includes(pre.class)) return { ...pre, runner: pre.runner ?? who?.runner ?? null };
  // Stage 0 (the inline check before checkout) writes the raw check, not a class: { check, detail, runner, slot, infra_attempt, stage }.
  const attempt = Number(pre?.infra_attempt ?? wake.infra_attempt) || 1;
  if (pre && typeof pre.check === 'string' && CHECK_CLASS[pre.check]) {
    return describeClass(CHECK_CLASS[pre.check], {
      check: pre.check, runner: pre.runner ?? who?.runner ?? null, slot: pre.slot ?? who?.slot ?? null, infraAttempt: attempt,
    });
  }
  // A mid-run failure carries only the check id (recorded.mjs), so the class comes from the same table as preflight.
  // It is marked midRun: no clean runs at finalization, and decideOutcome lets it win only when nothing was saved.
  const check = typeof failure?.infra_check === 'string' ? failure.infra_check : null;
  return check && CHECK_CLASS[check]
    ? describeClass(CHECK_CLASS[check], {
      check, runner: who?.runner ?? null, slot: who?.slot ?? null, infraAttempt: who?.infraAttempt ?? attempt, midRun: true,
    })
    : undefined;
}

/**
 * Which runner ran this job, from the healthy preflight's out/runner.json (`cli.mjs infra`). Null when the job did
 * not run a preflight (a hosted runner, or a run that failed before it).
 */
export function runnerFacts(outDir) {
  const r = readOptional(join(outDir, 'runner.json'));
  if (!r || r.ok !== true || !r.runner) return null;
  return {
    runner: String(r.runner), slot: r.slot ?? null, infraAttempt: Number(r.infra_attempt) || 1,
    recovery: r.recovery === 'cleaned' ? 'cleaned' : null,
  };
}

/**
 * What the finalizer can see: out/ files plus the three step outcomes and the job status. Returns the state
 * decideOutcome reads. Every field is a fact, never a guess; unknown facts are left out.
 */
export function readState({ wake = {}, outDir, env = {} }) {
  const agent = wake.agent ?? 'unknown';
  const run = readOptional(join(outDir, 'run.json'));
  const failure = readOptional(join(outDir, 'failure.json'));
  const stop = readOptional(join(outDir, 'stop.json'));
  const resultPath = join(outDir, 'result.json');
  const hasResult = existsSync(resultPath);
  const result = hasResult ? readOptional(resultPath) : null;
  const resultValid = hasResult ? (result !== null && resultIsValid(agent, result)) : undefined;
  const publishFailed = env.PUSH_OUTCOME === 'failure' || env.APPLY_OUTCOME === 'failure' || env.JOB_STATUS === 'failure';
  const cls = failure?.error_class;
  const infra = infraFacts({ outDir, failure, env, wake });
  return {
    cancelled: env.JOB_STATUS === 'cancelled',
    infra,
    infraMidRun: infra?.mid_run === true,
    stopped: stop !== null,
    agent: normalizeOutcome(run?.outcome) === 'agent_failed' ? 'failed' : 'ok',
    agentReport: resultValid && result?.status === 'blocked' ? 'blocked' : undefined,
    hasResult,
    // A step that refused the result as invalid is a fact about the result, whatever the schema says now.
    resultValid: cls === 'validation' ? false : resultValid,
    bundleValid: cls === 'bundle' ? false : undefined,
    stale: typeof run?.dropped === 'string' && run.dropped ? run.dropped : undefined,
    publishFailed,
    errorText: cls === 'permission_denied' ? WORKFLOWS_REFUSAL : undefined,
  };
}


/** Words for what reached GitHub before a publication failure, from the landed ops and pushed.json. */
export function landedDetail({ landed, pushed, failure }) {
  const words = [];
  if (pushed) words.push('branch pushed');
  for (const op of Array.isArray(landed) ? landed : []) words.push(LANDED_WORDS[op] ?? String(op));
  if (words.length) return `Landed before the failure: ${words.join(', ')}.`;
  if (!pushed && failure?.step === 'push') return 'Nothing reached GitHub.';
  if (Array.isArray(landed)) return 'Nothing reached GitHub.';
  return 'Which writes landed was not recorded.';
}

/** The one sentence after the reason, for this outcome. Raw model output is never used here. */
export function detailFor(outcome, { run, stop, failure, pushed }) {
  if (outcome === 'stale') return run?.dropped ?? null;
  if (outcome === 'blocked' && stop) return stop.reason ?? null;   // the factory's own sentence, said in the stop comment
  if (outcome === 'publication_failed' || outcome === 'permission_denied') return landedDetail({ landed: run?.landed, pushed, failure });
  if (outcome === 'validation_failed' && failure?.step) return `The ${failure.step} step refused the saved result.`;
  return null;
}

/**
 * The start comment's body for a run that did not complete: head, next step, the run link and the hop marker
 * carrying the round. The step's own text (a blocked report, say) stays under it, so nothing it said is lost.
 */
export function outcomeBody(fx, { agent, hop, round = 0 }, runUrl, previous) {
  const hopMarker = Number.isInteger(hop) && hop >= 0 ? marker(hop, agent, round) : null;
  const block = [fx.head, fx.next, runUrl ? `[watch the run](${runUrl})` : null, hopMarker].filter(Boolean).join('\n\n');
  const kept = previous && !previous.startsWith('⏳') ? previous.trim() : '';
  return kept ? `${block}\n\n---\n\n${kept}` : block;
}

/** The telemetry the ledger and run.json carry for this run: run.json as written, or the minimum when it is missing. */
export function telemetryFor({ wake = {}, run, outcome, env = {}, now = new Date() }) {
  if (run) return { ...run, outcome };
  return {
    agent: wake.agent, hop: wake.hop ?? null, lane: null, event: wake.event ?? null,
    subject: { type: wake.subject?.type, number: wake.subject?.number ?? null, head_sha: wake.subject?.headSha ?? null },
    run_id: env.GITHUB_RUN_ID ?? null, run_attempt: Number(env.GITHUB_RUN_ATTEMPT) || null,
    started_at: now.toISOString(), model_calls: 0, cost_usd: 0, outcome,
  };
}

/**
 * Decide and publish a run's outcome. Returns { outcome, preserve, writes } where `writes` names what landed
 * and what failed. Never throws.
 */
export async function finalizeRun({ wake = {}, outDir = 'out', env = {}, gh = null, log = () => {}, annotate = () => {}, now = new Date() } = {}) {
  const w = wake ?? {};
  const agent = w.agent ?? 'unknown';
  const writes = [];
  const note = (name, error) => writes.push(error ? `${name} failed: ${error.message}` : name);
  let outcome = 'agent_failed';
  try {
    const state = readState({ wake: w, outDir, env });
    outcome = decideOutcome(state);
    const run = readOptional(join(outDir, 'run.json'));
    const stop = readOptional(join(outDir, 'stop.json'));
    const failure = readOptional(join(outDir, 'failure.json'));
    const pushed = readOptional(join(outDir, 'pushed.json'));
    const preserve = isPreserved(outcome);
    const runUrl = env.GITHUB_RUN_ID ? `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}` : null;
    let fx = describe(outcome, {
      agent, detail: detailFor(outcome, { run, stop, failure, pushed }), expires: preserve ? expiryDate(now) : null,
    });
    let telemetry = telemetryFor({ wake: w, run, outcome, env, now });

    // Every self-hosted run carries its runner, slot and attempt, healthy or not (#93), so the scorecard's runner
    // health counts the runs that passed as well as the ones that failed. A hosted run has no runner.json: no stamp.
    const who = runnerFacts(outDir) ?? (state.infra?.runner
      ? { runner: state.infra.runner, slot: state.infra.slot, infraAttempt: state.infra.infra_attempt } : null);
    if (who) telemetry = { ...telemetry, ...runnerStamp({ runner: who.runner, slot: who.slot, infraAttempt: who.infraAttempt, recovery: who.recovery ?? null }) };

    // An infrastructure failure: one automatic retry on another runner, when the table allows it. The retry carries
    // the same hop and round (routes.mjs), so it never spends a hop or a fix round.
    if (outcome === 'infrastructure_failed' && state.infra) {
      const cls = state.infra;
      const decision = retryDecision({ class: cls.class, infraAttempt: cls.infra_attempt ?? 1, runner: cls.runner });
      let retried = false;
      if (decision.retry && gh && w.agent) {
        try {
          await execute(gh, [{ op: 'dispatch', type: 'infra.retry', payload: { wake: { ...w, infra_attempt: 2 }, exclude_runner: decision.exclude, infra_attempt: 2 } }]);
          retried = true;
          note('infra.retry');
        } catch (e) { note('infra.retry', e); }
      }
      fx = { head: renderInfraComment({ agent, cls, retried }), next: null };
      // A mid-run failure keeps the spend the run.json recorded: the model ran before the step failed.
      telemetry = { ...telemetry, ...infraTelemetry(cls, { runner: cls.runner, slot: cls.slot, run }) };
    }

    // out/run.json carries the outcome, so the artifact and the ledger agree.
    try { writeFileSync(join(outDir, 'run.json'), `${JSON.stringify(telemetry, null, 2)}\n`); note('run.json'); }
    catch (e) { note('run.json', e); }

    // A quiet wake (the shadow audit, #165) is read-only toward the PR: whatever its outcome, nothing is posted, patched or
    // statused. run.json and the ledger below still record it, so the audit's failure is measured, not hidden.
    if (!isCompleted(outcome) && gh && w.quiet !== true) {
      const subject = w.subject;
      // The start comment: replaced when it is still the placeholder, otherwise kept under the outcome.
      if (w.start) {
        try {
          const current = await gh.req('GET', `/repos/{repo}/issues/comments/${w.start}`).catch(() => null);
          const body = outcomeBody(fx, { agent, hop: w.hop, round: w.round ?? 0 }, runUrl, current?.body ?? null);
          await gh.req('PATCH', `/repos/{repo}/issues/comments/${w.start}`, { body });
          note('start comment');
        } catch (e) { note('start comment', e); }
      } else if (Number.isInteger(subject?.number)) {
        try {
          await gh.req('POST', `/repos/{repo}/issues/${subject.number}/comments`,
            { body: outcomeBody(fx, { agent, hop: w.hop, round: w.round ?? 0 }, runUrl, null) });
          note('comment');
        } catch (e) { note('comment', e); }
      }
      // A verify run that produced nothing must not leave its status pending.
      if (agent === 'verify' && !state.hasResult && !state.stopped && Number.isInteger(subject?.number) && subject?.headSha) {
        try {
          await execute(gh, [{ op: 'status', sha: subject.headSha, context: STATUS.verify, state: 'error', description: 'No evidence: the verify run produced no result', targetUrl: runUrl ?? undefined }]);
          note('verify status');
        } catch (e) { note('verify status', e); }
      }
    }

    // The ledger: one entry per run id, replaced rather than added to, so a re-run does not count twice.
    if (gh && Number.isInteger(w.subject?.number)) {
      try { await recordRun(gh, w.subject, telemetry, { replace: true }); note('scorecard'); }
      catch (e) { note('scorecard', e); }
    }

    try {
      log(`**${agent}** outcome: \`${outcome}\`${fx.next ? ` · ${fx.next}` : ''}`);
      if (!isCompleted(outcome)) annotate(`::error::${sanitize(`${agent} ${outcome}: ${fx.head.replace(/^\S+\s+/, '')}`, 400)}`);
      note('summary');
    } catch (e) { note('summary', e); }
    return { outcome, preserve, writes };
  } catch (e) {
    // Reaching here is a bug in the finalizer itself: report it and leave the job green.
    annotate(`::warning::finalizer could not decide the outcome: ${sanitize(e.message)}`);
    return { outcome, preserve: false, writes: [...writes, `finalize failed: ${e.message}`] };
  }
}

