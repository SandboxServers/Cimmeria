// The sweep: closes out a status comment whose build has ended without writing its stop.
// A build that dies (for example, a cancelled run) leaves its comment on `running`. The sweep
// finds open lane issues whose latest status is running and whose run is completed or gone,
// and marks that status stopped with RUN_DIED. It starts nothing and never removes a label.
import { pathToFileURL } from 'node:url';
import { LANE, laneRefusal, stopText } from './lane.mjs';
import { latestStatus, parseStatus, renderStatus } from './status.mjs';
import { codeClient, rawClient } from './client.mjs';
import { orStop } from './live.mjs';
import { loadPolicy } from '../policy.mjs';
import { setOutput } from '../../commands/shared.mjs';

/**
 * True when the run has ended (completed, or gone with a 404). A run that cannot be read is not ended.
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
    console.error(`sweep: run ${run} could not be read: ${err?.message ?? err}`);
    return false;
  }
}

/**
 * Marks each dead build's status comment stopped with RUN_DIED.
 * @param {{ gh: object, raw: object, policy: { botLogin: string }, lane?: { label: string, enabled: boolean } }} input
 * @returns {Promise<Array<{ issue: number, code: string }>>} the statuses that were changed
 */
export async function sweep({ gh, raw, policy, lane = LANE }) {
  // The switch alone ends the sweep. The other refusals are about a build's own run, not the sweep.
  if (laneRefusal({}, lane)?.code === 'LANE_DISABLED') return [];
  const issues = await gh.paged(`/repos/{repo}/issues?state=open&labels=${encodeURIComponent(lane.label)}`);
  const changed = [];
  for (const issue of issues) {
    if (issue?.pull_request || !Number.isSafeInteger(issue?.number)) continue;
    const number = issue.number;
    const comments = await gh.paged(`/repos/{repo}/issues/${number}/comments`);
    const status = latestStatus(comments, policy.botLogin);
    if (!status || status.issue !== number || status.state !== 'running') continue;
    if (!(await runEnded(gh, status.run))) continue;
    // Read the comment again: a run that wrote its own stop between the two reads must not be overwritten.
    const now = parseStatus((await gh.req('GET', `/repos/{repo}/issues/comments/${status.id}`))?.body);
    if (now?.state !== 'running' || now.run !== status.run) continue;
    const bound = codeClient(raw, 'sweep', { issue: number, statusId: status.id });
    const stop = await orStop(async () => {
      await bound.req('PATCH', `/repos/{repo}/issues/comments/${status.id}`, {
        body: renderStatus(
          { issue: number, gen: now.gen, run: now.run, state: 'stopped', round: now.round, pr: now.pr },
          { text: stopText('RUN_DIED') },
        ),
      });
      return null;
    }, (err) => err);
    if (stop) {
      console.error(`sweep: ${stop.message}`);
      return changed;
    }
    changed.push({ issue: number, code: 'RUN_DIED' });
  }
  return changed;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  (async () => {
    const raw = rawClient();
    const gh = codeClient(raw, 'sweep');
    const changed = await sweep({ gh, raw, policy: loadPolicy(process.env), lane: LANE });
    setOutput('changed', changed);
  })().catch((err) => {
    console.error(err?.message ?? err);
    process.exitCode = 1;
  });
}
