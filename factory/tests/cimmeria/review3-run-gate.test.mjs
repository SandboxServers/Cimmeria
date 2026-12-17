// FR-46 (C24, A1; review 3 items 2 and 6): the run gate. The CLI `run` tests use the spawn stub through session(), so a
// refused run shows its stop reason and zero model calls; the unit test feeds runGate a gh whose history is exhausted.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runGate } from '../../cimmeria/run-gate.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { session, freshState, BOT } from './review2-helpers.mjs';

test('AR3.2 a claim-less triage run stops before the model', async () => {
  const s = await session(freshState(), { FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
  try {
    await s.route();
    delete s.wake[0].subject.claim;
    const run = await s.run();
    assert.equal(run.stop, 'deferred: no execution claim');
    assert.equal(run.models, 0);
  } finally {
    await s.close();
  }
});

test('AR3.2 an offline run in triage mode stops before the model', async () => {
  const s = await session(freshState(), { FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
  try {
    await s.route();
    const run = await s.run(['--offline']);
    assert.equal(run.stop, 'deferred: offline run refused in triage mode');
    assert.equal(run.models, 0);
  } finally {
    await s.close();
  }
});

test('AR3.6 exhausted history in the run\'s claim check stops deferred', async () => {
  const policy = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
  const gh = {
    paged: async () => { throw new Error('incomplete history: x exceeds 50 pages'); },
    req: async () => { throw new Error('no write expected'); },
  };
  const subject = { type: 'issue', number: 12, generation: { id: 3 }, approval: { inputHash: 'x' }, claim: { id: 5, attempt: 1 } };
  const gate = await runGate({ offline: false, gh, subject, agent: 'triage', policy });
  assert.match(gate.reason, /^deferred: claim unreadable: incomplete history/);
});

test('AR3.2 a claim-less triage wake is refused before the comments are read', async () => {
  const policy = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
  const gh = {
    paged: async () => { throw new Error('no read expected'); },
    req: async () => { throw new Error('no write expected'); },
  };
  const subject = { type: 'issue', number: 12, generation: { id: 3 }, approval: { inputHash: 'x' } };
  const gate = await runGate({ offline: false, gh, subject, agent: 'triage', policy });
  assert.equal(gate.reason, 'deferred: no execution claim');
});

test('AR3.2 an offline run is refused in shadow, triage and pilot and allowed in mode off', async () => {
  for (const mode of ['shadow', 'triage', 'pilot']) {
    const gate = await runGate({ offline: true, gh: null, subject: undefined, agent: 'triage', policy: { mode } });
    assert.equal(gate.reason, `deferred: offline run refused in ${mode} mode`);
  }
  assert.equal(await runGate({ offline: true, gh: null, subject: undefined, agent: 'triage', policy: { mode: 'off' } }), null);
});
