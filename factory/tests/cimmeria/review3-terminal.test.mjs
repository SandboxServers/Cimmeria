// FR-50 (C28, D-FR32): the completing claim PATCH is sent only after a fresh approval check, so an issue that changes
// between the publication's writes gets no completion. CLI `apply` runs against one loopback fake; afterWrite and
// ambiguousWrites are the fake's own interruptions. A refusal records how far the publication got in run.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseClaim } from '../../cimmeria/claim.mjs';
import * as pipeline from '../../cimmeria/pipeline.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { session, freshState, fixture, BOT } from './review2-helpers.mjs';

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
