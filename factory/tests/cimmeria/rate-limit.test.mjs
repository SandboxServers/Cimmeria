// GitHub rate limits (D-R4-36): the wait GitHub names is kept, nothing is sent before it is over, and a refused write goes
// back to its caller. The clock is mocked: a wait moves it, so a request sent too early shows as a wrong time.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { client } from '../../lib/github.mjs';
import { setWaiter } from '../../cimmeria/outage.mjs';
import { isRateLimit } from '../../cimmeria/pause.mjs';
import { classify, readLimits, sendWrite, setRandom } from '../../cimmeria/rate-limit.mjs';

const START = 1_800_000_000;
const ISSUE = '/repos/{repo}/issues/1';

// Runs fn with a mocked clock and a stubbed fetch. steps(i, now) answers call i; `calls` holds [method, second it was sent],
// `waits` every sleep. No jitter unless a test sets it.
async function world(t, steps, fn) {
  const real = { fetch: globalThis.fetch, error: console.error };
  const calls = [];
  const waits = [];
  const lines = [];
  t.mock.timers.enable({ apis: ['Date'], now: START * 1000 });
  const now = () => Date.now() / 1000 - START;
  globalThis.fetch = async (url, init) => { calls.push([init.method, now()]); return steps(calls.length - 1, now); };
  console.error = (line) => { lines.push(line); };
  setWaiter(async (s) => { waits.push(s); t.mock.timers.tick(s * 1000); });
  setRandom(() => 0);
  try {
    const make = () => client({ token: 't', repo: 'o/r' });
    await fn({ calls, waits, lines, make, gh: make() });
  } finally {
    globalThis.fetch = real.fetch;
    console.error = real.error;
    setWaiter(async () => {});
    setRandom(Math.random);
    t.mock.timers.reset();
  }
}

const reply = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers });
const ok = (headers) => reply(200, { ok: true }, headers);
const budget = (remaining, resetIn, limit = 5000) => ({
  'x-ratelimit-limit': String(limit), 'x-ratelimit-remaining': String(remaining), 'x-ratelimit-reset': String(START + resetIn), 'x-ratelimit-resource': 'core',
});
const secondary = (headers = {}) => reply(403, { message: 'You have exceeded a secondary rate limit' }, headers);

test('classify: retry-after first, then the reset, then a minute that doubles', () => {
  const of = (status, message, headers = {}, strikes = 0) => classify({ status, message, limits: readLimits(new Headers(headers)), strikes, nowMs: START * 1000 });
  assert.deepEqual(of(429, 'slow down', { 'retry-after': '7', ...budget(0, 90) }), { kind: 'primary', seconds: 7 });
  assert.deepEqual(of(403, 'API rate limit exceeded', budget(0, 90)), { kind: 'primary', seconds: 90 });
  assert.deepEqual(of(403, 'Forbidden', budget(0, 90)), { kind: 'primary', seconds: 90 });
  assert.deepEqual(of(403, 'Forbidden', { 'retry-after': '7' }), { kind: 'secondary', seconds: 7 });
  assert.deepEqual(of(403, 'You have triggered an abuse detection mechanism', budget(4000, 90)), { kind: 'secondary', seconds: 60 });
  assert.deepEqual(of(429, 'slow down', {}, 2), { kind: 'secondary', seconds: 240 });
  assert.deepEqual(of(403, 'API rate limit exceeded', budget(0, -5)), { kind: 'primary', seconds: 1 });
});

test('classify: a permission refusal, a plain 403 and any other status are no rate limit', () => {
  const none = readLimits(new Headers(budget(0, 90)));
  assert.equal(classify({ status: 403, message: 'Resource not accessible by integration', limits: none, nowMs: 0 }), null);
  assert.equal(classify({ status: 403, message: 'Forbidden', limits: readLimits(new Headers()), nowMs: 0 }), null);
  for (const status of [404, 422, 500, 503]) assert.equal(classify({ status, message: 'rate limit', limits: none, nowMs: 0 }), null);
});

test('a GET with retry-after 30 is sent again after 30 s, not earlier, and gives the answer', async (t) => {
  await world(t, (i) => (i === 0 ? secondary({ 'retry-after': '30' }) : ok()), async ({ gh, calls }) => {
    assert.deepEqual(await gh.req('GET', ISSUE), { ok: true });
    assert.deepEqual(calls, [['GET', 0], ['GET', 30]]);
  });
});

