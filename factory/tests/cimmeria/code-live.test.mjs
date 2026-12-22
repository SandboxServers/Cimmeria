// Offline tests for the live switch check (live.mjs, D-R4-33). The stub answers the three repository variables; nothing
// here reaches the network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { liveRefusal, LiveStop, orStop } from '../../cimmeria/code/live.mjs';
import { withLive } from './live-vars.mjs';

const GO = { FACTORY_PAUSED: '0', FACTORY_CODE: 'on', FACTORY_MODE: 'triage' };
const check = (vars) => liveRefusal(withLive({ req: async () => { throw new Error('unexpected'); } }, vars));
const withOut = (name) => Object.fromEntries(Object.entries(GO).filter(([key]) => key !== name));

test('all three switches right: the lanes may write', async () => {
  assert.equal(await check({ ...GO }), null);
});

test('the factory is paused, or FACTORY_PAUSED is not a clear 0: PAUSED', async () => {
  for (const value of ['1', '', 'yes']) {
    assert.equal((await check({ ...GO, FACTORY_PAUSED: value })).code, 'PAUSED', value);
  }
  assert.equal((await check(withOut('FACTORY_PAUSED'))).code, 'PAUSED', 'missing');
});

test('FACTORY_CODE not on, or FACTORY_MODE not triage, or either missing: LANE_OFF', async () => {
  for (const value of ['off', 'ON']) {
    assert.equal((await check({ ...GO, FACTORY_CODE: value })).code, 'LANE_OFF', `code ${value}`);
  }
  assert.equal((await check(withOut('FACTORY_CODE'))).code, 'LANE_OFF', 'code missing');
  for (const value of ['off', 'shadow']) {
    assert.equal((await check({ ...GO, FACTORY_MODE: value })).code, 'LANE_OFF', `mode ${value}`);
  }
  assert.equal((await check(withOut('FACTORY_MODE'))).code, 'LANE_OFF', 'mode missing');
});

test('paused and lane off together: PAUSED wins', async () => {
  assert.equal((await check({ FACTORY_PAUSED: '1', FACTORY_CODE: 'off', FACTORY_MODE: 'off' })).code, 'PAUSED');
});

test('a raw client whose every read throws -> 500: PAUSED', async () => {
  const raw = { req: async () => { throw new Error('GET /repos/x -> 500: boom'); } };
  assert.equal((await liveRefusal(raw)).code, 'PAUSED');
});

test('a raw client that throws only for FACTORY_CODE: LANE_OFF', async () => {
  const raw = {
    req: async (method, path) => {
      if (path.endsWith('/FACTORY_CODE')) throw new Error('GET /repos/x -> 500: boom');
      return { value: path.endsWith('/FACTORY_PAUSED') ? '0' : 'triage' };
    },
  };
  assert.equal((await liveRefusal(raw)).code, 'LANE_OFF');
});

test('orStop returns the result, maps a LiveStop, and throws any other error on', async () => {
  assert.equal(await orStop(async () => 7, () => 'stopped'), 7);
  const stop = await orStop(async () => { throw new LiveStop({ code: 'PAUSED', reason: 'r' }); }, (err) => err.code);
  assert.equal(stop, 'PAUSED');
  await assert.rejects(orStop(async () => { throw new Error('plain'); }, () => 'no'), /plain/);
});
