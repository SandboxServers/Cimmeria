// FR-47 (C25, D-FR31): every triage publication write needs the publisher's own live claim. CLI `route` and `apply` run
// against one loopback fake; FACTORY_NOW is set per step through the session env. The base's write counts are the evidence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseClaim } from '../../cimmeria/claim.mjs';
import { session, freshState, fixture, generationId, claimComment, BOT, FUTURE } from './review2-helpers.mjs';

const T0 = '2026-01-01T00:00:00.000Z';
const T2H = '2026-01-01T02:00:00.000Z';
const writes = (s) => s.fake.log.writes.length;
const claimsOf = (s) => Object.values(s.fake.state.issues).flatMap((i) => i.comments ?? [])
  .filter((c) => String(c.user?.login ?? '').toLowerCase() === BOT.toLowerCase()).map((c) => parseClaim(c.body));

test('AR3.2 an apply after the claim expired writes 0', async () => {
  const s = await session(freshState());
  try {
    s.env.FACTORY_NOW = T0;
    await s.route();
    s.env.FACTORY_NOW = T2H;
    writeFileSync(join(s.dir, 'run.json'), '{}');   // the run's record: apply merges its outcome into it
    const before = writes(s);
    const out = await s.apply(fixture.result);
    assert.equal(writes(s) - before, 0);
    assert.equal(out.disposition, 'deferred');
    const run = JSON.parse(readFileSync(join(s.dir, 'run.json'), 'utf8'));
    assert.ok(run.deferred_reason.startsWith('deferred: claim'), run.deferred_reason);
  } finally {
    await s.close();
  }
});

test('AR3.2 a claim-less triage apply writes 0', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    delete s.wake[0].subject.claim;
    const before = writes(s);
    await s.apply(fixture.result);
    assert.equal(writes(s) - before, 0);
  } finally {
    await s.close();
  }
});

test('AR3.2 a completed generation writes 0 for a different result', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    await s.apply({ ...fixture.result, kind: 'bug' });
    const before = writes(s);
    await s.apply({ ...fixture.result, kind: 'chore' });
    assert.equal(writes(s) - before, 0);
  } finally {
    await s.close();
  }
});

test("AR3.2 takeover: B recovers after expiry and A's late apply writes 0", async () => {
  const s = await session(freshState());
  try {
    s.env.FACTORY_NOW = T0;
    await s.route();
    const wakeA = s.wake;
    s.env.FACTORY_NOW = T2H;
    await s.route();
    const wakeB = s.wake;
    s.wake = wakeA;
    const before = writes(s);
    await s.apply(fixture.result);
    assert.equal(writes(s) - before, 0, "A's late apply");
    s.wake = wakeB;
    await s.apply(fixture.result);
    assert.equal(claimsOf(s).filter((c) => c.state === 'completed').length, 1);
  } finally {
    await s.close();
  }
});

test("AR3.2 a lost claim's withheld PATCH is not sent", async () => {
  const s = await session(freshState());
  try {
    s.env.FACTORY_NOW = T0;
    await s.route();
    s.env.FACTORY_NOW = T2H;
    const refused = structuredClone(fixture.result);
    delete refused.kind;   // a triage result without kind is refused by the gate: its claim would be withheld
    const before = writes(s);
    await s.apply(refused);
    assert.equal(writes(s) - before, 0);
  } finally {
    await s.close();
  }
});

test('AR3.2 the ambiguous retry re-reads ownership', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    const gen = await generationId();
    // The first addLabels lands, a completed claim by the bot for the same generation (another id) is posted, then the response is lost.
    s.fake.state.ambiguousWrites = [{ op: 'addLabels', nth: 1 }];
    s.fake.state.afterWrite = [{ op: 'addLabels', nth: 1, mutate: { op: 'comment', issue: 12, login: BOT, type: 'Bot', body: claimComment(0, gen, 'completed', FUTURE).body } }];
    const before = writes(s);
    const out = await s.apply(fixture.result);
    assert.equal(out.disposition, 'deferred', out.stderr);
    assert.equal(writes(s) - before, 1, 'only the ambiguous addLabels was sent: the retry sends nothing');
  } finally {
    await s.close();
  }
});
