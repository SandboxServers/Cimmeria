// The run gate (C24, FR-46, A1): the checks a `run` makes before it spawns the model. run.mjs calls runGate once and stops on
// a refusal. Fails closed: an unreadable claim or pre-model state stops the run, and an exhausted API budget defers it.
import { ownershipVerdict } from './ownership.mjs';
import { parseClaim, supersedeBody } from './claim.mjs';
import { preModelCheck } from './pipeline.mjs';
import { isRateLimit } from './pause.mjs';
import { grantModelRun, modelKey } from './executor.mjs';

/**
 * runGate: null when the run may spawn the model, else `{ reason, rejected? }`. `rejected` is the factory code to write as
 * the `rejected` output. Refusals before any write are `deferred:` reasons (R3-d).
 */
export async function runGate({ offline, gh, subject, agent, policy }) {
  // A1: an offline run skips every check below, so only mode off, which never reaches a model through the client, may run offline.
  if (offline && policy.mode !== 'off') return { reason: `deferred: offline run refused in ${policy.mode} mode` };
  if (policy.mode === 'triage' && subject?.type === 'issue') {
    // A claim-less wake is refused before the comments are read.
    if (!(subject.claim?.id > 0)) return { reason: 'deferred: no execution claim' };
    let comments;
    try {
      comments = await gh.paged(`/repos/{repo}/issues/${subject.number}/comments`);
    } catch (e) {
      if (isRateLimit(e)) return { reason: 'deferred: API budget exhausted' };
      return { reason: `deferred: claim unreadable: ${e.message}` };
    }
    const verdict = ownershipVerdict(comments, subject, policy, agent);
    if (verdict) {
      if (verdict.supersede) {
        const own = comments.find((c) => c.id === subject.claim.id);
        try { await gh.req('PATCH', `/repos/{repo}/issues/comments/${subject.claim.id}`, { body: supersedeBody(parseClaim(own?.body)) }); }
        catch (e) { console.error(`could not supersede claim ${subject.claim.id}: ${e.message}`); }
      }
      return { reason: verdict.reason };
    }
  }
  // FR-41.2: the last check before the model. A pause, an approval change or an unreadable state since route stops the run;
  // an exhausted API budget defers it. Shadow runs the model too, so it is rechecked as well.
  if (gh && subject?.type === 'issue' && ['shadow', 'triage', 'pilot'].includes(policy.mode)) {
    try {
      const r = await preModelCheck(gh, subject, policy);
      if (r) {
        console.error(`factory rejected ${r.code}: ${r.reason}`);
        return { reason: `deferred: ${r.code} ${r.reason}`, rejected: r.code };
      }
    } catch (e) {
      if (isRateLimit(e)) return { reason: 'deferred: API budget exhausted' };
      return { reason: `deferred: PAUSED pre-model check failed: ${e.message}`, rejected: 'PAUSED' };
    }
  }
  // FR-67 (C39): the checks passed, so the model may run once. Mode off gets no grant, and the executor refuses it.
  if (['shadow', 'triage', 'pilot'].includes(policy.mode)) grantModelRun(modelKey(agent, subject));
  return null;
}
