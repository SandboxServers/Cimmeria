// Admission for a planning run (R4-38): decides one factory:plan event. planAdmit checks the planning switch, the bot
// login, the label gate shared with the code lane, and that no planning run or build is live for the issue. Then it
// posts the planning status comment and returns the intake record the first stage reads. A refusal that is not silent
// posts one comment with a refusal marker and no status marker. It replaces the lane's last refusal. There is no
// limit on how many issues are planned at once.
//
// CLI: node factory/cimmeria/plan/plan-admit.mjs --base-sha <40 hex>
// --base-sha is required when planning is on. It is the head commit of the default branch, the same value
// factory-code.yml passes to admit.mjs. Reads GITHUB_EVENT_PATH, GITHUB_OUTPUT, RUNNER_TEMP and the factory
// variables. Writes $RUNNER_TEMP/intake.json. Outputs: admitted, issue, gen, status_id, base_sha.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setOutput } from '../../commands/shared.mjs';
import { loadPolicy } from '../policy.mjs';
import { inputHash } from '../approval.mjs';
import { LANE } from '../code/lane.mjs';
import { codeClient, rawClient } from '../code/client.mjs';
import { orStop } from '../code/live.mjs';
import { postRefusal } from '../code/refusal.mjs';
import { cleanText, latestStatus } from '../code/status.mjs';
import { approverComments, labelGate, readRun } from '../code/label-gate.mjs';
import { makeRecord } from './record.mjs';
import { latestPlanStatus, renderPlanStatus } from './status.mjs';
import { PLAN_STOPS, planRefusal, planStopText } from './stops.mjs';

const TEXT_LIMIT = 4000;
const TRIAGE_LIMIT = 8000;
const TRIAGE_MARKER = '<!-- cimmeria-factory:effect=';

/** The stop comment text: the stop sentence, then the details the caller gives. */
function refusalText(code, details) {
  return cleanText([planStopText(code), details].filter(Boolean).join(' '), TEXT_LIMIT);
}

/**
 * A stop: silent codes only return; any other code posts one comment on the issue, which replaces this lane's last
 * refusal. Returns { ok: false, code, silent }.
 */
async function refuse(gh, issue, code, details, botLogin) {
  const silent = PLAN_STOPS[code].silent;
  if (!silent) await postRefusal({ gh, issue, lane: 'plan', text: refusalText(code, details), botLogin });
  return { ok: false, code, silent };
}

/**
 * The triage text: the newest comment by the bot that holds the effect marker, with the marker line removed, at most
 * 8,000 characters. Comments by other logins that hold the marker are ignored. Returns "" when there is none.
 */
export function triageText(comments, botLogin) {
  const bot = String(botLogin ?? '').trim().toLowerCase();
  let best = null;
  for (const comment of Array.isArray(comments) ? comments : []) {
    const login = comment?.user?.login;
    if (typeof login !== 'string' || login.trim().toLowerCase() !== bot) continue;
    if (!Number.isSafeInteger(comment.id) || typeof comment.body !== 'string') continue;
    if (!comment.body.includes(TRIAGE_MARKER)) continue;
    if (!best || comment.id > best.id) best = comment;
  }
  if (!best) return '';
  const kept = best.body.split('\n').filter((line) => !line.includes(TRIAGE_MARKER));
  return kept.join('\n').trim().slice(0, TRIAGE_LIMIT);
}

/**
 * planAdmit: decide one factory:plan event. `event` is the issue webhook payload, `baseSha` the head of the default
 * branch (read by the caller, as admitCode reads it). Returns { ok: true, status_id, record } or { ok: false, code, silent }.
 */
