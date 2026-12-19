// `checkpoint`, `checkpoint-resolve`, `checkpoint-pointer`, `scorecard` and `finalize`: what a run leaves behind.
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { validate } from '../lib/validate.mjs';
import { IMPLEMENTERS } from '../lib/effects.mjs';
import { factoryBotLogin } from '../lib/config.mjs';
import { finalizeCard, collect } from '../lib/scorecard-gh.mjs';
import { loadPath, readLoad, reportOutputs, writeReportFiles, ignoredIn, appendSummary } from '../lib/report-files.mjs';
import { finalizeRun } from '../lib/finalize.mjs';
import { captureCheckpoint } from '../lib/checkpoint-capture.mjs';
import { gitDeps } from '../lib/checkpoint-resolve.mjs';
import { resolveForSubject, postPointer, ghRunDownload } from '../lib/checkpoint-gh.mjs';
import { tmpdir } from 'node:os';
import { scorecard } from './apply.mjs';
import { loadPolicy } from '../cimmeria/policy.mjs';
import { ROOT, ghClient, setOutput, summary, readJson, parseWake, git, readIfExists, briefReason, mergeRunJson } from './shared.mjs';
import { stopReport } from '../cimmeria/stop-report.mjs';

/** `scorecard --pr N | --issue N` publishes one card's roll-up now (it happens on close anyway); `scorecard report [--limit N] [--json]` adds them up for a retro. */
export async function cmdScorecard(a) {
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

/** The reason a run was deferred (C25, C27, D-FR33), or null: run.json's disposition, else a deferred stop.json. Never throws. */
function deferredReason(outDir) {
  try {
    const run = readIfExists(join(outDir, 'run.json'));
    if (run?.disposition === 'deferred') return String(run.deferred_reason ?? run.stop_reason ?? 'deferred');
    const stop = readIfExists(join(outDir, 'stop.json'));
    return typeof stop?.reason === 'string' && stop.reason.startsWith('deferred:') ? stop.reason : null;
  } catch { return null; }
}

/**
 * The last step of the apply job, always run. It reads what the run left in out/ and the outcome of each step,
 * decides the run's one outcome and publishes it (start comment, run.json, ledger, summary, `::error::`). It never
 * fails the job: every write is best effort inside finalizeRun. Sets `outcome` and `preserve` as step outputs.
 */
export async function cmdFinalize(a) {
  const outDir = String(a.out ?? 'out');
  let wake = {};
  try { wake = parseWake(a) ?? {}; } catch (e) { console.error(`finalize: no usable wake: ${e.message}`); }
  // Outside pilot finalize publishes nothing: a triage publication goes through publishEffects and its ownership
  // verdict (D-FR31), a deferred run writes nothing (D-FR33), and the ledger is a pilot-class write (C12, FR-31).
  // Pilot finalize (start comment, ledger, deferred runs) is an R4 entry condition (D-FR38).
  let gh = null;
  if (loadPolicy().mode === 'pilot') {
    try { gh = ghClient(); } catch { gh = null; }   // no token: the outcome is still decided and written to the summary
  }
  const deferred = deferredReason(outDir);
  // C33: the run's publication and stop record are read before finalizeRun, which may change run.json.
  let before = null;
  let stopped = null;
  try { before = readIfExists(join(outDir, 'run.json')); } catch { before = null; }
  try { stopped = readIfExists(join(outDir, 'stop.json')); } catch { stopped = null; }
  const { outcome, preserve } = await finalizeRun({ wake, outDir, env: process.env, gh, log: summary, annotate: (m) => console.log(m), now: new Date() });
  try { setOutput('outcome', outcome); setOutput('preserve', preserve ? 'true' : 'false'); }
  catch (e) { console.error(`finalize: step outputs not written: ${e.message}`); }
  if (deferred) {
    try { setOutput('disposition', 'deferred'); } catch (e) { console.error(`finalize: step outputs not written: ${e.message}`); }
    summary(`finalize: deferred (${deferred}); nothing published, and the outcome above is local only`);
  }
  // C33: the stop report says whether the run really finished and how to resume it. Finalize never fails the job over it.
  try {
    const report = stopReport({ outcome, deferred, publication: before?.publication ?? null, stopReason: stopped?.reason ?? null,
      hasResult: existsSync(join(outDir, 'result.json')), halted: false, transient: null });
    mergeRunJson(outDir, { stop_report: report });
    setOutput('success', report.success ? 'true' : 'false');
    summary(`finalize: success=${report.success} resume=${report.resume} where=${report.where}`);
  } catch (e) {
    console.error(`finalize: stop report not written: ${e.message}`);
    try { setOutput('success', 'false'); } catch { /* the step output is best effort too */ }
  }
}

/**
 * Agent job (#91, part 2a): after the agent exits, keep what an unfinished run left: commits ahead of origin and any
 * uncommitted changes, as out/checkpoint/ (bundle, patch, manifest). Best effort: it never fails the job. A ready
 * result writes nothing. Nothing is posted and nothing wakes an agent; the trusted side validates a checkpoint before use.
 */
export function cmdCheckpoint(a) {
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

/**
 * `checkpoint-resolve --wake JSON [--artifacts DIR] [--out out]` (#91, trusted side): find the newest checkpoint
 * that validates for this subject and write out/checkpoint-resolution.json. GET requests only: it posts no comment,
 * sets no label and dispatches nothing. Its git work writes no branch; the bundle is fetched under a scratch ref that
 * is removed before it returns. Any failure is a fresh start, and the file says why.
 */
export async function cmdCheckpointResolve(a) {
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
export async function cmdCheckpointPointer(a) {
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
