// Reassessment (C32, FR-56, D-FR43): what to do with stopped triage work. `reassess` is the pure decision: the first
// matching row of the table wins. `reassessFacts` reads the facts a decision needs through the client it is given and
// writes nothing. No command runs an action here; `republish` and `rerun` only name one (R4 and E-R3-9 run them).

import { preModelCheck } from './pipeline.mjs';
import { claimsIn, deriveState, now } from './claim.mjs';

export const REASSESS_REQUESTS = Object.freeze(['continue', 'reapprove', 'rebase', 'verify', 'regenerate']);
export const REASSESS_ACTIONS = Object.freeze(['nothing', 'wait', 'unpause', 'reapprove', 'republish', 'rerun', 'unsupported']);

const PILOT_REQUESTS = new Set(['rebase', 'verify', 'regenerate']);
const decide = (action, why, modelCall = false, until = null) => ({ action, why, modelCall, until });

/**
 * reassess(facts, request): the action for stopped work (C32). `facts` is { paused, approval, state, ownerExp, hasResult }
 * from reassessFacts. `automatic` (Borrow) is true only for `nothing` and `wait`: every other action needs a person,
 * including `rerun`, because an interrupted run with no result may still have dispatched work.
 * `modelCall`: this action itself spends a model call (`wait` and `unpause` do not; the run that follows is
 * reassessed). This differs from the stop report's `modelCall` and `automatic.recovery` (wave 7b ruling).
 */
export function reassess(facts, request = null) {
  const d = decideRow(facts, request);
  return { ...d, automatic: d.action === 'nothing' || d.action === 'wait' };
}

function decideRow({ paused = false, approval = null, state = null, ownerExp = null, hasResult = false }, request) {
  if (PILOT_REQUESTS.has(request)) return decide('unsupported', 'pilot action (R4)');
  if (request && !REASSESS_REQUESTS.includes(request)) return decide('unsupported', 'unknown request');
  if (request === 'reapprove') return decide('reapprove', 'requested', true);
  if (state === 'Completed') return decide('nothing', 'generation completed');
  if (paused) return decide('unpause', 'factory is paused');
  if (approval || state === 'Revoked') return decide('reapprove', 'approval is stale or the generation was revoked', true);
  if (state === 'Running' || state === 'Publishing') return decide('wait', 'an owner holds the lease', false, ownerExp);
  if (state === 'Interrupted' && hasResult) return decide('republish', 'accepted result exists, no model call');
  if (state === 'Interrupted' || state === 'Approved') return decide('rerun', 'no accepted result, model call needed', true);
  return decide('unsupported', 'unknown state');
}

/**
 * reassessFacts(gh, { subject, policy, agent, hasResult, at }): the facts reassess needs, read-only (C32): the pause and
 * approval through preModelCheck (at most 4 reads; a rate limit throws), then the comments (1 read). A PAUSED code sets
 * `paused`; any other rejection is kept as `approval`.
 */
export async function reassessFacts(gh, { subject, policy, agent, hasResult = false, at = now() }) {
  const pre = await preModelCheck(gh, subject, policy);
  const paused = pre?.code === 'PAUSED';
  const approval = paused ? null : pre;
  const comments = await gh.paged(`/repos/{repo}/issues/${subject.number}/comments`);
  const claims = claimsIn(comments, policy.botLogin, subject.generation?.id, agent);
  const { state, owner } = deriveState(claims, { current: approval?.code !== 'STALE_APPROVAL', at });
  const ownerExp = claims.find((c) => c.id === owner)?.exp ?? null;
  return { paused, approval, state, owner, ownerExp, hasResult };
}
