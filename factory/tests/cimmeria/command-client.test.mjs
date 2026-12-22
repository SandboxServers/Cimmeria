// The /factory command's allowlisted requests (W4-11, D-FW46). Each token is a fake object whose req() records the call;
// nothing reaches the network. Triage may write; shadow and every other mode send only GET.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAUSED_PATH, commandClient, openCommandClients } from '../../cimmeria/command-client.mjs';

// A fake token: records each [method, path, body] and answers with reply(method, path, body).
function fakeToken(repo, reply = () => ({})) {
  const calls = [];
  return {
    repo,
    calls,
    req: async (m, p, b) => {
      calls.push([m, p, b]);
      return reply(m, p, b);
    },
  };
}

const PERMISSION = '/repos/{repo}/collaborators/a/permission';
const COMMENT = '/repos/{repo}/issues/12/comments';

test('triage: the issues token reads a permission and comments; the variables token reads and sets FACTORY_PAUSED', async () => {
  const raw = fakeToken('o/r');
  const vars = fakeToken('o/r');
  const gh = commandClient(raw, vars, { mode: 'triage' });
  await gh.req('GET', PERMISSION);
  await gh.req('POST', COMMENT, { body: 'hi' });
  assert.deepEqual(raw.calls, [['GET', PERMISSION, undefined], ['POST', COMMENT, { body: 'hi' }]]);
  await gh.req('GET', PAUSED_PATH);
  await gh.req('PATCH', PAUSED_PATH, { name: 'FACTORY_PAUSED', value: '1' });
  assert.deepEqual(vars.calls, [
    ['GET', PAUSED_PATH, undefined],
    ['PATCH', PAUSED_PATH, { name: 'FACTORY_PAUSED', value: '1' }],
  ]);
  assert.equal(raw.calls.length, 2);
});

test('triage: the open issues list is refused', async () => {
  // Guard: a revert allows the read.
  const raw = fakeToken('o/r');
  const gh = commandClient(raw, fakeToken('o/r'), { mode: 'triage' });
  await assert.rejects(gh.req('GET', '/repos/{repo}/issues?state=open&labels=opt-in&per_page=100'), /is not allowed/);
  assert.equal(raw.calls.length, 0);
});

test('triage: a PATCH of FACTORY_PAUSED with a value other than 0 or 1, or an extra key, throws', async () => {
  const vars = fakeToken('o/r');
  const gh = commandClient(fakeToken('o/r'), vars, { mode: 'triage' });
  await assert.rejects(gh.req('PATCH', PAUSED_PATH, { name: 'FACTORY_PAUSED', value: '2' }), /refused FACTORY_PAUSED body/);
  await assert.rejects(gh.req('PATCH', PAUSED_PATH, { name: 'FACTORY_PAUSED', value: '1', extra: true }), /refused FACTORY_PAUSED body/);
  assert.equal(vars.calls.length, 0);
});

test('triage: with no variables token, a GET of FACTORY_PAUSED throws', async () => {
  const raw = fakeToken('o/r');
  const gh = commandClient(raw, null, { mode: 'triage' });
  await assert.rejects(gh.req('GET', PAUSED_PATH), /no variables token/);
  assert.equal(raw.calls.length, 0);
});

test('triage: a PATCH of an issue, a DELETE of a comment and a review POST all throw', async () => {
  const raw = fakeToken('o/r');
  const vars = fakeToken('o/r');
  const gh = commandClient(raw, vars, { mode: 'triage' });
  await assert.rejects(gh.req('PATCH', '/repos/{repo}/issues/12', { state: 'closed' }), /is not allowed/);
  await assert.rejects(gh.req('DELETE', '/repos/{repo}/issues/comments/9'), /is not allowed/);
  await assert.rejects(gh.req('POST', '/repos/{repo}/pulls/3/reviews', { event: 'APPROVE' }), /is not allowed/);
  assert.equal(raw.calls.length, 0);
  assert.equal(vars.calls.length, 0);
});

test('shadow: a comment POST is refused before either token is called', async () => {
  const raw = fakeToken('o/r');
  const vars = fakeToken('o/r');
  const gh = commandClient(raw, vars, { mode: 'shadow' });
  await assert.rejects(gh.req('POST', COMMENT, { body: 'hi' }), /POST refused in mode shadow/);
  assert.equal(raw.calls.length, 0);
  assert.equal(vars.calls.length, 0);
});

test('shadow: a permission GET goes to the issues token', async () => {
  const raw = fakeToken('o/r');
  const gh = commandClient(raw, fakeToken('o/r'), { mode: 'shadow' });
  await gh.req('GET', PERMISSION);
  assert.equal(raw.calls.length, 1);
  assert.equal(raw.calls[0][0], 'GET');
});

test('openCommandClients: without FACTORY_VARIABLES_TOKEN the variables token is null', () => {
  const had = Object.prototype.hasOwnProperty.call(process.env, 'GITHUB_REPOSITORY');
  const before = process.env.GITHUB_REPOSITORY;
  process.env.GITHUB_REPOSITORY = 'o/r';
  try {
    const clients = openCommandClients({ GH_TOKEN: 't', GITHUB_REPOSITORY: 'o/r' });
    assert.equal(clients.vars, null);
    assert.equal(clients.raw.repo, 'o/r');
  } finally {
    if (had) process.env.GITHUB_REPOSITORY = before;
    else delete process.env.GITHUB_REPOSITORY;
  }
});
