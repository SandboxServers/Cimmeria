// The stop note (D-FW68): when a publication fails, the run's own claim comment says so. Only the text changes: the
// marker keeps its state and its lease, so the claim still expires at its TTL (D1, FR-33.5). The body is fixed for
// one failure, so sending the PATCH twice gives the same comment.
import { claimsIn, formatClaim, ownClaimId } from './claim.mjs';
import { isOutage, waitSeconds } from './outage.mjs';

export const NOTE_WAITS = Object.freeze([0, 60, 120]);
const LIVE = ['claimed', 'recovering'];

function runLink() {
  const { GITHUB_SERVER_URL: server, GITHUB_REPOSITORY: repo, GITHUB_RUN_ID: id } = process.env;
  return server && repo && id ? `\n\n[Run log](${server}/${repo}/actions/runs/${id})` : '';
}

function noteBody(own, e, policy) {
  const because = isOutage(e) ? 'because GitHub was unavailable' : 'because of an unexpected error';
  return `**Factory run stopped** ${because}. The triage was not finished; some labels may already be set.\n\n`
    + `👤 **Needs you:** remove \`${policy.optInLabel}\` and add it again to retry.${runLink()}\n${formatClaim(own)}`;
}

/**
 * leaveStopNote: writes the note after failure `e`, or does nothing: for a policy refusal, outside triage, and when the
 * own claim is no longer live. Returns true when written. It never throws, so the caller's error stays the one reported.
 * `refresh` drops the live check's stored approval read, which may be the read that failed.
 */
export async function leaveStopNote(gh, e, { subject, policy, agent, refresh = () => {} }) {
  const id = ownClaimId(subject, policy);
  if (id === null || (e?.rejection && !isOutage(e))) return false;
  for (const wait of NOTE_WAITS) {
    try {
      await waitSeconds(wait);
      refresh();
      const comments = await gh.paged(`/repos/{repo}/issues/${subject.number}/comments`);
      const own = claimsIn(comments, policy.botLogin, subject.generation?.id, agent).find((c) => c.id === id);
      if (!own || !LIVE.includes(own.state)) return false;
      await gh.req('PATCH', `/repos/{repo}/issues/comments/${id}`, { body: noteBody(own, e, policy) });
      return true;
    } catch (err) {
      console.error(`factory: stop note not written: ${String(err?.message).split('\n')[0]}`);
      if (!isOutage(err)) return false;
    }
  }
  return false;
}
