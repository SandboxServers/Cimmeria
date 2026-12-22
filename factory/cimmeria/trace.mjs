// Offline trace (C7, FR-22): runs one fixture through the policy gates and the donor pipeline against
// the fake GitHub and returns what each step decided. No network, no clock, keys sorted: the output is a
// golden. It uses the fixture's `env`, never process.env, so a trace is the same on every host.

import { readFileSync } from 'node:fs';
import { loadPolicy, enforceEntry, admit, filterWake, gateEffects } from './policy.mjs';
import { guard } from './guard.mjs';
import { createFakeGitHub, applyMutation } from './fake-github.mjs';
import { route } from '../lib/routes.mjs';
import { planEffects } from '../lib/effects.mjs';
import { publishEffects, operationCheck, triageKind, seedApproval } from './pipeline.mjs';
import { postClaim, claimsIn, deriveState, withClock } from './claim.mjs';
import { acceptResult } from '../commands/run.mjs';
import { overlayResult } from './form-overlay.mjs';

const MANIFEST = JSON.parse(readFileSync(new URL('../upstream/manifest.json', import.meta.url), 'utf8'));
const rej = (r) => ({ code: r.code, reason: r.reason });
const SUM_KEYS = ['wakes', 'effects', 'writes', 'rejections', 'attempted', 'forwarded', 'effective', 'reads'];

/** Sorts object keys recursively so equal traces serialize to equal bytes. */
export function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]));
  return v;
}

/**
 * applyBefore: a `before` mutation. The events a label or unlabel pushes take the write clock (C9): the fake
 * stamps events at hour 00, so a re-add would otherwise look older than the triage comment written for the
 * earlier generation. The stamp shares the write ordinal with the fake, which is left untouched.
 */
export function applyBefore(state, fake, m) {
  applyMutation(state, m);
  if (m.op !== 'label' && m.op !== 'unlabel') return;
  if (m.op === 'label' && m.history === false) return;
  const ev = state.issues[m.issue].events.at(-1);
  ev.created_at = `2026-01-01T01:00:${String(fake.log.writes.length + 1).padStart(2, '0')}Z`;
}

/** runEvent: one event through the whole pipeline on the shared fake state (C7a). Returns { event, steps, summary }. */
async function runEvent(fixture, ev, { policy, state, fake, counter }) {
  const start = { attempted: counter.attempted, forwarded: fake.log.writes.length, reads: fake.log.reads.length };
  const steps = [];
  const summary = { wakes: 0, effects: 0, writes: 0, rejections: 0 };
  const reject = (r) => { summary.rejections += 1; return rej(r); };
  const done = () => {
    summary.writes = steps.find((s) => s.step === 'apply')?.writes.length ?? 0;
    summary.attempted = counter.attempted - start.attempted;
    summary.forwarded = fake.log.writes.length - start.forwarded;
    summary.reads = fake.log.reads.length - start.reads;
    summary.effective = fake.log.writes.slice(start.forwarded).filter((w) => w.effective).length;
    return { event: ev.name, steps, summary };
  };

  const entry = enforceEntry(fixture.command || 'route', policy);
  if (!entry.proceed) {
    steps.push({ step: 'entry', ok: false, rejection: reject(entry.rejection) });
    return done();
  }
  for (const m of ev.before ?? []) applyBefore(state, fake, m);

  const { name: event, payload } = ev;
  const adm = await admit({ event, payload }, policy, fake);
  if (!adm.ok) {
    steps.push({ step: 'admit', ok: false, rejection: reject(adm.rejection) });
    return done();
  }
  let subject = adm.subject;
  steps.push({ step: 'admit', ok: true, subject });
  // FR-33.5: `recover: true` marks the event that recovers an Interrupted generation (a fixture error otherwise).
  if (Boolean(ev.recover) !== Boolean(subject.recover)) throw new Error(`event ${event}: recover flag ${Boolean(ev.recover)} but admission ${subject.recover ? 'recovers' : 'does not recover'}`);

  // One guarded, counted client per operation: the live check is memoised per client and subject (C18).
  const guardedClient = (writes) => {
    const live = (w) => operationCheck(counted, fake, subject, policy)(w);
    const gh = guard(fake, policy, { subject, live, onWrite: ({ method, path, op, sent }) => writes.push({ method, path, op, sent }) });
    const counted = {
      ...gh,
      req: (method, path, body) => {
        if (!['GET', 'HEAD'].includes(String(method).toUpperCase())) counter.attempted += 1;
        return gh.req(method, path, body);
      },
      upload: (...args) => { counter.attempted += 1; return gh.upload(...args); },
      gql: (query, variables) => {
        if (/\b(?:mutation|subscription)\b/.test(String(query))) counter.attempted += 1;
        return gh.gql(query, variables);
      },
    };
    return counted;
  };
  // The donor decides who wakes; the policy then filters that list, as the CLI entry does.
  const decision = route(adm.input.event, adm.input.payload, {});
  const filtered = filterWake(decision.wake ?? [], policy);
  steps.push({
    step: 'route', wake: filtered.kept.map((w) => ({ agent: w.agent })), ignore: decision.ignore ?? null,
    rejected: filtered.rejected.map((r) => ({ agent: r.wake.agent, ...reject(r.rejection) })),
  });
  summary.wakes = filtered.kept.length;
  // C20 (FR-33.3): the claim is the route's one write, after the gate. In shadow the guard returns its synthetic id 0.
  if (filtered.kept.length && subject.generation && subject.approval) {
    const claimWrites = [];
    if (adm.read) seedApproval(subject, adm.read);
    let claim;
    try {
      // The same recovering claim as entry.mjs, so cli-parity holds (FR-33.5).
      const recovery = subject.recover ? { state: 'recovering', attempt: subject.recover.attempt } : {};
      claim = await postClaim(guardedClient(claimWrites), { subject, agent: filtered.kept[0].agent, policy, ...recovery });
    } catch (e) {
      if (!e.rejection) throw e;
      steps.at(-1).claim = { error: reject(e.rejection), writes: claimWrites };
      return done();
    }
    subject = { ...subject, claim };
    steps.at(-1).claim = { id: claim.id, writes: claimWrites };
  }
  for (const m of ev.mutate ?? []) applyMutation(state, m);
  const wake = filtered.kept[0];
  if (!wake || ev.result == null) return done();

  let result;
  try {
    result = overlayResult(wake.agent, acceptResult(wake.agent, ev.result, 'trace'), subject, console.error);
  } catch (e) {
    steps.push({ step: 'result', agent: wake.agent, ok: false, rejection: reject({ code: 'MALFORMED_RESULT', reason: String(e.message).split('\n')[0] }) });
    return done();
  }
  steps.push({ step: 'result', agent: wake.agent, ok: true, rejection: null });

  // Plan, gate and publish the result. The guard is the second choke point: it classifies each write
  // the donor execute() makes. A replay repeats this and records a `replay` step instead.
  const publish = async (replay) => {
    const effects = planEffects(wake.agent, result, { hop: wake.hop ?? 1, round: 0, subject, mode: policy.mode });
    const existingTexts = (state.issues?.[subject.number]?.comments ?? []).map((c) => c.body);
    const gate = gateEffects(effects, { subject, existingTexts, kind: triageKind(wake.agent, result) }, policy);
    const gateStep = {
      kept: gate.kept.map((e) => effects.indexOf(e)),
      rejected: gate.rejected.map((r) => ({ index: r.index, ...reject(r.rejection) })),
      ...(gate.dropped.length ? { dropped: gate.dropped.map((d) => ({ index: d.index, ...rej(d.rejection) })) } : {}),
    };
    if (!replay) {
      summary.effects = effects.length;
      steps.push({ step: 'plan', effects: effects.map((e) => ({ op: e.op })) }, { step: 'gate', ...gateStep });
    }
    const writes = [];
    const counted = guardedClient(writes);
    const name = replay ? 'replay' : 'apply';
    try {
      await publishEffects(counted, effects, { subject, policy, existingTexts, agent: wake.agent, kind: triageKind(wake.agent, result) });
    } catch (e) {
      // A failed write (a transport error or a fixture failWrites) is recorded, not thrown: the next run re-plans.
      if (!e.rejection) {
        steps.push({ step: name, error: { code: 'WRITE_FAILED', reason: String(e.message).split('\n')[0] }, writes });
        return;
      }
      summary.rejections += 1;
      steps.push({ step: name, error: rej(e.rejection), writes });
      return;
    }
    steps.push({ step: name, writes });
  };

  await publish(false);
  if (ev.replayApply) await publish(true);
  return done();
}

