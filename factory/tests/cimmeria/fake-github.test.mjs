// Offline GitHub (C6, FR-18) and the execute coverage: every op the donor `execute` supports, run
// through guard(fake, shadow). A write that escapes classification throws OP_NOT_ALLOWED here.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGitHub, FakeGitHubMiss, applyMutation } from '../../cimmeria/fake-github.mjs';
import { guard } from '../../cimmeria/guard.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { execute } from '../../lib/github.mjs';

const state = () => ({
  repo: 'fixture/cimmeria',
  issues: {
    12: { title: 'T', body: 'B', user: { login: 'u', type: 'User' }, labels: ['factory:opt-in'], state: 'open',
      comments: [{ id: 1, user: { login: 'u' }, body: 'hello' }],
      events: [{ event: 'labeled', label: { name: 'factory:opt-in' }, actor: { login: 'boss' } }] },
  },
  permissions: { boss: 'maintain' },
  pulls: {},
  labels: ['kind:bug'],
});

test('each GET route answers from state, in both path forms', async () => {
  const gh = createFakeGitHub(state());
  assert.equal((await gh.req('GET', '/repos/{repo}/issues/12')).title, 'T');
  assert.equal((await gh.req('GET', '/repos/fixture/cimmeria/issues/12')).labels[0].name, 'factory:opt-in');
  assert.equal((await gh.paged('/repos/{repo}/issues/12/comments?per_page=100'))[0].created_at, '2026-01-01T00:00:00Z');
  assert.equal((await gh.paged('/repos/{repo}/issues/12/events'))[0].actor.login, 'boss');
  assert.equal((await gh.paged('/repos/{repo}/issues/12/labels')).length, 1);
  assert.equal((await gh.req('GET', '/repos/{repo}/collaborators/boss/permission')).role_name, 'maintain');
  await assert.rejects(gh.req('GET', '/repos/{repo}/collaborators/nobody/permission'), /404/);
  assert.deepEqual(await gh.req('GET', '/repos/{repo}/pulls?state=open'), []);
  assert.deepEqual((await gh.paged('/repos/{repo}/labels')).map((l) => l.name), ['kind:bug']);
  gh.state.pulls = { 5: { head: { ref: 'b' }, files: [{ filename: 'a.txt' }], reviews: [{ id: 9 }] } };
  assert.equal((await gh.req('GET', '/repos/{repo}/pulls/5')).number, 5);
  assert.equal((await gh.paged('/repos/{repo}/pulls/5/files'))[0].filename, 'a.txt');
  assert.equal((await gh.paged('/repos/{repo}/pulls/5/reviews'))[0].id, 9);
  assert.equal(gh.log.reads.length, 12);
});

test('the list routes filter by state, and pulls by head and base', async () => {
  const s = state();
  s.pulls = {
    5: { head: { ref: 'factory/issue-12' } },
    6: { head: { ref: 'factory/docs' }, state: 'closed' },
    7: { head: { ref: 'factory/docs' } },
  };
  s.issues[13] = { title: 'closed one', state: 'closed' };
  const gh = createFakeGitHub(s);
  const nums = (xs) => xs.map((x) => x.number);
  assert.deepEqual(nums(await gh.paged('/repos/{repo}/pulls?state=open&head=fixture:factory/docs')), [7]);
  assert.deepEqual(nums(await gh.paged('/repos/{repo}/pulls?state=all&head=fixture:factory/docs')), [6, 7]);
  assert.deepEqual(nums(await gh.paged('/repos/{repo}/pulls')), [5, 7]);
  assert.deepEqual(nums(await gh.paged('/repos/{repo}/pulls?state=all')), [5, 6, 7]);
  assert.deepEqual(nums(await gh.paged('/repos/{repo}/pulls?state=open&base=dev')), []);
  assert.deepEqual(nums(await gh.paged('/repos/{repo}/issues')), [12]);
  assert.deepEqual(nums(await gh.paged('/repos/{repo}/issues?state=all')), [12, 13]);
});

