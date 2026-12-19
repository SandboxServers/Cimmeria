// Approval lifecycle (C9, FR-29): the opt-in label's generation, read from live GitHub state on every
// check, and the normalised input the donor router sees. Semantics are the D-FR25 defaults: a generation
// is the latest opt-in `labeled` with no later `unlabeled`; a delayed delivery never revives a revoked
// approval because nothing here trusts the event payload for labels, body or title.

import { parseClaim } from './claim.mjs';

const labelNames = (issue) => (issue?.labels ?? []).map((l) => (typeof l === 'string' ? l : l?.name)).filter(Boolean);

/**
 * approvalState: the live issue, whether it carries the opt-in label, and the current approval generation
 * ({ id, createdAt, actor } from the latest opt-in `labeled` event with no later `unlabeled`, or null).
 * It reads two GETs and throws when either fails; callers decide what a failed read means.
 */
export async function approvalState(gh, number, policy) {
  const issue = await gh.req('GET', `/repos/{repo}/issues/${number}`);
  const events = await gh.paged(`/repos/{repo}/issues/${number}/events`);
  let generation = null;
  for (const e of events) {
    if (e.label?.name !== policy.optInLabel) continue;
    if (e.event === 'labeled') generation = { id: e.id, createdAt: e.created_at, actor: e.actor?.login ?? null };
    else if (e.event === 'unlabeled') generation = null;
  }
  return { issue, labelPresent: labelNames(issue).includes(policy.optInLabel), generation };
}

/**
 * triagedSince: true when a comment by the factory bot carries a completed triage claim created at or after
 * `since` (an approval generation that is already triaged). A hop-marker comment alone no longer counts
 * (FR-33.4): completion evidence is the claim's `state=completed`. With no botLogin configured nothing matches.
 * `known` is the issue's comments when the caller already read them (one GET per operation, C18).
 */
export async function triagedSince(gh, number, policy, since, known = null) {
  if (!policy.botLogin) return false;
  const comments = known ?? await gh.paged(`/repos/{repo}/issues/${number}/comments`);
  const from = Date.parse(since);
  return comments.some((c) => {
    const claim = parseClaim(c.body);
    return String(c.user?.login ?? '').toLowerCase() === policy.botLogin.toLowerCase()
      && claim?.state === 'completed' && claim.agent === 'triage' && Date.parse(c.created_at) >= from;
  });
}

/**
 * routeInput: the { event, payload } the donor route() sees. An admitted `issues.labeled` for the opt-in
 * label becomes `issues.opened` carrying the live issue, so exactly one triage wake follows. Any other
 * event passes through unchanged and the route gate decides.
 */
export function routeInput({ event, payload }, state, policy) {
  if (event === 'issues' && payload.action === 'labeled' && payload.label?.name === policy.optInLabel && state?.issue) {
    return { event, payload: { ...payload, action: 'opened', issue: state.issue } };
  }
  return { event, payload };
}