/**
 * runEventAt: runEvent under the event's clock. `now` (ISO) is the claim clock for this event only (withClock).
 * `reconcile` appends a final step with the generation's derived state: `true` reads the event clock, an ISO
 * string reads that instant (FR-33.5: Interrupted before a recovery, Completed after it).
 */
async function runEventAt(fixture, ev, ctx) {
  return withClock(ev.now, async () => {
    const run = await runEvent(fixture, ev, ctx);
    const admitted = run.steps.find((s) => s.step === 'admit' && s.ok)?.subject;
    if (ev.reconcile && admitted) {
      const agent = run.steps.find((s) => s.step === 'route')?.wake[0]?.agent ?? 'triage';
      const claims = claimsIn(ctx.state.issues[admitted.number].comments, ctx.policy.botLogin, admitted.generation.id, agent);
      const at = typeof ev.reconcile === 'string' ? Date.parse(ev.reconcile) : undefined;
      const derived = deriveState(claims, { at });
      run.steps.push({ step: 'reconcile', state: derived.state, claims: claims.map((c) => ({ id: c.id, attempt: c.attempt, state: c.state })) });
    }
    return run;
  });
}

/** runTrace: the C7 trace object for a fixture (see C6 for the fixture shape; C7a for `events`). */
export async function runTrace(fixture, { onFake } = {}) {
  const policy = loadPolicy(fixture.env ?? {});
  const state = structuredClone(fixture.state ?? {});
  // The fake posts comments as the fixture's bot, so the triage hop check (C9, step 7b) sees its own comments.
  if (policy.botLogin) state.botLogin = policy.botLogin;
  const fake = createFakeGitHub(state);
  onFake?.(fake);
  const counter = { attempted: 0 };
  const events = fixture.events ?? [{ ...fixture.event, result: fixture.result }];
  const runs = [];
  for (const ev of events) runs.push(await runEventAt(fixture, ev, { policy, state, fake, counter }));
  const base = { fixture: fixture.name, mode: policy.mode, donorSha: MANIFEST.donor.sha.slice(0, 7) };
  if (fixture.events) {
    const summary = Object.fromEntries(SUM_KEYS.map((k) => [k, runs.reduce((n, r) => n + r.summary[k], 0)]));
    return sortKeys({ ...base, runs, summary });
  }
  return sortKeys({ ...base, steps: runs[0].steps, summary: runs[0].summary });
}

/** The trace as the bytes a golden holds: sorted, two-space JSON, LF, one trailing newline. */
export const traceText = (trace) => `${JSON.stringify(trace, null, 2)}\n`;
