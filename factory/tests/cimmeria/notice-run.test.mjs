// Factory issue templates (IT-10a, design § 2.6): tests for the needs-info notice runner. A stub `gh` records every
// call; nothing reaches the network. Logins, repo and ids are invented (fixture/cimmeria).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guardGh, runNotice } from '../../cimmeria/notice-run.mjs';
import { inputHash } from '../../cimmeria/approval.mjs';
import { noticeMarker } from '../../cimmeria/notice.mjs';
import { withLive } from './live-vars.mjs';

const BOT = 'cimmeria-factory[bot]';
const REPO = 'fixture/cimmeria';

/** The packet pairs that pass the strict packet form. */
const PACKET = [
  ['Packet ID', 'IT-10a'],
  ['Part of', '#2'],
  ['Depends on', 'none'],
  ['Agent', 'packet-coder'],
  ['Host', 'windows'],
  ['Work kind', 'chore'],
  ['Description', 'Run the needs-info notice for an incomplete packet.'],
  ['Game systems impacted', 'Factory, CI and tooling'],
  ['Evidence and sources', 'Design section 2.6 in the campaign folder.'],
  ['Client impact', 'Free (server-side only)'],
  ['Escalation triggers', '- [ ] New opcode or wire message'],
  ['Lab usage', 'none'],
  ['Files touched (hint)', 'factory/cimmeria/notice-run.mjs'],
  ['Steps', '1. Write the runner.'],
  ['Expected behaviour', 'The notice is written once.'],
  ['Acceptance criteria', 'Tests pass.'],
  ['How to verify', 'npm run test:factory'],
  ['Non-goals', 'none'],
  ['Open questions', 'none'],
  ['Size', 'Fits one packet (about 40k working tokens or less)'],
  ['Exit criteria', '- [ ] A guard test fails when the fix is reverted'],
];

/** Render `### <label>` sections, each followed by its value. */
function body(pairs) {
  return pairs.map(([label, value]) => `### ${label}\n\n${value}\n\n`).join('');
}

/** The packet body with one label dropped (`Steps` by default). */
function incompleteBody(drop = 'Steps') {
  return body(PACKET.filter(([label]) => label !== drop));
}

const VALID_BODY = body(PACKET);
const INCOMPLETE_BODY = incompleteBody();

/**
 * A stub `gh`: `issue` is returned for the issue GET, `comments` for the paged GET. Every call is recorded. The pause
 * variable is answered live from `gh.vars` (withLive), so a test can pause the factory after the run starts.
 */
function stub({ issue, comments = [] }) {
  const gh = {
    repo: REPO,
    calls: [],
    req: async (method, path, reqBody) => {
      gh.calls.push([method, path, reqBody]);
      return issue;
    },
    paged: async (path) => {
      gh.calls.push(['PAGED', path]);
      return comments;
    },
  };
  return withLive(gh);
}

/** The env of a live triage run on one issue. */
const env = (over = {}) => ({
  FACTORY_MODE: 'triage',
  FACTORY_PAUSED_SNAPSHOT: '0',
  FACTORY_BOT_LOGIN: BOT,
  ISSUE_NUMBER: '12',
  ...over,
});

const openIssue = (text) => ({ number: 12, title: 'Packet IT-10a', state: 'open', type: { name: 'Packet' }, body: text });

const writes = (gh) => gh.calls.filter(([m]) => m !== 'GET' && m !== 'PAGED');

const silent = () => {};

test('shadow mode: skip-mode, no calls', async () => {
  const gh = stub({ issue: openIssue(INCOMPLETE_BODY) });
  const r = await runNotice({ env: env({ FACTORY_MODE: 'shadow' }), gh, say: silent });
  assert.deepEqual(r, { action: 'skip-mode', exit: 0 });
  assert.equal(gh.calls.length, 0);
});

test('paused snapshot 1: skip-paused, no calls', async () => {
  const gh = stub({ issue: openIssue(INCOMPLETE_BODY) });
  const r = await runNotice({ env: env({ FACTORY_PAUSED_SNAPSHOT: '1' }), gh, say: silent });
  assert.deepEqual(r, { action: 'skip-paused', exit: 0 });
  assert.equal(gh.calls.length, 0);
});

test('a policy pause gives skip-paused with no calls, although the snapshot is 0', async () => {
  const gh = stub({ issue: openIssue(INCOMPLETE_BODY) });
  const r = await runNotice({ env: env({ FACTORY_PAUSED: '1' }), gh, say: silent });
  assert.deepEqual(r, { action: 'skip-paused', exit: 0 });
  assert.equal(gh.calls.length, 0);
});

test('ISSUE_NUMBER 0, 12a and empty: bad-issue, exit 1, no calls', async () => {
  for (const bad of ['0', '12a', '']) {
    const gh = stub({ issue: openIssue(INCOMPLETE_BODY) });
    const r = await runNotice({ env: env({ ISSUE_NUMBER: bad }), gh, say: silent });
    assert.deepEqual(r, { action: 'bad-issue', exit: 1 }, `input ${JSON.stringify(bad)}`);
    assert.equal(gh.calls.length, 0);
  }
});

test('a closed issue: skip-closed, no write', async () => {
  const gh = stub({ issue: { ...openIssue(INCOMPLETE_BODY), state: 'closed' } });
  const r = await runNotice({ env: env(), gh, say: silent });
  assert.equal(r.action, 'skip-closed');
  assert.equal(writes(gh).length, 0);
});

