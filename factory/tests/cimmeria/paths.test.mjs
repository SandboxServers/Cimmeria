// Path policy and readiness evidence (C15, FR-36, D-FR27). The raw-diff fixtures are built here with NUL field
// separators, the way `git diff --raw -M -z` writes them, so the parser is tested on the real shape.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkChange, fileEntries, parseRawDiff, PATHS, readEvidence, requiredEvidence, scopeFor } from '../../cimmeria/paths.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { readyPlan, announceIfReady } from '../../lib/ready.mjs';
import { STATUS, CI_WORKFLOW_NAME } from '../../lib/config.mjs';

const policy = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'fac-bot' });
const NUL = '\0';
const SHA = 'a'.repeat(40);
const raw = (...fields) => fields.map((f) => f + NUL).join('');
// One raw-diff record: `:oldMode newMode oldSha newSha status`, then the path (and the dst for a rename or copy).
const rec = (oldMode, newMode, status, src, dst) => [`:${oldMode} ${newMode} 1111111 2222222 ${status}`, src, ...(dst ? [dst] : [])];
const codes = (entries, kind) => checkChange(entries, policy, PATHS, kind).map((r) => r.code);

test('parseRawDiff reads plain and rename records and keeps the dst of a rename', () => {
  const text = raw(...rec('100644', '100644', 'M', 'crates/cell/a.rs'), ...rec('100644', '100644', 'R090', 'docs/a.md', 'docs/b.md'));
  assert.deepEqual(parseRawDiff(text), [
    { status: 'M', src: 'crates/cell/a.rs', dst: 'crates/cell/a.rs', oldMode: '100644', newMode: '100644' },
    { status: 'R090', src: 'docs/a.md', dst: 'docs/b.md', oldMode: '100644', newMode: '100644' },
  ]);
});

test('a rename to CLAUDE.md is refused (the dst is checked)', () => {
  const e = parseRawDiff(raw(...rec('100644', '100644', 'R100', 'docs/a.md', 'CLAUDE.md')));
  assert.deepEqual(codes(e, 'bug'), ['PROHIBITED_PATH']);
});

test('a rename out of factory/ is refused (the src is checked)', () => {
  const e = parseRawDiff(raw(...rec('100644', '100644', 'R090', 'factory/a.mjs', 'docs/a.md')));
  assert.deepEqual(codes(e, 'bug'), ['PROHIBITED_PATH']);
});

test('a rename of a workflow out of .github/ is refused (the src is checked)', () => {
  const e = parseRawDiff(raw(...rec('100644', '100644', 'R090', '.github/workflows/x.yml', 'docs/x.md')));
  assert.deepEqual(codes(e, 'bug'), ['PROHIBITED_PATH']);
});

test('a rename of a hook out of .claude/ is refused (the src is checked)', () => {
  const e = parseRawDiff(raw(...rec('100644', '100644', 'R090', '.claude/hooks/x.ps1', 'docs/x.ps1')));
  assert.deepEqual(codes(e, 'bug'), ['PROHIBITED_PATH']);
});

test('deleting .github/workflows/test.yml is refused', () => {
  assert.deepEqual(codes(parseRawDiff(raw(...rec('100644', '000000', 'D', '.github/workflows/test.yml'))), 'bug'), ['PROHIBITED_PATH']);
});

test('a symlink, a submodule and a 100644 to 100755 change are refused', () => {
  assert.deepEqual(codes(parseRawDiff(raw(...rec('000000', '120000', 'A', 'crates/cell/link'))), 'bug'), ['PROHIBITED_PATH']);
  assert.deepEqual(codes(parseRawDiff(raw(...rec('000000', '160000', 'A', 'crates/cell/sub'))), 'bug'), ['PROHIBITED_PATH']);
  assert.deepEqual(codes(parseRawDiff(raw(...rec('100644', '100755', 'M', 'crates/cell/run.rs'))), 'bug'), ['PROHIBITED_PATH']);
});

test('an owner-gated crate is refused for every kind', () => {
  const e = fileEntries(['crates/auth/src/lib.rs']);
  assert.deepEqual(codes(e, 'bug'), ['PROHIBITED_PATH']);
  assert.deepEqual(codes(e, 'chore'), ['PROHIBITED_PATH']);
});

test('crates/cell passes for bug and is refused for chore', () => {
  const e = fileEntries(['crates/cell/src/lib.rs']);
  assert.deepEqual(codes(e, 'bug'), []);
  assert.deepEqual(codes(e, 'chore'), ['PROHIBITED_PATH']);
});

test('a kind with no allow entry gives INCOMPLETE_PACKET', () => {
  assert.deepEqual(codes(fileEntries(['docs/a.md']), 'story'), ['INCOMPLETE_PACKET']);
});

test('scopeFor bounds the approved paths', () => {
  assert.deepEqual(scopeFor('bug').allow, [...PATHS.allow.bug].sort());
  assert.deepEqual(scopeFor('chore').allow, [...PATHS.allow.chore].sort());
  assert.equal(scopeFor('story'), null);
  const bug = scopeFor('bug').kind;
  assert.deepEqual(codes(fileEntries(['crates/cell/src/lib.rs']), bug), []);
  assert.deepEqual(codes(fileEntries(['crates/cell/src/lib.rs']), scopeFor('chore').kind), ['PROHIBITED_PATH']);
});

