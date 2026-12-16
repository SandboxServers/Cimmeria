// Offline trace (C7, FR-22): runs one fixture through the policy gates and the donor pipeline against
// the fake GitHub and returns what each step decided. No network, no clock, keys sorted: the output is a
// golden. It uses the fixture's `env`, never process.env, so a trace is the same on every host.

import { readFileSync } from 'node:fs';
import { loadPolicy, enforceEntry, admit, filterWake, gateEffects } from './policy.mjs';
import { guard } from './guard.mjs';
import { createFakeGitHub } from './fake-github.mjs';
import { route } from '../lib/routes.mjs';
import { planEffects } from '../lib/effects.mjs';
import { execute } from '../lib/github.mjs';
import { acceptResult } from '../commands/run.mjs';

const MANIFEST = JSON.parse(readFileSync(new URL('../upstream/manifest.json', import.meta.url), 'utf8'));
const rej = (r) => ({ code: r.code, reason: r.reason });

/** Sorts object keys recursively so equal traces serialize to equal bytes. */
export function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]));
  return v;
}

/** runTrace: the C7 trace object for a fixture (see C6 for the fixture shape). */
export async function runTrace(fixture) {
  const policy = loadPolicy(fixture.env ?? {});
  const state = structuredClone(fixture.state ?? {});
  const fake = createFakeGitHub(state);
  const steps = [];
  const out = {
    fixture: fixture.name, mode: policy.mode, donorSha: MANIFEST.donor.sha.slice(0, 7), steps,
    summary: { wakes: 0, effects: 0, writes: 0, rejections: 0 },
  };
  const done = () => { out.summary.writes = steps.find((s) => s.step === 'apply')?.writes.length ?? 0; return sortKeys(out); };
  const reject = (r) => { out.summary.rejections += 1; return rej(r); };

  const entry = enforceEntry(fixture.command || 'route', policy);
  if (!entry.proceed) {
    steps.push({ step: 'entry', ok: false, rejection: reject(entry.rejection) });
    return done();
  }

  const { name: event, payload } = fixture.event;
  const adm = await admit({ event, payload }, policy, fake);
  if (!adm.ok) {
    steps.push({ step: 'admit', ok: false, rejection: reject(adm.rejection) });
    return done();
  }
  const subject = adm.subject;
  steps.push({ step: 'admit', ok: true, subject });

  // The donor decides who wakes; the policy then filters that list, as the CLI entry does.
  const decision = route(event, payload, {});
  const filtered = filterWake(decision.wake ?? [], policy);
  steps.push({
    step: 'route', wake: filtered.kept.map((w) => ({ agent: w.agent })), ignore: decision.ignore ?? null,
    rejected: filtered.rejected.map((r) => ({ agent: r.wake.agent, ...reject(r.rejection) })),
  });
  out.summary.wakes = filtered.kept.length;
  const wake = filtered.kept[0];
  if (!wake || fixture.result == null) return done();

  let result;
  try {
    result = acceptResult(wake.agent, fixture.result, 'trace');
  } catch (e) {
    steps.push({ step: 'result', agent: wake.agent, ok: false, rejection: reject({ code: 'MALFORMED_RESULT', reason: String(e.message).split('\n')[0] }) });
    return done();
  }
  steps.push({ step: 'result', agent: wake.agent, ok: true, rejection: null });

  const effects = planEffects(wake.agent, result, { hop: wake.hop ?? 1, round: 0, subject });
  out.summary.effects = effects.length;
  steps.push({ step: 'plan', effects: effects.map((e) => ({ op: e.op })) });

  const existingTexts = (state.issues?.[subject.number]?.comments ?? []).map((c) => c.body);
  const gate = gateEffects(effects, { subject, existingTexts }, policy);
  steps.push({
    step: 'gate', kept: gate.kept.map((e) => effects.indexOf(e)),
    rejected: gate.rejected.map((r) => ({ index: r.index, ...reject(r.rejection) })),
  });

  // The guard is the second choke point: it classifies each write the donor execute() makes.
  const writes = [];
  const gh = guard(fake, policy, { subject, onWrite: ({ method, path, op, sent }) => writes.push({ method, path, op, sent }) });
  try {
    await execute(gh, gate.kept);
  } catch (e) {
    if (!e.rejection) throw e;
    out.summary.rejections += 1;
    steps.push({ step: 'apply', error: rej(e.rejection), writes });
    return done();
  }
  steps.push({ step: 'apply', writes });
  return done();
}

/** The trace as the bytes a golden holds: sorted, two-space JSON, LF, one trailing newline. */
export const traceText = (trace) => `${JSON.stringify(trace, null, 2)}\n`;