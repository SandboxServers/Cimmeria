// Admission for the code lane: decides one factory:build event. admitCode checks the label, the approvals,
// the form, the edits, the runs and the prior work, in the order of the contract, and returns either the
// brief a run starts from or the stop code. A stop that is not silent is one plain comment with no status
// marker, so a refusal never hides a live build's status comment.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { approvalState } from '../lifecycle.mjs';
import { approverOk, loadPolicy } from '../policy.mjs';
import { formGate } from '../form-check.mjs';
import { setOutput } from '../../commands/shared.mjs';
import { LANE, STOPS, laneRefusal, stopText } from './lane.mjs';
import { codeClient, rawClient } from './client.mjs';
import { branchFor, makeBrief } from './brief.mjs';
import { cleanText, latestStatus, renderStatus } from './status.mjs';

const SHA = /^[0-9a-f]{40}$/;
const TEXT_LIMIT = 4000;
const PRIOR_LIMIT = 30;
const EDIT_QUERY = 'query($owner:String!,$name:String!,$number:Int!){ repository(owner:$owner,name:$name){ issue(number:$number){ lastEditedAt } } }';

/** A time as milliseconds. Throws on text that is not a date, so an unreadable time stops the check. */
function millis(text) {
  const ms = Date.parse(text);
  if (!Number.isFinite(ms)) throw new Error(`not a time: ${String(text)}`);
  return ms;
}

/** A GitHub run read: the run, or null when it is gone (404). Other errors are thrown. */
async function readRun(client, run) {
  try {
    return await client.req('GET', `/repos/{repo}/actions/runs/${run}`);
  } catch (err) {
    if (err?.status === 404) return null;
    throw err;
  }
}

/** Whether a recorded run is still live. A run that cannot be read counts as live, so the lane stays closed. */
async function runLive(raw, run) {
  try {
    const found = await readRun(raw, run);
    return found !== null && found.status !== 'completed';
  } catch {
    return true;
  }
}

/** The stop comment text: the stop sentence, then the details the caller gives. */
function refusalText(code, details) {
  return cleanText([stopText(code), details].filter(Boolean).join(' '), TEXT_LIMIT);
}

/**
 * A stop: silent codes only return; any other code posts one plain comment on the issue (no marker).
 * Returns { state: 'stop', code, silent }.
 */
async function refuse(gh, issue, code, details = '') {
  const silent = STOPS[code].silent;
  if (!silent) await gh.req('POST', `/repos/{repo}/issues/${issue}/comments`, { body: refusalText(code, details) });
  return { state: 'stop', code, silent };
}

