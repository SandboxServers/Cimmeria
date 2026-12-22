// Offline tests for the per-job GitHub client. The stub raw client records every
// call; nothing here reaches the network, a real token or the gh CLI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { codeClient } from '../../cimmeria/code/client.mjs';
import { LiveStop } from '../../cimmeria/code/live.mjs';
import { withLive } from './live-vars.mjs';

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
  return { calls, raw: withLive(raw) };
}

const refused = (err) => err instanceof Error && err.message.startsWith('write refused:');

const ADMIT_WRITES = [
  ['POST', '/repos/{repo}/issues/5/comments', { body: 'status' }],
  ['PATCH', '/repos/{repo}/issues/comments/900', { body: 'status' }],
];

const ALLOWED = {
  admit: ADMIT_WRITES,
  sweep: ADMIT_WRITES,
  plan: ADMIT_WRITES,
  note: [ADMIT_WRITES[1]],
  outcome: [ADMIT_WRITES[1], ['POST', '/repos/{repo}/issues/7/comments', { body: 'outcome' }]],
  push: [
    ['POST', '/repos/{repo}/git/blobs', { content: 'x' }],
    ['POST', '/repos/{repo}/git/trees', { tree: [] }],
    ['POST', '/repos/{repo}/git/commits', { message: 'm', tree: SHA, parents: [] }],
    ['POST', '/repos/{repo}/git/refs', { ref: 'refs/heads/factory/12-1', sha: SHA }],
    ['PATCH', '/repos/{repo}/git/refs/heads/factory/12-1', { sha: SHA, force: false }],
  ],
  pr: [
    ['POST', '/repos/{repo}/pulls', { head: 'factory/12-1', base: 'main', title: 't', body: 'b' }],
    ['PATCH', '/repos/{repo}/pulls/7', { title: 't', body: 'b', state: 'open' }],
    ['POST', '/repos/{repo}/issues/7/labels', { labels: ['full-ci'] }],
  ],
};

test('each job reaches the stub with every write it is allowed, plus reads and a query', async () => {
  for (const [job, writes] of Object.entries(ALLOWED)) {
    const { calls, raw } = stubRaw();
    const c = codeClient(raw, job, BIND);
    for (const [method, path, body] of writes) await c.req(method, path, body);
    await c.req('GET', '/repos/{repo}/issues/5');
    await c.req('HEAD', '/repos/{repo}/pulls/7');
    await c.gql('query { viewer { id } }', {});
    assert.equal(calls.length, writes.length + 3, job);
  }
});