test('a PR answers on /issues/{n} with pull_request set', async () => {
  const s = state();
  s.pulls = { 5: { title: 'PR', head: { ref: 'b' }, comments: [{ id: 3, user: { login: 'u' }, body: 'pr talk' }] } };
  const gh = createFakeGitHub(s);
  const pr = await gh.req('GET', '/repos/{repo}/issues/5');
  assert.equal(pr.title, 'PR');
  assert.ok(pr.pull_request);
  assert.equal((await gh.paged('/repos/{repo}/issues/5/comments'))[0].body, 'pr talk');
});

test('a comment or label on a PR, written through /issues/{n}, is edited, deleted and removed like an issue', async () => {
  const s = state();
  s.pulls = { 5: { title: 'PR', head: { ref: 'b' }, comments: [{ id: 7, user: { login: 'u' }, body: 'a' }], labels: ['x'] } };
  const gh = createFakeGitHub(s);
  await gh.req('PATCH', '/repos/{repo}/issues/comments/7', { body: 'b' });
  assert.equal((await gh.paged('/repos/{repo}/issues/5/comments'))[0].body, 'b');
  await gh.req('DELETE', '/repos/{repo}/issues/comments/7');
  assert.deepEqual(await gh.paged('/repos/{repo}/issues/5/comments'), []);
  assert.deepEqual(await gh.req('DELETE', '/repos/{repo}/issues/5/labels/x'), []);
});

test('gql logs a mutation as a write wherever the keyword sits', async () => {
  const s = state();
  s.gql = [{ match: 'mutation', data: {} }];
  const gh = createFakeGitHub(s);
  const reads = gh.log.reads.length;
  await gh.gql(',mutation { x }');
  assert.equal(gh.log.writes.length, 1);
  assert.equal(gh.log.reads.length, reads);
});

test('a comment the fake applies is the factory bot, and a write to a missing number is a 404', async () => {
  process.env.FACTORY_BOT_LOGIN = 'fac-bot';
  const gh = createFakeGitHub(state());
  await gh.req('POST', '/repos/{repo}/issues/12/comments', { body: 'bot says' });
  const last = (await gh.paged('/repos/{repo}/issues/12/comments')).at(-1);
  assert.equal(last.user.login, 'fac-bot');
  assert.equal(last.user.type, 'Bot');
  await assert.rejects(gh.req('POST', '/repos/{repo}/issues/999/comments', { body: 'x' }), /404/);
  await assert.rejects(gh.req('POST', '/repos/{repo}/issues/999/labels', { labels: ['kind:bug'] }), /404/);
});

test('gql answers a query from state.gql and refuses an unmatched one', async () => {
  const s = state();
  s.gql = [{ match: 'viewer', data: { viewer: { login: 'x' } } }];
  const gh = createFakeGitHub(s);
  assert.deepEqual(await gh.gql('query { viewer { login } }'), { viewer: { login: 'x' } });
  await assert.rejects(gh.gql('query { other }'), FakeGitHubMiss);
});

test('an unknown GET or GraphQL query throws FakeGitHubMiss', async () => {
  const gh = createFakeGitHub(state());
  await assert.rejects(gh.req('GET', '/repos/{repo}/issues/404'), FakeGitHubMiss);
  await assert.rejects(gh.req('GET', '/repos/{repo}/branches'), /FakeGitHubMiss: GET \/repos\/\{repo\}\/branches/);
  await assert.rejects(gh.gql('query { x }'), FakeGitHubMiss);
});

