import { test } from 'node:test';
import assert from 'node:assert/strict';
import { issueContext } from '../lib/github.mjs';
import { buildPrompt, issueBlock } from '../lib/prompts.mjs';

function fakeGh({ issue, comments = [], recent = [] }) {
  const calls = [];
  return {
    calls,
    async req(method, path) {
      calls.push(path);
      if (path.includes('/issues?')) return recent;
      return issue;
    },
    async paged(path) { calls.push(path); return comments; },
  };
}

const ISSUE = { title: 'Damage model', user: { login: 'rhea-dev' }, labels: [{ name: 'kind:systems' }, 'area:skid'], body: null };

test('issueContext maps title, author, labels (objects and strings), null body and comments', async () => {
  const gh = fakeGh({ issue: ISSUE, comments: [{ user: { login: 'a' }, body: 'hi' }, { user: null, body: null }] });
  const ctx = await issueContext(gh, 5);
  assert.deepEqual(ctx, {
    number: 5, title: 'Damage model', author: 'rhea-dev', association: undefined, labels: ['kind:systems', 'area:skid'], body: '',
    comments: [
      { id: undefined, author: 'a', association: undefined, authorType: undefined, createdAt: undefined, body: 'hi' },
      { id: undefined, author: undefined, association: undefined, authorType: undefined, createdAt: undefined, body: '' },
    ],
  });
  assert.ok(!gh.calls.some((c) => c.includes('/issues?')), 'related list not fetched unless asked');
});

test('issueContext related excludes the issue itself and pull requests', async () => {
  const recent = [
    { number: 5, title: 'self', state: 'open' },
    { number: 6, title: 'a PR', state: 'open', pull_request: {} },
    { number: 4, title: 'Other', state: 'closed' },
  ];
  const ctx = await issueContext(fakeGh({ issue: ISSUE, recent }), 5, { related: true });
  assert.deepEqual(ctx.related, [{ number: 4, title: 'Other', state: 'closed' }]);
});

test('issueBlock keeps only the last 30 comments and caps each at 8000 characters', () => {
  const comments = Array.from({ length: 35 }, (_, i) => ({ author: `u${i}`, body: i === 34 ? 'z'.repeat(9000) : `body${i}` }));
  const block = issueBlock({ number: 1, title: 't', author: 'a', labels: [], body: 'b', comments });
  assert.doesNotMatch(block, /Comment by u4 /);
  assert.match(block, /Comment by u5 /);
  assert.match(block, /cut at 8000 characters/);
  assert.match(block, /Labels: none\./);
});

test('issueBlock caps the title and the related list', () => {
  const related = Array.from({ length: 120 }, (_, i) => ({ number: i + 100, title: 'x', state: 'open' }));
  const block = issueBlock({ number: 1, title: 'T'.repeat(500), author: 'a', labels: [], body: '', comments: [], related });
  assert.match(block, /cut at 300 characters/);
  assert.match(block, /- #199 /);
  assert.doesNotMatch(block, /- #200 /);
});

test('without fetched context the prompt has no issue block and still tells the agent to read it', () => {
  const p = buildPrompt('triage', { subject: { type: 'issue', number: 5 }, hop: 1, event: 'issues.opened' });
  assert.doesNotMatch(p, /<issue-/);
  assert.doesNotMatch(p, /need not fetch it again/);
  assert.match(p, /gh issue view 5 --comments/);
});

test('the issue block comes before the closing instruction, and PR subjects never get one', () => {
  const context = { number: 5, title: 't', author: 'a', labels: [], body: 'b', comments: [] };
  const p = buildPrompt('triage', { subject: { type: 'issue', number: 5 }, hop: 1, event: 'e', context });
  assert.ok(p.indexOf('</issue-') < p.indexOf('need not fetch it again'));
  assert.ok(p.indexOf('need not fetch it again') < p.indexOf('structured result'));
  const pr = buildPrompt('code-reviewer', { subject: { type: 'pr', number: 6, headRef: 'x', headSha: 'abcdef1234567' }, hop: 1, event: 'e' });
  assert.doesNotMatch(pr, /<issue-/);
});
