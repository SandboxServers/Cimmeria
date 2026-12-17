// Convergence (C13, FR-33): the effect key, and converge, which reads the live issue once before a publication
// and drops every kept effect the issue already reflects. A replay or a run after a partial failure therefore
// sends only what is still missing.

import { createHash } from 'node:crypto';
import { completedBody, ownClaimId, parseClaim } from './claim.mjs';

/**
 * effectKey: a stable 16-hex key for one effect of one approval generation (C13). The result hash is left out
 * on purpose: two model runs for one generation publish once.
 */
export function effectKey({ repo, subject, agent, op, ordinal }) {
  const parts = [repo, subject.type, subject.number, subject.generation?.id ?? 0, agent, op, ordinal];
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 16);
}

/** effectMarker: the hidden marker a published comment carries, so a later run can find it. */
export const effectMarker = (key) => `<!-- cimmeria-factory:effect=${key} -->`;

const labelName = (l) => (typeof l === 'string' ? l : l?.name);

/**
 * converge: reads the issue and its comments (2 GETs), or only the comments when the caller passes the issue it
 * already read for the approval (C18), then keeps only the effects the live state still
 * needs. Dropped effects carry a reason: "converged", "not factory-owned" or "already published". Markers in
 * comments by anyone but `policy.botLogin` are ignored, so a human comment cannot suppress a comment.
 * Sends run labels and other effects first and comments last (C20). In triage with an own claim that is not yet
 * completed, the last comment becomes the claim's completing PATCH, and the claim is PATCHed even when its comment
 * was a duplicate. A completed claim (a replay) sends nothing for the claim.
 * `comments` (C25, FR-47) is the list the caller already read: converge then skips its own comments GET.
 * Returns { send, terminal, dropped }: `terminal` is the completing claim PATCH, or null; each dropped entry is { effect, reason }.
 */
export async function converge(gh, kept, { subject, policy, agent, issue: known = null, claim = true, comments: given = null }) {
  const issue = known ?? (await gh.req('GET', `/repos/{repo}/issues/${subject.number}`));
  const comments = given ?? (await gh.paged(`/repos/{repo}/issues/${subject.number}/comments`));
  const have = new Set((issue?.labels ?? []).map(labelName));
  const owned = new Set(policy.vocabulary?.owned ?? []);
  const bot = policy.botLogin?.toLowerCase() ?? null;
  const send = [];
  const dropped = [];
  // The own claim (C20, FR-33.4): in triage the last comment is the claim's PATCH, sent after every other effect.
  // A stop (claim: false) has no claim to complete: its comments are plain comments (FR-33.4 N1).
  const claimId = claim ? ownClaimId(subject, policy) : null;
  const claimDone = claimId !== null && parseClaim(comments.find((c) => c.id === claimId)?.body)?.state === 'completed';
  const ordinals = {};
  const indexed = kept.map((effect) => {
    const ordinal = ordinals[effect.op] ?? 0;
    ordinals[effect.op] = ordinal + 1;
    return { effect, ordinal };
  });
  // Publication order (C20): labels and the other effects first, comments last, so a completed claim proves its labels landed.
  const ordered = [...indexed.filter((x) => x.effect.op !== 'comment'), ...indexed.filter((x) => x.effect.op === 'comment')];
  const deferred = claimId !== null && !claimDone ? ordered.findLastIndex((x) => x.effect.op === 'comment') : -1;
  let claimText = null;
  for (const [i, { effect, ordinal }] of ordered.entries()) {
    const drop = (reason) => dropped.push({ effect, reason });
    switch (effect.op) {
      case 'addLabels': {
        const labels = effect.labels.filter((l) => !have.has(l));
        if (labels.length) send.push({ ...effect, labels });
        else drop('converged');
        break;
      }
      case 'removeLabel':
        if (!have.has(effect.label)) drop('converged');
        else if (!owned.has(effect.label)) drop('not factory-owned');
        else send.push(effect);
        break;
      case 'comment': {
        // A stop's notice (C27, D-FR33) has its own key, so its marker never equals a result comment's marker.
        const marker = effectMarker(effectKey({ repo: gh.repo, subject, agent, op: effect.notice ? 'notice' : 'comment', ordinal }));
        const published = bot !== null && comments.some((c) => String(c.user?.login ?? '').toLowerCase() === bot && String(c.body).includes(marker));
        if (published) drop('already published');
        else if (i === deferred) claimText = `${effect.body}\n${marker}`;
        else send.push({ ...effect, body: `${effect.body}\n${marker}` });
        break;
      }
      case 'close':
        if (issue?.state === 'closed') drop('converged');
        else send.push(effect);
        break;
      default:
        send.push(effect);
    }
  }
  // The claim is completed last, even when its comment was a duplicate: a claim never stays open (FR-33.4). It is returned
  // apart from `send` (C28, FR-50): publishEffects sends it only after the completion check.
  const terminal = claimId !== null && !claimDone
    ? { op: 'updateComment', id: claimId, body: completedBody(subject, agent, policy, claimText ?? 'Factory execution already published.') }
    : null;
  return { send, terminal, dropped };
}
