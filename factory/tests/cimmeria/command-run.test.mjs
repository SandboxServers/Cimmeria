// The /factory command runner (W4-12, D-FW46). Both tokens are fakes whose req() records each call; nothing reaches the
// network. Only triage writes: shadow and the refusals send GETs at most.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runCommand } from '../../cimmeria/command-run.mjs';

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

// The issues token knows an admin (chief), two approvers (boss maintain, read guest) and one open list; the variables
// token holds FACTORY_PAUSED.
function fakes(current = '0') {
  const raw = fakeToken('o/r', (m, p) => {
    if (m === 'GET' && p === '/repos/{repo}/collaborators/chief/permission') return { role_name: 'admin' };
    if (m === 'GET' && p === '/repos/{repo}/collaborators/boss/permission') return { role_name: 'maintain' };
    if (m === 'GET' && p === '/repos/{repo}/collaborators/guest/permission') return { role_name: 'read' };
    if (m === 'GET' && p.startsWith('/repos/{repo}/issues?')) {
      return [{ number: 5 }, { number: 6, pull_request: {} }, { number: 7 }, { number: 12 }];
    }
    return { id: 1 };
  });
  const vars = fakeToken('o/r', (m) => (m === 'GET' ? { name: 'FACTORY_PAUSED', value: current } : null));
  return { raw, vars };
}

// The base triage environment: a pause by an approver on issue 12. Each case overrides what it needs.
const env = (over = {}) => ({
  FACTORY_MODE: 'triage',
  FACTORY_BOT_LOGIN: process.env.FACTORY_BOT_LOGIN,
  ISSUE_NUMBER: '12',
  COMMENT_AUTHOR: 'boss',
  COMMENT_BODY: '/factory pause',
  GITHUB_RUN_ATTEMPT: '1',
  ...over,
});

// Runs the command with the fakes and collects the summary lines.
async function run(e, clients) {
  const logs = [];
  const result = await runCommand(e, { clients, log: (l) => logs.push(l) });
  return { result, logs };
}

const postsOf = (fake) => fake.calls.filter(([m]) => m === 'POST');

test('triage pause: sets FACTORY_PAUSED, posts a notice on each open opt-in issue, then replies on the command issue', async () => {
  const { raw, vars } = fakes('0');
  const { result } = await run(env(), { raw, vars });
  assert.deepEqual(vars.calls.filter(([m]) => m === 'PATCH'), [
    ['PATCH', '/repos/{repo}/actions/variables/FACTORY_PAUSED', { name: 'FACTORY_PAUSED', value: '1' }],
  ]);
  const notices = postsOf(raw).slice(0, 2);
  assert.deepEqual(notices.map(([, p]) => p), ['/repos/{repo}/issues/5/comments', '/repos/{repo}/issues/7/comments']);
  for (const [, , b] of notices) assert.ok(b.body.endsWith('notice paused -->'));
  assert.deepEqual(postsOf(raw).map(([, p]) => p), [
    '/repos/{repo}/issues/5/comments',
    '/repos/{repo}/issues/7/comments',
    '/repos/{repo}/issues/12/comments',
  ]);
  const last = raw.calls[raw.calls.length - 1];
  assert.equal(last[0], 'POST');
  assert.equal(last[1], '/repos/{repo}/issues/12/comments');
  assert.ok(last[2].body.endsWith('command-reply -->'));
  assert.ok(last[2].body.includes('now 1'));
  assert.deepEqual(result, { action: 'pause', exit: 0 });
});

test('triage resume with FACTORY_PAUSED already 0: no PATCH, one reply saying already 0', async () => {
  const { raw, vars } = fakes('0');
  const { result } = await run(env({ COMMENT_AUTHOR: 'chief', COMMENT_BODY: '/factory resume' }), { raw, vars });
  assert.equal(vars.calls.some(([m]) => m === 'PATCH'), false);
  assert.equal(postsOf(raw).length, 1);
  assert.ok(postsOf(raw)[0][2].body.includes('already 0'));
  assert.equal(result.action, 'already');
});

test('triage resume by an approver who is not admin: no PATCH, one reply saying Only a repository admin', async () => {
  const { raw, vars } = fakes('1');
  const { result } = await run(env({ COMMENT_BODY: '/factory resume' }), { raw, vars });
  assert.equal(vars.calls.some(([m]) => m === 'PATCH'), false);
  assert.equal(postsOf(raw).length, 1);
  assert.ok(postsOf(raw)[0][2].body.includes('Only a repository admin'));
  assert.deepEqual(result, { action: 'refused-resume', exit: 0 });
});

