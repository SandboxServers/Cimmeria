// Review-6 pause (C42, D-FR37, FR-70): a missing or malformed FACTORY_PAUSED variable pauses the factory. Only a variable
// of '0' lets it run, and the env var adds a pause to that but never removes one. AR6.1, AR6.2 and AR6.6 fail on the base.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pauseVerdict } from '../../cimmeria/pause.mjs';
import { runTrace } from '../../cimmeria/trace.mjs';
import { session, freshState } from './review2-helpers.mjs';
import { seedUnpaused } from './pause-seed.mjs';

// fakeGh: `req('GET', path)` answers with `answer`, or throws it when it is an Error, so each test drives one C42 read result.
const fakeGh = (answer) => ({
  repo: 'o/r',
  req: async () => {
    if (answer instanceof Error) throw answer;
    return answer;
  },
});
const NOT_FOUND = new Error('GET /repos/o/r/actions/variables/FACTORY_PAUSED -> 404: Not Found');
const PAUSED_MISSING = { code: 'PAUSED', reason: 'pause variable missing' };
const PAUSED_MALFORMED = { code: 'PAUSED', reason: 'pause variable malformed' };

/** withPauseEnv: runs `fn` with process.env.FACTORY_PAUSED set to `value`, then restores the earlier value. */
async function withPauseEnv(value, fn) {
  const before = process.env.FACTORY_PAUSED;
  process.env.FACTORY_PAUSED = value;
  try {
    return await fn();
  } finally {
    if (before === undefined) delete process.env.FACTORY_PAUSED;
    else process.env.FACTORY_PAUSED = before;
  }
}

test('AR6.1 a missing pause variable is PAUSED', async () => {
  assert.deepEqual(await pauseVerdict(fakeGh(NOT_FOUND)), PAUSED_MISSING);
});

test('AR6.2 a malformed pause variable is PAUSED', async () => {
  for (const value of ['', 'true', '2', null]) {
    assert.deepEqual(await pauseVerdict(fakeGh({ value })), PAUSED_MALFORMED, `value ${JSON.stringify(value)}`);
  }
  assert.deepEqual(await pauseVerdict(fakeGh({})), PAUSED_MALFORMED, 'an object with no value');
});

test('AR6.3 FACTORY_PAUSED=0 is not paused', async () => {
  assert.equal(await pauseVerdict(fakeGh({ value: '0' })), null);
  assert.equal(await pauseVerdict(fakeGh({ value: 0 })), null, 'a number 0 from a fake reads as "0"');
});

test('AR6.4 FACTORY_PAUSED=1 is paused', async () => {
  assert.deepEqual(await pauseVerdict(fakeGh({ value: '1' })), { code: 'PAUSED', reason: 'factory is paused (FACTORY_PAUSED variable)' });
});

test('AR6.5 the env pause adds to a variable of 0', async () => {
  const verdict = await withPauseEnv('1', () => pauseVerdict(fakeGh({ value: '0' })));
  assert.deepEqual(verdict, { code: 'PAUSED', reason: 'factory is paused (FACTORY_PAUSED env)' });
});

test('AR6.6 route with no pause variable wakes nothing', async () => {
  const s = await session(freshState((st) => { delete st.variables; }));
  try {
    const routed = await s.route();
    assert.equal(routed.rejected, 'PAUSED');
    assert.deepEqual(s.wake, []);
  } finally {
    await s.close();
  }
});

test('AR6.21 runTrace on a fixture with no pause variable is PAUSED; the test seed restores its own refusal', async () => {
  const raw = JSON.parse(readFileSync(new URL('../fixtures/cimmeria/rejections/not_opted_in.json', import.meta.url), 'utf8'));
  const unseeded = await runTrace(structuredClone(raw));
  assert.deepEqual(unseeded.steps.find((s) => s.rejection)?.rejection, PAUSED_MISSING);
  assert.equal(unseeded.summary.forwarded, 0);
  const seeded = await runTrace(seedUnpaused(structuredClone(raw), 'rejections/not_opted_in'));
  assert.equal(seeded.steps.find((s) => s.rejection)?.rejection.code, 'NOT_OPTED_IN');
});

test('AR6.22 the test seed never overrides a stated variable or an exempt fixture', () => {
  assert.deepEqual(seedUnpaused({ state: { variables: { FACTORY_PAUSED: '1' } } }, 'publish/x').state.variables, { FACTORY_PAUSED: '1' });
  assert.deepEqual(seedUnpaused({ state: { variables: {} } }, 'publish/x').state.variables, {});
  assert.equal(Object.hasOwn(seedUnpaused({ state: {} }, 'rejections/paused').state, 'variables'), false);
  assert.equal(Object.hasOwn(seedUnpaused({ state: {} }, 'rejections/mode_off').state, 'variables'), false);
  assert.deepEqual(seedUnpaused({ state: {} }, 'rejections/not_opted_in').state.variables, { FACTORY_PAUSED: '0' });
});
