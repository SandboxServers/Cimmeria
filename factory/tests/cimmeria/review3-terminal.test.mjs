// FR-50 (C28, D-FR32): the completing claim PATCH is sent only after a fresh approval check, so an issue that changes
// between the publication's writes gets no completion. CLI `apply` runs against one loopback fake; afterWrite and
// ambiguousWrites are the fake's own interruptions. A refusal records how far the publication got in run.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as pipeline from '../../cimmeria/pipeline.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';
import { approvalState } from '../../cimmeria/lifecycle.mjs';
import { approvalRecord } from '../../cimmeria/approval.mjs';
import { formatClaim, parseClaim } from '../../cimmeria/claim.mjs';
import { session, freshState, fixture, BOT, FIX, FUTURE } from './review2-helpers.mjs';

const writes = (s) => s.fake.log.writes.length;
const botClaims = (s) => Object.values(s.fake.state.issues).flatMap((i) => i.comments ?? [])
  .filter((c) => String(c.user?.login ?? '').toLowerCase() === BOT.toLowerCase()).map((c) => parseClaim(c.body));
const completed = (s) => botClaims(s).some((c) => c.state === 'completed');
const runRecord = (s) => JSON.parse(readFileSync(join(s.dir, 'run.json'), 'utf8'));

/** A publication interrupted between writes: the mutation lands after the addLabels write (the first write of the plan). */
async function interruptedApply(mutate, { ambiguous = false } = {}) {
  const s = await session(freshState());
  await s.route();
  if (ambiguous) s.fake.state.ambiguousWrites = [{ op: 'addLabels', nth: 1 }];
  s.fake.state.afterWrite = [{ op: 'addLabels', nth: 1, mutate }];
  writeFileSync(join(s.dir, 'run.json'), '{}');   // the run's record: apply merges its outcome into it
  const before = writes(s);
  const out = await s.apply(fixture.result);
  return { s, out, sent: writes(s) - before };
}

test('AR3.4 an issue closed after the label write gets no completion PATCH', async () => {
  const { s, out, sent } = await interruptedApply({ op: 'state', issue: 12, value: 'closed' });
  try {
    assert.match(out.stderr, /STALE_APPROVAL/);
    assert.equal(out.exitStatus, 1);
    assert.equal(sent, 1, 'only the addLabels write landed: no completion PATCH');
    assert.equal(completed(s), false);
    assert.deepEqual(runRecord(s).publication, { sent: 1, stoppedAt: 'completion', reason: 'issue is closed' });
  } finally {
    await s.close();
  }
});

test('AR3.4 opt-out between writes: no completion PATCH', async () => {
  const { s, out, sent } = await interruptedApply({ op: 'unlabel', issue: 12, name: 'factory:opt-in', actor: 'fixture-maintainer' });
  try {
    // The completion check reuses the approval verdict: the opt-out code is NOT_OPTED_IN (an existing code, R3-d).
    assert.match(out.stderr, /NOT_OPTED_IN/);
    assert.equal(out.exitStatus, 1);
    assert.equal(sent, 1, 'only the addLabels write landed: no completion PATCH');
    assert.equal(completed(s), false);
    assert.equal(runRecord(s).publication.stoppedAt, 'completion');
  } finally {
    await s.close();
  }
});

test('AR3.4 demotion between writes: no completion PATCH', async () => {
  const { s, out, sent } = await interruptedApply({ op: 'permission', login: 'fixture-maintainer', permission: 'read' });
  try {
    // A demoted approver is refused with the existing UNAUTHORIZED_APPROVAL code (R3-d).
    assert.match(out.stderr, /UNAUTHORIZED_APPROVAL/);
    assert.equal(out.exitStatus, 1);
    assert.equal(sent, 1, 'only the addLabels write landed: no completion PATCH');
    assert.equal(completed(s), false);
    assert.equal(runRecord(s).publication.stoppedAt, 'completion');
  } finally {
    await s.close();
  }
});

test('AR3.4 pause between writes: no completion PATCH', async () => {
  // Regression (R3-b): the guard's pause read already refuses this at the base.
  const { s, out, sent } = await interruptedApply({ op: 'variable', name: 'FACTORY_PAUSED', value: '1' });
  try {
    assert.match(out.stderr, /PAUSED/);
    assert.equal(sent, 1, 'only the addLabels write landed: no completion PATCH');
    assert.equal(completed(s), false);
  } finally {
    await s.close();
  }
});