test('triage resume by an admin re-run (attempt 2) of the old comment: refused-resume, no PATCH', async () => {
  const { raw, vars } = fakes('1');
  const { result } = await run(env({ COMMENT_AUTHOR: 'chief', COMMENT_BODY: '/factory resume', GITHUB_RUN_ATTEMPT: '2' }), { raw, vars });
  assert.equal(vars.calls.some(([m]) => m === 'PATCH'), false);
  assert.deepEqual(result, { action: 'refused-resume', exit: 0 });
});

test('triage resume by an admin with no run attempt set: refused-resume, no PATCH', async () => {
  const { raw, vars } = fakes('1');
  const { result } = await run(env({ COMMENT_AUTHOR: 'chief', COMMENT_BODY: '/factory resume', GITHUB_RUN_ATTEMPT: undefined }), { raw, vars });
  assert.equal(vars.calls.some(([m]) => m === 'PATCH'), false);
  assert.deepEqual(result, { action: 'refused-resume', exit: 0 });
});

test('triage resume by an admin: the PATCH sets FACTORY_PAUSED to 0', async () => {
  const { raw, vars } = fakes('1');
  const { result } = await run(env({ COMMENT_AUTHOR: 'chief', COMMENT_BODY: '/factory resume' }), { raw, vars });
  assert.deepEqual(vars.calls.filter(([m]) => m === 'PATCH'), [
    ['PATCH', '/repos/{repo}/actions/variables/FACTORY_PAUSED', { name: 'FACTORY_PAUSED', value: '0' }],
  ]);
  assert.equal(result.action, 'resume');
});

test('triage pause by an approver who is not admin: the PATCH sets FACTORY_PAUSED to 1', async () => {
  const { raw, vars } = fakes('0');
  const { result } = await run(env(), { raw, vars });
  assert.deepEqual(vars.calls.filter(([m]) => m === 'PATCH'), [
    ['PATCH', '/repos/{repo}/actions/variables/FACTORY_PAUSED', { name: 'FACTORY_PAUSED', value: '1' }],
  ]);
  assert.equal(result.action, 'pause');
});

test('shadow resume by an approver who is not admin: refused-resume and nothing written', async () => {
  const { raw, vars } = fakes('1');
  const { result } = await run(env({ FACTORY_MODE: 'shadow', COMMENT_BODY: '/factory resume' }), { raw, vars });
  assert.ok(raw.calls.every(([m]) => m === 'GET'));
  assert.ok(vars.calls.every(([m]) => m === 'GET'));
  assert.deepEqual(result, { action: 'refused-resume', exit: 0 });
});

test('triage by a read-only collaborator: no PATCH, one refusal reply', async () => {
  const { raw, vars } = fakes('0');
  const { result } = await run(env({ COMMENT_AUTHOR: 'guest' }), { raw, vars });
  assert.equal(vars.calls.some(([m]) => m === 'PATCH'), false);
  assert.equal(postsOf(raw).length, 1);
  assert.ok(postsOf(raw)[0][2].body.includes('Refused'));
  assert.equal(result.action, 'refused-approver');
});

test('triage with no variables token: no PATCH, a reply telling the owner to set it by hand, exit 1', async () => {
  const { raw } = fakes('0');
  const { result } = await run(env(), { raw, vars: null });
  assert.equal(raw.calls.some(([m]) => m === 'PATCH'), false);
  assert.equal(postsOf(raw).length, 1);
  assert.ok(postsOf(raw)[0][2].body.includes('by hand'));
  assert.equal(result.exit, 1);
});

test('shadow pause: only GETs are sent, the action is dry-run, and the log says the token is absent', async () => {
  const { raw, vars } = fakes('0');
  const { result, logs } = await run(env({ FACTORY_MODE: 'shadow' }), { raw, vars });
  assert.ok(raw.calls.every(([m]) => m === 'GET'));
  assert.ok(vars.calls.every(([m]) => m === 'GET'));
  assert.equal(result.action, 'dry-run');
  assert.ok(logs.some((l) => l.includes('shadow, dry run')));
  const noToken = fakes('0');
  const { logs: absent } = await run(env({ FACTORY_MODE: 'shadow' }), { raw: noToken.raw, vars: null });
  assert.ok(absent.some((l) => l.includes('variables token absent')));
  assert.ok(noToken.raw.calls.every(([m]) => m === 'GET'));
});

