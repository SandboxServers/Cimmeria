// `run`: the agent run itself (perf preflight, headless launch, result handling).
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, copyFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { ROSTER, kindsOf, projectOnlyFor } from '../lib/routes.mjs';
import { validate, stripUnknown, readyErrors } from '../lib/validate.mjs';
import { perfStatus, perfReport, IMPLEMENTERS } from '../lib/effects.mjs';
import { buildPrompt } from '../lib/prompts.mjs';
import { parseCriteria } from '../lib/verify.mjs';
import { issueContext, linkedIssueNumber, readThreads } from '../lib/github.mjs';
import { resolveContract } from '../lib/contract.mjs';
import { INCREMENTAL_REVIEW_ENABLED } from '../lib/config.mjs';
import { queuedFor } from '../lib/recording.mjs';
import { wakeRecord, pinsRecord, runEndRecord } from '../lib/recorded.mjs';
import { chosenFromResolution } from '../lib/checkpoint-gh.mjs';
import { restoreCheckpoint } from '../lib/checkpoint-restore.mjs';
import { reviewRoundPlan } from '../lib/review-wiring.mjs';
import { auditRoundFields, auditSampleOf, parseAuditRate } from '../lib/review-round.mjs';
import { agentEnv } from '../cimmeria/agent-env.mjs';
import { checkCapability, loadPolicy } from '../cimmeria/policy.mjs';
import { preModelCheck } from '../cimmeria/pipeline.mjs';
import { isRateLimit } from '../cimmeria/pause.mjs';
import { lostClaim, supersedeBody } from '../cimmeria/claim.mjs';
import { ROOT, ghClient, setOutput, summary, readJson, parseWake, tryClient } from './shared.mjs';
import { prDependencyContext, amendmentsFor } from './route-context.mjs';

/**
 * perf-sentinel's numbers come from the factory, not the agent: build the checked-out commit, run the
 * capture on that build, and keep the report as out/perf.json, stamped with the commit it measured and
 * this run. apply reads it to set the status and rejects a capture of any other commit.
 */
function perfPreflight(outDir, skip) {
  const latest = join(ROOT, 'Saved', 'Perf', 'latest.json');
  const dest = join(outDir, 'perf.json');
  rmSync(latest, { force: true });
  const pwsh = (script) => spawnSync('pwsh', ['-NoProfile', '-File', join(ROOT, 'scripts', 'unreal', script)], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'inherit', 'inherit'] });
  // Cimmeria does not ship factory/perf-budget.json: a missing file means no budget, so no capture is required.
  const budgetFile = join(ROOT, 'factory', 'perf-budget.json');
  const budget = existsSync(budgetFile) ? readJson(budgetFile) : {};
  if (skip) {
    const report = { status: 'unaffected', sha: gitHead(), run_id: process.env.GITHUB_RUN_ID ?? null, required: budget.require_capture === true };
    writeFileSync(dest, JSON.stringify(report, null, 2));
    return report;
  }
  const b = pwsh('build.ps1');
  let report;
  if (b.error || b.status !== 0) report = { status: 'failed', reason: b.error ? `build.ps1 did not start: ${b.error.message}` : `build of this commit failed (exit ${b.status})` };
  else {
    const r = pwsh('perf.ps1');
    report = existsSync(latest) ? readJson(latest) : { status: 'failed', reason: r.error ? `perf.ps1 did not start: ${r.error.message}` : `perf.ps1 exited ${r.status} without a report` };
  }
  report = { ...report, sha: gitHead(), run_id: process.env.GITHUB_RUN_ID ?? null, required: budget.require_capture === true };
  writeFileSync(dest, JSON.stringify(report, null, 2));
  return report;
}

const gitHead = () => { const r = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : null; };
const fileSha = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');

/** Agents that work against the issue a pull request implements. */
export const SPEC_READERS = new Set(['code-reviewer', 'originality-reviewer', 'test-engineer', 'build-doctor', 'review-fixer', 'verify', ...IMPLEMENTERS]);

