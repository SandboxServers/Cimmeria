// Review-2 claim tests (FR-33.3, FR-41.2, W5c ruling 1): a deferred stop writes no release, so the claim that the stopped run
// left `claimed` bounds the wait. Tests a-c pin both sides of the claim TTL and the re-applied label; test d pins the
// shadow pre-model check. Shared helpers come from review2-helpers.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseClaim } from '../../cimmeria/claim.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { BOT, freshState, session } from './review2-helpers.mjs';

const T0 = '2026-12-16T10:00:00.000Z';
const claimsOf = (s) => s.fake.state.issues['12'].comments.filter((c) => parseClaim(c.body));

/**
 * A route at T0 that posts the claim, then a paused run: the model is never called, the run writes nothing and the claim
 * is still `claimed`. The pause variable is set back to '0' before return. The caller closes the session.
 */
async function pausedAfterClaim() {
  const s = await session(freshState(), { FACTORY_NOW: T0 });
  try {
    await s.route();
    assert.equal(s.wake.length, 1, 'route wakes the first agent');
    assert.equal(claimsOf(s).length, 1, 'route posts one claim');
    s.fake.state.variables = { FACTORY_PAUSED: '1' };
    const writes = s.fake.log.writes.length;
    const run = await s.run();
    assert.equal(run.models, 0, 'a paused run never calls the model');
    assert.match(run.stop, /^deferred: PAUSED/);
    assert.equal(s.fake.log.writes.length, writes, 'the run writes nothing');
    assert.equal(parseClaim(claimsOf(s)[0].body).state, 'claimed', 'no release is written under a pause');
    s.fake.state.variables.FACTORY_PAUSED = '0';
    return s;
  } catch (err) {
    await s.close();
    throw err;
  }
}

test('N2 pause after the claim: redelivery is a duplicate until the claim expires', async () => {
  const s = await pausedAfterClaim();
  try {
    const writes = s.fake.log.writes.length;
    s.env = { FACTORY_NOW: '2026-12-16T10:59:00.000Z' };
    const routed = await s.route();
    assert.equal(routed.rejected, 'DUPLICATE_EVENT');
    assert.deepEqual(s.wake, []);
    assert.equal(s.fake.log.writes.length, writes, 'the duplicate writes nothing');
  } finally { await s.close(); }
});

test('N2 pause after the claim: after the claim TTL a redelivery wakes once and reaches the model once', async () => {
  const s = await pausedAfterClaim();
  try {
    const before = claimsOf(s).map((c) => c.id);
    s.env = { FACTORY_NOW: '2026-12-16T11:01:00.000Z' };
    await s.route();
    assert.equal(s.wake.length, 1, 'the expired claim lets the redelivery wake once');
    const gen = String(s.wake[0].subject.generation.id);
    const fresh = claimsOf(s).filter((c) => !before.includes(c.id) && parseClaim(c.body).gen === gen);
    assert.equal(fresh.length, 1, 'exactly one new claim comment for the generation');
    assert.ok(['claimed', 'recovering'].includes(parseClaim(fresh[0].body).state), 'the new claim is live');
    const run = await s.run();
    assert.equal(run.models, 1, 'exactly one model call');
    assert.ok(!String(run.stop ?? '').startsWith('deferred: claim'), 'the new claim owns the run');
  } finally { await s.close(); }
});

test('N2 pause after the claim: a re-applied opt-in label wakes at once', async () => {
  const s = await pausedAfterClaim();
  try {
    const first = claimsOf(s)[0];
    const name = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT }).optInLabel;
    const event = { id: 990001, event: 'unlabeled', label: { name }, actor: { login: 'fixture-maintainer' }, created_at: '2026-12-16T10:04:00.000Z' };
    s.fake.state.issues['12'].events.push(event, { ...event, id: 990002, event: 'labeled' });
    s.env = { FACTORY_NOW: '2026-12-16T10:05:00.000Z' };
    await s.route();
    assert.equal(s.wake.length, 1, 'a new generation wakes at once');
    assert.equal(String(s.wake[0].subject.generation.id), '990002');
    const after = claimsOf(s).find((c) => c.id === first.id);
    assert.equal(after.body, first.body, 'the first claim is untouched');
    assert.equal(parseClaim(after.body).state, 'claimed');
  } finally { await s.close(); }
});

test('N2 shadow: pause after route stops the run before the model', async () => {
  const s = await session(freshState(), { FACTORY_MODE: 'shadow' });
  try {
    await s.route();
    assert.equal(s.wake.length, 1, 'shadow route wakes the agent');
    assert.equal(s.wake[0].subject.claim.id, 0, 'shadow posts no claim');
    s.fake.state.variables = { FACTORY_PAUSED: '1' };
    const run = await s.run();
    assert.equal(run.models, 0, 'a paused shadow run never calls the model');
    assert.match(run.stop, /^deferred: PAUSED/);
    assert.equal(run.out.rejected, 'PAUSED');
  } finally { await s.close(); }
});