test('writes are logged and applied with deterministic ids', async () => {
  const run = async () => {
    const gh = createFakeGitHub(state());
    const c1 = await gh.req('POST', '/repos/{repo}/issues/12/comments', { body: 'a' });
    const c2 = await gh.req('POST', '/repos/{repo}/issues/12/comments', { body: 'b' });
    await gh.req('POST', '/repos/{repo}/issues/12/labels', { labels: ['kind:bug'] });
    await gh.req('DELETE', '/repos/{repo}/issues/12/labels/factory%3Aopt-in');
    const made = await gh.req('POST', '/repos/{repo}/issues', { title: 'n' });
    return { gh, ids: [c1.id, c2.id, made.number] };
  };
  const { gh, ids } = await run();
  assert.deepEqual(ids, [1000, 1001, 100]);
  assert.deepEqual((await run()).ids, ids);
  assert.deepEqual(gh.log.writes.map((w) => w.method), ['POST', 'POST', 'POST', 'DELETE', 'POST']);
  const issue = await gh.req('GET', '/repos/{repo}/issues/12');
  assert.deepEqual(issue.labels.map((l) => l.name), ['kind:bug']);
  assert.equal((await gh.paged('/repos/{repo}/issues/12/comments')).length, 3);
});

// A state rich enough that every effect gets as far as its write.
function execState() {
  const s = state();
  s.pulls = {
    5: { head: { ref: 'factory/issue-12' }, body: 'Refs #12', files: [{ filename: 'a.txt', sha: 's', patch: '@@ -1 +1 @@\n-a\n+b' }],
      reviews: [{ id: 9, state: 'CHANGES_REQUESTED', user: { login: 'fac-bot' }, body: 'agent=code-reviewer' }] },
    6: { head: { ref: 'factory/docs' }, user: { login: 'fac-bot' }, state: 'open' },
  };
  s.gql = [
    { match: 'reviewThreads', data: { repository: { pullRequest: { reviewThreads: { pageInfo: { hasNextPage: false }, nodes: [
      { id: 'T1', isResolved: false, path: 'a.txt', line: 1, comments: { nodes: [{ databaseId: 77, author: { login: 'fac-bot' }, body: 'finding\n<sub>Found by: code-reviewer</sub>' }] } },
    ] } } } } },
    { match: 'resolveReviewThread', data: { resolveReviewThread: { thread: { id: 'T1', isResolved: true } } } },
  ];
  return s;
}

const EFFECTS = [
  { op: 'comment', issue: 12, body: 'c' },
  { op: 'updateComment', id: 1, body: 'u' },
  { op: 'deleteComment', id: 1 },
  { op: 'addLabels', issue: 12, labels: ['kind:bug'] },
  { op: 'removeLabel', issue: 12, label: 'kind:bug' },
  { op: 'close', issue: 12, reason: 'completed' },
  { op: 'createIssue', title: 't', body: 'b', labels: [] },
  { op: 'createPr', head: 'factory/issue-12', base: 'main', title: 't', body: 'b', issue: 12 },
  { op: 'updatePrBody', pr: 5, issue: 12, closes: true },
  { op: 'closePr', pr: 6, keep: 7, head: 'factory/docs', body: 'dup' },
  { op: 'recordNits', items: [{ path: 'a', text: 'n' }] },
  { op: 'review', pr: 5, commitId: 'abc', event: 'COMMENT', body: 'r', comments: [] },
  { op: 'note', message: 'hi' },
  { op: 'replyThread', pr: 5, threadId: 'T1', body: 'rep' },
  { op: 'resolveThread', pr: 5, threadId: 'T1', agent: 'code-reviewer', evidence: 'ok' },
  { op: 'dismissReviews', pr: 5, by: 'fac-bot', agent: 'code-reviewer', message: 'm' },
  { op: 'requestReviewers', pr: 5, reviewers: ['x'] },
  { op: 'status', pr: 5, sha: 'abc123', state: 'success', context: 'c', description: 'd', targetUrl: 'http://x.invalid' },
  { op: 'draftRelease', tag: 'v1', name: 'v1', body: 'b' },
  { op: 'dispatch', type: 'x', payload: {} },
];

