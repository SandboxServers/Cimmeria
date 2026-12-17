// GitHub write guard (C5, FR-18). Removing a WRITE_ROUTES row fails the classification table and
// the fake-github execute coverage; removing the triage checks fails the forwarding cases.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyWrite, guard, WRITE_ROUTES } from '../../cimmeria/guard.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { THREADS_QUERY } from '../../lib/github.mjs';

// One concrete path per row, in the order the table lists them.
const CASES = [
  ['POST', '/issues/12/comments', 'comment'],
  ['PATCH', '/issues/comments/55', 'updateComment'],
  ['DELETE', '/issues/comments/55', 'deleteComment'],
  ['POST', '/issues/12/labels', 'addLabels'],
  ['DELETE', '/issues/12/labels/kind%3Abug', 'removeLabel'],
  ['PATCH', '/issues/12', 'editIssue'],
  ['POST', '/issues', 'createIssue'],
  ['POST', '/pulls', 'createPr'],
  ['PATCH', '/pulls/3', 'editPr'],
  ['POST', '/pulls/3/reviews', 'review'],
  ['PUT', '/pulls/3/reviews/9/dismissals', 'dismissReview'],
  ['POST', '/pulls/3/requested_reviewers', 'requestReviewers'],
  ['POST', '/statuses/abc123', 'status'],
  ['POST', '/dispatches', 'dispatch'],
  ['POST', '/releases', 'release'],
  ['POST', '/labels', 'createLabel'],
  ['POST', '/pulls/3/comments/77/replies', 'replyThread'],
];

test('every WRITE_ROUTES row classifies, in both path forms', () => {
  assert.deepEqual([...new Set(CASES.map((c) => c[2]))].sort(), WRITE_ROUTES.map((r) => r.op).sort());
  for (const [method, tail, op] of CASES) {
    assert.equal(classifyWrite(method, `/repos/{repo}${tail}`), op, `{repo} ${method} ${tail}`);
    assert.equal(classifyWrite(method, `/repos/acme/widgets${tail}`), op, `owner/name ${method} ${tail}`);
  }
});

test('unclassified methods and paths are null', () => {
  assert.equal(classifyWrite('PUT', '/repos/{repo}/pulls/3/merge'), null);
  assert.equal(classifyWrite('DELETE', '/repos/{repo}/issues/12'), null);
  assert.equal(classifyWrite('POST', 'https://evil.invalid/repos/a/b/issues'), null);
});

const mkGh = () => {
  const calls = [];
  return {
    calls, repo: 'o/r',
    req: async (m, p, b) => { calls.push([m, p, b]); return { id: 1 }; },
    paged: async (p) => { calls.push(['GET', p]); return []; },
    gql: async (q) => { calls.push(['gql', q]); return {}; },
    upload: async () => { calls.push(['upload']); return {}; },
  };
};
const pol = (mode) => loadPolicy({ FACTORY_MODE: mode, FACTORY_BOT_LOGIN: 'fac-bot' });
const rejects = (p, code) => assert.rejects(p, (e) => e.name === 'PolicyRejection' && e.code === code);

test('an unknown write throws OP_NOT_ALLOWED, in shadow and triage', async () => {
  for (const mode of ['shadow', 'triage']) {
    const gh = mkGh();
    const g = guard(gh, pol(mode), { subject: { number: 12 } });
    await rejects(g.req('PUT', '/repos/{repo}/pulls/3/merge', {}), 'OP_NOT_ALLOWED');
    assert.equal(gh.calls.length, 0);
  }
});

test('mode off refuses every write and reads still pass', async () => {
  const gh = mkGh();
  const g = guard(gh, pol('off'));
  await rejects(g.req('POST', '/repos/{repo}/issues/1/comments', { body: 'x' }), 'MODE_OFF');
  await g.req('GET', '/repos/{repo}/issues/1');
  assert.equal(gh.calls.length, 1);
});

test('shadow records and does not forward', async () => {
  const gh = mkGh();
  const seen = [];
  const g = guard(gh, pol('shadow'), { onWrite: (w) => seen.push(w) });
  const out = await g.req('POST', '/repos/{repo}/issues/99/comments', { body: 'hi' });
  assert.deepEqual(out, { id: 0, number: 0, shadow: true });
  assert.deepEqual(seen, [{ method: 'POST', path: '/repos/{repo}/issues/99/comments', body: { body: 'hi' }, op: 'comment', sent: false }]);
  await g.gql('mutation { x }', {});
  assert.equal(seen[1].op, 'graphqlMutation');
  await g.req('GET', '/repos/{repo}/issues/99');
  await g.gql('query { y }', {});
  assert.deepEqual(gh.calls.map((c) => c[0]), ['GET', 'gql']); // only the reads reached the client
});

