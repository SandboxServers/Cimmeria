// Triage context (D-FW52, E-R2-5): the triage prompt keeps the issue body and only the comments the factory and
// approvers wrote. A permission read that fails drops that comment (approverOk fails closed).
import { projectOnlyFor } from '../lib/routes.mjs';
import { approverOk } from './policy.mjs';
import { checkDecision, decisionRef, formFacts, identifyForm, loadMap } from './form-check.mjs';
import { parseSections } from './sections.mjs';

/** promptProjectOnly: projectOnlyFor, and always true for triage. */
export function promptProjectOnly(agent, w, contextRole) {
  return projectOnlyFor(agent, w, contextRole) || agent === 'triage';
}

/**
 * approvedComments: the context with its comments cut to the factory's and approvers'. One permission read per author, and one issue read when the body's form needs a linked decision.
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
  const map = loadMap();
  const parsed = parseSections(context?.body);
  const ref = decisionRef(identifyForm(parsed, {}, map).form, parsed, map, gh?.repo);
  const decision = ref === null ? undefined : await checkDecision({ gh, ref, map });
  const facts = formFacts(context, map, { repo: gh?.repo, decision });
  const comments = facts !== null && policy.botLogin ? [...kept, { id: null, author: policy.botLogin, body: facts }] : kept;
  return { context: { ...context, comments }, kept: kept.length, total: all.length };
}

export function contextKeptLine({ kept, total }) {
  return `factory context: kept ${kept} of ${total} comments (approvers and the factory)`;
}