/** The reason a form gate refused, as a short list of the missing field keys when there are any. */
function formDetail(gate) {
  if (Array.isArray(gate.missing) && gate.missing.length > 0) {
    return `Missing or invalid: ${gate.missing.map((m) => m.key).join(', ')}.`;
  }
  return gate.reason ?? '';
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
 * The approver comments since the last build label before this one, newest PRIOR_LIMIT, bodies cut.
 * `comments` are the issue's comments; `pr` adds the pull request's own comments.
 */
async function priorComments({ gh, raw, issue, pr, events, buildMs, lane, policy, comments }) {
  const labels = events.filter((e) => e.event === 'labeled' && e.label?.name === lane.label)
    .map((e) => millis(e.created_at)).filter((ms) => ms < buildMs);
  const from = labels.length ? Math.max(...labels) : 0;
  const prComments = pr ? await raw.paged(`/repos/{repo}/issues/${pr}/comments`) : [];
  const seen = new Map();
  const isApprover = async (login) => {
    if (!seen.has(login)) seen.set(login, await approverOk(login, policy, gh));
    return seen.get(login);
  };
  const picked = [];
  const all = [...comments, ...prComments].sort((a, b) => millis(a.created_at) - millis(b.created_at));
  for (const c of all) {
    if (millis(c.created_at) <= from) continue;
    const login = c.user?.login;
    if (typeof login !== 'string' || !(await isApprover(login))) continue;
    picked.push({ author: login, created_at: c.created_at, body: String(c.body ?? '').slice(0, TEXT_LIMIT) });
  }
  return picked.slice(-PRIOR_LIMIT);
}

/**
 * admitCode: decide one factory:build event. `event` is the issue webhook payload (its name comes from
 * GITHUB_EVENT_NAME). Returns { state: 'start', brief } or { state: 'stop', code, silent }.
 */
export async function admitCode({ gh, raw, event, env, policy, lane, baseSha }) {
  const issue = Number(event.issue?.number);
  const sender = event.sender?.login ?? '';
  const refusal = laneRefusal(env, lane);
  if (refusal) return refuse(gh, issue, refusal.code);
  // Without the bot login no status comment is ever read as ours, so the lane could not see a live run. Stop
  // the run as a broken environment, with no write.
  if (!policy.botLogin) throw new Error('FACTORY_BOT_LOGIN is not set');

  // 2. The label itself: an approver's labeled event on a plain issue, from a person.
  const bot = event.sender?.type === 'Bot' || sender.toLowerCase().endsWith('[bot]');
  const isLabel = env.GITHUB_EVENT_NAME === 'issues' && event.action === 'labeled' && event.label?.name === lane.label;
  if (!isLabel || bot || event.issue?.pull_request != null || !(await approverOk(sender, policy, gh))) {
    return refuse(gh, issue, 'NOT_APPROVED');
  }

  // 3. The issue as it is now, not as the event carried it.
  const live = await gh.req('GET', `/repos/{repo}/issues/${issue}`);
  if (live.state !== 'open') return refuse(gh, issue, 'ISSUE_CLOSED');

  // 4. The build label: present, and set by an approver.
  const build = await approvalState(gh, issue, { ...policy, optInLabel: lane.label });
  if (!build.labelPresent || !build.generation || !(await approverOk(build.generation.actor, policy, gh))) {
    return refuse(gh, issue, 'NOT_APPROVED');
  }
  const generation = build.generation;

  // 5. The opt-in label: present, and set by an approver.
  const optIn = await approvalState(gh, issue, policy);
  if (!optIn.labelPresent || !optIn.generation || !(await approverOk(optIn.generation.actor, policy, gh))) {
    return refuse(gh, issue, 'NOT_OPTED_IN');
  }

  // 6. The form: complete, and one the code lane takes.
  const gate = await formGate({ issue: live, gh });
  if (!gate.ok) return refuse(gh, issue, 'FORM_INCOMPLETE', formDetail(gate));
  if (!lane.forms.includes(gate.form.form)) {
    return refuse(gh, issue, 'FORM_INCOMPLETE', `The ${gate.form.form} form is not one the code lane takes.`);
  }
  if (typeof gate.form.kind !== 'string') return refuse(gh, issue, 'FORM_INCOMPLETE', 'The form does not name a work kind.');

  // 7. Edits after the build label: the issue's last edit and its renames. An unreadable answer stops too.
  const labelMs = millis(generation.createdAt);
  let events;
  let late = true;
  try {
    const [owner, name] = gh.repo.split('/');
    const answer = await gh.gql(EDIT_QUERY, { owner, name, number: issue });
    const edited = answer?.repository?.issue?.lastEditedAt;
    if (edited !== null && typeof edited !== 'string') throw new Error('no lastEditedAt');
    events = await gh.paged(`/repos/{repo}/issues/${issue}/events`);
    const renamed = events.filter((e) => e.event === 'renamed').map((e) => e.created_at);
    late = [edited, ...renamed].filter((t) => t !== null).some((t) => millis(t) > labelMs);
  } catch {
    // An unreadable answer counts as an edit, so the lane stays closed.
  }
  if (late) return refuse(gh, issue, 'EDITED_AFTER_LABEL');

  // 8. The latest status comment of this bot: a live run blocks a new one, whatever the generation.
  const comments = await gh.paged(`/repos/{repo}/issues/${issue}/comments`);
  const status = latestStatus(comments, policy.botLogin);
  if (status?.state === 'running' && String(status.run) !== String(env.GITHUB_RUN_ID)) {
    let run;
    try {
      run = await readRun(gh, status.run);
    } catch {
      return refuse(gh, issue, 'RUN_UNREADABLE');
    }
    if (run && run.status !== 'completed') return refuse(gh, issue, 'ALREADY_RUNNING', run.html_url ?? '');
  }

  // 9. Other issues with the lane label: a live run on any of them makes the lane busy.
  const labelled = await raw.paged(`/repos/{repo}/issues?state=open&labels=${encodeURIComponent(lane.label)}`);
  let liveRuns = 0;
  for (const other of labelled) {
    if (other.pull_request != null || Number(other.number) === issue) continue;
    const latest = latestStatus(await raw.paged(`/repos/{repo}/issues/${other.number}/comments`), policy.botLogin);
    if (latest?.state === 'running' && await runLive(raw, latest.run)) liveRuns += 1;
  }
  if (liveRuns >= lane.maxRuns) return refuse(gh, issue, 'BUSY');

  // 10. Prior work: one open pull request, or the newest branch of a lost push.
  const pulls = await raw.paged('/repos/{repo}/pulls?state=all');
  const mine = pulls.filter((p) => typeof p.head?.ref === 'string' && p.head.ref.startsWith(`factory/${issue}-`)
    && p.head?.repo?.full_name === gh.repo);
  const openMine = mine.filter((p) => p.state === 'open');
  if (openMine.length > 1) return refuse(gh, issue, 'BRANCH_MOVED');
  let prior = null;
  let branch;
  if (openMine.length === 1) {
    const pr = openMine[0];
    branch = pr.head.ref;
    prior = { pr: pr.number, head_sha: pr.head.sha, comments: null };
  } else {
    const top = topBranch(await raw.req('GET', `/repos/{repo}/git/matching-refs/heads/factory/${issue}-`), issue);
    if (top && !mine.some((p) => p.head.ref === top.branch)) {
      branch = top.branch;
      prior = { pr: null, head_sha: top.sha, comments: null };
    }
  }
  if (prior) {
    prior.comments = await priorComments({
      gh, raw, issue, pr: prior.pr, events: events ?? [], buildMs: labelMs, lane, policy, comments,
    });
  }

  // 11 and 12. The brief waits for the status id, so the status comment is posted first. A brief that cannot be
  // made stops before that post, so no status comment is left with no build behind it.
  const input = {
    issue, generation: generation.id, title: live.title, body: live.body ?? '', form: gate.form.form,
    kind: gate.form.kind, base_sha: baseSha, branch: branch ?? branchFor(issue, generation.id),
    run_id: Number(env.GITHUB_RUN_ID), prior,
  };
  makeBrief({ ...input, status_id: 1 });
  const posted = await gh.req('POST', `/repos/{repo}/issues/${issue}/comments`, {
    body: renderStatus({
      issue, gen: generation.id, run: Number(env.GITHUB_RUN_ID), state: 'running', round: 0, pr: prior?.pr ?? 0,
    }),
  });
  if (!Number.isSafeInteger(posted?.id) || posted.id <= 0) throw new Error('status comment has no id');
  const brief = makeBrief({ ...input, status_id: posted.id });
  return { state: 'start', brief };
}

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
