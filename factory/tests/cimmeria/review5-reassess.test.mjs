// AR5.4 (C32, D-FR43, D-FR46): reassessment decides what to do with stopped work, read-only. `reassess` is the pure
// decision (first matching row of the C32 table); `reassessFacts` reads the facts through the client it is given and
// writes nothing. `automatic` is true only for `nothing` and `wait` (Borrow: an interrupted run may still be running).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { reassess, reassessFacts } from '../../cimmeria/reassess.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';
import { approvalState } from '../../cimmeria/lifecycle.mjs';
import { approvalRecord } from '../../cimmeria/approval.mjs';
import { formatClaim } from '../../cimmeria/claim.mjs';
import { FIX, BOT, FUTURE } from './review2-helpers.mjs';

const INTERRUPTED = { state: 'Interrupted', hasResult: false };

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

test('AR5.4 pilot requests are unsupported', () => {
  for (const request of ['rebase', 'verify', 'regenerate']) {
    const d = reassess(INTERRUPTED, request);
    assert.equal(d.action, 'unsupported', request);
    assert.equal(d.why, 'pilot action (R4)', request);
    assert.equal(d.modelCall, false, request);
  }
});

test('AR5.4 an unknown request is unsupported', () => {
  const d = reassess(INTERRUPTED, 'delete-everything');
  assert.equal(d.action, 'unsupported');
  assert.equal(d.why, 'unknown request');
  assert.equal(d.modelCall, false);
});

test('AR5.4 a completed generation needs nothing, even when paused', () => {
  const d = reassess({ state: 'Completed', paused: true });
  assert.equal(d.action, 'nothing');
  assert.equal(d.modelCall, false);
  const asked = reassess({ state: 'Completed' }, 'reapprove');
  assert.equal(asked.action, 'reapprove');
  assert.equal(asked.modelCall, true);
  const unknown = reassess({});
  assert.equal(unknown.action, 'unsupported');
  assert.equal(unknown.why, 'unknown state');
  assert.equal(unknown.modelCall, false);
  assert.equal(unknown.automatic, false);
});

test('AR5.4 a pause comes before a stale approval', () => {
  const d = reassess({ paused: true, approval: { code: 'STALE_APPROVAL' }, state: 'Interrupted' });
  assert.equal(d.action, 'unpause');
  assert.equal(d.modelCall, false);
});

test('AR5.4 a stale approval or a revoked generation needs reapproval and a model call', () => {
  const stale = reassess({ approval: { code: 'STALE_APPROVAL' }, state: 'Interrupted' });
  assert.equal(stale.action, 'reapprove');
  assert.equal(stale.modelCall, true);
  const revoked = reassess({ state: 'Revoked' });
  assert.equal(revoked.action, 'reapprove');
  assert.equal(revoked.modelCall, true);
});

test('AR5.4 a running owner means wait until its lease ends', () => {
  for (const state of ['Running', 'Publishing']) {
    const d = reassess({ state, ownerExp: FUTURE });
    assert.equal(d.action, 'wait', state);
    assert.equal(d.until, FUTURE, state);
    assert.equal(d.modelCall, false, state);
  }
});

test('AR5.4 interrupted work with an accepted result republishes with no model call', () => {
  const d = reassess({ state: 'Interrupted', hasResult: true });
  assert.equal(d.action, 'republish');
  assert.equal(d.modelCall, false);
});

test('AR5.4 interrupted work without a result reruns the model, and so does an approved generation', () => {
  const interrupted = reassess(INTERRUPTED);
  assert.equal(interrupted.action, 'rerun');
  assert.equal(interrupted.modelCall, true);
  const approved = reassess({ state: 'Approved' });
  assert.equal(approved.action, 'rerun');
  assert.equal(approved.modelCall, true);
});

test('AR5.4 interrupted work without a result is never rerun automatically (dispatch uncertain)', () => {
  assert.equal(reassess(INTERRUPTED).automatic, false);
  assert.equal(reassess({ state: 'Interrupted', hasResult: true }).automatic, false);
  assert.equal(reassess({ paused: true }).automatic, false);
  assert.equal(reassess({ approval: { code: 'STALE_APPROVAL' }, state: 'Interrupted' }).automatic, false);
  assert.equal(reassess({ state: 'Completed' }).automatic, true);
  assert.equal(reassess({ state: 'Running', ownerExp: FUTURE }).automatic, true);
});

test('AR5.4 reassessFacts reads 5 times and writes 0', async () => {
  const { fake, policy, subject } = await retryFake({ FACTORY_MODE: 'triage' }, { seed: true });
  const writes = fake.log.writes.length;
  let calls = 0;
  const client = {
    repo: fake.repo,
    req: (...a) => { calls++; return fake.req(...a); },
    paged: (...a) => { calls++; return fake.paged(...a); },
  };
  const facts = await reassessFacts(client, { subject, policy, agent: 'triage' });
  assert.equal(facts.state, 'Running');
  assert.equal(facts.owner, subject.claim.id);
  assert.equal(facts.ownerExp, FUTURE);
  assert.equal(facts.paused, false);
  assert.equal(facts.approval, null);
  assert.equal(calls, 5);
  assert.equal(fake.log.writes.length - writes, 0);
});

test('AR5.4 reassessFacts sees a pause', async () => {
  const { fake, policy, subject } = await retryFake({ FACTORY_MODE: 'triage' });
  fake.state.variables = { FACTORY_PAUSED: '1' };
  const facts = await reassessFacts(fake, { subject, policy, agent: 'triage' });
  assert.equal(facts.paused, true);
  assert.equal(facts.approval, null);
  assert.equal(reassess(facts).action, 'unpause');
});

test('AR5.4 reassessFacts sees an expired claim as interrupted', async () => {
  const { fake, policy, subject } = await retryFake({ FACTORY_MODE: 'triage' }, { seed: true });
  const at = Date.parse(FUTURE) + 1;
  const facts = await reassessFacts(fake, { subject, policy, agent: 'triage', hasResult: true, at });
  assert.equal(facts.state, 'Interrupted');
  assert.equal(facts.owner, null);
  assert.equal(facts.ownerExp, null);
  assert.equal(facts.hasResult, true);
  assert.equal(reassess(facts).action, 'republish');

  const stale = await retryFake({ FACTORY_MODE: 'triage' });
  stale.fake.state.issues[12].body = `${stale.fake.state.issues[12].body}\nedited after approval`;
  const staleFacts = await reassessFacts(stale.fake, { subject: stale.subject, policy: stale.policy, agent: 'triage' });
  assert.equal(staleFacts.approval?.code, 'STALE_APPROVAL');
  assert.equal(staleFacts.state, 'Revoked');
  assert.equal(reassess(staleFacts).action, 'reapprove');
});
