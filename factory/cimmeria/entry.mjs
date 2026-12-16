// CLI entry policy (C4, C5, FR-22): runs before a command's own code. A rejection is a decision, not a
// crash: it is printed, written to the `rejected` output and the process exits 0.

import { loadPolicy, enforceEntry, admit, filterWake } from './policy.mjs';
import { ghClient, setOutput, setOutputFilter, setSubject, readJson, parseWake } from '../commands/shared.mjs';

const say = (r) => console.error(`factory rejected ${r.code}: ${r.reason}`);

/** Narrows the route's wake list (and the counts and lanes derived from it) to what the mode enables. */
export function wakeFilter(policy) {
  let kept = null;
  return (name, value) => {
    if (name === 'wake' && Array.isArray(value)) {
      const f = filterWake(value, policy);
      for (const r of f.rejected) say(r.rejection);
      kept = new Set(f.kept);
      return f.kept;
    }
    if (kept && name === 'count') return String(kept.size);
    if (kept && (name === 'hosted' || name === 'windows') && Array.isArray(value)) return value.filter((w) => kept.has(w));
    return value;
  };
}

/** runEntry: gate `name`, then run `cmd(a)`. Returns without running it on a rejection. */
export async function runEntry(name, cmd, a, env = process.env) {
  const policy = loadPolicy(env);
  const gate = enforceEntry(name, policy);
  if (!gate.proceed) {
    say(gate.rejection);
    setOutput('rejected', gate.rejection.code);
    return;
  }
  if (name === 'route') {
    // Mode off reads nothing: not the event file, not GitHub.
    if (policy.mode === 'off') {
      setOutput('wake', []);
      setOutput('count', '0');
      return;
    }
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
    setOutputFilter(wakeFilter(policy));
  } else if (a.wake) {
    // Later steps act on the subject the wake carries; the guard checks every write against it.
    try { setSubject(parseWake(a)?.subject ?? null); } catch { /* a malformed wake fails in the command itself */ }
  }
  await cmd(a);
}