test('a write outside the job row set, or with the wrong values, never reaches the stub', async () => {
  const refusals = [
    ['admit', 'POST', '/repos/{repo}/git/blobs', { content: 'x' }],
    ['note', 'POST', '/repos/{repo}/issues/7/comments', { body: 'x' }],
    ['note', 'POST', '/repos/{repo}/git/blobs', { content: 'x' }],
    ['note', 'POST', '/repos/{repo}/issues/5/comments', { body: 'x' }],
    ['outcome', 'POST', '/repos/{repo}/issues/5/comments', { body: 'x' }],
    ['push', 'POST', '/repos/{repo}/git/refs', { ref: 'refs/heads/main', sha: SHA }],
    ['push', 'POST', '/repos/{repo}/git/refs', { ref: 'refs/heads/factory/99-1', sha: SHA }],
    ['push', 'PATCH', '/repos/{repo}/git/refs/heads/factory/12-1', { sha: SHA, force: true }],
    ['push', 'PATCH', '/repos/{repo}/git/refs/heads/factory/12-1', { sha: SHA }],
    ['push', 'PATCH', '/repos/{repo}/git/refs/heads/factory/99-1', { sha: SHA, force: false }],
    ['push', 'PATCH', '/repos/{repo}/git/refs/heads/factory/12-1',
      { sha: SHA, force: false, toJSON: () => ({ sha: SHA, force: true }) }],
    ['pr', 'PATCH', '/repos/{repo}/pulls/8', { title: 't' }],
    ['pr', 'PATCH', '/repos/{repo}/pulls/7', { merged: true }],
    ['pr', 'POST', '/repos/{repo}/issues/7/labels', { labels: ['factory:opt-in'] }],
    ['pr', 'POST', '/repos/{repo}/issues/7/labels', { labels: ['full-ci', 'factory:opt-in'] }],
    ['pr', 'POST', '/repos/{repo}/issues/8/labels', { labels: ['full-ci'] }],
    ['pr', 'POST', '/repos/{repo}/pulls', { head: 'factory/12-1', base: 'release' }],
    ['pr', 'POST', '/repos/{repo}/pulls', { head: 'factory/99-1', base: 'main' }],
    ['pr', 'POST', '/repos/{repo}/pulls', { head: 'factory/12-1', base: 'main', head_repo: 'other-owner/fork' }],
    ['pr', 'POST', '/repos/{repo}/pulls', { head: 'factory/12-1', base: 'main', issue: 3 }],
    ['pr', 'PUT', '/repos/{repo}/pulls/7/merge', {}],
    ['pr', 'POST', '/repos/{repo}/dispatches', { ref: 'main' }],
    ['admit', 'POST', '/repos/{repo}/issues/6/comments', { body: 'x' }],
    ['admit', 'PATCH', '/repos/{repo}/issues/comments/901', { body: 'x' }],
    ['admit', 'POST', '/repos/{repo}/issues/7/comments', { body: 'x' }],
    ['sweep', 'POST', '/repos/{repo}/issues/7/comments', { body: 'x' }],
    // The planning role: a comment on the bound issue and its status comment, nothing else.
    ['plan', 'POST', '/repos/{repo}/issues/5/labels', { labels: ['factory:build'] }],
    ['plan', 'POST', '/repos/{repo}/issues/5/labels', { labels: ['full-ci'] }],
    ['plan', 'POST', '/repos/{repo}/pulls', { head: 'factory/12-1', base: 'main' }],
    ['plan', 'PATCH', '/repos/{repo}/pulls/7', { title: 't' }],
    ['plan', 'POST', '/repos/{repo}/git/blobs', { content: 'x' }],
    ['plan', 'POST', '/repos/{repo}/git/refs', { ref: 'refs/heads/factory/12-1', sha: SHA }],
    ['plan', 'PATCH', '/repos/{repo}/git/refs/heads/factory/12-1', { sha: SHA, force: false }],
    ['plan', 'PATCH', '/repos/{repo}/issues/comments/901', { body: 'x' }],
    ['plan', 'POST', '/repos/{repo}/issues/7/comments', { body: 'x' }],
    ['admit', 'POST', '/repos/other-owner/other-repo/issues/5/comments', { body: 'x' }],
    ['admit', 'POST', '/issues/5/comments', { body: 'x' }],
    ['admit', 'POST', 'https://api.github.com/repos/{repo}/issues/5/comments', { body: 'x' }],
  ];
  for (const [job, method, path, body] of refusals) {
    const { calls, raw } = stubRaw();
    const c = codeClient(raw, job, BIND);
    await assert.rejects(c.req(method, path, body), refused, `${job} ${method} ${path}`);
    assert.equal(calls.length, 0, `${job} ${method} ${path}`);
  }
});

test('a mutation or a non-query GraphQL body is refused and never reaches the stub', async () => {
  const queries = [
    'mutation { addStar(input: {}) { clientMutationId } }',
    'subscription { ping }',
    'viewer { id }',
    'query A { viewer { id } } mutation B { x }',
    'query A { viewer { id } } subscription B { ping }',
  ];
  for (const query of queries) {
    const { calls, raw } = stubRaw();
    const c = codeClient(raw, 'sweep', BIND);
    await assert.rejects(c.gql(query, {}), refused, query);
    assert.equal(calls.length, 0, query);
  }
});