test('shadow by a read-only collaborator: no write is sent and the action is refused-approver', async () => {
  const { raw, vars } = fakes('0');
  const { result } = await run(env({ FACTORY_MODE: 'shadow', COMMENT_AUTHOR: 'guest' }), { raw, vars });
  assert.ok(raw.calls.every(([m]) => m === 'GET'));
  assert.equal(vars.calls.length, 0);
  assert.deepEqual(result, { action: 'refused-approver', exit: 0 });
});

test('shadow with an unknown command: no write is sent and the action is unknown', async () => {
  const { raw, vars } = fakes('0');
  const { result } = await run(env({ FACTORY_MODE: 'shadow', COMMENT_BODY: '/factory status' }), { raw, vars });
  assert.ok(raw.calls.every(([m]) => m === 'GET'));
  assert.deepEqual(result, { action: 'unknown', exit: 0 });
});

test('mode off: exit 1 and no call at all', async () => {
  const { raw, vars } = fakes('0');
  const { result, logs } = await run(env({ FACTORY_MODE: 'off' }), { raw, vars });
  assert.equal(result.exit, 1);
  assert.equal(raw.calls.length + vars.calls.length, 0);
  assert.ok(logs.some((l) => l.includes('refused in mode off')));
});

test('triage with an unknown command: one reply saying Unknown', async () => {
  const { raw, vars } = fakes('0');
  const { result } = await run(env({ COMMENT_BODY: '/factory status' }), { raw, vars });
  assert.equal(vars.calls.some(([m]) => m === 'PATCH'), false);
  assert.equal(postsOf(raw).length, 1);
  assert.ok(postsOf(raw)[0][2].body.includes('Unknown'));
  assert.equal(result.action, 'unknown');
});

test('a non-numeric issue number: exit 1 and no call', async () => {
  const { raw, vars } = fakes('0');
  const { result } = await run(env({ ISSUE_NUMBER: 'x' }), { raw, vars });
  assert.equal(result.exit, 1);
  assert.equal(raw.calls.length + vars.calls.length, 0);
});

test('a failed notice is reported and the rest still go out', async () => {
  const { vars } = fakes('0');
  const raw = fakeToken('o/r', (m, p) => {
    if (m === 'GET' && p === '/repos/{repo}/collaborators/boss/permission') return { role_name: 'maintain' };
    if (m === 'GET' && p.startsWith('/repos/{repo}/issues?')) return [{ number: 5 }, { number: 7 }];
    if (m === 'POST' && p === '/repos/{repo}/issues/5/comments') throw new Error('boom');
    return { id: 1 };
  });
  const { result, logs } = await run(env(), { raw, vars });
  assert.ok(logs.some((l) => l.includes('notice on #5 failed: boom')));
  assert.ok(raw.calls.some(([m, p]) => m === 'POST' && p === '/repos/{repo}/issues/7/comments'));
  const last = raw.calls[raw.calls.length - 1];
  assert.equal(last[1], '/repos/{repo}/issues/12/comments');
  assert.ok(last[2].body.includes('Posted 1 notice'));
  assert.deepEqual(result, { action: 'pause', exit: 0 });
});

test('a failed variables GET is replied as a by hand case and does not reject', async () => {
  const { raw } = fakes('0');
  const vars = fakeToken('o/r', () => {
    throw new Error('403');
  });
  const { result } = await run(env(), { raw, vars });
  assert.equal(raw.calls.some(([m]) => m === 'PATCH'), false);
  assert.ok(postsOf(raw).at(-1)[2].body.includes('by hand'));
  assert.equal(result.exit, 1);
});

test('a failed opt-in list GET after the PATCH still replies done with 0 notices', async () => {
  const { vars } = fakes('0');
  const raw = fakeToken('o/r', (m, p) => {
    if (m === 'GET' && p === '/repos/{repo}/collaborators/boss/permission') return { role_name: 'maintain' };
    if (m === 'GET' && p.startsWith('/repos/{repo}/issues?')) throw new Error('500');
    return { id: 1 };
  });
  const { result } = await run(env(), { raw, vars });
  assert.equal(vars.calls.filter(([m]) => m === 'PATCH').length, 1);
  const last = raw.calls[raw.calls.length - 1];
  assert.equal(last[1], '/repos/{repo}/issues/12/comments');
  assert.ok(last[2].body.includes('Posted 0 notice'));
  assert.deepEqual(result, { action: 'pause', exit: 0 });
});
