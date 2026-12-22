// labelGate (R4-31): the label checks shared by admission and planning. Each refusal is offline, uses the invented
// logins and the fixture repo, and writes nothing: the fake client throws on any write.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { labelGate } from '../../cimmeria/code/label-gate.mjs';
import { LANE } from '../../cimmeria/code/lane.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';

const REPO = 'fixture/cimmeria';
const ENV = { GITHUB_EVENT_NAME: 'issues', GITHUB_RUN_ID: '456', FACTORY_BOT_LOGIN: 'factory-bot' };
const POLICY = loadPolicy(ENV, { optInLabel: 'factory:opt-in', approverRoles: ['admin'] });
const PLAN_LABEL = 'factory:plan';

// A complete chore form: the code lane takes chores, so every label case reaches the work gate.
const BODY = [
  ['Chore', 'Tidy the factory notes.'], ['Description', 'Tidy the factory notes.'],
  ['Evidence and sources', 'Contract C3 in the campaign folder.'], ['Acceptance criteria', 'The notes are tidy.'],
  ['Open questions', 'none'], ['Exit criteria', '- [ ] A guard test fails when the fix is reverted'],
].map(([label, value]) => `### ${label}\n\n${value}\n\n`).join('');

/** The issue with the given label names, open and not a pull request. */
const issueWith = (labels) => ({ number: 5, state: 'open', title: 'Tidy', body: BODY, labels: labels.map((name) => ({ name })) });

/** An event that labels issue 5 with `label`, sent by `login`. */
const eventFor = (label, login = 'ann', extra = {}) => ({
  action: 'labeled', label: { name: label }, sender: { login, type: 'User' }, issue: { number: 5 }, ...extra,
});

/** A label set with the approver on the build and opt-in labels, both created before the last edit. */
const labelEvents = (label) => [
  { id: 11, event: 'labeled', label: { name: 'factory:opt-in' }, created_at: '2026-12-01T10:00:00Z', actor: { login: 'ann' } },
  { id: 12, event: 'labeled', label: { name: label }, created_at: '2026-12-02T10:00:00Z', actor: { login: 'ann' } },
];

/**
 * Runs labelGate against a fake client. `patch.issue` replaces the live issue, `patch.events` the label events,
 * `patch.gql` the edit answer (an Error throws) and `patch.event` the webhook payload. Any write call throws.
 */
async function gate(patch = {}, label = PLAN_LABEL) {
  const writes = [];
  const issue = patch.issue ?? issueWith(['factory:opt-in', label]);
  const events = patch.events ?? labelEvents(label);
  const gh = {
    repo: REPO,
    req: async (method, path) => {
      if (method !== 'GET') {
        writes.push({ method, path });
        throw new Error('no write expected');
      }
      if (path === '/repos/{repo}/issues/5') return issue;
      if (path === '/repos/{repo}/collaborators/ann/permission') return { role_name: 'admin' };
      if (path === '/repos/{repo}/collaborators/mallory/permission') return { role_name: 'read' };
      if (path === '/repos/{repo}/collaborators/ci%5Bbot%5D/permission') return { role_name: 'admin' };
      throw Object.assign(new Error(`no route ${path}`), { status: 404 });
    },
    paged: async (path) => (path.endsWith('/events') ? events : []),
    gql: async () => {
      if (patch.gql instanceof Error) throw patch.gql;
      return patch.gql ?? { repository: { issue: { lastEditedAt: null } } };
    },
  };
  const result = await labelGate({
    gh, event: patch.event ?? eventFor(label), env: ENV, policy: POLICY, label, forms: LANE.forms,
  });
  return { result, writes };
}

test('another label name works the same way: the label gate passes and returns the work', async () => {
  const { result, writes } = await gate();
  assert.equal(result.ok, true);
  assert.equal(result.issue, 5);
  assert.equal(result.work.form, 'chore');
  assert.equal(result.work.kind, 'chore');
  assert.deepEqual(result.work.criteria.map((c) => c.id), ['AC1']);
  assert.equal(result.generation.id, 12);
  assert.deepEqual(writes, []);
});

test('the build label is read from the argument, not the lane label', async () => {
  const { result } = await gate({ event: eventFor('factory:build') }, 'factory:build');
  assert.equal(result.ok, true);
  const wrong = await gate({ event: eventFor('factory:build') }, PLAN_LABEL);
  assert.deepEqual(wrong.result, { ok: false, code: 'NOT_APPROVED', details: '' });
});

test('the wrong label is refused with NOT_APPROVED and no write', async () => {
  const { result, writes } = await gate({ event: eventFor('bug') });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'NOT_APPROVED');
  assert.deepEqual(writes, []);
});

test('a bot sender is refused with NOT_APPROVED and no write', async () => {
  const { result, writes } = await gate({ event: eventFor(PLAN_LABEL, 'ci[bot]') });
  assert.equal(result.code, 'NOT_APPROVED');
  assert.deepEqual(writes, []);
});

test('a pull request is refused with NOT_APPROVED and no write', async () => {
  const { result, writes } = await gate({ event: eventFor(PLAN_LABEL, 'ann', { issue: { number: 5, pull_request: { url: 'x' } } }) });
  assert.equal(result.code, 'NOT_APPROVED');
  assert.deepEqual(writes, []);
});

test('an edit after the label is refused with EDITED_AFTER_LABEL and no write', async () => {
  const { result, writes } = await gate({ gql: { repository: { issue: { lastEditedAt: '2026-12-03T00:00:00Z' } } } });
  assert.equal(result.code, 'EDITED_AFTER_LABEL');
  assert.deepEqual(writes, []);
});

test('an answer about the edits that cannot be read is refused with EDITED_AFTER_LABEL and no write', async () => {
  const unreadable = await gate({ gql: {} });
  assert.equal(unreadable.result.code, 'EDITED_AFTER_LABEL');
  const thrown = await gate({ gql: new Error('boom') });
  assert.equal(thrown.result.code, 'EDITED_AFTER_LABEL');
  assert.deepEqual([...unreadable.writes, ...thrown.writes], []);
});

test('a closed issue is refused with ISSUE_CLOSED and no write', async () => {
  const { result, writes } = await gate({ issue: { ...issueWith(['factory:opt-in', PLAN_LABEL]), state: 'closed' } });
  assert.equal(result.code, 'ISSUE_CLOSED');
  assert.deepEqual(writes, []);
});

test('an issue with the needs-spec label is refused with ISSUE_NOT_READY and no write', async () => {
  const { result, writes } = await gate({ issue: issueWith(['factory:opt-in', PLAN_LABEL, 'needs-spec']) });
  assert.equal(result.code, 'ISSUE_NOT_READY');
  assert.deepEqual(writes, []);
});
