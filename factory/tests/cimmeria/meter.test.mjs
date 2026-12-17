// FR-33.2 (C18): the request meter counts reads and writes by kind. A GET, a HEAD and a non-mutation GraphQL
// query are reads; every other call is a write. The meter wraps a raw transport and forwards every call.
// FR-45 (C23): a paged list is read one page per request, and every REST and GraphQL call is counted.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { meter } from '../../cimmeria/meter.mjs';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';
import { fixture, freshState } from './review2-helpers.mjs';
import { admit, loadPolicy } from '../../cimmeria/policy.mjs';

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

/** A raw transport whose GET answers a list of `n` items, sliced by `per_page` and `page` as the fake does. */
function listTransport(n) {
  const raw = {
    repo: 'fixture/cimmeria',
    req: async (method, path) => {
      const q = new URLSearchParams(path.split('?')[1] ?? '');
      const size = Number(q.get('per_page')) || n;
      const start = (Number(q.get('page') ?? 1) - 1) * size;
      return Array.from({ length: n }, (_, i) => i).slice(start, start + size);
    },
    paged: async () => { throw new Error('raw paged must not be called'); },
    upload: async () => ({}),
    gql: async () => ({}),
  };
  return raw;
}

test('meter: GET and HEAD requests count as reads', async () => {
  const { raw } = rawTransport();
  const m = meter(raw);
  await m.client.req('GET', '/repos/{repo}/issues/1');
  await m.client.req('HEAD', '/repos/{repo}/issues/1');
  assert.deepEqual(m.counts, { reads: 2, writes: 0, core: 2, graphql: 0 });
});

test('meter: POST, PATCH, PUT and DELETE requests count as writes', async () => {
  const { raw } = rawTransport();
  const m = meter(raw);
  await m.client.req('POST', '/repos/{repo}/issues/1/comments', { body: 'x' });
  await m.client.req('PATCH', '/repos/{repo}/issues/comments/2', { body: 'y' });
  await m.client.req('PUT', '/repos/{repo}/issues/1/labels', []);
  await m.client.req('DELETE', '/repos/{repo}/issues/1/labels/a');
  assert.deepEqual(m.counts, { reads: 0, writes: 4, core: 4, graphql: 0 });
});

test('meter: uploads count as writes', async () => {
  const { raw } = rawTransport();
  const m = meter(raw);
  await m.client.upload('/uploads/x');
  assert.deepEqual(m.counts, { reads: 0, writes: 1, core: 1, graphql: 0 });
});

test('meter: a 250-item list with pageSize 100 is 3 reads and 3 core requests', async () => {
  const m = meter(listTransport(250), { pageSize: 100 });
  const items = await m.client.paged('/repos/{repo}/issues/1/events');
  assert.equal(items.length, 250);
  assert.deepEqual(m.counts, { reads: 3, writes: 0, core: 3, graphql: 0 });
});

test('meter: a path with a query string takes per_page and page with &', async () => {
  const seen = [];
  const raw = { ...listTransport(1), req: async (m, path) => { seen.push(path); return []; } };
  await meter(raw).client.paged('/repos/{repo}/pulls?state=open');
  assert.deepEqual(seen, ['/repos/{repo}/pulls?state=open&per_page=100&page=1']);
});

test('meter: a list that ends on a short page before maxPages is returned whole', async () => {
  const m = meter(listTransport(150), { pageSize: 100, maxPages: 2 });
  assert.equal((await m.client.paged('/repos/{repo}/issues/1/events')).length, 150);
  assert.deepEqual(m.counts, { reads: 2, writes: 0, core: 2, graphql: 0 });
});

test('meter: gql counts graphql and not core', async () => {
  const { raw } = rawTransport();
  const m = meter(raw);
  await m.client.gql('query { viewer { login } }');
  await m.client.gql('mutation { addComment(input: {}) { clientMutationId } }');
  assert.deepEqual(m.counts, { reads: 1, writes: 1, core: 0, graphql: 2 });
});

test('meter: every call reaches the raw transport unchanged', async () => {
  const { raw, calls } = rawTransport();
  const m = meter(raw);
  assert.equal(m.client.repo, 'fixture/cimmeria');
  const got = await m.client.req('POST', '/repos/{repo}/x', { a: 1 });
  assert.deepEqual(got, { ok: true });
  assert.deepEqual(calls, [['req', 'POST', '/repos/{repo}/x']]);
});

test('AR3.6 exhausted comment history refuses admission', async () => {
  const state = freshState((s) => {
    s.issues['12'].comments = [1, 2].map((id) => ({ id, user: { login: 'fixture-writer', type: 'User' }, body: 'note' }));
  });
  const gh = createFakeGitHub(state);
  const { client } = meter(gh, { pageSize: 1, maxPages: 1 });
  await assert.rejects(client.paged('/repos/{repo}/issues/12/comments'), /incomplete history/);
  const data = JSON.parse(readFileSync(new URL('../../cimmeria/policy.json', import.meta.url), 'utf8'));
  const policy = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' }, data);
  const v = await admit({ event: fixture.event.name, payload: fixture.event.payload }, policy, client);
  assert.equal(v.ok, false);
  assert.equal(v.rejection.code, 'UNAUTHORIZED_APPROVAL');
  assert.equal(v.rejection.reason, 'approval unreadable');
});