/** Agents that write the brief and plan. Before approval they fold in the issue's amendments, unpinned. */
const PRE_APPROVAL_AGENTS = new Set(['spec-writer', 'architect']);

/** Agents that see a pull request's review threads: reviewers close theirs, fixers answer them. */
export const THREAD_READERS = new Set(['code-reviewer', 'originality-reviewer', 'review-fixer', ...IMPLEMENTERS]);

/**
 * What one run cost and did, written to out/run.json beside the result (and summarised in the job log),
 * so model and effort choices can be judged on evidence.
 */
export function telemetry({ agent, w, model, effort, started, stdout, outcome, modelCalls, schemaSha }) {
  let final = {};
  try { const o = JSON.parse(stdout ?? ''); final = (Array.isArray(o) ? o.findLast((e) => e?.type === 'result') : o) ?? {}; } catch { /* no model output */ }
  const u = final.usage ?? {};
  return {
    agent, model, effort, lane: w.lane ?? ROSTER[agent]?.lane, hop: w.hop, event: w.event,
    subject: { type: w.subject?.type, number: w.subject?.number ?? null, head_sha: w.subject?.headSha ?? null },
    checkout_sha: gitHead(), run_id: process.env.GITHUB_RUN_ID ?? null, run_attempt: Number(process.env.GITHUB_RUN_ATTEMPT) || null, schema_sha: schemaSha,
    started_at: new Date(started).toISOString(), wall_ms: Date.now() - started, outcome, model_calls: modelCalls,
    num_turns: final.num_turns ?? null, duration_ms: final.duration_ms ?? null, cost_usd: final.total_cost_usd ?? null,
    usage: { input_tokens: u.input_tokens ?? null, output_tokens: u.output_tokens ?? null, cache_read_input_tokens: u.cache_read_input_tokens ?? null, cache_creation_input_tokens: u.cache_creation_input_tokens ?? null },
  };
}

/** `gh` may be injected (tests); otherwise the job's own client is used. */
/**
 * Resume an implementer from its checkpoint (#91, part 2b-ii): restore the resolver's pick into the checkout, or say why
 * not. Returns the run.json fields and the restore's context for the prompt. A checkpoint is evidence only: this
 * publishes nothing, and any failure leaves the checkout as it was, so the run starts fresh.
 */
export function resumeImplementer({ resolutionPath, subject, repo }) {
  const fresh = { resumed_from: null, checkpoint_skipped: [], resume_saved_commits: null, resume: null };
  if (!existsSync(resolutionPath)) return fresh;
  let res;
  try { res = JSON.parse(readFileSync(resolutionPath, 'utf8')); }
  catch { return { ...fresh, checkpoint_skipped: [{ run: null, step: 'resolve', reason: 'the checkpoint resolution could not be read' }] }; }
  const skipped = Array.isArray(res.skipped) ? res.skipped.map((s) => ({ run: s.run ?? null, step: String(s.step ?? 'resolve'), reason: String(s.reason ?? '').slice(0, 300) })) : [];
  if (!res.chosen) return { ...fresh, checkpoint_skipped: skipped };
  const chosen = chosenFromResolution({ chosen: res.chosen });
  if (!chosen) return { ...fresh, checkpoint_skipped: [...skipped, { run: res.chosen.run ?? null, step: 'integrity', reason: 'the checkpoint artifact no longer verifies: starting fresh' }] };
  const r = restoreCheckpoint({ chosen, subject, repo });
  if (!r.ok) return { ...fresh, checkpoint_skipped: [...skipped, { run: chosen.pointer.runId, step: r.step, reason: String(r.reason).slice(0, 300) }] };
  return {
    resumed_from: r.resumed,
    checkpoint_skipped: skipped,
    resume_saved_commits: r.saved_commits,
    // `prior` is the checkpointed run's own account (#91). It goes into the prompt only, never into run.json.
    resume: { ...r.resumed, saved_commits: r.saved_commits, patch: r.patch, prior: r.prior },
  };
}

