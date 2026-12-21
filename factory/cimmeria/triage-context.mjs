// Triage context (D-FW52, E-R2-5): the triage prompt keeps the issue body and only the comments the factory and
// approvers wrote. A permission read that fails drops that comment (approverOk fails closed).
import { projectOnlyFor } from '../lib/routes.mjs';
import { approverOk } from './policy.mjs';
import { formFacts } from './form-check.mjs';

/** promptProjectOnly: projectOnlyFor, and always true for triage. */
export function promptProjectOnly(agent, w, contextRole) {
  return projectOnlyFor(agent, w, contextRole) || agent === 'triage';
}

/**
 * approvedComments: the context with its comments cut to the factory's and approvers'. One permission read per author.
 * A form facts comment (formFacts, by the bot login) is appended to the returned context only; the counts stay real.
 */
export async function approvedComments(context, gh, policy) {
  const all = context?.comments ?? [];
  const cache = new Map();
  const kept = [];
  for (const c of all) {
    if (c?.author && c.author === policy.botLogin) { kept.push(c); continue; }
    if (!cache.has(c?.author)) cache.set(c?.author, await approverOk(c?.author, policy, gh));
    if (cache.get(c?.author)) kept.push(c);
  }
  const facts = formFacts(context);
  const comments = facts !== null && policy.botLogin ? [...kept, { id: null, author: policy.botLogin, body: facts }] : kept;
  return { context: { ...context, comments }, kept: kept.length, total: all.length };
}

export function contextKeptLine({ kept, total }) {
  return `factory context: kept ${kept} of ${total} comments (approvers and the factory)`;
}