test('a branch that is not a factory branch throws when the client is made and in bind', () => {
  for (const branch of ['factory/../main', 'main', { toString: () => 'factory/12-1' }]) {
    assert.throws(() => codeClient(stubRaw().raw, 'push', { branch }), /bad branch/, String(branch));
    const c = codeClient(stubRaw().raw, 'push', {});
    assert.throws(() => c.bind({ branch }), /bad branch/, String(branch));
  }
});

test('a write that needs a bind value is refused while it is unset, and passes after bind', async () => {
  const { calls, raw } = stubRaw();
  const c = codeClient(raw, 'admit', { issue: 5 });
  await assert.rejects(c.req('PATCH', '/repos/{repo}/issues/comments/900', { body: 'status' }), refused);
  assert.equal(calls.length, 0);
  const bound = c.bind({ statusId: 900 });
  await bound.req('PATCH', '/repos/{repo}/issues/comments/900', { body: 'status' });
  assert.equal(calls.length, 1);
  await assert.rejects(c.req('PATCH', '/repos/{repo}/issues/comments/900', { body: 'status' }), refused);
  assert.equal(calls.length, 1);
});

test('a job deletes only the refusal it is bound to', async () => {
  for (const job of ['admit', 'plan']) {
    const { calls, raw } = stubRaw();
    const c = codeClient(raw, job, { ...BIND, refusalId: 801 });
    await c.req('DELETE', '/repos/{repo}/issues/comments/801');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].method, 'DELETE');
    const refusedCalls = [
      () => c.req('DELETE', '/repos/{repo}/issues/comments/802'),
      () => codeClient(raw, job, BIND).req('DELETE', '/repos/{repo}/issues/comments/801'),
      () => codeClient(raw, job, { ...BIND, refusalId: 900 }).req('DELETE', '/repos/{repo}/issues/comments/900'),
      () => c.req('DELETE', '/repos/{repo}/issues/comments/801', { x: 1 }),
    ];
    for (const attempt of refusedCalls) await assert.rejects(attempt(), refused);
    assert.equal(calls.length, 1);
  }
  for (const job of ['note', 'outcome', 'sweep']) {
    const { calls, raw } = stubRaw();
    const c = codeClient(raw, job, { ...BIND, refusalId: 801 });
    await assert.rejects(c.req('DELETE', '/repos/{repo}/issues/comments/801'), refused);
    assert.equal(calls.length, 0);
  }
});

test('bind cannot change a value that is already set, and may repeat it', () => {
  const c = codeClient(stubRaw().raw, 'pr', BIND);
  assert.throws(() => c.bind({ branch: 'factory/99-1' }), /already set/);
  assert.throws(() => c.bind({ pr: 8 }), /already set/);
  assert.throws(() => c.bind({ pr: undefined }), /already set/);
  assert.equal(c.bind({ pr: 7 }).repo, 'fixture/cimmeria');
});

test('an unknown job, or an inherited object name, is refused when the client is made', () => {
  for (const job of ['merge', 'constructor', 'toString', '__proto__']) {
    assert.throws(() => codeClient(stubRaw().raw, job, BIND), /unknown code job/, job);
  }
});

const stoppedWith = (code) => (err) => err instanceof LiveStop && err.code === code;

test('a paused factory, or a lane switched off, stops every write of every job before it reaches the stub', async () => {
  const switches = [[{ FACTORY_PAUSED: '1' }, 'PAUSED'], [{ FACTORY_CODE: 'off' }, 'LANE_OFF'], [{ FACTORY_MODE: 'plan' }, 'LANE_OFF']];
  for (const [job, writes] of Object.entries(ALLOWED)) {
    for (const [vars, code] of switches) {
      for (const [method, path, body] of writes) {
        const { calls, raw } = stubRaw();
        Object.assign(raw.vars, vars);
        const c = codeClient(raw, job, BIND);
        await assert.rejects(c.req(method, path, body), stoppedWith(code), `${job} ${JSON.stringify(vars)} ${method} ${path}`);
        assert.equal(calls.length, 0, `${job} ${method} ${path}`);
      }
    }
  }
});

