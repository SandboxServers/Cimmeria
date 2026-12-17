// Ownership verdict (C24, FR-46, D-FR31): whether a triage run's own execution claim still owns its generation. Pure: the
// caller reads the issue comments once (run-gate.mjs) and passes them in. The steps run in order; the first failure wins.
import { claimsIn, deriveState, now, parseClaim } from './claim.mjs';

/**
 * ownershipVerdict: null while the subject's own claim owns the generation, else a refusal `{ reason, ... }` that starts
 * `deferred:`. `completed` and `by` name a completed claim; `supersede` is true when the own claim is still `claimed` and
 * the caller may PATCH it superseded. Applies only to an issue in triage: shadow, off and pull requests get null.
 */
export function ownershipVerdict(comments, subject, policy, agent, at = now()) {
  if (policy.mode !== 'triage' || subject?.type !== 'issue') return null;
  const id = subject.claim?.id;
  if (!Number.isInteger(id) || id <= 0) return { reason: 'deferred: no execution claim' };
  const gen = subject.generation?.id;
  const claims = claimsIn(comments, policy.botLogin, gen, agent);
  const own = claims.find((c) => c.id === id);
  if (!own) return { reason: `deferred: claim ${id} not found` };
  // Any claim for the generation, whichever agent wrote it: a completed generation writes nothing more.
  const generation = comments
    .filter((c) => String(c.user?.login ?? '').toLowerCase() === policy.botLogin.toLowerCase())
    .map((c) => ({ id: c.id, ...parseClaim(c.body) }))
    .filter((c) => c.gen === String(gen));
  const done = generation.find((c) => c.state === 'completed');
  if (done) return { reason: `deferred: generation ${gen} already completed`, completed: true, by: done.id };
  if (own.state !== 'claimed' && own.state !== 'recovering') return { reason: `deferred: claim ${id} is ${own.state}` };
  if (own.input !== subject.approval?.inputHash || own.attempt !== (subject.claim.attempt ?? 1)) {
    return { reason: `deferred: claim ${id} does not match this run` };
  }
  if (Date.parse(own.exp) <= at) return { reason: `deferred: claim ${id} expired` };
  const { owner } = deriveState(claims, { at });
  if (owner !== id) return { reason: `deferred: claim ${id} lost to ${owner ?? 'none'}`, supersede: own.state === 'claimed' };
  return null;
}
