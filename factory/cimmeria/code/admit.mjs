// Admission for the code lane: decides one factory:build event. admitCode checks the label, the approvals,
// the form, the edits, the runs and the prior work, in the order of the contract, and returns either the
// brief a run starts from or the stop code. The label checks (steps 2 to 7) live in label-gate.mjs, shared with
// planning. A stop that is not silent is one plain comment with a refusal marker and no status marker, so a refusal
// never hides a live build's status comment. It replaces the lane's last refusal.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setOutput } from '../../commands/shared.mjs';
import { loadPolicy } from '../policy.mjs';
import { LANE, STOPS, laneRefusal, stopText } from './lane.mjs';
import { codeClient, rawClient } from './client.mjs';
import { orStop } from './live.mjs';
import { branchFor, makeBrief } from './brief.mjs';
import { cleanText, latestStatus, renderStatus } from './status.mjs';
import { approverComments, labelGate, readRun, runLive } from './label-gate.mjs';
import { approvedPlan } from '../plan/approved.mjs';
import { postRefusal } from './refusal.mjs';

const SHA = /^[0-9a-f]{40}$/;
const TEXT_LIMIT = 4000;

/** The stop comment text: the stop sentence, then the details the caller gives. */
function refusalText(code, details) {
  return cleanText([stopText(code), details].filter(Boolean).join(' '), TEXT_LIMIT);
}

/**
 * A stop: silent codes only return; any other code posts one comment on the issue, which replaces this lane's last
 * refusal. Returns { state: 'stop', code, silent }.
 */
async function refuse(gh, issue, code, details, botLogin) {
  const silent = STOPS[code].silent;
  if (!silent) await postRefusal({ gh, issue, lane: 'build', text: refusalText(code, details), botLogin });
  return { state: 'stop', code, silent };
}

/** The newest factory status comment's branch and generation, for the prior branch of one issue. */
function topBranch(refs, issue) {
  const pattern = new RegExp(`^refs/heads/factory/${issue}-([1-9][0-9]*)$`);
  let top = null;
  for (const ref of Array.isArray(refs) ? refs : []) {
    const match = pattern.exec(ref?.ref ?? '');
    const sha = ref?.object?.sha;
    if (!match || typeof sha !== 'string' || !SHA.test(sha)) continue;
    const generation = Number(match[1]);
    if (!top || generation > top.generation) top = { branch: `factory/${issue}-${generation}`, sha, generation };
  }
  return top;
}

/**
 * admitCode: decide one factory:build event. `event` is the issue webhook payload (its name comes from
 * GITHUB_EVENT_NAME). `nowMs` is the clock the plan's age is read against. Returns { state: 'start', brief } or
 * { state: 'stop', code, silent }.
 */
