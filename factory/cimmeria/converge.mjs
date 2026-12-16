// Convergence (C13, FR-33): the effect key, and converge, which reads the live issue once before a publication
// and drops every kept effect the issue already reflects. A replay or a run after a partial failure therefore
// sends only what is still missing.

import { createHash } from 'node:crypto';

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
 * Returns { send, dropped }, where each dropped entry is { effect, reason }.
 */
export async function converge(gh, kept, { subject, policy, agent, issue: known = null }) {
  const issue = known ?? (await gh.req('GET', `/repos/{repo}/issues/${subject.number}`));
  const comments = await gh.paged(`/repos/{repo}/issues/${subject.number}/comments`);
  const have = new Set((issue?.labels ?? []).map(labelName));
  const owned = new Set(policy.vocabulary?.owned ?? []);
  const bot = policy.botLogin?.toLowerCase() ?? null;
  const send = [];
  const dropped = [];
  const ordinals = {};
  for (const effect of kept) {
    const ordinal = ordinals[effect.op] ?? 0;
    ordinals[effect.op] = ordinal + 1;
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
        const marker = effectMarker(effectKey({ repo: gh.repo, subject, agent, op: 'comment', ordinal }));
        const published = bot !== null && comments.some((c) => String(c.user?.login ?? '').toLowerCase() === bot && String(c.body).includes(marker));
        if (published) drop('already published');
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
  return { send, dropped };
}
