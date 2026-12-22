// A GitHub read that meets a short outage is retried; a write is never re-sent; the wait budget bounds the retries
// (D-FW67). Every fetch is a recorder and every waiter a recorder; both are restored in `finally`, and nothing
// reaches the network or really sleeps.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { client, execute } from '../../lib/github.mjs';
import { isOutage, setWaiter } from '../../cimmeria/outage.mjs';

// Replaces fetch, the waiter and console.error for the duration of fn. Call i of fetch gets steps(i): a Response, or an
// Error to throw. GITHUB_API_URL is unset for the run.
async function withFetch(steps, fn) {
  const originalFetch = globalThis.fetch;
  const originalError = console.error;
  const originalApi = process.env.GITHUB_API_URL;
  const calls = [];
  const waits = [];
  delete process.env.GITHUB_API_URL;
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), method: init?.method });
    const step = steps(calls.length - 1);
    if (step instanceof Error) throw step;
    return step;
  };
  console.error = () => {};
  setWaiter(async (seconds) => { waits.push(seconds); });
  try {
    await fn({ calls, waits });
  } finally {
    globalThis.fetch = originalFetch;
    console.error = originalError;
    if (originalApi === undefined) delete process.env.GITHUB_API_URL;
    else process.env.GITHUB_API_URL = originalApi;
    setWaiter(async () => {});
  }
}

// The one place a real client is built; every test reads through it.
const gh = () => client({ token: 't', repo: 'o/r' });
const ok = (body) => new Response(JSON.stringify(body), { status: 200 });
const fail = (status, body = '') => new Response(body, { status });
const down = () => fail(503, '{"message":"down"}');

test('GET: two 503s then a 200 resolves with the 200 body, after waits of 2 and 8 seconds', async () => {
  const replies = [down(), down(), ok({ id: 7 })];
  await withFetch((i) => replies[i], async ({ calls, waits }) => {
    assert.deepEqual(await gh().req('GET', '/repos/{repo}/issues/7'), { id: 7 });
    assert.equal(calls.length, 3);
    assert.deepEqual(waits, [2, 8]);
  });
});

test('paged: a 503 on page 1 is retried, then the short page is returned', async () => {
  const pages = [down(), ok([{ id: 0 }, { id: 1 }, { id: 2 }])];
  await withFetch((i) => pages[i], async ({ calls, waits }) => {
    const out = await gh().paged('/repos/{repo}/issues');
    assert.equal(out.length, 3);
    assert.equal(calls.length, 2);
    assert.deepEqual(waits, [2]);
  });
});

test('writes: POST, PATCH, PUT and DELETE with a 503 are sent once, never waited on, and reject', async () => {
  for (const method of ['POST', 'PATCH', 'PUT', 'DELETE']) {
    await withFetch(() => down(), async ({ calls, waits }) => {
      await assert.rejects(gh().req(method, '/repos/{repo}/issues/1', { body: 'x' }), /-> 503/);
      assert.equal(calls.length, 1, method);
      assert.deepEqual(waits, [], method);
    });
  }
});

test('gql: a 503 on the GraphQL POST is sent once, never waited on, and rejects', async () => {
  await withFetch(() => down(), async ({ calls, waits }) => {
    await assert.rejects(gh().gql('query { viewer { login } }'), /-> 503/);
    assert.equal(calls.length, 1);
    assert.deepEqual(waits, []);
  });
});

test('GET 503 for ever: six fetches and waits 2, 8, 20, 40, 60; a second endless GET then waits 2, 8, 20 and rejects', async () => {
  await withFetch(() => down(), async ({ calls, waits }) => {
    await assert.rejects(gh().req('GET', '/repos/{repo}/issues/1'), /-> 503/);
    assert.equal(calls.length, 6);
    assert.deepEqual(waits, [2, 8, 20, 40, 60]);
    // 130 s are spent; 130 + 2 + 8 + 20 = 160 fits, and 160 + 40 = 200 is over the 180 s budget.
    await assert.rejects(gh().req('GET', '/repos/{repo}/issues/1'), /-> 503/);
    assert.equal(calls.length, 10);
    assert.deepEqual(waits.slice(5), [2, 8, 20]);
  });
});

// A rate limit is retried by its own rules: rate-limit.test.mjs.
test('GET 403 (a permission refusal) and 404 are not retried: one fetch each', async () => {
  const cases = [
    [403, 'Resource not accessible by integration'],
    [404, 'Not Found'],
  ];
  for (const [status, message] of cases) {
    await withFetch(() => fail(status, JSON.stringify({ message })), async ({ calls, waits }) => {
      await assert.rejects(gh().req('GET', '/repos/{repo}/issues/1'), new RegExp(`-> ${status}`));
      assert.equal(calls.length, 1, String(status));
      assert.deepEqual(waits, [], String(status));
    });
  }
});

test('GET 503 with an HTML body: once the retries run out the error keeps the status and not the HTML', async () => {
  await withFetch(() => fail(503, '<html><body>Service Unavailable</body></html>'), async ({ calls }) => {
    const err = await gh().req('GET', '/repos/{repo}/issues/1').catch((e) => e);
    assert.equal(err.status, 503);
    assert.match(err.message, /-> 503/);
    assert.doesNotMatch(err.message, /html|Service Unavailable/);
    assert.equal(calls.length, 6);
  });
});

test('GET: a connection reset (ECONNRESET) once is retried, then the 200 resolves', async () => {
  const steps = [Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNRESET' } }), ok({ id: 2 })];
  await withFetch((i) => steps[i], async ({ calls, waits }) => {
    assert.deepEqual(await gh().req('GET', '/repos/{repo}/issues/2'), { id: 2 });
    assert.equal(calls.length, 2);
    assert.deepEqual(waits, [2]);
  });
});

test('isOutage: a rejection reason that names a 5xx is an outage; a refusal reason is not', () => {
  assert.equal(isOutage({ rejection: { reason: 'approval unreadable: GET /x -> 503: y' } }), true);
  assert.equal(isOutage({ rejection: { reason: 'issue lacks factory:opt-in' } }), false);
});

test('execute: a 503 on a path whose number spells 422 or 404 is not read as that status, and the write is sent once', async () => {
  await withFetch((i) => (i === 0 ? ok([]) : down()), async ({ calls }) => {
    await assert.rejects(execute(gh(), [{ op: 'review', pr: 2422, commitId: 'abc', event: 'REQUEST_CHANGES', body: 'b', comments: [] }]), /-> 503/);
    assert.deepEqual(calls.map((c) => c.method), ['GET', 'POST']);
  });
  await withFetch(() => down(), async ({ calls }) => {
    await assert.rejects(execute(gh(), [{ op: 'removeLabel', issue: 2404, label: 'x' }]), /-> 503/);
    assert.deepEqual(calls.map((c) => c.method), ['DELETE']);
  });
});