async function admitRun({ gh, raw, event, env, policy, lane, baseSha, nowMs = Date.now() }) {
  const issue = Number(event.issue?.number);
  const no = (code, details = '') => refuse(gh, issue, code, details, policy.botLogin);
  const refusal = laneRefusal(env, lane);
  if (refusal) return no(refusal.code);
  // Without the bot login no status comment is ever read as ours, so the lane could not see a live run. Stop
  // the run as a broken environment, with no write.
  if (!policy.botLogin) throw new Error('FACTORY_BOT_LOGIN is not set');

  // 2 to 7. The label gate: a refusal posts its own comment, and the checks run in the same order.
  const gate = await labelGate({ gh, event, env, policy, label: lane.label, forms: lane.forms });
  if (!gate.ok) return no(gate.code, gate.details);
  const { live, generation, work } = gate;

  // 8. The latest status comment of this bot: a live run blocks a new one, whatever the generation.
  const comments = await gh.paged(`/repos/{repo}/issues/${issue}/comments`);
  const status = latestStatus(comments, policy.botLogin);
  if (status?.state === 'running' && String(status.run) !== String(env.GITHUB_RUN_ID)) {
    let run;
    try {
      run = await readRun(gh, status.run);
    } catch {
      return no('RUN_UNREADABLE');
    }
    if (run && run.status !== 'completed') return no('ALREADY_RUNNING', run.html_url ?? '');
  }

  // 9. Other issues with the lane label: a live run on any of them makes the lane busy.
  const labelled = await raw.paged(`/repos/{repo}/issues?state=open&labels=${encodeURIComponent(lane.label)}`);
  let liveRuns = 0;
  for (const other of labelled) {
    if (other.pull_request != null || Number(other.number) === issue) continue;
    const latest = latestStatus(await raw.paged(`/repos/{repo}/issues/${other.number}/comments`), policy.botLogin);
    if (latest?.state === 'running' && await runLive(raw, latest.run)) liveRuns += 1;
  }
  if (liveRuns >= lane.maxRuns) return no('BUSY');

  // 10. Prior work: one open pull request, or the newest branch of a lost push.
  const pulls = await raw.paged('/repos/{repo}/pulls?state=all');
  const mine = pulls.filter((p) => typeof p.head?.ref === 'string' && p.head.ref.startsWith(`factory/${issue}-`)
    && p.head?.repo?.full_name === gh.repo);
  const openMine = mine.filter((p) => p.state === 'open');
  if (openMine.length > 1) return no('BRANCH_MOVED');
  let prior = null;
  let branch;
  if (openMine.length === 1) {
    const pr = openMine[0];
    branch = pr.head.ref;
    prior = { pr: pr.number, head_sha: pr.head.sha };
  } else {
    const top = topBranch(await raw.req('GET', `/repos/{repo}/git/matching-refs/heads/factory/${issue}-`), issue);
    if (top && !mine.some((p) => p.head.ref === top.branch)) {
      branch = top.branch;
      prior = { pr: null, head_sha: top.sha };
    }
  }
  const approved = await approverComments({ gh, raw, pr: prior?.pr ?? null, policy, comments });

  // 10 b. The approved plan, read back from the bot's comments and checked against the label and the issue. A
  // refusal posts its own comment, before any status comment exists. A first build is held to the plan's age.
  const read = approvedPlan({
    comments, botLogin: policy.botLogin, issue, title: live.title, body: live.body ?? '', labelMs: gate.labelMs,
    nowMs, maxAgeDays: lane.plan.maxAgeDays, continuing: Boolean(prior),
  });
  if (!read.ok) return no(read.code, read.details);
  const planLink = `https://github.com/${gh.repo}/issues/${issue}#issuecomment-${read.plan_comment.id}`;
  const startText = `Building plan ${read.hashes.plan.slice(0, 12)}. Plan: ${planLink}`;
  const plan = {
    sha: read.hashes.plan, data: read.plan, base_sha: read.plan_comment.base_sha, comment_id: read.plan_comment.id,
    checks: read.criteria.criteria.map(({ id, check }) => ({ id, check })),
  };

  // 11 and 12. The brief waits for the status id, so the status comment is posted first. A brief that cannot be
  // made stops before that post, so no status comment is left with no build behind it.
  const input = {
    issue, generation: generation.id, title: live.title, body: live.body ?? '', form: work.form,
    kind: work.kind, advisors: work.advisors, systems: work.systems,
    criteria: read.criteria.criteria.map(({ id, text, origin }) => ({ id, text, origin })),
    research: { sha: read.hashes.research, data: read.research }, plan,
    base_sha: baseSha, branch: branch ?? branchFor(issue, generation.id),
    run_id: Number(env.GITHUB_RUN_ID), prior, comments: approved,
  };
  makeBrief({ ...input, status_id: 1 });
  const posted = await gh.req('POST', `/repos/{repo}/issues/${issue}/comments`, {
    body: renderStatus({
      issue, gen: generation.id, run: Number(env.GITHUB_RUN_ID), state: 'running', round: 0, pr: prior?.pr ?? 0,
    }, { text: startText }),
  });
  if (!Number.isSafeInteger(posted?.id) || posted.id <= 0) throw new Error('status comment has no id');
  const brief = makeBrief({ ...input, status_id: posted.id });
  return { state: 'start', brief };
}

/** admitRun, where a pause or a lane switched off during admission ends it with no further write. */
export const admitCode = (input) => orStop(() => admitRun(input), (stop) => {
  console.error(`admit: ${stop.message}`);
  return { state: 'stop', code: stop.code, silent: true };
});

/** startOutputs: the job outputs of an admitted build. prior_head and pr are empty when there is no prior work. */
export function startOutputs(brief) {
  return {
    state: 'start', code: '', status_id: brief.status_id, branch: brief.branch, issue: brief.issue,
    base_sha: brief.base_sha, prior_head: brief.prior?.head_sha ?? '', pr: brief.prior?.pr ?? '',
  };
}

/** The value after a `--flag`, or undefined. */
function argValue(flag) {
  const at = process.argv.indexOf(flag);
  return at > 0 ? process.argv[at + 1] : undefined;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const early = laneRefusal(process.env);
  if (early) {
    setOutput('state', 'stop');
    setOutput('code', early.code);
  } else {
    const out = argValue('--out');
    if (!out) throw new Error('--out is required');
    mkdirSync(dirname(out), { recursive: true });
    const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
    const issue = Number(event.issue?.number);
    const raw = rawClient();
    const gh = codeClient(raw, 'admit', { issue });
    const result = await admitCode({
      gh, raw, event, env: process.env, policy: loadPolicy(process.env), lane: LANE,
      baseSha: argValue('--base-sha'),
    });
    if (result.state === 'start') {
      writeFileSync(out, `${JSON.stringify(result.brief, null, 2)}\n`);
      for (const [name, value] of Object.entries(startOutputs(result.brief))) setOutput(name, value);
    } else {
      setOutput('state', 'stop');
      setOutput('code', result.code);
    }
  }
}
