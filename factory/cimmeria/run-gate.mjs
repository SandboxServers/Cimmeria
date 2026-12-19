// The run gate (C24, FR-46, A1; C41, FR-69): the checks a `run` makes before it spawns the model. run.mjs calls runGate once and
// stops on a refusal. Fails closed: an unknown mode, role or subject, an unreadable claim or pre-model state, a missing GitHub
// client or a missing approval stop the run, and an exhausted API budget defers it.
import { ownershipVerdict } from './ownership.mjs';
import { parseClaim, supersedeBody } from './claim.mjs';
import { preModelCheck } from './pipeline.mjs';
import { isRateLimit } from './pause.mjs';
import { grantModelRun, modelKey } from './executor.mjs';

const LIVE_MODES = ['shadow', 'triage', 'pilot'];
const absent = (v) => v === undefined || v === null;

/**
 * runGate: null when the run may spawn the model, else `{ reason, rejected? }`. `rejected` is the factory code to write as
 * the `rejected` output. Refusals before any write are `deferred:` reasons (R3-d). The checks run in the order of C41.
 */
export async function runGate({ offline, gh, subject, agent, policy }) {
  const mode = policy.mode;
  // C41 1: mode off gets no grant, and the executor refuses the spawn (C39).
  if (mode === 'off') return null;
  // C41 2: a mode outside the live set is refused before any other check reads it.
  if (!LIVE_MODES.includes(mode)) return { reason: `deferred: MODE_OFF unknown mode ${mode}`, rejected: 'MODE_OFF' };
  // C41 3 (A1): an offline run skips every check below, so no live mode runs offline.
  if (offline) return { reason: `deferred: offline run refused in ${mode} mode` };
  // C41 4: shadow and triage run only the triage role; pilot runs a role its capabilities name and policy does not deny.
  const roleAllowed = mode === 'pilot'
    ? Object.hasOwn(policy.capabilities?.needs ?? {}, agent) && !(policy.unsupportedAgents ?? []).includes(agent)
    : agent === 'triage';
  if (!roleAllowed) return { reason: `deferred: UNSUPPORTED_ROUTE agent ${agent} may not run in ${mode} mode`, rejected: 'UNSUPPORTED_ROUTE' };
  // C41 5: only an issue with a valid number reaches the model; a commit, a pull request or a bad number does not.
  if (!(subject?.type === 'issue' && Number.isInteger(subject.number) && subject.number > 0)) {
    return { reason: 'deferred: UNSUPPORTED_ROUTE subject is not an issue with a valid number', rejected: 'UNSUPPORTED_ROUTE' };
  }
  // C41 6: a claim-less triage wake is refused before the comments are read.
  if (mode === 'triage' && !(subject.claim?.id > 0)) return { reason: 'deferred: no execution claim' };
  // C41 7 and 8: the wake carries the approval generation and the approval receipt it was routed on.
  if (absent(subject.generation?.id)) return { reason: 'deferred: UNAUTHORIZED_APPROVAL no approval generation in the wake', rejected: 'UNAUTHORIZED_APPROVAL' };
  if (typeof subject.approval?.inputHash !== 'string' || subject.approval.inputHash === '') {
    return { reason: 'deferred: UNAUTHORIZED_APPROVAL no approval receipt in the wake', rejected: 'UNAUTHORIZED_APPROVAL' };
  }
  // C41 9: the pre-model check needs a GitHub client; without one the run cannot prove it is unpaused and unchanged.
  if (!gh) return { reason: 'deferred: PAUSED no GitHub client for the pre-model check', rejected: 'PAUSED' };
  // C41 10: triage reads the claim and its ownership verdict before the model.
  if (mode === 'triage') {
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
  // C41 11 (FR-41.2): the last check before the model. A pause, an approval change or an unreadable state since route stops the
  // run; an exhausted API budget defers it. Every live mode runs the model, so every live mode is rechecked.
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
  // C41 12 (FR-67, C39): the checks passed, so the model may run once. The mode is live here, so the grant is always made.
  grantModelRun(modelKey(agent, subject));
  return null;
}
