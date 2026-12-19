// FR-69 (C41, F02): the run gate fails closed. A commit subject, a non-triage role, a missing generation or receipt, an unknown
// mode and a missing GitHub client each stop the run before the model. The CLI tests use the spawn stub through session().
import test from 'node:test';
import assert from 'node:assert/strict';
import { runGate } from '../../cimmeria/run-gate.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { session, freshState, BOT } from './review2-helpers.mjs';

// A fake GitHub client whose every call throws, so a runGate that reads or writes shows as a failure.
const deadGh = {
  paged: async () => { throw new Error('no read expected'); },
  req: async () => { throw new Error('no write expected'); },
};

/** The triage wake of issue 12 with a claim, a generation and a receipt, as the gate needs it. */
const liveSubject = () => ({ type: 'issue', number: 12, generation: { id: 3 }, approval: { inputHash: 'x' }, claim: { id: 5, attempt: 1 } });

test('AR6.16 a shadow run on a commit subject never reaches the model', async () => {
  const s = await session(freshState(), { FACTORY_MODE: 'shadow', FACTORY_BOT_LOGIN: BOT });
  try {
    await s.route();
    s.wake[0].subject = { ...s.wake[0].subject, type: 'commit', number: 12 };
    const run = await s.run();
    assert.equal(run.models, 0);
    assert.match(run.stop, /^deferred: UNSUPPORTED_ROUTE subject/);
    assert.equal(run.out.rejected, 'UNSUPPORTED_ROUTE');
  } finally {
    await s.close();
  }
});

test('AR6.17 the same commit subject is refused in triage', async () => {
  const s = await session(freshState(), { FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
  try {
    await s.route();
    s.wake[0].subject = { ...s.wake[0].subject, type: 'commit', number: 12 };
    const run = await s.run();
    assert.equal(run.models, 0);
    assert.match(run.stop, /^deferred: UNSUPPORTED_ROUTE subject/);
  } finally {
    await s.close();
  }
});

test('AR6.18 runGate refuses issue number 0, a non-triage role, a missing generation, a missing receipt and an unknown mode', async () => {
  const policy = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
  const run = (args) => runGate({ offline: false, gh: deadGh, agent: 'triage', policy, ...args });
  const zero = await run({ subject: { ...liveSubject(), number: 0 } });
  assert.deepEqual(zero, { reason: 'deferred: UNSUPPORTED_ROUTE subject is not an issue with a valid number', rejected: 'UNSUPPORTED_ROUTE' });
  for (const number of [-1, NaN, '12', 1.5, Infinity, null]) {
    assert.deepEqual(await run({ subject: { ...liveSubject(), number } }), { reason: 'deferred: UNSUPPORTED_ROUTE subject is not an issue with a valid number', rejected: 'UNSUPPORTED_ROUTE' });
  }
  const role = await runGate({ offline: false, gh: deadGh, subject: liveSubject(), agent: 'spec-writer', policy });
  assert.deepEqual(role, { reason: 'deferred: UNSUPPORTED_ROUTE agent spec-writer may not run in triage mode', rejected: 'UNSUPPORTED_ROUTE' });
  const { generation, ...noGeneration } = liveSubject();
  assert.deepEqual(await run({ subject: noGeneration }), { reason: 'deferred: UNAUTHORIZED_APPROVAL no approval generation in the wake', rejected: 'UNAUTHORIZED_APPROVAL' });
  const { approval, ...noReceipt } = liveSubject();
  assert.deepEqual(await run({ subject: noReceipt }), { reason: 'deferred: UNAUTHORIZED_APPROVAL no approval receipt in the wake', rejected: 'UNAUTHORIZED_APPROVAL' });
  const unknown = await runGate({ offline: false, gh: deadGh, subject: liveSubject(), agent: 'triage', policy: { ...policy, mode: 'bogus' } });
  assert.deepEqual(unknown, { reason: 'deferred: MODE_OFF unknown mode bogus', rejected: 'MODE_OFF' });
});

test('AR6.23 a pilot run refuses a role that its capabilities do not name and a role policy denies', async () => {
  // policy.json leaves pilot disabled (mode off), so the pilot policy is the triage policy with its mode set to pilot.
  const policy = { ...loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT }), mode: 'pilot' };
  const unnamed = await runGate({ offline: false, gh: deadGh, subject: liveSubject(), agent: 'no-such-role', policy });
  assert.deepEqual(unnamed, { reason: 'deferred: UNSUPPORTED_ROUTE agent no-such-role may not run in pilot mode', rejected: 'UNSUPPORTED_ROUTE' });
  const denied = await runGate({ offline: false, gh: deadGh, subject: liveSubject(), agent: 'content-builder', policy });
  assert.deepEqual(denied, { reason: 'deferred: UNSUPPORTED_ROUTE agent content-builder may not run in pilot mode', rejected: 'UNSUPPORTED_ROUTE' });
});

test('AR6.19 runGate without a GitHub client is PAUSED', async () => {
  const policy = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
  const gate = await runGate({ offline: false, gh: null, subject: liveSubject(), agent: 'triage', policy });
  assert.deepEqual(gate, { reason: 'deferred: PAUSED no GitHub client for the pre-model check', rejected: 'PAUSED' });
});

test('AR6.20 a pause set after route stops a shadow run before the model', async () => {
  const s = await session(freshState(), { FACTORY_MODE: 'shadow', FACTORY_BOT_LOGIN: BOT });
  try {
    await s.route();
    s.fake.state.variables = { ...s.fake.state.variables, FACTORY_PAUSED: '1' };
    const run = await s.run();
    assert.equal(run.models, 0);
    assert.equal(run.out.rejected, 'PAUSED');
  } finally {
    await s.close();
  }
});
