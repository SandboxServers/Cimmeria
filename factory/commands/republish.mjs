// `republish`: a person re-runs the publish of a run whose push or apply failed.
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ROSTER } from '../lib/routes.mjs';
import { marker } from '../lib/hop.mjs';
import { planEffects, pushPlan } from '../lib/effects.mjs';
import { execute, issueContext, linkedIssueNumber, note } from '../lib/github.mjs';
import { resolveContract } from '../lib/contract.mjs';
import { LABELS, DOCS_BRANCH } from '../lib/config.mjs';
import { recordRun } from '../lib/scorecard-gh.mjs';
import { failureRecord } from '../lib/recorded.mjs';
import { startBody, finishedBody } from '../lib/progress.mjs';
import { permissionDenied, sanitize } from '../lib/outcome.mjs';
import { republishedMarker, alreadyRepublished, runRefusal, workflowRefusal, workflowsAllowed, republishedTelemetry, REPUBLISH_STALE_MS, republishState, parseRepublishing, claimedBody, republishEffectTag, resumeRefusal } from '../lib/republish.mjs';
import { openDocsPrNumber } from './route-context.mjs';
import { telemetry, acceptResult, staleReason } from './run.mjs';
import { scorecard, snapshotThreads, docsOpened, closeDocsDuplicates } from './apply.mjs';
import { pushBundle } from './branch.mjs';
import { ghClient, summary, readJson, git, readIfExists } from './shared.mjs';

/** A refusal a human can read: the outcome it lands on, then why. Nothing was written to GitHub. */
class Refused extends Error {
  constructor(outcome, reason) { super(`republish refused: ${outcome}: ${reason}`); this.outcome = outcome; }
}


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
export async function cmdRepublish(a) {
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
    if (sha === null) throw new Refused('publication_failed', `the ${DOCS_BRANCH} branch was not pushed: the push gate or the docs pull request check refused it; nothing was published`);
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