test('triage forwards a comment on the subject and records it as sent', async () => {
  const gh = mkGh();
  const seen = [];
  const g = guard(gh, pol('triage'), { subject: { number: 12 }, onWrite: (w) => seen.push(w) });
  await g.req('POST', '/repos/{repo}/issues/12/comments', { body: 'hi' });
  await g.req('POST', '/repos/o/r/issues/12/labels', { labels: ['kind:bug', 'needs-spec'] });
  assert.equal(gh.calls.length, 2);
  assert.deepEqual(seen.map((w) => w.sent), [true, true]);
});

test('FR-33.3: triage forwards updateComment only for the subject claim comment, refuses another comment', async () => {
  const gh = mkGh();
  const g = guard(gh, pol('triage'), { subject: { number: 12, claim: { id: 11 } } });
  await g.req('PATCH', '/repos/{repo}/issues/comments/11', { body: 'done' });
  assert.equal(gh.calls.length, 1);
  await rejects(g.req('PATCH', '/repos/{repo}/issues/comments/10', { body: 'x' }), 'OP_NOT_ALLOWED');
  const bare = guard(mkGh(), pol('triage'), { subject: { number: 12 } });
  await rejects(bare.req('PATCH', '/repos/{repo}/issues/comments/11', { body: 'x' }), 'OP_NOT_ALLOWED');
  assert.equal(gh.calls.length, 1);
});

test('N4 triage refuses a PATCH of another comment whose query ends with the own claim id', async () => {
  const gh = mkGh();
  const g = guard(gh, pol('triage'), { subject: { number: 12, claim: { id: 11 } } });
  await rejects(g.req('PATCH', '/repos/{repo}/issues/comments/55?a=/issues/comments/11', { body: 'x' }), 'OP_NOT_ALLOWED');
  assert.equal(gh.calls.length, 0);
});

test('triage refuses another issue, a disallowed label, a disallowed op and upload', async () => {
  const gh = mkGh();
  const g = guard(gh, pol('triage'), { subject: { number: 12 } });
  await rejects(g.req('POST', '/repos/{repo}/issues/13/comments', { body: 'x' }), 'OP_NOT_ALLOWED');
  await rejects(g.req('POST', '/repos/{repo}/issues/12/labels', { labels: ['factory:opt-in'] }), 'LABEL_NOT_ALLOWED');
  await rejects(g.req('DELETE', '/repos/{repo}/issues/12/labels/factory%3Aopt-in'), 'LABEL_NOT_ALLOWED');
  await rejects(g.req('PATCH', '/repos/{repo}/issues/12', { state: 'closed' }), 'OP_NOT_ALLOWED');
  await rejects(g.req('POST', '/repos/{repo}/pulls', {}), 'OP_NOT_ALLOWED');
  await rejects(g.upload('u', 'a', Buffer.from('x'), 'text/plain'), 'OP_NOT_ALLOWED');
  assert.equal(gh.calls.length, 0);
});

test('C14: removeLabel of an unowned label and addLabels of an unaddable one are LABEL_NOT_ALLOWED', async () => {
  const gh = mkGh();
  const g = guard(gh, pol('triage'), { subject: { number: 12 } });
  await rejects(g.req('DELETE', '/repos/{repo}/issues/12/labels/area%3Ax'), 'LABEL_NOT_ALLOWED');
  await rejects(g.req('POST', '/repos/{repo}/issues/12/labels', { labels: ['area:x'] }), 'LABEL_NOT_ALLOWED');
  await rejects(g.req('POST', '/repos/{repo}/issues/12/labels', { labels: ['kind:content'] }), 'LABEL_NOT_ALLOWED');
  assert.equal(gh.calls.length, 0);
  await g.req('DELETE', '/repos/{repo}/issues/12/labels/kind%3Abug');
  assert.equal(gh.calls.length, 1);
});

test('triage with no subject refuses a comment', async () => {
  const g = guard(mkGh(), pol('triage'));
  await rejects(g.req('POST', '/repos/{repo}/issues/12/comments', { body: 'x' }), 'OP_NOT_ALLOWED');
});

test('a GraphQL mutation is refused in triage, a query passes', async () => {
  const gh = mkGh();
  const g = guard(gh, pol('triage'), { subject: { number: 12 } });
  await rejects(g.gql('mutation($id:ID!){ resolveReviewThread(input:{threadId:$id}){ thread{ id } } }', {}), 'OP_NOT_ALLOWED');
  await rejects(g.req('POST', '/graphql', { query: '  mutation { x }' }), 'OP_NOT_ALLOWED');
  await g.gql('query { viewer { login } }', {});
  await g.req('POST', '/graphql', { query: 'query { viewer { login } }' });
  assert.equal(gh.calls.length, 2);
});

test('a mutation hidden behind a fragment, a second operation or a comma is still a write', async () => {
  const hidden = ['fragment F on I { id } mutation { x }', 'query A { a } mutation B { b }', ',mutation { x }'];
  const gh = mkGh();
  const shadow = guard(gh, pol('shadow'), { subject: { number: 12 } });
  const triage = guard(gh, pol('triage'), { subject: { number: 12 } });
  for (const query of hidden) {
    assert.deepEqual(await shadow.gql(query, {}), { id: 0, number: 0, shadow: true });
    assert.deepEqual(await shadow.req('POST', '/graphql', { query }), { id: 0, number: 0, shadow: true });
    await rejects(triage.gql(query, {}), 'OP_NOT_ALLOWED');
    await rejects(triage.req('POST', '/graphql', { query }), 'OP_NOT_ALLOWED');
  }
  assert.equal(gh.calls.length, 0);
});