test('the jitter only adds to the wait, for a secondary and a primary limit', async (t) => {
  const cases = [
    [() => secondary({ 'retry-after': '30' }), 34],
    [() => reply(403, { message: 'API rate limit exceeded' }, budget(0, 120)), 130],
  ];
  for (const [refusal, back] of cases) {
    await world(t, (i) => (i === 0 ? refusal() : ok()), async ({ gh, calls }) => {
      setRandom(() => 0.99);
      await gh.req('GET', ISSUE);
      assert.deepEqual(calls, [['GET', 0], ['GET', back]]);
    });
  }
});

test('a GET with nothing remaining waits for the reset', async (t) => {
  await world(t, (i) => (i === 0 ? reply(403, { message: 'API rate limit exceeded' }, budget(0, 120)) : ok()), async ({ gh, calls }) => {
    await gh.req('GET', ISSUE);
    assert.deepEqual(calls, [['GET', 0], ['GET', 120]]);
  });
});

test('a wait over the process budget is thrown at once, and later calls are refused without a request', async (t) => {
  await world(t, () => reply(403, { message: 'API rate limit exceeded' }, budget(0, 1800)), async ({ gh, calls, waits }) => {
    await assert.rejects(gh.req('GET', ISSUE), (e) => isRateLimit(e) && e.status === 403);
    await assert.rejects(gh.req('GET', ISSUE), (e) => isRateLimit(e) && e.status === 429 && /not sent/.test(e.message));
    await assert.rejects(gh.req('POST', `${ISSUE}/comments`, {}), (e) => isRateLimit(e));
    assert.equal(calls.length, 1);
    assert.deepEqual(waits, []);
  });
});

test('a limit without headers waits a minute once; the doubled wait is over the budget, so the error is thrown', async (t) => {
  await world(t, () => secondary(), async ({ gh, calls }) => {
    setRandom(() => 0.5);
    await assert.rejects(gh.req('GET', ISSUE), isRateLimit);
    assert.deepEqual(calls, [['GET', 0], ['GET', 64]]);
  });
});

test('a limit that never ends is asked four times at most', async (t) => {
  await world(t, () => secondary({ 'retry-after': '1' }), async ({ gh, calls }) => {
    await assert.rejects(gh.req('GET', ISSUE), isRateLimit);
    assert.equal(calls.length, 4);
  });
});

test('a good answer with nothing remaining holds the next request until the reset', async (t) => {
  await world(t, (i) => ok(budget(i === 0 ? 0 : 4999, i === 0 ? 40 : 3600)), async ({ gh, calls }) => {
    await gh.req('GET', ISSUE);
    await gh.req('GET', ISSUE);
    assert.deepEqual(calls, [['GET', 0], ['GET', 40]]);
  });
});

test('three parallel reads that meet one limit share one wait', async (t) => {
  await world(t, (i) => (i < 3 ? secondary() : ok()), async ({ gh, calls, waits }) => {
    await Promise.all([1, 2, 3].map(() => gh.req('GET', ISSUE)));
    assert.deepEqual(waits, [60]);
    assert.deepEqual(calls.slice(3), [['GET', 60], ['GET', 60], ['GET', 60]]);
  });
});

test('the client never sends a write or a mutation again itself', async (t) => {
  await world(t, () => secondary({ 'retry-after': '1' }), async ({ gh, calls, waits }) => {
    await assert.rejects(gh.req('POST', `${ISSUE}/comments`, { body: 'x' }), (e) => e.rateLimit.seconds === 1);
    assert.equal(calls.length, 1);
    await assert.rejects(gh.gql('mutation { x }'), isRateLimit);
    assert.equal(calls.length, 1, 'the gate is closed, so the mutation is not sent at all');
    assert.deepEqual(waits, []);
  });
});

test('a GraphQL query whose 200 answer names the rate limit is repeated after the wait', async (t) => {
  const limited = () => reply(200, { errors: [{ type: 'RATE_LIMITED', message: 'API rate limit exceeded' }] }, budget(0, 50));
  await world(t, (i) => (i === 0 ? limited() : reply(200, { data: { a: 1 } })), async ({ gh, calls }) => {
    assert.deepEqual(await gh.gql('query { a }'), { a: 1 });
    assert.deepEqual(calls, [['POST', 0], ['POST', 50]]);
  });
});

test('an abuse message without the words still reads as a rate limit to the run', async (t) => {
  await world(t, () => reply(403, { message: 'abuse detection mechanism' }, { 'retry-after': '600' }), async ({ gh }) => {
    await assert.rejects(gh.req('GET', ISSUE), isRateLimit);
  });
});

