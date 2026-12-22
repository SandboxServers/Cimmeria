// Publication pipeline (C10, FR-31): the one path from a plan to GitHub. `apply` and `trace` both publish
// through publishEffects, so a paused factory, a removed opt-in or a new generation stops every write the
// same way. The live check runs before each forwarded write, reading current state, and fails closed.

import { execute } from '../lib/github.mjs';
import { gateEffects, approverOk, PolicyRejection } from './policy.mjs';
import { approvalState } from './lifecycle.mjs';
import { checkApproval } from './approval.mjs';
import { converge } from './converge.mjs';
import { ownershipVerdict } from './ownership.mjs';
import { claimsIn, now, ownClaimId, ownClaimWrite, withheldBody } from './claim.mjs';
import { pauseVerdict, isRateLimit } from './pause.mjs';
import { holdLabels } from './label-hold.mjs';
import { leaveStopNote } from './stop-note.mjs';

export { pauseVerdict };
const HALTED_LABEL = 'factory:halted';
const reject = (code, reason) => ({ code, reason });

/**
 * approvalRead: the approval state and whether its generation's actor still holds an approver role (C19), read
 * once per operation. A read error is kept, not thrown, so the verdict can refuse (C10 step 3) and snapshot() can
 * leave converge to its own read.
 */
async function approvalRead(gh, subject, policy) {
  try {
    const state = await approvalState(gh, subject.number, policy);
    return { state, approverHolds: await approverOk(state.generation?.actor, policy, gh) };
  } catch (e) {
    return { error: e };
  }
}

/**
 * approvalVerdict: the opt-in label, then checkApproval (C19: closed, generation, input, policy, approver and,
 * for a write, its op and labels), then the halt label (C10 step 3), from one approvalRead. Only issue subjects
 * carry an approval; others skip this step.
 */
function approvalVerdict(subject, policy, { state, error, approverHolds }, write) {
  if (error) return reject('STALE_APPROVAL', `approval unreadable: ${String(error?.message).split('\n')[0]}`);
  if (!state.labelPresent) return reject('NOT_OPTED_IN', `issue lacks ${policy.optInLabel}`);
  // The subject's own claim PATCH (FR-33.3, C20) is outside the approved plan scope: the guard checked its comment id.
  const ownClaim = ownClaimWrite(subject, write?.op, write?.path);
  const refused = checkApproval(subject.approval, {
    issue: state.issue, generation: subject.generation?.id, current: state.generation?.id, policy, approverHolds,
  }, ownClaim ? null : write);
  if (refused) return refused;
  const labels = (state.issue?.labels ?? []).map((l) => (typeof l === 'string' ? l : l?.name));
  if (labels.includes(HALTED_LABEL)) return reject('PAUSED', `issue carries ${HALTED_LABEL}`);
  return null;
}

// Approval reads admission already made, by the subject object they were made for (FR-33.3, C18).
const seeded = new WeakMap();

/**
 * seedApproval(subject, read): hand admission's approval read ({ state, approverHolds }) to the live check of the same
 * subject object, so the route's claim write costs no approval re-read. A different subject object (a copy with a claim
 * stamped, a later operation) is not seeded and reads fresh.
 */
export function seedApproval(subject, read) {
  seeded.set(subject, read);
}

// The completing claim PATCHes in flight (C29, D-FR42): claim comment id (a string) to the lease's expiry (ms), set by sendCompleting.
const completing = new Map();

/**
 * liveCheck: the guard's `live` hook (C5a, C10) for one subject. The pause variable is read before every call, so a
 * pause stops the very next write; the approval is read once, on the first call or snapshot(), and reused (C18).
 * snapshot() returns the issue that read found, or null for a non-issue subject or an unreadable one.
 * The completing claim PATCH is refused when its lease has run out (C29): a local clock check, no extra read.
 */
export function liveCheck(gh, subject, policy) {
  let pending = seeded.has(subject) ? Promise.resolve(seeded.get(subject)) : null;
  const approval = () => {
    if (subject?.type !== 'issue') return null;
    pending ??= approvalRead(gh, subject, policy);
    return pending;
  };
  const check = async (write = null) => {
    const paused = await pauseVerdict(gh);
    if (paused) return paused;
    // C29 (D-FR42): the armed completing PATCH is refused once its claim's lease has run out, after the last read.
    if (ownClaimWrite(subject, write?.op, write?.path) && completing.has(String(subject.claim.id))
      && !(completing.get(String(subject.claim.id)) > now())) {
      return reject('DUPLICATE_EVENT', 'execution claim expired before completion');
    }
    const read = approval();
    return read ? approvalVerdict(subject, policy, await read, write) : null;
  };
  check.snapshot = async () => {
    const read = approval();
    return read ? ((await read).state?.issue ?? null) : null;
  };
  // The next check reads the approval again (D-FW68).
  check.refresh = () => { pending = null; };
  return check;
}