export async function cmdRun(a, { gh: given } = {}) {
  const started = Date.now();
  const w = parseWake(a);
  const agent = a.agent ?? w.agent;
  const schemaPath = join(ROOT, 'factory', 'schemas', `${agent}.json`);
  const outFile = String(a.out ?? 'result.json');
  const outDir = dirname(outFile) || '.';
  mkdirSync(outDir, { recursive: true });
  const model = a.model ?? w.model ?? ROSTER[agent].model;
  const effort = a.effort ?? w.effort ?? ROSTER[agent].effort;
  // What the run was woken for, recorded before anything can stop it or call the model. pins.json starts empty
  // and is filled in once the contract is resolved.
  writeFileSync(join(outDir, 'wake.json'), JSON.stringify(wakeRecord(w, { agent, round: w.round ?? 0 }), null, 2));
  writeFileSync(join(outDir, 'pins.json'), '{}\n');
  // How long this job waited for a runner, looked up once now that the job is running. Best effort: null if unknown.
  const queued = await queuedFor({ runId: a.offline === true ? undefined : process.env.GITHUB_RUN_ID, agent, gh: a.offline === true ? null : (given ?? tryClient()) });
  // An implementer's work package, as far as this run knows it: the criteria in the brief, and the review round.
  // apply adds what the change touched.
  let work = null;
  // The review round's fields (review_mode, triggers, changed paths, audit), set once a code-reviewer round is planned.
  let roundFields = null;
  // The resume fields (#91): what a checkpoint restore did, or why none happened. Implementers only.
  let resumeFields = {};
  const record = (outcome, modelCalls, stdout) => {
    const t = { ...telemetry({ agent, w, model, effort, started, stdout, outcome, modelCalls, schemaSha: fileSha(schemaPath) }), queued_s: queued };
    if (work) t.work = work;
    if (roundFields) Object.assign(t, roundFields);
    Object.assign(t, resumeFields);
    writeFileSync(join(outDir, 'run.json'), JSON.stringify(t, null, 2));
    summary(`${agent} ${outcome} (hop ${w.hop}, ${model}/${effort}): ${modelCalls} model call(s), ${Math.round(t.wall_ms / 1000)} s, ${t.num_turns ?? 0} turns, est. cost $${t.cost_usd ?? 0}, cache read ${t.usage.cache_read_input_tokens ?? 0} / write ${t.usage.cache_creation_input_tokens ?? 0} tokens`);
  };
  const stop = (reason) => {
    writeFileSync(join(outDir, 'stop.json'), JSON.stringify({ reason }, null, 2));
    summary(`${agent} stopped before starting: ${reason}`);
    record('stopped', 0);
  };
  // verify never stops a PR's thread: a capture that cannot run is a result that says "No evidence" and why.
  const noEvidence = (reason) => {
    const why = String(reason).replace(/\s+/g, ' ').trim().slice(0, 300);
    writeFileSync(outFile, JSON.stringify({ status: 'no-evidence', reason: why, summary_markdown: `Nothing was captured: ${why}.` }, null, 2));
    summary(`verify: no evidence: ${why}`);
    record('result', 0);
  };
  // FR-40 (§ C16): an agent whose needs are not all available stops here, before the client, any spawn or the model.
  // A route-skipped verify runs no capture and no model, so it needs no capability.
  const cap = agent === 'verify' && w.skip ? null : checkCapability(agent);
  if (cap) {
    console.error(`factory rejected ${cap.code}: ${cap.reason}`);
    setOutput('rejected', cap.code);
    return stop(cap.reason);
  }

  // Agents woken on an issue get it in the prompt, so reading their subject never hinges on a tool call.
  // Agents working on a PR get the issue it implements: the brief and plan are their spec.
  let context;
  let contextRole = 'subject';
  let gh = null;
  if (a.offline !== true) {
    gh = given ?? ghClient();
    if (w.subject?.type === 'issue') {
      try { context = await issueContext(gh, w.subject.number, { related: agent === 'triage' }); }
      catch (e) {
        if (IMPLEMENTERS.includes(agent)) return stop(`could not read issue #${w.subject.number} to check its contract: ${e.message}`);
        console.error(`could not fetch issue #${w.subject.number}; the agent will read it itself: ${e.message}`);
      }
    } else if (w.subject?.type === 'pr' && SPEC_READERS.has(agent)) {
      try {
        const pr = await gh.req('GET', `/repos/{repo}/pulls/${w.subject.number}`);
        const n = linkedIssueNumber(pr.body, pr.head?.ref);
        if (n) { context = await issueContext(gh, n); contextRole = 'spec'; }
      } catch (e) { console.error(`could not fetch the spec for PR #${w.subject.number}: ${e.message}`); }
    }
  }
  // Reviewers and fixers of a pull request are shown its review threads: what is open, what must be answered.
  // A failed read leaves them out of the prompt; apply reads them again before it decides anything.
  let threads;
  if (a.offline !== true && w.subject?.type === 'pr' && THREAD_READERS.has(agent)) {
    try { threads = await readThreads(ghClient(), w.subject.number); }
    catch (e) { console.error(`could not read the review threads of PR #${w.subject.number}; they are not in the prompt: ${e.message}`); }
  }
  // The brief and plan go in whole, verified against the pin taken at approval. An implementer on an
  // issue cannot start without them.
  let contract;
  if (context && agent !== 'triage') {
    const implementing = IMPLEMENTERS.includes(agent) && w.subject?.type === 'issue';
    const r = resolveContract(context, { pin: w.contract, requireBrief: implementing, requirePlan: implementing && kindsOf(context.labels ?? []).includes('systems') });
    if (!r.ok) return agent === 'verify' ? noEvidence(`the approved contract cannot be verified: ${r.reason}`) : stop(r.reason);
    contract = r;
  }
  writeFileSync(join(outDir, 'pins.json'), JSON.stringify(pinsRecord(contract), null, 2));
  if (IMPLEMENTERS.includes(agent)) work = { criteria: contract?.brief ? parseCriteria(contract.brief.body ?? '').length : null, review_round: w.round ?? 0 };
  // Resume (#91): an implementer's validated checkpoint goes back into the checkout before the model runs. `--resume`
  // names the resolution file; by default it is the one the resolve step wrote beside the run's output.
  let resume;
  if (IMPLEMENTERS.includes(agent)) {
    const r = resumeImplementer({ resolutionPath: String(a.resume ?? join(outDir, 'checkpoint-resolution.json')), subject: w.subject ?? {}, repo: process.cwd() });
    resume = r.resume ?? undefined;
    resumeFields = { resumed_from: r.resumed_from, checkpoint_skipped: r.checkpoint_skipped, resume_saved_commits: r.resume_saved_commits };
    summary(r.resume ? `resumed from checkpoint ${r.resume.run} (${r.resume.action})` : `starting fresh${r.checkpoint_skipped.length ? `: ${r.checkpoint_skipped.map((s) => s.reason).join('; ')}` : ''}`);
  }

  if (agent === 'verify') {
    // Skipped by the route (docs, story, harness or chore-only change; no pinned criteria): no capture, no model.
    if (w.skip) {
      const why = String(w.skip).slice(0, 300);
      writeFileSync(outFile, JSON.stringify({ status: 'skipped', reason: why, summary_markdown: `Not captured: ${why}.` }, null, 2));
      return record('result', 0);
    }
    // The capture driver must be able to run before any model is paid for. Its refusal says why.
    if (a.offline !== true) {
      const p = spawnSync('pwsh', ['-NoProfile', '-File', join(ROOT, 'scripts', 'unreal', 'capture.ps1'), '-Preflight'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
      process.stdout.write(p.stdout ?? '');
      if (p.error || p.status !== 0) {
        return noEvidence((/^REASON: (.+)$/m.exec(p.stdout ?? '')?.[1]) ?? (p.error ? `could not run capture.ps1: ${p.error.message}` : `capture.ps1 -Preflight exited ${p.status}`));
      }
      // The capture needs the editor serving, as content-builder's does.
      if (process.env.CIM_ENSURE_MCP !== '0') {
        const m = spawnSync('pwsh', ['-NoProfile', '-File', join(ROOT, 'scripts', 'unreal', 'ensure-mcp.ps1')], { cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
        process.stdout.write(m.stdout ?? '');
        if (m.error || m.status !== 0) return noEvidence((/^REASON: (.+)$/m.exec(m.stdout ?? '')?.[1]) ?? 'Unreal MCP did not start');
      }
    }
  }

  if (agent === 'perf-sentinel') {
    const perf = perfPreflight(outDir, w.skipCapture === true);
    const st = perfStatus(perf, w.subject);
    summary(`perf capture of ${String(perf.sha).slice(0, 12)}: ${perf.status}; ${st.description}`);
    // Routine results are published from the capture alone. The model is woken only to explain a regression.
    if (!st.regressed) {
      writeFileSync(outFile, JSON.stringify(perfReport(perf, w.subject), null, 2));
      return record('result', 0);
    }
  }

  // content-builder works through the editor's MCP server. Make sure one is serving before paying for a
  // model call; if none can be started, stop with the reason and a blocker rather than a model that
  // can't do the job. (Other agents never need the editor, and a live editor blocks compiles.)
  if (agent === 'content-builder' && a.offline !== true && process.env.CIM_ENSURE_MCP !== '0') {
    const m = spawnSync('pwsh', ['-NoProfile', '-File', join(ROOT, 'scripts', 'unreal', 'ensure-mcp.ps1')], { cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
    process.stdout.write(m.stdout ?? '');
    if (m.error) return stop(`could not run scripts/unreal/ensure-mcp.ps1: ${m.error.message}`);
    if (m.status !== 0) {
      const why = /^REASON: (.+)$/m.exec(m.stdout ?? '')?.[1] ?? `ensure-mcp.ps1 exited ${m.status}`;
      return stop(`Unreal MCP is not available: ${why}. Start the editor with -ModelContextProtocolStartServer (or fix the above), then remove and re-add \`spec:approved\` (this clears \`blocker\`).`);
    }
  }

  // Windows-lane agents and implementers (on any lane) read only what project members and the factory
  // wrote; spec context is the project's word too. The lane alone is not enough: a hosted implementer
  // still edits factory/ and .github/.
  const projectOnly = projectOnlyFor(agent, w, contextRole);
  // Before approval the brief and plan are still being written: the spec agents fold in the authorised
  // amendments (unpinned). Nothing here stops a run; an amendment is requirements, not a gate.
  let amendments;
  if (context && gh && PRE_APPROVAL_AGENTS.has(agent) && w.subject?.type === 'issue') {
    const found = await amendmentsFor(gh, context);
    // The active set, raw: prompts render each body with its superseded items replaced by placeholders.
    amendments = {
      pinned: false,
      list: found.effective.active.map(({ id, author, body, supersededItems }) => ({ id, author, body, supersededItems })),
      superseded: found.effective.superseded,
    };
    summary(`${found.effective.active.length} amendment(s) to fold in; ${found.effective.superseded.length} superseded; ${found.ignored.length} ignored.`);
  }
  // Reviewers and the test-engineer are told a known external wait (and not to report it as a defect).
  const dependency = (agent === 'code-reviewer' || agent === 'test-engineer') && gh && w.subject?.number
    ? (await prDependencyContext(gh, w.subject.number)).dependency : undefined;
  // Incremental review (#122), behind INCREMENTAL_REVIEW_ENABLED (`--incremental` overrides it). A later code-reviewer
  // round gets the prior findings and the changed files. With the switch off this makes no GitHub call and the prompt is unchanged.
  let incremental;
  if (agent === 'code-reviewer' && w.subject?.type === 'pr' && w.data?.audit === true) {
    // The shadow full review of a sampled incremental round (#165): a full review of the same head, with no decision and no package.
    roundFields = auditRoundFields(w.data);
  } else if (agent === 'code-reviewer' && gh && w.subject?.type === 'pr') {
    const incrementalOn = a.incremental === undefined ? INCREMENTAL_REVIEW_ENABLED : (a.incremental === true || a.incremental === 'true');
    try {
      // A review.rerun dispatch (needs_full_review, #122) asks for the full review of this head; its reason goes in run.json.
      const requested = w.data?.full_review === true ? { trigger: 'reviewer-request', detail: String(w.data.reason ?? 'the reviewer asked for a full review').slice(0, 300) } : null;
      // The audit sample (#165): --audit-rate overrides INCREMENTAL_AUDIT_RATE for this run. Deterministic per PR and head.
      const { rate, notice } = parseAuditRate(a['audit-rate']);
      if (notice) console.error(notice);
      const head = w.subject.headSha ?? null;
      const auditSample = auditSampleOf({ pr: w.subject.number, head, rate });
      const plan = await reviewRoundPlan({ gh, pr: w.subject.number, head, pins: pinsRecord(contract), enabled: incrementalOn, requested, auditSample });
      incremental = plan.incremental;
      roundFields = plan.review;
    } catch (e) {
      console.error(`incremental review: this round runs in full; the plan could not be made: ${e.message}`);
    }
  }
  // FR-33.3 (C20): a run proceeds only while it owns the generation's claim (the oldest unexpired one). A loser marks its
  // own claim superseded and stops; an unreadable claim list fails closed. Route stamps subject.claim; id 0 is a shadow write.
  if (a.offline !== true && gh && w.subject?.type === 'issue' && loadPolicy().mode === 'triage' && w.subject.claim?.id > 0) {
    const policy = loadPolicy();
    let lost;
    try {
      const comments = await gh.paged(`/repos/{repo}/issues/${w.subject.number}/comments`);
      lost = lostClaim(comments, w.subject, policy, agent);
    } catch (e) {
      if (isRateLimit(e)) return stop('deferred: API budget exhausted');
      return stop(`deferred: claim unreadable: ${e.message}`);
    }
    if (lost) {
      if (lost.mine && lost.mine.state === 'claimed') {
        try { await gh.req('PATCH', `/repos/{repo}/issues/comments/${lost.claim}`, { body: supersedeBody(lost.mine) }); }
        catch (e) { console.error(`could not supersede claim ${lost.claim}: ${e.message}`); }
      }
      return stop(`deferred: claim ${lost.claim} lost to ${lost.owner ?? 'none'}`);
    }
  }
  // FR-41.2: the last thing before the model. A pause, an approval change or an unreadable state since route stops the
  // run here; an exhausted API budget defers it. Fails closed: the model never runs after an unreadable check.
  // Shadow runs the model too, so it is rechecked as well.
  if (a.offline !== true && gh && w.subject?.type === 'issue' && ['shadow', 'triage', 'pilot'].includes(loadPolicy().mode)) {
    try {
      const r = await preModelCheck(gh, w.subject, loadPolicy());
      if (r) {
        console.error(`factory rejected ${r.code}: ${r.reason}`);
        setOutput('rejected', r.code);
        return stop(`deferred: ${r.code} ${r.reason}`);
      }
    } catch (e) {
      if (isRateLimit(e)) return stop('deferred: API budget exhausted');
      setOutput('rejected', 'PAUSED');
      return stop(`deferred: PAUSED pre-model check failed: ${e.message}`);
    }
  }
  // FR-33.5 (L4): a recovery with the preserved result of the interrupted run publishes that result again. The ownership
  // check above has already tested the new recovering claim. Without a preserved result the run spawns once, as a fresh run.
  if (w.subject?.recover && a.result && existsSync(String(a.result))) {
    copyFileSync(String(a.result), outFile);
    summary(`${agent} recovered from the preserved result`);
    return record('result', 0);
  }
  const prompt = buildPrompt(agent, { subject: w.subject, hop: w.hop, event: w.event, data: w.data, context, contract, amendments, projectOnly, contextRole, threads, dependency, incremental, resume });
  const claudeArgs = runArgs(agent, w, a, readFileSync(schemaPath, 'utf8'));
  const env = agentEnv(process.env, agent, w.hop);
  // The prompt goes on stdin: a long issue thread would overflow one argument (Linux ~128 KB) or the
  // Windows command line (~32 K characters).
  const r = spawnSync(process.env.CLAUDE_BIN ?? 'claude', claudeArgs, { cwd: ROOT, env, input: prompt, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, shell: false });
  // A spawn error is a missing dependency (the claude binary), not a failed run: no model call was made.
  if (r.error) { record('unavailable', 0); throw r.error; }
  try { finishRun(r, { schema: readJson(schemaPath), agent, outFile, transcriptDir: String(a['transcript-dir'] ?? 'transcript') }); }
  catch (e) {
    // How the run ended, for a checkpoint (#91): the subtype (turns or budget) and the exit code, never the transcript.
    writeFileSync(join(outDir, 'run-end.json'), JSON.stringify(runEndRecord(r.stdout, r.status), null, 2));
    record('failed', 1, r.stdout);
    throw e;
  }
  record('result', 1, r.stdout);
}

/**
 * Arguments for a factory `claude -p` run. Runs skip permission checks: the owner chose this so that
 * agents are never stopped by an allowlist gap. What still holds: the job's GitHub token is read-only,
 * checkout keeps no push credentials, and only the separate apply job writes, after validating the
 * result and pushing nothing but factory/ branches. The prompt itself is passed on stdin.
 */
/**
 * Tokens of context before a run auto-compacts: 100k for haiku, 200k for every other model. The
 * current models default to a 1M window, which `claude -p` would let grow to about 367k before
 * compacting.
 */
export function compactWindow(model) {
  return /haiku/i.test(model) ? 100000 : 200000;
}

export function runArgs(agent, w, a, schema) {
  const model = a.model ?? w.model ?? ROSTER[agent].model;
  return [
    '-p',
    '--plugin-dir', join(ROOT, 'plugins', 'cimmeria-factory'),
    '--agent', `cimmeria-factory:${agent}`,
    '--model', model,
    '--autocompact', String(compactWindow(model)),
    '--effort', a.effort ?? w.effort ?? ROSTER[agent].effort,
    '--output-format', 'json',
    '--json-schema', schema,
    '--dangerously-skip-permissions',
    '--max-turns', String(a['max-turns'] ?? 60),
  ];
}

/**
 * Turn a finished `claude -p` process into result.json, or throw. Kept apart from the spawn so it
 * can be tested. The raw transcript can quote issue text and tool output, so it never goes in the
 * result artifact (kept 14 days on this public repo): on failure it is written to `transcriptDir`,
 * which the workflow uploads as its own artifact kept for 3 days. Permission denials go there too,
 * and their tool names to the log, so a denied tool is easy to spot.
 */
export function finishRun(r, { schema, agent, outFile, transcriptDir }) {
  const keep = (extra = {}) => {
    mkdirSync(transcriptDir, { recursive: true });
    writeFileSync(join(transcriptDir, 'claude-output.json'), r.stdout ?? '');
    if (r.stderr) writeFileSync(join(transcriptDir, 'claude-stderr.txt'), r.stderr);
    for (const [name, value] of Object.entries(extra)) writeFileSync(join(transcriptDir, name), JSON.stringify(value, null, 2));
  };
  let output, final = {};
  try {
    output = JSON.parse(r.stdout);
    final = (Array.isArray(output) ? output.findLast((e) => e?.type === 'result') : output) ?? {};
  } catch { /* reported below */ }
  const denials = (final.permission_denials ?? []).map((d) => ({ tool: d.tool_name, input: JSON.stringify(d.tool_input ?? {}).slice(0, 300) }));
  if (denials.length) console.error(`permission denied: ${[...new Set(denials.map((d) => d.tool))].join(', ')}`);
  const extra = denials.length ? { 'denials.json': denials } : {};
  if (r.status !== 0) {
    keep(extra);
    throw new Error(`claude exited ${r.status}${r.stderr ? `: ${String(r.stderr).trim().slice(-500)}` : ''}`);
  }
  let result;
  try {
    if (output === undefined) throw new Error('claude printed no JSON');
    result = extractStructured(output);
  } catch (e) { keep(extra); throw e; }
  const errors = [...validate(schema, result), ...readyErrors(agent, result)];
  if (errors.length) { keep(extra); throw new Error(`agent output failed its schema:\n${errors.join('\n')}`); }
  if (denials.length) keep(extra);
  mkdirSync(dirname(outFile) || '.', { recursive: true });
  writeFileSync(outFile, JSON.stringify(result, null, 2));
  return { result, final, denials };
}

/**
 * Pull the schema-checked result out of `claude -p --output-format json`.
 * Newer CLIs print an array of events (the last `type: "result"` one carries the answer); older
 * ones print that result object alone. A JSON block in the prose is only a last resort.
 */
export function extractStructured(output) {
  const envelope = Array.isArray(output) ? output.findLast((e) => e?.type === 'result') ?? {} : output ?? {};
  if (envelope.structured_output && typeof envelope.structured_output === 'object') return envelope.structured_output;
  if (envelope.subtype && envelope.subtype !== 'success') {
    throw new Error(`agent run ended with ${envelope.subtype}${envelope.num_turns ? ` after ${envelope.num_turns} turns` : ''}`);
  }
  const text = String(envelope.result ?? '');
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  try { return JSON.parse(fenced ? fenced[1] : text); } catch { throw new Error('agent returned no structured output'); }
}

/**
 * The result as the trusted (default-branch) schema accepts it. Fields the default branch does not know
 * yet are dropped with a warning rather than failing the run: consumers roll out before producers.
 */
export function acceptResult(agent, result, verb) {
  const schema = readJson(join(ROOT, 'factory', 'schemas', `${agent}.json`));
  const { value, stripped } = stripUnknown(schema, result);
  if (stripped.length) console.error(`::warning::${agent} emitted fields this schema does not know; ignored: ${stripped.join(', ')}`);
  const errors = [...validate(schema, value), ...readyErrors(agent, value)];
  if (errors.length) throw new Error(`refusing to ${verb} invalid output:\n${errors.join('\n')}`);
  return value;
}

/**
 * A result is for the commit its agent checked out. If the PR has moved on (or closed) since, the result
 * describes code that is no longer there: do not act on it. `ownPush` is the commit this apply job just
 * pushed for the same run, which moves the head legitimately.
 */
export async function staleReason(gh, subject, ownPush) {
  if (subject?.type !== 'pr') return null;
  const live = await gh.req('GET', `/repos/{repo}/pulls/${subject.number}`);
  if (live.state !== 'open') return `pull request #${subject.number} is ${live.state}`;
  if (!subject.headSha) return null;   // a wake from before commits were pinned: nothing to compare
  const heads = [subject.headSha, ownPush].filter(Boolean);
  if (!heads.includes(live.head?.sha)) return `pull request #${subject.number} moved from ${String(subject.headSha).slice(0, 12)} to ${String(live.head?.sha).slice(0, 12)} while the agent ran`;
  return null;
}

