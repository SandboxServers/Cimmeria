// Factory code lane label gate (R4-31): the checks on a labelled issue that admission and planning share. Steps 2
// to 7 of admitCode: the label and its setter, the live issue, the build and opt-in labels, the work gate and the
// edits after the label. It reads through the caller's `gh` (GET only) and writes nothing; the caller posts any
// refusal. Its refusals are `{ ok: false, code, details }`.
import { approvalState } from '../lifecycle.mjs';
import { approverOk } from '../policy.mjs';
import { workGate } from './work-gate.mjs';

const TEXT_LIMIT = 4000;
const PRIOR_LIMIT = 30;
const EDIT_QUERY = 'query($owner:String!,$name:String!,$number:Int!){ repository(owner:$owner,name:$name){ issue(number:$number){ lastEditedAt } } }';

const refuse = (code, details = '') => ({ ok: false, code, details });

/** A time as milliseconds. Throws on text that is not a date, so an unreadable time stops the check. */
export function millis(text) {
  const ms = Date.parse(text);
  if (!Number.isFinite(ms)) throw new Error(`not a time: ${String(text)}`);
  return ms;
}

/** A GitHub run read: the run, or null when it is gone (404). Other errors are thrown. */
export async function readRun(client, run) {
  try {
    return await client.req('GET', `/repos/{repo}/actions/runs/${run}`);
  } catch (err) {
    if (err?.status === 404) return null;
    throw err;
  }
}

/** Whether a recorded run is still live. A run that cannot be read counts as live, so the lane stays closed. */
export async function runLive(raw, run) {
  try {
    const found = await readRun(raw, run);
    return found !== null && found.status !== 'completed';
  } catch {
    return true;
  }
}

/**
 * The approver comments on the issue and on its open pull request, oldest first, newest PRIOR_LIMIT, bodies cut.
 * Every build reads them, from the start of the issue, so a continuation sees the comments of the earlier builds too.
 * `comments` are the issue's comments; `pr` adds the pull request's own comments. The bot's comments are left out.
 */
export async function approverComments({ gh, raw, pr, policy, comments }) {
  const prComments = pr ? await raw.paged(`/repos/{repo}/issues/${pr}/comments`) : [];
  const seen = new Map();
  const isApprover = async (login) => {
    if (!seen.has(login)) seen.set(login, await approverOk(login, policy, gh));
    return seen.get(login);
  };
  const picked = [];
  const all = [...comments, ...prComments].sort((a, b) => millis(a.created_at) - millis(b.created_at));
  for (const c of all) {
    const login = c.user?.login;
    if (typeof login !== 'string' || login.toLowerCase() === policy.botLogin.trim().toLowerCase() || !(await isApprover(login))) continue;
    picked.push({ author: login, created_at: c.created_at, body: String(c.body ?? '').slice(0, TEXT_LIMIT) });
  }
  return picked.slice(-PRIOR_LIMIT);
}

/**
 * labelGate: the label checks for one event. `label` is the build label and `forms` the form ids the lane takes.
 * Returns `{ ok: true, issue, live, generation, work, events, labelMs }`, where `work` is the work gate's result,
 * or `{ ok: false, code, details }`.
 */
export async function labelGate({ gh, event, env, policy, label, forms }) {
  const issue = Number(event.issue?.number);
  const sender = event.sender?.login ?? '';

  // 2. The label itself: an approver's labeled event on a plain issue, from a person.
  const bot = event.sender?.type === 'Bot' || sender.toLowerCase().endsWith('[bot]');
  const isLabel = env.GITHUB_EVENT_NAME === 'issues' && event.action === 'labeled' && event.label?.name === label;
  if (!isLabel || bot || event.issue?.pull_request != null || !(await approverOk(sender, policy, gh))) {
    return refuse('NOT_APPROVED');
  }

  // 3. The issue as it is now, not as the event carried it.
  const live = await gh.req('GET', `/repos/{repo}/issues/${issue}`);
  if (live.state !== 'open') return refuse('ISSUE_CLOSED');

  // 4. The build label: present, and set by an approver.
  const build = await approvalState(gh, issue, { ...policy, optInLabel: label });
  if (!build.labelPresent || !build.generation || !(await approverOk(build.generation.actor, policy, gh))) {
    return refuse('NOT_APPROVED');
  }
  const generation = build.generation;

  // 5. The opt-in label: present, and set by an approver.
  const optIn = await approvalState(gh, issue, policy);
  if (!optIn.labelPresent || !optIn.generation || !(await approverOk(optIn.generation.actor, policy, gh))) {
    return refuse('NOT_OPTED_IN');
  }

  // 6. The work: the form, its kind, the thin check, the criteria and the dependencies.
  const work = await workGate({ gh, issue: live, forms });
  if (!work.ok) return work;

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
  if (late) return refuse('EDITED_AFTER_LABEL');

  return { ok: true, issue, live, generation, work, events, labelMs };
}