/**
 * preModelCheck: the recheck immediately before a model call (FR-41.2): the pause, then, for an issue, the approval
 * (C19). At most 4 reads, no write. A rate-limit refusal is thrown so the caller can defer the run; any other
 * unreadable state is a rejection (fail closed).
 */
export async function preModelCheck(gh, subject, policy) {
  const paused = await pauseVerdict(gh, { rethrow: true });
  if (paused) return paused;
  if (subject?.type !== 'issue') return null;
  const read = await approvalRead(gh, subject, policy);
  if (read.error && isRateLimit(read.error)) throw read.error;
  return approvalVerdict(subject, policy, read, null);
}

// The memoised live checks, by the client a publication sends through and by subject (C18): one per ghClient() instance.
const operations = new WeakMap();

/**
 * operationCheck(key, gh, subject, policy): the liveCheck for `key` (the client the writes are sent through) and
 * `subject`, created once; `gh` carries its reads. The memoised live check reads the approval once;
 * terminalCheck (C28) reads it again, fresh, before the completing PATCH.
 */
export function operationCheck(key, gh, subject, policy) {
  if (!operations.has(key)) operations.set(key, new Map());
  const byKey = operations.get(key);
  const id = `${subject?.type}#${subject?.number}`;
  if (!byKey.has(id)) byKey.set(id, liveCheck(gh, subject, policy));
  return byKey.get(id);
}

/** The § C14 result kind: only a triage result has one; a triage result without `kind` gets '' (refused). */
export const triageKind = (agent, result) => (agent === 'triage' ? (result?.kind ?? '') : null);

/**
 * ownershipRead: in triage, an issue publication reads the comments once and runs the ownership verdict (C25, FR-47).
 * Returns { comments, refusal }, where refusal is the verdict (a `deferred:` reason) or null. Other modes and subjects
 * read nothing and get { comments: null, refusal: null }.
 */
async function ownershipRead(gh, subject, policy, agent) {
  if (policy.mode !== 'triage' || subject?.type !== 'issue') return { comments: null, refusal: null };
  const comments = await gh.paged(`/repos/{repo}/issues/${subject.number}/comments`);
  return { comments, refusal: ownershipVerdict(comments, subject, policy, agent) };
}

/** ownOf: the subject's own execution claim among `comments` (C28): the claim whose expiry terminalCheck reads. */
const ownOf = (comments, subject, policy, agent) => (comments
  ? claimsIn(comments, policy.botLogin, subject.generation?.id, agent).find((c) => c.id === ownClaimId(subject, policy))
  : undefined);

/**
 * terminalCheck (C28, FR-50, D-FR32): the check before the completing claim PATCH. An own claim at or past its expiry
 * is refused with no read; otherwise the approval is read fresh (not memoised) and checked with no write. Returns the
 * rejection, or null. The pause is not read here: the guard reads it before the PATCH, as for every write. Fails closed
 * when the claim has no readable expiry. The lease is checked again after the approval read, on the clock now (C29).
 */
export async function terminalCheck(gh, subject, policy, own, at = now()) {
  if (!(Date.parse(own?.exp) > at)) return reject('DUPLICATE_EVENT', 'execution claim expired before completion');
  if (subject?.type !== 'issue') return null;
  const read = await approvalRead(gh, subject, policy);
  if (!(Date.parse(own?.exp) > now())) return reject('DUPLICATE_EVENT', 'execution claim expired before completion');
  return approvalVerdict(subject, policy, read, null);
}

/** completionGate: terminalCheck for publishEffects. A refusal throws a PolicyRejection that stops at completion (C28). */
async function completionGate(gh, subject, policy, own) {
  const rejection = await terminalCheck(gh, subject, policy, own);
  if (rejection) throw Object.assign(new PolicyRejection(rejection), { stoppedAt: 'completion' });
}

/**
 * sendCompleting (C28, FR-50): sends the plan's writes through exec, then the completing claim PATCH only after
 * completionGate. A refused completion sends nothing more and the claim stays uncompleted; the writes already sent
 * stay sent (a consistency boundary between writes, not atomicity).
 */
async function sendCompleting(gh, conv, { subject, policy, own }, exec) {
  const first = await exec(gh, conv.send);
  if (conv.terminal === null) return first;
  await completionGate(gh, subject, policy, own);
  // C29: arm the live hook for this claim's PATCH only; it is disarmed once the send settles, whatever it returned.
  const key = String(subject.claim.id);
  completing.set(key, Date.parse(own?.exp));
  try {
    return [...(first ?? []), ...((await exec(gh, [conv.terminal])) ?? [])];
  } finally {
    completing.delete(key);
  }
}