test('requiredEvidence follows the path classes', () => {
  assert.deepEqual(requiredEvidence(fileEntries(['crates/cell/x.rs']), PATHS), ['independent-review', 'lane-check', 'lane-test']);
  assert.deepEqual(requiredEvidence(fileEntries(['db/resources/a.sql']), PATHS), ['independent-review', 'live-db-test']);
  assert.deepEqual(requiredEvidence(fileEntries(['crates/cell/x.rs', 'db/resources/a.sql']), PATHS),
    ['independent-review', 'lane-check', 'lane-test', 'live-db-test']);
});

const evidenceBody = (sha, items) => `<!-- cimmeria-factory:evidence v=1 sha=${sha} -->\n\n\`\`\`json\n${JSON.stringify({ items })}\n\`\`\``;

test('readEvidence ignores an outsider comment and a comment for another sha', () => {
  const comments = [
    { id: 1, user: { login: 'fixture-outsider' }, body: evidenceBody(SHA, { 'lane-check': 'https://fixture/x' }) },
    { id: 2, user: { login: 'fac-bot' }, body: evidenceBody('b'.repeat(40), { 'lane-check': 'https://fixture/other' }) },
    { id: 3, user: { login: 'fac-bot' }, body: evidenceBody(SHA, { 'lane-test': 'https://fixture/bot' }) },
  ];
  assert.deepEqual(readEvidence(comments, 'fac-bot', SHA), { items: { 'lane-test': 'https://fixture/bot' } });
  assert.equal(readEvidence(comments.slice(0, 1), 'fac-bot', SHA), null);
});

// L7: readyPlan with every status green; only the evidence decides.
const pr = { number: 9, state: 'open', draft: false, head: { ref: 'factory/cell', sha: SHA }, labels: [], user: { login: 'fixture-author' } };
const greens = [{ context: STATUS.codeReview, state: 'success' }, { context: STATUS.perf, state: 'success' }];
const ci = { conclusion: 'success', html_url: 'https://fixture/ci/1' };
const files = ['crates/cell/x.rs'];
const need = requiredEvidence(fileEntries(files), PATHS);
const plan = (over = {}) => readyPlan({ pr, statuses: greens, files, comments: [], reviewers: ['fixture-reviewer'], ci, threads: [], verifyOn: false, required: need, evidenceItems: {}, ...over });
const all = Object.fromEntries(need.map((id) => [id, `https://fixture/${id}`]));

test('L7: readyPlan refuses a crates/cell change with no evidence', () => {
  const r = plan();
  assert.equal(r.ready, false);
  assert.match(r.reason, /^missing evidence/);
});

test('L7: bot evidence covering the ids makes the plan ready', () => {
  assert.equal(plan({ evidenceItems: all }).ready, true);
});

// A fake GitHub: enough reads for announceIfReady, and an execute that records what it would send.
function fakeGh(commentObjs) {
  const sent = [];
  const gh = {
    repo: 'fixture/repo',
    // No review threads: readThreads reads them through GraphQL.
    gql: async () => ({ repository: { pullRequest: { reviewThreads: { nodes: [], pageInfo: { hasNextPage: false } } } } }),
    req: async (method, path) => {
      if (path.includes('/actions/runs')) return { workflow_runs: [{ name: CI_WORKFLOW_NAME, conclusion: 'success', head_sha: SHA, html_url: ci.html_url }] };
      if (path.includes('/commits/')) return { statuses: greens };
      return pr;
    },
    paged: async (path) => (path.endsWith('/files') ? files.map((filename) => ({ filename })) : commentObjs),
  };
  const execute = async (_gh, effects) => { sent.push(...effects); for (const e of effects) if (e.op === 'comment') e.result = { id: 77 }; };
  return { gh, execute, sent };
}
const botEvidence = { id: 5, user: { login: 'fac-bot' }, body: evidenceBody(SHA, all) };
const env = { FACTORY_BOT_LOGIN: 'fac-bot', FACTORY_REVIEWERS: 'fixture-reviewer' };

test('L7: an outsider ready marker does not suppress the ping', async () => {
  const outsider = { id: 1, user: { login: 'fixture-outsider' }, body: `ready ${'<!-- cimmeria-factory:ready sha=' + SHA + ' -->'}` };
  const f = fakeGh([outsider, botEvidence]);
  const r = await announceIfReady(f.gh, 9, { env, execute: f.execute, verifyEnabled: false });
  assert.equal(r.ready, true);
  assert.equal(f.sent.some((e) => e.op === 'comment'), true);
});

test('L7: announceIfReady sends nothing without bot evidence', async () => {
  const f = fakeGh([]);
  const r = await announceIfReady(f.gh, 9, { env, execute: f.execute, verifyEnabled: false });
  assert.equal(r.ready, false);
  assert.match(r.reason, /missing evidence/);
  assert.equal(f.sent.length, 0);
});
