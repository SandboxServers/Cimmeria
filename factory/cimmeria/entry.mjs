// CLI entry policy (C4, C5, FR-22): runs before a command's own code. A rejection is a decision, not a
// crash: it is printed, written to the `rejected` output and the process exits 0.

import { loadPolicy, enforceEntry, admit, filterWake } from './policy.mjs';
import { ghClient, setOutput, setRouteGate, setSubject, readJson, parseWake } from '../commands/shared.mjs';

const say = (r) => console.error(`factory rejected ${r.code}: ${r.reason}`);

/** The route gate (C4): filterWake on the decision, decompose only in pilot; null means the route writes nothing. */
export function routeGate(policy, admitted = null) {
  return (decision) => {
    const f = filterWake(decision.wake ?? [], policy);
    // The apply job's live check compares the approval generation the wake was routed under (C10): stamp the admitted one.
    if (admitted) {
      f.kept = f.kept.map((wake) => (wake.subject?.type === 'issue' && wake.subject.number === admitted.number
        ? { ...wake, subject: { ...wake.subject, generation: admitted.generation, approval: admitted.approval } } : wake));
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
    setSubject(admitted.subject);
    // The normalised input (C9): the donor route() reads this, not the raw payload, for an admitted opt-in.
    a.routeInput = admitted.input;
    setRouteGate(routeGate(policy, admitted.subject));
  } else if (a.wake) {
    // Later steps act on the subject the wake carries; the guard checks every write against it.
    try { setSubject(parseWake(a)?.subject ?? null); } catch { /* a malformed wake fails in the command itself */ }
  }
  await cmd(a);
}