test('the donor THREADS_QUERY is a query and still passes in triage', async () => {
  const gh = mkGh();
  const g = guard(gh, pol('triage'), { subject: { number: 12 } });
  await g.gql(THREADS_QUERY, { owner: 'o', name: 'r', number: 12 });
  await g.req('POST', '/graphql', { query: THREADS_QUERY });
  assert.equal(gh.calls.length, 2);
});

test('a write aimed at another repository is refused in triage and shadow; the same repo in another case passes', async () => {
  for (const mode of ['triage', 'shadow']) {
    const gh = mkGh();
    const g = guard(gh, pol(mode), { subject: { number: 12 } });
    await rejects(g.req('POST', '/repos/other/repo/issues/12/comments', { body: 'x' }), 'OP_NOT_ALLOWED');
    assert.equal(gh.calls.length, 0);
  }
  const gh = mkGh();
  const g = guard(gh, pol('triage'), { subject: { number: 12 } });
  await g.req('POST', '/repos/O/R/issues/12/comments', { body: 'x' });
  assert.equal(gh.calls.length, 1);
});

test('an unknown factory mode refuses a write instead of forwarding it', async () => {
  const gh = mkGh();
  const g = guard(gh, { mode: 'bogus', triage: pol('triage').triage }, { subject: { number: 12 } });
  await rejects(g.req('POST', '/repos/{repo}/issues/12/comments', { body: 'x' }), 'MODE_OFF');
  assert.equal(gh.calls.length, 0);
});

test('a label change in another body shape is still checked', async () => {
  const gh = mkGh();
  const g = guard(gh, pol('triage'), { subject: { number: 12 } });
  await rejects(g.req('POST', '/repos/{repo}/issues/12/labels', ['factory:opt-in']), 'LABEL_NOT_ALLOWED');
  await rejects(g.req('POST', '/repos/{repo}/issues/12/labels', { labels: 'factory:opt-in' }), 'LABEL_NOT_ALLOWED');
  await rejects(g.req('DELETE', '/repos/{repo}/issues/12/labels/%E0%A4%A'), 'LABEL_NOT_ALLOWED');
  // A bare string, an object with a name, and an extra key beside labels are body shapes GitHub accepts.
  await rejects(g.req('POST', '/repos/{repo}/issues/12/labels', 'factory:opt-in'), 'LABEL_NOT_ALLOWED');
  await rejects(g.req('POST', '/repos/{repo}/issues/12/labels', { name: 'factory:opt-in' }), 'LABEL_NOT_ALLOWED');
  await rejects(g.req('POST', '/repos/{repo}/issues/12/labels', { labels: ['kind:bug'], name: 'factory:opt-in' }), 'LABEL_NOT_ALLOWED');
  assert.equal(gh.calls.length, 0);
});

test('an addLabels body of an allowed label in the array or labels form still forwards', async () => {
  const gh = mkGh();
  const g = guard(gh, pol('triage'), { subject: { number: 12 } });
  await g.req('POST', '/repos/{repo}/issues/12/labels', ['kind:bug']);
  await g.req('POST', '/repos/{repo}/issues/12/labels', { labels: ['kind:bug'] });
  assert.equal(gh.calls.length, 2);
});

test('FR-31: paused triage refuses every write before the live hook runs', async () => {
  const gh = mkGh();
  const live = [];
  const g = guard(gh, loadPolicy({ FACTORY_MODE: 'triage', FACTORY_PAUSED: '1', FACTORY_BOT_LOGIN: 'fac-bot' }), {
    subject: { number: 12 },
    live: async (w) => { live.push(w); return null; },
  });
  await rejects(g.req('POST', '/repos/{repo}/issues/12/comments', { body: 'x' }), 'PAUSED');
  await rejects(g.req('POST', '/repos/{repo}/issues/12/labels', ['kind:bug']), 'PAUSED');
  assert.equal(live.length, 0);
  assert.equal(gh.calls.length, 0);
});

test('FR-31: a live rejection stops the write, and an allowed write runs the hook first', async () => {
  const gh = mkGh();
  const seen = [];
  const reject = { code: 'STALE_APPROVAL', reason: 'approval changed' };
  const g = guard(gh, pol('triage'), {
    subject: { number: 12 },
    live: async (w) => { seen.push(w.op); return seen.length === 1 ? null : reject; },
  });
  await g.req('POST', '/repos/{repo}/issues/12/comments', { body: 'x' });
  await rejects(g.req('POST', '/repos/{repo}/issues/12/comments', { body: 'y' }), 'STALE_APPROVAL');
  assert.deepEqual(seen, ['comment', 'comment']);
  assert.equal(gh.calls.length, 1);
});
