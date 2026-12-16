// Publication pipeline (C10, FR-31): the one path from a plan to GitHub. `apply` and `trace` both publish
// through publishEffects, so a paused factory, a removed opt-in or a new generation stops every write the
// same way. The live check runs before each forwarded write, reading current state, and fails closed.

import { execute } from '../lib/github.mjs';
import { gateEffects } from './policy.mjs';
import { approvalState } from './lifecycle.mjs';
import { converge } from './converge.mjs';

const PAUSE_VARIABLE = '/repos/{repo}/actions/variables/FACTORY_PAUSED';
const HALTED_LABEL = 'factory:halted';
const reject = (code, reason) => ({ code, reason });

/**
 * pauseVerdict: the repo variable (C10 step 1), then the env var (step 2). A 404 means not paused; any other
 * read error is PAUSED, so an unreadable pause state stops the write rather than letting it through.
 */
async function pauseVerdict(gh) {
  try {
    const v = await gh.req('GET', PAUSE_VARIABLE);
    if (String(v?.value) === '1') return reject('PAUSED', 'factory is paused (FACTORY_PAUSED variable)');
  } catch (e) {
    if (!/-> 404:/.test(String(e?.message))) return reject('PAUSED', 'pause state unreadable');
  }
  if (process.env.FACTORY_PAUSED === '1') return reject('PAUSED', 'factory is paused (FACTORY_PAUSED env)');
  return null;
}

/**
 * approvalVerdict: the opt-in label, the approval generation the subject was admitted under, and the halt
 * label (C10 step 3). Only issue subjects carry an approval; a subject without one skips this step.
 */
async function approvalVerdict(gh, subject, policy) {
  if (subject?.type !== 'issue') return null;
  let state;
  try {
    state = await approvalState(gh, subject.number, policy);
  } catch (e) {
    return reject('STALE_APPROVAL', `approval unreadable: ${String(e?.message).split('\n')[0]}`);
  }
  if (!state.labelPresent) return reject('NOT_OPTED_IN', `issue lacks ${policy.optInLabel}`);
  // Both missing would compare equal and fail open: a wake that carries no generation never publishes.
  if (subject.generation?.id == null) return reject('STALE_APPROVAL', 'no approval generation on the subject');
  if (state.generation?.id !== subject.generation?.id) return reject('STALE_APPROVAL', 'approval generation changed after route');
  const labels = (state.issue?.labels ?? []).map((l) => (typeof l === 'string' ? l : l?.name));
  if (labels.includes(HALTED_LABEL)) return reject('PAUSED', `issue carries ${HALTED_LABEL}`);
  return null;
}

/**
 * liveCheck: the guard's `live` hook (C5a, C10). The verdict is computed once and reused for the rest of the
 * publication the hook belongs to (trace makes one per publication; ghClient builds one per write, so the CLI never reuses a verdict).
 */
export function liveCheck(gh, subject, policy) {
  let verdict = null;
  return async () => {
    if (!verdict) {
      verdict = (await pauseVerdict(gh)) ?? (await approvalVerdict(gh, subject, policy)) ?? { code: null };
    }
    return verdict.code ? verdict : null;
  };
}

/** The § C14 result kind: only a triage result has one; a triage result without `kind` gets '' (refused). */
export const triageKind = (agent, result) => (agent === 'triage' ? (result?.kind ?? '') : null);

/**
 * publishEffects: gate the plan, converge the kept effects against the live issue (C13), then send what is
 * still missing through exec (the guard's `live` hook runs before each write). A live rejection throws a
 * PolicyRejection that carries its rejection object; nothing after it is sent. `dropped` lists the effects
 * the gate or converge already reflects; `withheld` is true when the atomic gate refused the whole plan.
 * `onReject` is called once per effect the gate refuses (the CLI logs them; trace keeps the no-op default).
 * `agent` names the agent whose plan this is; it goes into the effect key. `kind` is the triage result's kind.
 */
export async function publishEffects(gh, effects, { subject, policy, existingTexts = [], onReject = () => {}, agent = null, kind = null }, exec = execute) {
  const gate = gateEffects(effects, { subject, existingTexts, kind }, policy);
  for (const r of gate.rejected) onReject(r.rejection);
  const conv = await converge(gh, gate.kept, { subject, policy, agent });
  const sent = await exec(gh, conv.send);
  return { kept: gate.kept, rejected: gate.rejected, dropped: [...gate.dropped.map((d) => ({ effect: d.effect, reason: d.rejection.reason, code: d.rejection.code })), ...conv.dropped], withheld: gate.withheld, sent };
}