test('execute: no write of any supported op escapes classification', async () => {
  process.env.FACTORY_BOT_LOGIN = 'fac-bot';
  const policy = loadPolicy({ FACTORY_MODE: 'shadow', FACTORY_BOT_LOGIN: 'fac-bot' });
  const written = new Map();
  for (const effect of EFFECTS) {
    const fake = createFakeGitHub(execState());
    const g = guard(fake, policy, { onWrite: (w) => written.set(`${effect.op}:${w.op}`, w) });
    try { await execute(g, [{ ...effect }]); }
    catch (err) { assert.notEqual(err.code, 'OP_NOT_ALLOWED', `${effect.op}: ${err.message}`); assert.notEqual(err.name, 'PolicyRejection', `${effect.op}: ${err.message}`); }
    assert.equal(fake.log.writes.length, 0, `${effect.op}: shadow must not forward a write`);
  }
  // Each write-capable effect reached the guard under the op the table names for it.
  const want = ['comment:comment', 'updateComment:updateComment', 'deleteComment:deleteComment', 'addLabels:addLabels',
    'removeLabel:removeLabel', 'close:editIssue', 'createIssue:createIssue', 'createPr:createPr', 'updatePrBody:editPr',
    'closePr:editPr', 'review:review', 'replyThread:replyThread', 'resolveThread:graphqlMutation', 'dismissReviews:dismissReview',
    'requestReviewers:requestReviewers', 'status:status', 'draftRelease:release', 'dispatch:dispatch', 'recordNits:createIssue'];
  for (const k of want) assert.ok(written.has(k), `missing write ${k}; saw ${[...written.keys()].join(', ')}`);
});

test('C6a: events get an id and created_at by index', async () => {
  const gh = createFakeGitHub({ issues: { 12: { events: [{ event: 'labeled' }, { event: 'unlabeled' }] } } });
  const ev = await gh.req('GET', '/repos/{repo}/issues/12/events');
  assert.deepEqual(ev.map((e) => [e.id, e.created_at]), [[1, '2026-01-01T00:00:00Z'], [2, '2026-01-01T00:00:01Z']]);
});

test('C6a: a variable is served as { name, value }; a missing one is a 404 and variablesError a 500', async () => {
  const gh = createFakeGitHub({ variables: { FACTORY_PAUSED: '1' } });
  assert.deepEqual(await gh.req('GET', '/repos/{repo}/actions/variables/FACTORY_PAUSED'), { name: 'FACTORY_PAUSED', value: '1' });
  await assert.rejects(gh.req('GET', '/repos/{repo}/actions/variables/MISSING'), /GET \/repos\/\{repo\}\/actions\/variables\/MISSING -> 404: Not Found/);
  gh.state.variablesError = true;
  await assert.rejects(gh.req('GET', '/repos/{repo}/actions/variables/FACTORY_PAUSED'), /GET \/repos\/\{repo\}\/actions\/variables\/FACTORY_PAUSED -> 500: fixture failure/);
});

test('C6a: failWrites throws on the nth write of an op and leaves state unchanged', async () => {
  const state = { issues: { 12: { labels: ['a'] } }, failWrites: [{ op: 'addLabels', nth: 1 }] };
  const gh = createFakeGitHub(state);
  await assert.rejects(gh.req('POST', '/repos/{repo}/issues/12/labels', { labels: ['b'] }), /POST \/repos\/\{repo\}\/issues\/12\/labels -> 502: fixture failure/);
  assert.deepEqual(state.issues[12].labels, ['a']);
  await gh.req('POST', '/repos/{repo}/issues/12/labels', { labels: ['b'] });
  assert.deepEqual(state.issues[12].labels, ['a', 'b']);
  const edit = createFakeGitHub({ issues: { 12: {} }, failWrites: [{ op: 'editIssue', nth: 1 }] });
  await assert.rejects(edit.req('PATCH', '/repos/{repo}/issues/12', { state: 'closed' }), /-> 502: fixture failure/);
  assert.equal(edit.state.issues[12].state, undefined);
});