test('a pause set between two writes stops the second one', async () => {
  const { calls, raw } = stubRaw();
  const c = codeClient(raw, 'sweep', BIND);
  await c.req('POST', '/repos/{repo}/issues/5/comments', { body: 'a' });
  raw.vars.FACTORY_PAUSED = '1';
  await assert.rejects(c.req('POST', '/repos/{repo}/issues/5/comments', { body: 'b' }), stoppedWith('PAUSED'));
  assert.equal(calls.length, 1);
});

test('reads still pass while the factory is paused', async () => {
  const { calls, raw } = stubRaw();
  raw.vars.FACTORY_PAUSED = '1';
  const c = codeClient(raw, 'admit', BIND);
  await c.req('GET', '/repos/{repo}/issues/5');
  await c.gql('query { viewer { id } }', {});
  assert.equal(calls.length, 2);
});

test('a client made with bind() still checks before a write', async () => {
  const { calls, raw } = stubRaw();
  const c = codeClient(raw, 'admit', { issue: 5 }).bind({ statusId: 900 });
  raw.vars.FACTORY_PAUSED = '1';
  await assert.rejects(c.req('PATCH', '/repos/{repo}/issues/comments/900', { body: 'status' }), stoppedWith('PAUSED'));
  assert.equal(calls.length, 0);
});

test('a forbidden write while paused is still refused by the row check', async () => {
  const { calls, raw } = stubRaw();
  raw.vars.FACTORY_PAUSED = '1';
  const c = codeClient(raw, 'admit', BIND);
  await assert.rejects(c.req('POST', '/repos/{repo}/git/blobs', { content: 'x' }), refused);
  assert.equal(calls.length, 0);
});

test('a pull request this client closed may be reopened while paused, once', async () => {
  const { calls, raw } = stubRaw();
  const c = codeClient(raw, 'pr', BIND);
  await c.req('PATCH', '/repos/{repo}/pulls/7', { state: 'closed' });
  raw.vars.FACTORY_PAUSED = '1';
  await c.req('PATCH', '/repos/{repo}/pulls/7', { state: 'open' });
  await assert.rejects(c.req('PATCH', '/repos/{repo}/pulls/7', { state: 'open' }), stoppedWith('PAUSED'));
  assert.equal(calls.length, 2);
});

test('a reopen this client did not close is refused while paused', async () => {
  const { calls, raw } = stubRaw();
  raw.vars.FACTORY_PAUSED = '1';
  const c = codeClient(raw, 'pr', BIND);
  await assert.rejects(c.req('PATCH', '/repos/{repo}/pulls/7', { state: 'open' }), stoppedWith('PAUSED'));
  assert.equal(calls.length, 0);
});

test('a reopen that sets more than the state is refused while paused', async () => {
  const { calls, raw } = stubRaw();
  const c = codeClient(raw, 'pr', BIND);
  await c.req('PATCH', '/repos/{repo}/pulls/7', { state: 'closed' });
  raw.vars.FACTORY_PAUSED = '1';
  await assert.rejects(c.req('PATCH', '/repos/{repo}/pulls/7', { state: 'open', title: 't' }), stoppedWith('PAUSED'));
  assert.equal(calls.length, 1);
});

test('only the push probe passes its own check to codeClient', () => {
  const dir = fileURLToPath(new URL('../../cimmeria/', import.meta.url));
  const files = readdirSync(dir, { recursive: true })
    .filter((f) => String(f).endsWith('.mjs') && f !== join('code', 'client.mjs'));
  const passing = files.filter((f) => /codeClient\((?:[^()]|\([^()]*\))*\{[^{}]*\},\s*[^\s)]/.test(readFileSync(join(dir, f), 'utf8')));
  assert.deepEqual(passing, [join('code', 'probe.mjs')]);
});