test('a valid packet: skip-valid, no write', async () => {
  const gh = stub({ issue: openIssue(VALID_BODY) });
  const r = await runNotice({ env: env(), gh, say: silent });
  assert.equal(r.action, 'skip-valid');
  assert.equal(writes(gh).length, 0);
});

test('an incomplete packet with no comments: one POST that starts with the marker and names the field', async () => {
  const gh = stub({ issue: openIssue(INCOMPLETE_BODY), comments: [] });
  const r = await runNotice({ env: env(), gh, say: silent });
  assert.deepEqual(r, { action: 'created', exit: 0 });
  const posts = writes(gh);
  assert.equal(posts.length, 1);
  const [method, path, reqBody] = posts[0];
  assert.equal(method, 'POST');
  assert.equal(path, '/repos/{repo}/issues/12/comments');
  assert.ok(reqBody.body.startsWith('<!-- cimmeria-factory:needs-info v=1 form=packet input='));
  assert.ok(reqBody.body.includes('**Steps**'));
});

test('the same incomplete packet with a bot marker of the same input: none, no write', async () => {
  const hash = inputHash(INCOMPLETE_BODY, 'Packet IT-10a');
  const comments = [{ id: 7, user: { login: BOT }, body: `${noticeMarker({ form: 'packet', inputHash: hash })}\n\nold` }];
  const gh = stub({ issue: openIssue(INCOMPLETE_BODY), comments });
  const r = await runNotice({ env: env(), gh, say: silent });
  assert.deepEqual(r, { action: 'none', exit: 0 });
  assert.equal(writes(gh).length, 0);
});

test('a bot marker comment with an old input: one PATCH to that comment id', async () => {
  const comments = [{ id: 7, user: { login: BOT }, body: `${noticeMarker({ form: 'packet', inputHash: 'oldinput' })}\n\nold` }];
  const gh = stub({ issue: openIssue(INCOMPLETE_BODY), comments });
  const r = await runNotice({ env: env(), gh, say: silent });
  assert.deepEqual(r, { action: 'updated', exit: 0 });
  const writesMade = writes(gh);
  assert.equal(writesMade.length, 1);
  assert.equal(writesMade[0][0], 'PATCH');
  assert.equal(writesMade[0][1], '/repos/{repo}/issues/comments/7');
});

test('paused after the snapshot 0: a create is skip-paused with no write', async () => {
  const gh = stub({ issue: openIssue(INCOMPLETE_BODY), comments: [] });
  gh.vars.FACTORY_PAUSED = '1';
  const r = await runNotice({ env: env(), gh, say: silent });
  assert.deepEqual(r, { action: 'skip-paused', exit: 0 });
  assert.equal(writes(gh).length, 0);
});

test('paused after the snapshot 0: an update is skip-paused with no PATCH', async () => {
  const comments = [{ id: 7, user: { login: BOT }, body: `${noticeMarker({ form: 'packet', inputHash: 'oldinput' })}\n\nold` }];
  const gh = stub({ issue: openIssue(INCOMPLETE_BODY), comments });
  gh.vars.FACTORY_PAUSED = '1';
  const r = await runNotice({ env: env(), gh, say: silent });
  assert.deepEqual(r, { action: 'skip-paused', exit: 0 });
  assert.equal(writes(gh).length, 0);
});

test('a marker comment by another user is ignored: one POST', async () => {
  const comments = [{ id: 9, user: { login: 'fixture-user' }, body: `${noticeMarker({ form: 'packet', inputHash: 'oldinput' })}` }];
  const gh = stub({ issue: openIssue(INCOMPLETE_BODY), comments });
  const r = await runNotice({ env: env(), gh, say: silent });
  assert.equal(r.action, 'created');
  const writesMade = writes(gh);
  assert.equal(writesMade.length, 1);
  assert.equal(writesMade[0][0], 'POST');
});

test('the allowlist refuses DELETE /repos/{repo}/issues/comments/1', async () => {
  const gh = stub({ issue: openIssue(INCOMPLETE_BODY) });
  const api = guardGh(gh);
  await assert.rejects(() => api.req('DELETE', '/repos/{repo}/issues/comments/1'), /notice: route refused/);
  assert.equal(gh.calls.length, 0);
});

test('runNotice sends its writes through the allowlist', async () => {
  const comments = [{ id: '1/labels', user: { login: BOT }, body: noticeMarker({ form: 'packet', inputHash: 'oldinput' }) }];
  const gh = stub({ issue: openIssue(INCOMPLETE_BODY), comments });
  await assert.rejects(() => runNotice({ env: env(), gh, say: silent }), /notice: route refused/);
  assert.equal(writes(gh).length, 0);
});

test('a campaign issue (human form): skip-valid, no write', async () => {
  const gh = stub({ issue: { ...openIssue(INCOMPLETE_BODY), type: { name: 'Campaign' } } });
  const r = await runNotice({ env: env(), gh, say: silent });
  assert.equal(r.action, 'skip-valid');
  assert.equal(writes(gh).length, 0);
});

test('a pull request: skip-closed, no write', async () => {
  const gh = stub({ issue: { ...openIssue(INCOMPLETE_BODY), pull_request: {} } });
  const r = await runNotice({ env: env(), gh, say: silent });
  assert.equal(r.action, 'skip-closed');
  assert.equal(writes(gh).length, 0);
});