async function planAdmitRun({ gh, raw, event, env, policy, lane = LANE, baseSha }) {
  const issue = Number(event.issue?.number);
  const no = (code, details = '') => refuse(gh, issue, code, details, policy.botLogin);
  const refusal = planRefusal(env, lane);
  if (refusal) return no(refusal.code);
  // Without the bot login no status comment is ever read as ours, so the run stops as a broken environment.
  if (!policy.botLogin) throw new Error('FACTORY_BOT_LOGIN is not set');

  // The label gate: a refusal posts its own comment, and the checks run in the same order as admission.
  const gate = await labelGate({ gh, event, env, policy, label: lane.plan.label, forms: lane.forms });
  if (!gate.ok) return no(gate.code, gate.details);
  const { live, generation, work } = gate;

  // A live planning run, or a build that is still running, blocks a new planning run for this issue. A run that
  // cannot be read stops the run. The bot's own run is never the blocker.
  const comments = await gh.paged(`/repos/{repo}/issues/${issue}/comments`);
  const plan = latestPlanStatus(comments, policy.botLogin);
  const build = latestStatus(comments, policy.botLogin);
  const runs = [plan, build].filter((s) => s?.state === 'running').map((s) => s.run);
  for (const run of runs) {
    if (String(run) === String(env.GITHUB_RUN_ID)) continue;
    let found;
    try {
      found = await readRun(gh, run);
    } catch {
      return no('RUN_UNREADABLE');
    }
    if (found && found.status !== 'completed') return no('ALREADY_RUNNING', found.html_url ?? '');
  }

  // The intake record: the live title and body (exact), the gate's criteria, systems and advisors, the approvers'
  // comments and the triage text. It is made before the status comment is posted, so a bad record posts nothing.
  const run = Number(env.GITHUB_RUN_ID);
  const approved = await approverComments({ gh, raw, pr: null, policy, comments });
  const record = makeRecord({
    stage: 'intake', issue, gen: generation.id, run, base_sha: baseSha,
    issue_hash: inputHash(live.body ?? '', live.title), from: [], verdict: 'go',
    data: {
      title: live.title, body: live.body ?? '', form: work.form, kind: work.kind, criteria: work.criteria,
      systems: work.systems, advisors: work.advisors, comments: approved, triage: triageText(comments, policy.botLogin),
    },
  });

  const posted = await gh.req('POST', `/repos/{repo}/issues/${issue}/comments`, {
    body: renderPlanStatus({ issue, gen: generation.id, run, state: 'running', stage: 'research' }),
  });
  if (!Number.isSafeInteger(posted?.id) || posted.id <= 0) throw new Error('status comment has no id');
  return { ok: true, status_id: posted.id, record };
}

/** planAdmitRun, where a pause or a lane switched off during admission ends it with no further write. */
export const planAdmit = (input) => orStop(() => planAdmitRun(input), (stop) => {
  console.error(`plan admit: ${stop.message}`);
  return { ok: false, code: stop.code, silent: true };
});

/** The value after a `--flag`, or undefined. */
function argValue(flag) {
  const at = process.argv.indexOf(flag);
  return at > 0 ? process.argv[at + 1] : undefined;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const early = planRefusal(process.env);
  if (early) {
    setOutput('admitted', 'false');
  } else {
    const temp = process.env.RUNNER_TEMP;
    if (!temp) throw new Error('RUNNER_TEMP is not set');
    const baseSha = argValue('--base-sha');
    if (!baseSha) throw new Error('--base-sha is required');
    const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
    const issue = Number(event.issue?.number);
    const raw = rawClient();
    const gh = codeClient(raw, 'plan', { issue });
    const result = await planAdmit({
      gh, raw, event, env: process.env, policy: loadPolicy(process.env), lane: LANE, baseSha,
    });
    setOutput('issue', issue);
    if (result.ok) {
      writeFileSync(join(temp, 'intake.json'), `${JSON.stringify(result.record, null, 2)}\n`);
      setOutput('admitted', 'true');
      setOutput('gen', result.record.gen);
      setOutput('status_id', result.status_id);
      setOutput('base_sha', result.record.base_sha);
    } else {
      setOutput('admitted', 'false');
    }
  }
}
