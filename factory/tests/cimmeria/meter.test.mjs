// FR-33.2 (C18): the request meter counts reads and writes by kind. A GET, a HEAD, a paged list and a non-mutation
// GraphQL query are reads; every other call is a write. The meter wraps a raw transport and forwards every call.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { meter } from '../../cimmeria/meter.mjs';

/** A raw transport that records each call and answers it, so the meter's forwarding is observable. */
function rawTransport() {
  const calls = [];
  const raw = {
    repo: 'fixture/cimmeria',
    req: async (method, path) => { calls.push(['req', method, path]); return { ok: true }; },
    paged: async (path) => { calls.push(['paged', 'GET', path]); return []; },
    upload: async (path) => { calls.push(['upload', 'POST', path]); return {}; },
    gql: async (query) => { calls.push(['gql', 'POST', query]); return {}; },
  };
  return { raw, calls };
}

test('meter: GET and HEAD requests count as reads', async () => {
  const { raw } = rawTransport();
  const m = meter(raw);
  await m.client.req('GET', '/repos/{repo}/issues/1');
  await m.client.req('HEAD', '/repos/{repo}/issues/1');
  assert.deepEqual(m.counts, { reads: 2, writes: 0 });
});

test('meter: POST, PATCH, PUT and DELETE requests count as writes', async () => {
  const { raw } = rawTransport();
  const m = meter(raw);
  await m.client.req('POST', '/repos/{repo}/issues/1/comments', { body: 'x' });
  await m.client.req('PATCH', '/repos/{repo}/issues/comments/2', { body: 'y' });
  await m.client.req('PUT', '/repos/{repo}/issues/1/labels', []);
  await m.client.req('DELETE', '/repos/{repo}/issues/1/labels/a');
  assert.deepEqual(m.counts, { reads: 0, writes: 4 });
});

test('meter: paged lists count as reads; uploads count as writes', async () => {
  const { raw } = rawTransport();
  const m = meter(raw);
  await m.client.paged('/repos/{repo}/issues/1/events');
  await m.client.upload('/uploads/x');
  assert.deepEqual(m.counts, { reads: 1, writes: 1 });
});

test('meter: a query is a read and a mutation is a write', async () => {
  const { raw } = rawTransport();
  const m = meter(raw);
  await m.client.gql('query { viewer { login } }');
  await m.client.gql('mutation { addComment(input: {}) { clientMutationId } }');
  assert.deepEqual(m.counts, { reads: 1, writes: 1 });
});

test('meter: every call reaches the raw transport unchanged', async () => {
  const { raw, calls } = rawTransport();
  const m = meter(raw);
  assert.equal(m.client.repo, 'fixture/cimmeria');
  const got = await m.client.req('POST', '/repos/{repo}/x', { a: 1 });
  assert.deepEqual(got, { ok: true });
  assert.deepEqual(calls, [['req', 'POST', '/repos/{repo}/x']]);
});
