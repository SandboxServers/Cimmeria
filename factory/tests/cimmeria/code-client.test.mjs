// Offline tests for the per-job GitHub client. The stub raw client records every
// call; nothing here reaches the network, a real token or the gh CLI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codeClient } from '../../cimmeria/code/client.mjs';

const SHA = 'a'.repeat(40);
const BIND = { issue: 5, statusId: 900, branch: 'factory/12-1', pr: 7 };

/** A raw client over fixture/cimmeria that records each call it receives. */
function stubRaw() {
  const calls = [];
  const raw = {
    repo: 'fixture/cimmeria',
    req: async (method, path, body) => {
      calls.push({ kind: 'req', method, path, body });
      return { ok: true };
    },
    paged: async (path) => {
      calls.push({ kind: 'paged', path });
      return [];
    },
    gql: async (query, variables) => {
      calls.push({ kind: 'gql', query, variables });
      return {};
    },
  };
  return { calls, raw };
}

const refused = (err) => err instanceof Error && err.message.startsWith('write refused:');

const ADMIT_WRITES = [
  ['POST', '/issues/5/comments', { body: 'status' }],
  ['PATCH', '/issues/comments/900', { body: 'status' }],
];

const ALLOWED = {
  admit: ADMIT_WRITES,
  sweep: ADMIT_WRITES,
  outcome: [...ADMIT_WRITES, ['POST', '/issues/7/comments', { body: 'outcome' }]],
  push: [
    ['POST', '/git/blobs', { content: 'x' }],
    ['POST', '/git/trees', { tree: [] }],
    ['POST', '/git/commits', { message: 'm', tree: SHA, parents: [] }],
    ['POST', '/git/refs', { ref: 'refs/heads/factory/12-1', sha: SHA }],
    ['PATCH', '/git/refs/heads/factory/12-1', { sha: SHA, force: false }],
  ],
  pr: [
    ['POST', '/pulls', { head: 'factory/12-1', base: 'main', title: 't', body: 'b' }],
    ['PATCH', '/pulls/7', { title: 't', body: 'b', state: 'open' }],
    ['POST', '/issues/7/labels', { labels: ['full-ci'] }],
  ],
};

test('each job reaches the stub with every write it is allowed, plus reads and a query', async () => {
  for (const [job, writes] of Object.entries(ALLOWED)) {
    const { calls, raw } = stubRaw();
    const c = codeClient(raw, job, BIND);
    for (const [method, path, body] of writes) await c.req(method, path, body);
    await c.req('GET', '/issues/5');
    await c.req('HEAD', '/pulls/7');
    await c.gql('query { viewer { id } }', {});
    assert.equal(calls.length, writes.length + 3, job);
  }
});

test('a write outside the job row set, or with the wrong values, never reaches the stub', async () => {
  const refusals = [
    ['admit', 'POST', '/git/blobs', { content: 'x' }],
    ['push', 'POST', '/git/refs', { ref: 'refs/heads/main', sha: SHA }],
    ['push', 'PATCH', '/git/refs/heads/factory/12-1', { sha: SHA, force: true }],
    ['push', 'PATCH', '/git/refs/heads/factory/12-1', { sha: SHA }],
    ['pr', 'PATCH', '/pulls/8', { title: 't' }],
    ['pr', 'PATCH', '/pulls/7', { merged: true }],
    ['pr', 'POST', '/issues/7/labels', { labels: ['factory:opt-in'] }],
    ['pr', 'PUT', '/pulls/7/merge', {}],
    ['pr', 'POST', '/dispatches', { ref: 'main' }],
    ['admit', 'POST', '/repos/other-owner/other-repo/issues/5/comments', { body: 'x' }],
  ];
  for (const [job, method, path, body] of refusals) {
    const { calls, raw } = stubRaw();
    const c = codeClient(raw, job, BIND);
    await assert.rejects(c.req(method, path, body), refused, `${job} ${method} ${path}`);
    assert.equal(calls.length, 0, `${job} ${method} ${path}`);
  }
});

test('a mutation or a non-query GraphQL body is refused and never reaches the stub', async () => {
  for (const query of ['mutation { addStar(input: {}) { clientMutationId } }', 'subscription { ping }', 'viewer { id }']) {
    const { calls, raw } = stubRaw();
    const c = codeClient(raw, 'sweep', BIND);
    await assert.rejects(c.gql(query, {}), refused, query);
    assert.equal(calls.length, 0, query);
  }
});

test('a branch that is not a factory branch throws when the client is made and in bind', () => {
  for (const branch of ['factory/../main', 'main']) {
    assert.throws(() => codeClient(stubRaw().raw, 'push', { branch }), /bad branch/, branch);
    const c = codeClient(stubRaw().raw, 'push', {});
    assert.throws(() => c.bind({ branch }), /bad branch/, branch);
  }
});

test('a write that needs a bind value is refused while it is unset, and passes after bind', async () => {
  const { calls, raw } = stubRaw();
  const c = codeClient(raw, 'admit', { issue: 5 });
  await assert.rejects(c.req('PATCH', '/issues/comments/900', { body: 'status' }), refused);
  assert.equal(calls.length, 0);
  const bound = c.bind({ statusId: 900 });
  await bound.req('PATCH', '/issues/comments/900', { body: 'status' });
  assert.equal(calls.length, 1);
  await assert.rejects(c.req('PATCH', '/issues/comments/900', { body: 'status' }), refused);
  assert.equal(calls.length, 1);
});

test('an unknown job is refused when the client is made', () => {
  assert.throws(() => codeClient(stubRaw().raw, 'merge', BIND), /unknown code job/);
});