test('C6a: comment ids never collide across fake writes and applyMutation', async () => {
  const state = { issues: { 12: {} } };
  const gh = createFakeGitHub(state);
  const ids = [(await gh.req('POST', '/repos/{repo}/issues/12/comments', { body: 'a' })).id];
  applyMutation(state, { op: 'comment', issue: 12, login: 'fixture-writer', type: 'User', body: 'b' });
  ids.push(state.issues[12].comments.at(-1).id);
  ids.push((await gh.req('POST', '/repos/{repo}/issues/12/comments', { body: 'c' })).id);
  assert.equal(new Set(ids).size, 3);
});

test('C6a: each write is stamped by its log position, and upload and gql writes too', async () => {
  const gh = createFakeGitHub({ issues: { 12: {} }, gql: [{ match: 'addComment', data: {} }] });
  await gh.req('POST', '/repos/{repo}/issues/12/labels', { labels: ['a'] });
  await gh.req('POST', '/repos/{repo}/issues/12/comments', { body: 'x' });
  assert.deepEqual(gh.log.writes.map((w) => w.created_at), ['2026-01-01T01:00:01Z', '2026-01-01T01:00:02Z']);
  assert.equal((await gh.req('GET', '/repos/{repo}/issues/12/comments')).at(-1).created_at, '2026-01-01T01:00:02Z');
  await gh.upload('https://uploads.invalid/x', 'a.txt');
  await gh.gql('mutation { addComment { id } }', {});
  assert.deepEqual(gh.log.writes.slice(2).map((w) => w.created_at), ['2026-01-01T01:00:03Z', '2026-01-01T01:00:04Z']);
});

test('C6a: each logged write says whether it changed anything', async () => {
  const gh = createFakeGitHub({ issues: { 12: { labels: ['kind:bug'] } } });
  await gh.req('POST', '/repos/{repo}/issues/12/labels', { labels: ['kind:bug'] });
  await gh.req('POST', '/repos/{repo}/issues/12/labels', { labels: ['factory:opt-in'] });
  await gh.req('DELETE', '/repos/{repo}/issues/12/labels/kind:bug');
  await gh.req('POST', '/repos/{repo}/issues/12/comments', { body: 'x' });
  assert.deepEqual(gh.log.writes.map((w) => w.effective), [false, true, true, true]);
});

test('C6a: applyMutation applies each op to fixture state', () => {
  const s = { issues: { 12: { labels: [], events: [] } }, variables: {} };
  applyMutation(s, { op: 'label', issue: 12, name: 'factory:opt-in', actor: 'fixture-maintainer' });
  assert.deepEqual(s.issues[12].labels, ['factory:opt-in']);
  assert.equal(s.issues[12].events.length, 1);
  applyMutation(s, { op: 'label', issue: 12, name: 'kind:bug', actor: 'fixture-maintainer', history: false });
  assert.deepEqual(s.issues[12].labels, ['factory:opt-in', 'kind:bug']);
  assert.equal(s.issues[12].events.length, 1);
  applyMutation(s, { op: 'unlabel', issue: 12, name: 'kind:bug', actor: 'fixture-maintainer' });
  assert.deepEqual(s.issues[12].labels, ['factory:opt-in']);
  assert.equal(s.issues[12].events.at(-1).event, 'unlabeled');
  applyMutation(s, { op: 'variable', name: 'FACTORY_PAUSED', value: '1' });
  assert.equal(s.variables.FACTORY_PAUSED, '1');
  applyMutation(s, { op: 'variable', name: 'FACTORY_PAUSED', value: null });
  assert.equal('FACTORY_PAUSED' in s.variables, false);
  applyMutation(s, { op: 'body', issue: 12, body: 'new' });
  assert.equal(s.issues[12].body, 'new');
  applyMutation(s, { op: 'comment', issue: 12, login: 'fixture-writer', type: 'User', body: 'hi' });
  assert.deepEqual(s.issues[12].comments.map((c) => [c.user.login, c.user.type, c.body]), [['fixture-writer', 'User', 'hi']]);
});
