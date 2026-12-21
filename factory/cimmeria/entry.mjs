// CLI entry policy (C4, C5, FR-22): runs before a command's own code. A rejection is a decision, not a
// crash: it is printed, written to the `rejected` output and the process exits 0.

import { loadPolicy, enforceEntry, admit, filterWake } from './policy.mjs';
import { route } from '../lib/routes.mjs';
import { postClaim } from './claim.mjs';
import { bindingRefusal } from './claim-binding.mjs';
import { seedApproval } from './pipeline.mjs';
import { stageModel } from './stage-models.mjs';
import { ghClient, setOutput, setRouteGate, setSubject, readJson, parseWake } from '../commands/shared.mjs';

const say = (r) => console.error(`factory rejected ${r.code}: ${r.reason}`);

/** The route gate (C4): filterWake on the decision, decompose only in pilot; null means the route writes nothing. */
export function routeGate(policy, admitted = null) {
  return (decision) => {
    const f = filterWake(decision.wake ?? [], policy);
    // The apply job's live check compares the approval generation the wake was routed under (C10): stamp the admitted one.
    if (admitted) {
      f.kept = f.kept.map((wake) => (wake.subject?.type === 'issue' && wake.subject.number === admitted.number
        ? { ...wake, subject: { ...wake.subject, generation: admitted.generation, approval: admitted.approval, claim: admitted.claim, ...(admitted.recover ? { recover: admitted.recover } : {}), ...(admitted.form ? { form: admitted.form } : {}) } } : wake));
    }
    for (const r of f.rejected) say(r.rejection);
    let decompose = decision.decompose ?? null;
    if (decompose && policy.mode !== 'pilot') {
      say({ code: 'UNSUPPORTED_ROUTE', reason: `decompose of #${decompose.issue} is pilot-only` });
      decompose = null;
    }
    const acted = (decision.wake?.length ?? 0) > 0 || Boolean(decision.decompose);
    if (!f.kept.length && !decompose && (acted || policy.mode === 'triage')) return null;
    return { ...decision, wake: f.kept, decompose };
  };
}

/** runEntry: gate `name`, then run `cmd(a)`. Returns without running it on a rejection. */
export async function runEntry(name, cmd, a, env = process.env) {
  const policy = loadPolicy(env);
  const gate = enforceEntry(name, policy, a);
  if (!gate.proceed) {
    say(gate.rejection);
    setOutput('rejected', gate.rejection.code);
    return;
  }
  if (name === 'route') {
    const event = a.event ?? env.GITHUB_EVENT_NAME;
    const payload = readJson(a.payload ?? env.GITHUB_EVENT_PATH);
    const admitted = await admit({ event, payload }, policy, a.offline === true ? null : ghClient());
    if (!admitted.ok) {
      say(admitted.rejection);
      setOutput('wake', []);
      setOutput('count', '0');
      setOutput('rejected', admitted.rejection.code);
      return;
    }
    // D-FW60: the claim job must claim the generation and input admission chose, or nothing.
    if (env.FACTORY_CLAIM_JOB === '1') {
      const refusal = bindingRefusal(env.FACTORY_ADMITTED_WAKE, admitted.subject);
      if (refusal) {
        say(refusal);
        setOutput('wake', []);
        setOutput('count', '0');
        setOutput('rejected', refusal.code);
        return;
      }
    }
    setSubject(admitted.subject);
    // C20 (FR-33.3): after the gate (the same route decision trace takes) the route's one write is the execution claim,
    // through the guarded client so a pause since admission refuses it. Pilot routes other events and keeps no claim.
    const kept = a.offline === true || policy.mode === 'pilot' ? [] : filterWake(route(admitted.input.event, admitted.input.payload, {}).wake ?? [], policy).kept;
    // D-FW47: in triage the admission job holds a read-only token; the claim job (FACTORY_CLAIM_BY_JOB unset) posts the claim.
    if (kept.length && admitted.subject.generation && admitted.subject.approval && !(policy.mode === 'triage' && env.FACTORY_CLAIM_BY_JOB === '1')) {
      if (admitted.read) seedApproval(admitted.subject, admitted.read);
      try {
        // FR-33.5: a recovery posts a new recovering claim at the admitted attempt; the expired claim is never edited.
        const rec = admitted.subject.recover;
        const recovery = rec ? { state: 'recovering', attempt: rec.attempt } : {};
        admitted.subject = { ...admitted.subject, claim: await postClaim(ghClient(), { subject: admitted.subject, agent: kept[0].agent, policy, ...recovery }) };
      } catch (e) {
        if (!e.rejection) throw e;
        say(e.rejection);
        setOutput('wake', []);
        setOutput('count', '0');
        setOutput('rejected', e.rejection.code);
        return;
      }
      setSubject(admitted.subject);
    }
    // The normalised input (C9): the donor route() reads this, not the raw payload, for an admitted opt-in.
    a.routeInput = admitted.input;
    setRouteGate(routeGate(policy, admitted.subject));
  } else if (a.wake) {
    // Later steps act on the subject the wake carries; the guard checks every write against it.
    try { setSubject(parseWake(a)?.subject ?? null); } catch { /* a malformed wake fails in the command itself */ }
  }
  // D-FW41: the stage's model and effort for `run`: a CLI argument wins, then the repo variable, then the wake, then the default.
  if (name === 'run') {
    try {
      const w = parseWake(a) ?? {};
      const s = stageModel(a.agent ?? w.agent, env, w);
      if (s) { a.model ??= s.model; a.effort ??= s.effort; }
    } catch { /* a malformed wake fails in the command itself */ }
  }
  await cmd(a);
}