test('a low budget is logged once', async (t) => {
  await world(t, () => ok(budget(400, 3600)), async ({ gh, lines }) => {
    await gh.req('GET', ISSUE);
    await gh.req('GET', ISSUE);
    assert.deepEqual(lines, ['factory: GitHub budget core is low: 400 of 5000 left']);
  });
});

test('sendWrite: a rate-limited write is checked again after the wait, then sent', async (t) => {
  await world(t, (i) => (i === 0 ? secondary({ 'retry-after': '30' }) : ok()), async ({ gh, calls }) => {
    const checks = [];
    const check = async ({ again }) => { checks.push([again, Date.now() / 1000 - START]); };
    assert.deepEqual(await sendWrite({ check, send: () => gh.req('POST', `${ISSUE}/comments`, {}) }), { ok: true });
    assert.deepEqual(checks, [[false, 0], [true, 30]]);
    assert.deepEqual(calls, [['POST', 0], ['POST', 30]]);
  });
});

test('sendWrite: a check that refuses after the wait stops the second send', async (t) => {
  await world(t, () => secondary({ 'retry-after': '30' }), async ({ gh, calls }) => {
    const check = async ({ again }) => { if (again) throw new Error('paused'); };
    await assert.rejects(sendWrite({ check, send: () => gh.req('POST', `${ISSUE}/comments`, {}) }), /paused/);
    assert.equal(calls.length, 1);
  });
});

test('sendWrite: when a read in the check had to wait, the check runs again before the send', async (t) => {
  await world(t, (i) => (i === 0 ? secondary({ 'retry-after': '20' }) : ok()), async ({ gh, calls }) => {
    let checks = 0;
    const check = async () => { checks += 1; await gh.req('GET', ISSUE); };
    await sendWrite({ check, send: () => gh.req('POST', `${ISSUE}/comments`, {}) });
    assert.equal(checks, 2);
    assert.deepEqual(calls, [['GET', 0], ['GET', 20], ['GET', 20], ['POST', 20]]);
  });
});

test('sendWrite: a 503, a dropped connection, and a limit with resend off are sent once', async (t) => {
  const cases = [
    [() => reply(503, {}), true, /-> 503/],
    [() => { throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNRESET' } }); }, true, /fetch failed/],
    [() => secondary({ 'retry-after': '1' }), false, /rate limit/],
  ];
  for (const [step, resend, text] of cases) {
    await world(t, step, async ({ gh, calls }) => {
      await assert.rejects(sendWrite({ resend, send: () => gh.req('POST', `${ISSUE}/comments`, {}) }), text);
      assert.equal(calls.length, 1);
    });
  }
});

test('sendWrite: two writes are one second apart', async (t) => {
  await world(t, () => ok(), async ({ gh, calls }) => {
    const send = () => gh.req('POST', `${ISSUE}/comments`, {});
    await sendWrite({ send });
    await sendWrite({ send });
    assert.deepEqual(calls, [['POST', 0], ['POST', 1]]);
  });
});

test('a second client with the same token keeps the wait of the first', async (t) => {
  await world(t, () => reply(403, { message: 'API rate limit exceeded' }, budget(0, 1800)), async ({ gh, make, calls }) => {
    await assert.rejects(gh.req('GET', ISSUE), isRateLimit);
    await assert.rejects(make().req('GET', ISSUE), /not sent/);
    assert.equal(calls.length, 1);
  });
});

test('a GraphQL limit error names no part of the response body', async (t) => {
  const limited = () => reply(200, { data: { body: 'issue text' }, errors: [{ type: 'RATE_LIMITED', message: 'API rate limit exceeded' }] }, { 'retry-after': '600' });
  await world(t, limited, async ({ gh }) => {
    await assert.rejects(gh.gql('query { a }'), (e) => isRateLimit(e) && !e.message.includes('issue text'));
  });
});

test('the run log ends with the budget left, the refusals and the seconds waited', () => {
  const code = `
    const { client } = await import(${JSON.stringify(new URL('../../lib/github.mjs', import.meta.url).href)});
    globalThis.fetch = async () => new Response('{}', { headers: ${JSON.stringify(budget(4210, 0))} });
    await client({ token: 't', repo: 'o/r' }).req('GET', '${ISSUE}');
  `;
  const run = spawnSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(run.stderr.trim().split(/\r?\n/), [
    `factory: GitHub budget core: 4210 of 5000 left, resets ${new Date(START * 1000).toISOString()}`,
    'factory: GitHub limits: 0 refusal(s), 0 s of retry waits',
  ]);
});
