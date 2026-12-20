// The job-start pause snapshot (FW-09, D-FW12): a GET of the pause variable is answered from FACTORY_PAUSED_SNAPSHOT,
// every other call reaches the wrapped client, and ghClient() reads the snapshot when the variable is set. On revert of
// the ghClient() wrap, the 404 transport gives PAUSED and the ghClient test fails.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pauseVerdict, snapshotPauseClient } from '../../cimmeria/pause.mjs';
import { ghClient, requestTotals, setSubject, setTransportFactory } from '../../commands/shared.mjs';

const PAUSE_PATH = '/repos/{repo}/actions/variables/FACTORY_PAUSED';
const NOT_FOUND = new Error(`GET ${PAUSE_PATH} -> 404: Not Found`);
const BOT = 'cimmeria-factory[bot]';

// fakeGh: records every call; the pause variable 404s unless `answer` is given, and the other GETs answer `{}`.
const fakeGh = (answer = NOT_FOUND) => {
  const calls = [];
  return {
    calls,
    repo: 'o/r',
    req: async (method, path, body) => {
      calls.push([method, path, body]);
      if (path === PAUSE_PATH) {
        if (answer instanceof Error) throw answer;
        return answer;
      }
      return {};
    },
  };
};

/** withEnv: sets the given env names (undefined deletes), runs `fn`, then restores every one. */
async function withEnv(env, fn) {
  const saved = Object.fromEntries(Object.keys(env).map((k) => [k, process.env[k]]));
  for (const [k, v] of Object.entries(env)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    return await fn();
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

test('FW-09 a snapshot of 0 runs: pauseVerdict reads the snapshot, not the 404', async () => {
  await withEnv({ FACTORY_PAUSED: undefined }, async () => {
    assert.equal(await pauseVerdict(snapshotPauseClient(fakeGh(), '0')), null);
  });
});

test('FW-09 snapshot values 1, empty, yes and space-0 are PAUSED with the pauseVerdict reasons', async () => {
  await withEnv({ FACTORY_PAUSED: undefined }, async () => {
    const verdict = (value) => pauseVerdict(snapshotPauseClient(fakeGh(), value));
    assert.deepEqual(await verdict('1'), { code: 'PAUSED', reason: 'factory is paused (FACTORY_PAUSED variable)' });
    assert.deepEqual(await verdict(''), { code: 'PAUSED', reason: 'pause variable missing' });
    assert.deepEqual(await verdict('yes'), { code: 'PAUSED', reason: 'pause variable malformed' });
    assert.deepEqual(await verdict(' 0'), { code: 'PAUSED', reason: 'pause variable malformed' });
  });
});

test('FW-09 an undefined snapshot answers the 404 a missing variable gives', async () => {
  await withEnv({ FACTORY_PAUSED: undefined }, async () => {
    assert.deepEqual(await pauseVerdict(snapshotPauseClient(fakeGh(), undefined)), { code: 'PAUSED', reason: 'pause variable missing' });
  });
});

test('FW-09 other GETs and every write reach the wrapped client unchanged', async () => {
  const gh = fakeGh();
  const snap = snapshotPauseClient(gh, '0');
  await snap.req('GET', '/repos/{repo}/issues/7');
  await snap.req('PATCH', '/repos/{repo}/issues/7', { state: 'closed' });
  assert.deepEqual(gh.calls, [
    ['GET', '/repos/{repo}/issues/7', undefined],
    ['PATCH', '/repos/{repo}/issues/7', { state: 'closed' }],
  ]);
  assert.equal(snap.repo, 'o/r');
});

test('FW-09 the pause variable is never sent to the wrapped client', async () => {
  const gh = fakeGh();
  await pauseVerdict(snapshotPauseClient(gh, '1'));
  assert.equal(gh.calls.length, 0);
});

test('FW-09 ghClient with FACTORY_PAUSED_SNAPSHOT=0 runs even though the API variable 404s', async () => {
  const gh = fakeGh();
  await withEnv({ FACTORY_MODE: 'shadow', FACTORY_BOT_LOGIN: BOT, FACTORY_PAUSED: undefined, FACTORY_PAUSED_SNAPSHOT: '0' }, async () => {
    try {
      setTransportFactory(() => gh);
      const client = ghClient();
      const before = requestTotals();
      assert.equal(await pauseVerdict(client), null);
      assert.equal(gh.calls.filter(([, p]) => p === PAUSE_PATH).length, 0);
      await client.req('GET', '/repos/{repo}/issues/7');
      assert.equal(await pauseVerdict(client), null);
      // Only the issue GET is a request: the snapshot answers both pause reads, so the meter counts one core call.
      assert.equal(gh.calls.length, 1);
      assert.equal(requestTotals().core - before.core, 1);
    } finally {
      setTransportFactory(null);
    }
  });
});

test('FW-09 ghClient in triage reads the snapshot in the live check before a write', async () => {
  const gh = fakeGh();
  await withEnv({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT, FACTORY_PAUSED: undefined, FACTORY_PAUSED_SNAPSHOT: '0' }, async () => {
    try {
      setTransportFactory(() => gh);
      setSubject({ type: 'pr', number: 7 });
      // The live check reads the pause through the snapshot: a 404 here would stop the write as PAUSED.
      await ghClient().req('POST', '/repos/{repo}/issues/7/comments', { body: 'hi' });
      assert.equal(gh.calls.filter(([, p]) => p === PAUSE_PATH).length, 0);
      assert.equal(gh.calls.filter(([m]) => m === 'POST').length, 1);
    } finally {
      setSubject(null);
      setTransportFactory(null);
    }
  });
});

test('FW-09 ghClient with an empty snapshot is PAUSED: the variable reads as missing', async () => {
  const gh = fakeGh();
  await withEnv({ FACTORY_MODE: 'shadow', FACTORY_BOT_LOGIN: BOT, FACTORY_PAUSED: undefined, FACTORY_PAUSED_SNAPSHOT: '' }, async () => {
    try {
      setTransportFactory(() => gh);
      assert.deepEqual(await pauseVerdict(ghClient()), { code: 'PAUSED', reason: 'pause variable missing' });
    } finally {
      setTransportFactory(null);
    }
  });
});

test('FW-09 ghClient without FACTORY_PAUSED_SNAPSHOT still reads the API variable', async () => {
  const gh = fakeGh();
  await withEnv({ FACTORY_MODE: 'shadow', FACTORY_BOT_LOGIN: BOT, FACTORY_PAUSED: undefined, FACTORY_PAUSED_SNAPSHOT: undefined }, async () => {
    try {
      setTransportFactory(() => gh);
      assert.deepEqual(await pauseVerdict(ghClient()), { code: 'PAUSED', reason: 'pause variable missing' });
      assert.equal(gh.calls.filter(([, p]) => p === PAUSE_PATH).length, 1);
    } finally {
      setTransportFactory(null);
    }
  });
});