/** noteStop: the stop note for a failed publication (D-FW68), with the approval read again before its PATCH. */
export const noteStop = (gh, e, { subject, policy, agent }) => leaveStopNote(gh, e, {
  subject, policy, agent, refresh: () => operationCheck(gh, gh, subject, policy).refresh(),
});

/**
 * publishEffects: gate the plan, converge the kept effects against the live issue (C13), then send what is
 * still missing through exec (the guard's `live` hook runs before each write). A live rejection throws a
 * PolicyRejection that carries its rejection object; nothing after it is sent. `dropped` lists the effects
 * the gate or converge already reflects; `withheld` is true when the atomic gate refused the whole plan.
 * `onReject` is called once per effect the gate refuses (the CLI logs them; trace keeps the no-op default).
 * `agent` names the agent whose plan this is; it goes into the effect key. `kind` is the triage result's kind.
 */
export async function publishEffects(gh, effects, options, exec = execute) {
  try {
    return await publishPlan(gh, effects, options, exec);
  } catch (e) {
    await noteStop(gh, e, { ...options, agent: options.agent ?? null });
    throw e;
  }
}

async function publishPlan(gh, effects, { subject, policy, existingTexts = [], onReject = () => {}, agent = null, kind = null, claim = true }, exec = execute) {
  const gate = gateEffects(effects, { subject, existingTexts, kind }, policy);
  // C25 (FR-47): before any write, a triage publication for an issue must still be its own live claim. One comments read serves
  // the verdict and converge. A refusal writes nothing, not even the withheld PATCH below.
  const { comments, refusal } = await ownershipRead(gh, subject, policy, agent);
  if (refusal) return { deferred: refusal.reason, kept: [], rejected: [], dropped: [], withheld: false, sent: [] };
  for (const r of gate.rejected) onReject(r.rejection);
  // A refused plan PATCHes the own claim to withheld with the gate's code (FR-33.4). One attempt: a refused PATCH is not retried.
  // A stop (claim: false) never completes or withholds the claim: it stays claimed until its TTL expires (D1, FR-33.5).
  const claimId = claim ? ownClaimId(subject, policy) : null;
  if (gate.withheld && claimId !== null) {
    const code = gate.rejected[0]?.rejection?.code ?? 'REJECTED';
    const sent = await exec(gh, [{ op: 'updateComment', id: claimId, body: withheldBody(subject, agent, policy, code) }]);
    return { kept: gate.kept, rejected: gate.rejected, dropped: gate.dropped.map((d) => ({ effect: d.effect, reason: d.rejection.reason, code: d.rejection.code })), withheld: true, sent };
  }
  const hold = holdLabels(gate.kept, policy);
  if (hold.held) console.error(`factory: ${hold.held} label change(s) held until FACTORY_TRIAGE_LABELS=1 (D-FW49)`);
  // The approval read of this operation's live check (C18) is the issue converge needs: converge skips its own GET.
  const issue = await operationCheck(gh, gh, subject, policy).snapshot();
  let conv = await converge(gh, hold.effects, { subject, policy, agent, issue, claim, comments });
  let sent;
  try {
    sent = await sendCompleting(gh, conv, { subject, policy, own: ownOf(comments, subject, policy, agent) }, exec);
  } catch (e) {
    // FR-33.5: a failed write may have landed (an ambiguous response). Re-plan once from the live issue and comments,
    // so only what is still missing is sent. A rejection, or a second failure, throws.
    if (e.rejection) throw e;
    console.error(`factory publication write failed, re-planning once from the live issue: ${String(e.message).split('\n')[0]}`);
    // C25: the retry re-reads the comments and runs the verdict again. A completed claim of its own means the lost write was the
    // completion: published, with no more writes. Any other refusal is returned as deferred.
    const retry = await ownershipRead(gh, subject, policy, agent);
    if (retry.refusal?.completed && retry.refusal.by === ownClaimId(subject, policy)) {
      return { kept: gate.kept, rejected: gate.rejected, dropped: gate.dropped.map((d) => ({ effect: d.effect, reason: d.rejection.reason, code: d.rejection.code })), withheld: gate.withheld, sent: [] };
    }
    if (retry.refusal) return { deferred: retry.refusal.reason, kept: [], rejected: [], dropped: [], withheld: false, sent: [] };
    const own = ownOf(retry.comments, subject, policy, agent);
    if (claimId !== null) await completionGate(gh, subject, policy, own);
    conv = await converge(gh, hold.effects, { subject, policy, agent, issue: null, claim, comments: null });
    sent = await sendCompleting(gh, conv, { subject, policy, own }, exec);
  }
  return { kept: gate.kept, rejected: gate.rejected, dropped: [...gate.dropped.map((d) => ({ effect: d.effect, reason: d.rejection.reason, code: d.rejection.code })), ...conv.dropped], withheld: gate.withheld, sent };
}
