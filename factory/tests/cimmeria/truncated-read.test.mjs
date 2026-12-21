// A paged or thread read past its page cap refuses instead of returning a cut list (W4-02, D-FW53).
// Every fetch is a recorder that is restored in `finally`; nothing reaches the network.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { client, readThreads } from '../../lib/github.mjs';

// Replaces fetch with a recorder for the duration of fn; the responder returns the response for each call.
async function withFetch(responder, fn) {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    return responder(String(url), init);
  };
  try {
    await fn(calls);
  } finally {
    globalThis.fetch = original;
  }
}

const json = (body, status = 200) => ({ status, ok: status < 300, text: async () => body });
const items = (n) => JSON.stringify(Array.from({ length: n }, (_, i) => ({ id: i })));

test('paged: a read that is still full at the page cap refuses instead of returning 4900 items', async () => {
  await withFetch(
    () => json(items(100)),
    async (calls) => {
      const gh = client({ token: 't', repo: 'o/r' });
      await assert.rejects(gh.paged('/repos/{repo}/issues'), /refusing a truncated read/);
      assert.equal(calls.length, 49);
    },
  );
});

test('paged: a short last page resolves to every item', async () => {
  let n = 0;
  await withFetch(
    () => json(n++ === 0 ? items(100) : items(3)),
    async (calls) => {
      const gh = client({ token: 't', repo: 'o/r' });
      const out = await gh.paged('/repos/{repo}/issues');
      assert.equal(out.length, 103);
      assert.equal(calls.length, 2);
    },
  );
});

test('readThreads: a thread connection that still has a next page after 50 pages refuses', async () => {
  let calls = 0;
  const gh = {
    repo: 'o/r',
    gql: async () => {
      calls++;
      return { repository: { pullRequest: { reviewThreads: { nodes: [], pageInfo: { hasNextPage: true, endCursor: 'c' } } } } };
    },
  };
  await assert.rejects(readThreads(gh, 5, 'bot'), /more than 50 pages/);
  assert.equal(calls, 50);
});

test('readThreads: the last page with no next page resolves to the threads it read', async () => {
  const gh = {
    repo: 'o/r',
    gql: async () => ({ repository: { pullRequest: { reviewThreads: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } } } } }),
  };
  assert.deepEqual(await readThreads(gh, 5, 'bot'), []);
});