test('AR3.4 takeover between writes: terminalCheck refuses an expired own claim', async () => {
  const policy = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
  const subject = { type: 'issue', number: 12, generation: { id: 1 }, approval: { inputHash: 'abc' }, claim: { id: 1000, attempt: 1 } };
  let reads = 0;
  const gh = { repo: 'fixture/cimmeria', req: async () => { reads++; return {}; }, paged: async () => { reads++; return []; } };
  const own = { id: 1000, exp: '2026-01-01T02:00:00.000Z' };
  const refusal = await pipeline.terminalCheck(gh, subject, policy, own, Date.parse(own.exp) + 1);
  assert.equal(refusal?.code, 'DUPLICATE_EVENT');
  assert.equal(refusal?.reason, 'execution claim expired before completion');
  assert.equal(reads, 0, 'an expired claim is refused before any read');
});

test('AR3.4 the ambiguous retry re-reads the approval', async () => {
  const { s, out, sent } = await interruptedApply({ op: 'state', issue: 12, value: 'closed' }, { ambiguous: true });
  try {
    assert.match(out.stderr, /STALE_APPROVAL/);
    assert.equal(sent, 1, 'only the ambiguous addLabels was sent: the retry re-reads the approval and sends no completion');
    assert.equal(completed(s), false);
    assert.equal(runRecord(s).publication.stoppedAt, 'completion');
  } finally {
    await s.close();
  }
});

/** retryFake: the triage fixture state over the offline fake, plus the subject route would stamp for it (FR-34.2). */
async function retryFake(env, { seed = false } = {}) {
  const state = structuredClone(JSON.parse(readFileSync(join(FIX, 'traces/triage-opted-in.json'), 'utf8')).state);
  state.botLogin = BOT;
  const fake = createFakeGitHub(state);
  const policy = loadPolicy({ FACTORY_BOT_LOGIN: BOT, ...env });
  const st = await approvalState(fake, 12, policy);
  const subject = { type: 'issue', number: 12, generation: { id: st.generation.id }, approval: approvalRecord(st.issue, 'triage', policy) };
  if (seed) {
    const marker = formatClaim({ gen: st.generation.id, agent: 'triage', attempt: 1, run: 'local', at: '2026-01-01T00:00:00.000Z', exp: FUTURE, input: subject.approval.inputHash, state: 'claimed' });
    const made = await fake.req('POST', '/repos/{repo}/issues/12/comments', { body: `Factory execution claimed.\n${marker}` });
    subject.claim = { id: made.id, attempt: 1 };
  }
  return { fake, policy, subject };
}

test('AR3.4 an ambiguous retry with no own claim still re-plans', async () => {
  const { fake, policy, subject } = await retryFake({ FACTORY_MODE: 'pilot' });
  const sent = [];
  let calls = 0;
  const exec = async (g, ops) => { if (++calls === 1) throw new Error('502 boom'); sent.push(...ops); return ops; };
  const origErr = console.error; console.error = () => {};
  try {
    await pipeline.publishEffects(fake, [{ op: 'addLabels', issue: 12, labels: ['kind:bug'] }], { subject, policy, agent: 'triage' }, exec);
  } finally {
    console.error = origErr;
  }
  assert.deepEqual(sent.map((o) => o.op), ['addLabels']);
});

test('AR3.4 a retry after a write that did not land re-reads the approval before it re-plans', async () => {
  const { fake, policy, subject } = await retryFake({ FACTORY_MODE: 'triage' }, { seed: true });
  const sent = [];
  let calls = 0;
  const exec = async (g, ops) => {
    if (++calls === 1) { fake.state.issues[12].state = 'closed'; throw new Error('502 boom'); }
    sent.push(...ops); return ops;
  };
  const origErr = console.error; console.error = () => {};
  try {
    await assert.rejects(
      pipeline.publishEffects(fake, [{ op: 'addLabels', issue: 12, labels: ['kind:bug'] }, { op: 'comment', issue: 12, body: 'x' }], { subject, policy, agent: 'triage' }, exec),
      (e) => e.stoppedAt === 'completion',
    );
  } finally {
    console.error = origErr;
  }
  assert.deepEqual(sent, []);
});
test('AR3.4 an own claim that expires between writes gets no completion PATCH', async () => {
  const { fake, policy, subject } = await retryFake({ FACTORY_MODE: 'triage' }, { seed: true });
  const sent = [];
  const prev = process.env.FACTORY_NOW;
  const exec = async (g, ops) => { sent.push(...ops); process.env.FACTORY_NOW = '3000-01-01T00:00:00.000Z'; return ops; };
  try {
    await assert.rejects(
      pipeline.publishEffects(fake, [{ op: 'addLabels', issue: 12, labels: ['kind:bug'] }, { op: 'comment', issue: 12, body: 'x' }], { subject, policy, agent: 'triage' }, exec),
      (e) => e.stoppedAt === 'completion' && e.rejection?.reason === 'execution claim expired before completion',
    );
  } finally {
    if (prev === undefined) delete process.env.FACTORY_NOW; else process.env.FACTORY_NOW = prev;
  }
  assert.deepEqual(sent.map((o) => o.op), ['addLabels']);
});
