// The plan sweep: closes out a planning status comment whose planning run has ended without writing its stop.
// A planning run that dies (for example, a cancelled run) leaves its comment on `running`. The sweep finds open
// issues with the planning label whose newest planning status is running and whose run is completed or gone,
// and marks that status stopped with RUN_DIED. It is the twin of sweep.mjs for planning: it posts no comment,
// starts nothing, changes no label and never touches a build status comment.
// CLI: node factory/cimmeria/plan/plan-sweep.mjs, with the same environment as sweep.mjs.
import { pathToFileURL } from 'node:url';
import { LANE } from '../code/lane.mjs';
import { codeClient, rawClient } from '../code/client.mjs';
import { LiveStop } from '../code/live.mjs';
import { loadPolicy } from '../policy.mjs';
import { setOutput } from '../../commands/shared.mjs';
import { planRefusal, planStopText } from './stops.mjs';
import { latestPlanStatus, parsePlanStatus, renderPlanStatus } from './status.mjs';

/**
 * True when the planning run has ended (completed, or gone with a 404). A run that cannot be read is not ended.
 * @param {object} gh
 * @param {number} run
 * @returns {Promise<boolean>}
 */
async function runEnded(gh, run) {
  try {
    const body = await gh.req('GET', `/repos/{repo}/actions/runs/${run}`);
    return body?.status === 'completed';
  } catch (err) {
    if (err?.status === 404) return true;
    console.error(`plan sweep: run ${run} could not be read: ${err?.message ?? err}`);
    return false;
  }
}

/**
 * Corrects one issue's planning status when its run is dead. Returns the change, or null when nothing is changed.
 * @param {{ gh: object, raw: object, botLogin: string, number: number }} input
 * @returns {Promise<{ issue: number, code: string } | null>}
 */
async function sweepIssue({ gh, raw, botLogin, number }) {
  const comments = await gh.paged(`/repos/{repo}/issues/${number}/comments`);
  const status = latestPlanStatus(comments, botLogin);
  if (!status || status.issue !== number || status.state !== 'running') return null;
  if (!(await runEnded(gh, status.run))) return null;
  // Read the comment again: a run that wrote its own stop between the two reads must not be overwritten.
  const now = parsePlanStatus((await gh.req('GET', `/repos/{repo}/issues/comments/${status.id}`))?.body);
  if (now?.state !== 'running' || now.run !== status.run) return null;
  const bound = codeClient(raw, 'sweep', { issue: number, statusId: status.id });
  await bound.req('PATCH', `/repos/{repo}/issues/comments/${status.id}`, {
    body: renderPlanStatus(
      { issue: number, gen: now.gen, run: now.run, state: 'stopped', stage: now.stage },
      { text: planStopText('RUN_DIED') },
    ),
  });
  return { issue: number, code: 'RUN_DIED' };
}

/**
 * Marks each dead planning run's status comment stopped with RUN_DIED. One failing issue does not stop the others.
 * @param {{ gh: object, raw: object, policy: { botLogin: string }, lane?: { plan: { label: string, enabled: boolean } }, botLogin?: string }} input
 * @returns {Promise<Array<{ issue: number, code: string }>>} the statuses that were changed
 */
export async function planSweep({ gh, raw, policy, lane = LANE, botLogin = policy?.botLogin }) {
  // The planning switch alone ends the sweep. The other refusals are about a planning run's own run, not the sweep.
  if (planRefusal({}, lane)?.code === 'LANE_DISABLED') return [];
  const issues = await gh.paged(`/repos/{repo}/issues?state=open&labels=${encodeURIComponent(lane.plan.label)}`);
  const changed = [];
  for (const issue of issues) {
    if (issue?.pull_request || !Number.isSafeInteger(issue?.number)) continue;
    try {
      const change = await sweepIssue({ gh, raw, botLogin, number: issue.number });
      if (change) changed.push(change);
    } catch (err) {
      if (err instanceof LiveStop) {
        console.error(`plan sweep: ${err.message}`);
        return changed;
      }
      console.error(`plan sweep: issue ${issue.number} could not be swept: ${err?.message ?? err}`);
    }
  }
  return changed;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  (async () => {
    const raw = rawClient();
    const gh = codeClient(raw, 'sweep');
    const changed = await planSweep({ gh, raw, policy: loadPolicy(process.env), lane: LANE });
    setOutput('changed', changed);
  })().catch((err) => {
    console.error(err?.message ?? err);
    process.exitCode = 1;
  });
}
