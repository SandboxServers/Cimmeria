// Incremental review, parts 2a-i and 2a-ii (#122): the GitHub reads, the record write and the prompt argument.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  failingChecks, isAncestor, prComments, prPatches, reviewRecordEffects, reviewRecordWrite, reviewRoundContext, reviewRoundPlan,
} from '../lib/review-wiring.mjs';
import { areasOf, buildRecord, pinHashes, readRecord } from '../lib/review-round.mjs';
import { buildPrompt } from '../lib/prompts.mjs';
import { storeRoundRecord } from '../cli.mjs';

const BOT = 'cimmeria-factory[bot]';
const PR = 122;
const HEAD_A = 'a'.repeat(40);
const HEAD_B = 'b'.repeat(40);
const AT = '2026-12-16T10:00:00Z';
const PINS = {
  brief: { id: 7765074512, sha256: 'a8d70e9160af' },
  plan: null,
  amendments: [{ id: 7766407486, sha256: '25d7e244d8d4' }],
};
const hunk = (...lines) => `@@ -1,${lines.length} +1,${lines.length} @@\n${lines.join('\n')}`;
const file = (path, ...lines) => ({ path, patch: hunk(...lines), status: 'modified', sha: 'f'.repeat(40) });
// docs/big.md is 40 lines and does not change after the record. The size trigger counts the changed files' patches
// against the record's baseline, so a small follow-up on a small file stays under the share.
const BIG_DOC = Array.from({ length: 40 }, (_, i) => `+doc line ${i}`);
const BASE = [file('factory/lib/a.mjs', '+const x = 1;', '-const x = 0;'), file('docs/factory.md', '+new line'), file('docs/big.md', ...BIG_DOC)];

/** A fake gh client. `routes` maps a path prefix to a function (or a value); every call is recorded. */
function fakeGh(routes = {}, { repo = 'SandboxServers/skid-patrol-2219' } = {}) {
  const calls = [];
  const pick = (kind, path) => {
    const key = Object.keys(routes).find((k) => k.startsWith(kind) && path.includes(k.slice(kind.length + 1)));
    if (!key) throw new Error(`unrouted ${kind} ${path}`);
    const v = routes[key];
    return typeof v === 'function' ? v(path) : v;
  };
  return {
    repo,
    calls,
    async req(method, path) { calls.push(`${method} ${path}`); return pick(`req:${method}`, path); },
    async paged(path) { calls.push(`PAGED ${path}`); return pick('paged', path); },
    async gql(query, vars) { calls.push(`GQL ${vars?.number}`); return pick('gql', String(vars?.number)); },
  };
}
const EMPTY_THREADS = { repository: { pullRequest: { reviewThreads: { nodes: [], pageInfo: { hasNextPage: false } } } } };
const commentRows = (comments) => comments.map((c) => ({ id: c.id, user: { login: c.author }, body: c.body }));
const recordComment = (id, head, files, pins = PINS, author = BOT) => ({
  id, author, body: buildRecord({ pr: PR, head, mode: 'full', verdict: 'pass', files, pins: pinHashes(pins), at: AT }).marker,
});
/** A gh whose PR has a full record at HEAD_A with BASE files; `overrides` replace routes. */
function ghWithRecord({ files = BASE, pins = PINS, head = HEAD_B, comments, compare = { status: 'ahead' }, ...overrides } = {}) {
  return fakeGh({
    'paged:/issues/122/comments': commentRows(comments ?? [recordComment(1, HEAD_A, BASE, pins)]),
    'paged:/pulls/122/files': files.map((f) => ({ filename: f.path, status: f.status, sha: f.sha, patch: f.patch })),
    'req:GET:/compare/': compare,
    'gql:122': EMPTY_THREADS,
    ...overrides,
  }, {});
}
const ctxOn = (gh, extra = {}) => reviewRoundContext({ gh, pr: PR, head: HEAD_B, pins: PINS, bot: BOT, enabled: true, ...extra });
const triggersOf = (r) => r.decision.triggers.map((t) => t.trigger);

// ---------- the switch and the reads ----------

test('switch off: reviewRoundContext makes no GitHub call and decides full', async () => {
  const gh = fakeGh({});
  const r = await reviewRoundContext({ gh, pr: PR, head: HEAD_B, pins: PINS, bot: BOT, enabled: false });
  assert.equal(gh.calls.length, 0, 'no record read, no threads, no files');
  assert.equal(r.decision.mode, 'full');
  assert.deepEqual(r.decision.triggers, []);
});

test('switch on, no record: the round is full, for the no-record trigger', async () => {
  const gh = ghWithRecord({ comments: [] });
  const r = await ctxOn(gh);
  assert.equal(r.decision.mode, 'full');
  assert.deepEqual(triggersOf(r), ['no-record']);
});

test('switch on, clean change against the record: incremental, with the changed paths only', async () => {
  // The record is at HEAD_A. HEAD_B adds two lines to docs/factory.md; the code file and docs/big.md are as they were.
  const files = [BASE[0], file('docs/factory.md', '+new line', '+another line', '+and one more'), BASE[2]];
  const gh = ghWithRecord({ files });
  const r = await ctxOn(gh);
  assert.equal(r.decision.mode, 'incremental', JSON.stringify(r.decision.triggers));
  assert.deepEqual(r.decision.changed, ['docs/factory.md']);
  assert.equal(r.record.status, 'ok');
});

test('a forged record from another author is ignored: the round is full, no-record', async () => {
  const gh = ghWithRecord({ comments: [recordComment(1, HEAD_A, BASE, PINS, 'someone-else')] });
  const r = await ctxOn(gh);
  assert.equal(r.decision.mode, 'full');
  assert.deepEqual(triggersOf(r), ['no-record']);
});

test('a record that does not parse forces a full review (untrusted-record)', async () => {
  const gh = ghWithRecord({ comments: [{ id: 2, author: BOT, body: '<!-- cimmeria-factory:review-round v=1 data=!!! -->' }] });
  const r = await ctxOn(gh);
  assert.equal(r.decision.mode, 'full');
  assert.deepEqual(triggersOf(r), ['untrusted-record']);
  assert.equal(r.decision.triggers[0].detail, 'bad-record');
});

test('a reviewed SHA that is not an ancestor of head forces a full review', async () => {
  const gh = ghWithRecord({ compare: { status: 'diverged' } });
  const r = await ctxOn(gh);
  assert.equal(r.decision.mode, 'full');
  assert.deepEqual(triggersOf(r), ['untrusted-record']);
  assert.equal(r.decision.triggers[0].detail, 'not-ancestor');
});

test('a 404 from the compare call (a rewritten SHA) counts as not an ancestor', async () => {
  const gh = ghWithRecord({
    'req:GET:/compare/': () => { throw new Error('GET /repos/x/compare/y -> 404: Not Found'); },
  });
  assert.equal(await isAncestor(gh, HEAD_A, HEAD_B), false);
  const r = await ctxOn(gh);
  assert.equal(r.decision.mode, 'full');
});

test('an unreadable compare (not a 404) makes the ancestry unknown, so the round is full', async () => {
  const gh = ghWithRecord({
    'req:GET:/compare/': () => { throw new Error('GET /repos/x/compare/y -> 500: boom'); },
  });
  const r = await ctxOn(gh);
  assert.equal(r.decision.mode, 'full');
  assert.equal(r.decision.triggers[0].detail, 'ancestry-unknown');
});

test('unreadable threads force a full review', async () => {
  const gh = ghWithRecord({ 'gql:122': () => { throw new Error('graphql down'); } });
  const r = await ctxOn(gh);
  assert.equal(r.threadsReadable, false);
  assert.equal(r.decision.mode, 'full');
  assert.ok(r.decision.triggers.some((t) => t.trigger === 'untrusted-record' && t.detail === 'threads-unreadable'));
});

test('unreadable comments force a full review (the record cannot be trusted)', async () => {
  const gh = ghWithRecord({ 'paged:/issues/122/comments': () => { throw new Error('boom'); } });
  const r = await ctxOn(gh);
  assert.equal(r.decision.mode, 'full');
  assert.equal(r.decision.triggers[0].detail, 'comments-unreadable');
});

test('unreadable files force a full review: the changed set is unknown', async () => {
  const gh = ghWithRecord({ 'paged:/pulls/122/files': () => { throw new Error('boom'); } });
  const r = await ctxOn(gh);
  assert.equal(r.decision.mode, 'full');
  assert.equal(r.decision.triggers[0].detail, 'files-unreadable');
});

test('a merge of main with no PR-owned change adds no files to the changed set', async () => {
  // Same PR-owned change at the record; the merge only moved hunks, so the patch lines match.
  const moved = BASE.map((f) => ({ ...f, patch: `@@ -40,2 +44,2 @@\n${f.patch.split('\n').slice(1).join('\n')}` }));
  const r = await ctxOn(ghWithRecord({ files: moved }));
  assert.deepEqual(r.decision.changed, []);
  assert.equal(r.decision.mode, 'incremental', JSON.stringify(r.decision.triggers));
});

test('a boundary path changed since the record forces a full review', async () => {
  const files = [...BASE, file('.github/workflows/factory-agent.yml', '+permissions: write-all')];
  const r = await ctxOn(ghWithRecord({ files }));
  assert.equal(r.decision.mode, 'full');
  assert.ok(triggersOf(r).includes('boundary'));
});

test('a changed brief pin forces a full review (contract-changed)', async () => {
  const pins = { ...PINS, brief: { id: 7765074512, sha256: 'ffffffffffff' } };
  const r = await reviewRoundContext({
    gh: ghWithRecord(), pr: PR, head: HEAD_B, pins, bot: BOT, enabled: true,
  });
  assert.equal(r.decision.mode, 'full');
  assert.ok(triggersOf(r).includes('contract-changed'));
});

test('an amendment withdrawn since the record forces a full review (contract-changed)', async () => {
  const pins = { ...PINS, amendments: [] };
  const r = await reviewRoundContext({ gh: ghWithRecord(), pr: PR, head: HEAD_B, pins, bot: BOT, enabled: true });
  assert.ok(triggersOf(r).includes('contract-changed'));
});

// ---------- the record write ----------

test('reviewRecordEffects: with no record comment it posts one', () => {
  const fx = reviewRecordEffects({ pr: PR, marker: 'MARK', comments: [], bot: BOT, summary: 'full, pass' });
  assert.deepEqual(fx, [{ op: 'comment', issue: PR, body: 'Review-round record: full, pass\n\nMARK' }]);
});

test('reviewRecordEffects: an existing bot record is edited in place, never duplicated', () => {
  const comments = [recordComment(41, HEAD_A, BASE), recordComment(42, HEAD_A, BASE, PINS, 'someone')];
  const fx = reviewRecordEffects({ pr: PR, marker: 'NEW', comments, bot: BOT });
  assert.equal(fx.length, 1);
  assert.equal(fx[0].op, 'updateComment');
  assert.equal(fx[0].id, 41);
  assert.ok(fx[0].body.includes('NEW'));
});

test('reviewRecordEffects: an oversize record writes an invalid marker, which the next round reads as untrusted', () => {
  const fx = reviewRecordEffects({ pr: PR, marker: null, comments: [], bot: BOT });
  assert.equal(fx.length, 1);
  assert.equal(fx[0].op, 'comment');
  const next = readRecord({ comments: [{ id: 1, author: BOT, body: fx[0].body }], bot: BOT, pr: PR });
  assert.deepEqual(next, { status: 'untrusted', reason: 'bad-record' });
});

test('a record written by reviewRecordEffects reads back', () => {
  const marker = buildRecord({ pr: PR, head: HEAD_A, mode: 'full', verdict: 'pass', files: BASE, pins: pinHashes(PINS), at: AT }).marker;
  const [fx] = reviewRecordEffects({ pr: PR, marker, comments: [], bot: BOT });
  const back = readRecord({ comments: [{ id: 1, author: BOT, body: fx.body }], bot: BOT, pr: PR });
  assert.equal(back.status, 'ok');
  assert.equal(back.record.head, HEAD_A);
});

// ---------- reads ----------

/** The two check reads for a head: the legacy commit statuses and the check runs. Spread into a fake gh's routes. */
const checks = (statuses = [], runs = []) => ({
  'req:GET:/status': { total_count: statuses.length, statuses },
  'req:GET:/check-runs': { total_count: runs.length, check_runs: runs },
});

test('prComments, prPatches and failingChecks shape GitHub data', async () => {
  const gh = fakeGh({
    'paged:/issues/122/comments': [{ id: 5, user: { login: BOT }, body: 'hi' }],
    'paged:/pulls/122/files': [{ filename: 'a.mjs', status: 'added', sha: 's', patch: '@@' }],
    ...checks([{ context: 'ci/a', state: 'failure' }, { context: 'ci/b', state: 'success' }, { context: 'ci/c', state: 'error' }]),
  });
  assert.deepEqual(await prComments(gh, PR), [{ id: 5, author: BOT, body: 'hi' }]);
  assert.deepEqual(await prPatches(gh, PR), [{ path: 'a.mjs', status: 'added', sha: 's', patch: '@@' }]);
  assert.deepEqual(await failingChecks(gh, HEAD_B), ['ci/a', 'ci/c']);
});

test('failingChecks reads check runs too: a completed run that did not pass fails, an in-progress one does not', async () => {
  const runs = [
    { name: 'SkidPatrol.Skid tests', status: 'completed', conclusion: 'failure' },
    { name: 'build', status: 'completed', conclusion: 'success' },
    { name: 'lint', status: 'completed', conclusion: 'cancelled' },
    { name: 'docs', status: 'in_progress', conclusion: null },
    { name: 'optional', status: 'completed', conclusion: 'skipped' },
  ];
  const gh = fakeGh(checks([], runs));
  assert.deepEqual(await failingChecks(gh, HEAD_B), ['SkidPatrol.Skid tests', 'lint']);
  assert.ok(gh.calls.some((c) => /\/commits\/.+\/check-runs\?per_page=100$/.test(c)), 'the check runs are asked for');
});

test('failingChecks throws when GitHub truncates either list, so the round is full rather than blind', async () => {
  const truncatedRuns = fakeGh({ 'req:GET:/status': { total_count: 0, statuses: [] }, 'req:GET:/check-runs': { total_count: 2, check_runs: [{ name: 'a', status: 'completed', conclusion: 'success' }] } });
  await assert.rejects(failingChecks(truncatedRuns, HEAD_B), /check runs truncated/);
  const truncatedStatuses = fakeGh({ 'req:GET:/status': { total_count: 3, statuses: [] }, 'req:GET:/check-runs': { total_count: 0, check_runs: [] } });
  await assert.rejects(failingChecks(truncatedStatuses, HEAD_B), /commit statuses truncated/);
});

// ---------- the prompt argument ----------

const subj = { type: 'pr', number: PR, headRef: 'factory/issue-122', headSha: 'a'.repeat(40) };
const ctx = { number: 122, title: 'Incremental review', body: 'Body text', comments: [] };
const threads = [{ id: 'T1', path: 'factory/lib/x.mjs', line: 4, body: 'Blocking: fix it', author: BOT, resolved: false, factory: true, comments: [{ author: BOT, body: 'Blocking: fix it' }] }];
const h = (s) => createHash('sha256').update(s).digest('hex');

// Hashes of the prompts built on main before the `incremental` argument existed. Absent, the prompt must not change.
test('buildPrompt is byte-identical when `incremental` is absent', { skip: 'L1: factoryBotLogin has no donor default; the pinned hash is of the donor login' }, () => {
  const review = buildPrompt('code-reviewer', { subject: subj, hop: 1, event: 'pull_request.opened', data: { docsHint: false }, context: ctx, contract: undefined, nonce: 'abc123def456', contextRole: 'spec', threads });
  const bare = buildPrompt('code-reviewer', { subject: subj, hop: 2, event: 'review.requested', data: {}, nonce: 'abc123def456' });
  const fixer = buildPrompt('review-fixer', { subject: subj, hop: 1, event: 'review.changes', data: { reviewer: 'code-reviewer', comments: [{ path: 'a.mjs', line: 3, body: 'x', thread_id: 'T1' }] }, nonce: 'abc123def456', threads });
  assert.equal(h(review), '34dc1c44fb1e0a5fbc6bf88420245cfb0049274e49df678806b20604033bfcf0');
  assert.equal(h(bare), '5f6835078c769ebc7e311b72974a7a5c523e321455128400dcbc3d674dcaf818');
  assert.equal(h(fixer), 'c806d0517386538469808595de6edaef0a1fce5b8eb310372090a23cf1d3fdca');
  // An empty string is the same as absent.
  assert.equal(buildPrompt('code-reviewer', { subject: subj, hop: 2, event: 'review.requested', data: {}, nonce: 'abc123def456', incremental: '' }), bare);
});

test('buildPrompt puts the incremental package after the threads and before the finish line, and nothing else moves', () => {
  const base = buildPrompt('code-reviewer', { subject: subj, hop: 2, event: 'review.requested', data: {}, nonce: 'abc123def456', threads });
  const pkg = '<ctx-abc123def456 section="previous-review">\nVerdict: pass\n</ctx-abc123def456>';
  const withPkg = buildPrompt('code-reviewer', { subject: subj, hop: 2, event: 'review.requested', data: {}, nonce: 'abc123def456', threads, incremental: pkg });
  assert.equal(withPkg, base.replace('\n\nFinish by returning', `\n\n${pkg}\n\nFinish by returning`));
});

// ---------- the run side: reviewRoundPlan (2a-ii) ----------

const CHECKS_OK = checks([{ context: 'factory tests', state: 'success' }]);
const CHECKS_RED = checks([{ context: 'SkidPatrol.Skid tests', state: 'failure' }, { context: 'lint', state: 'success' }]);
const planOn = (gh, extra = {}) => reviewRoundPlan({ gh, pr: PR, head: HEAD_B, pins: PINS, bot: BOT, enabled: true, nonce: 'abc123def456', ...extra });
const DOC_CHANGE = [BASE[0], file('docs/factory.md', '+new line', '+another line', '+and one more'), BASE[2]];

test('reviewRoundPlan, switch off: no GitHub call, no package; the review is recorded as full with no triggers (the decision never ran)', async () => {
  const gh = fakeGh({});
  const p = await reviewRoundPlan({ gh, pr: PR, head: HEAD_B, pins: PINS, bot: BOT, enabled: false });
  assert.equal(gh.calls.length, 0);
  assert.equal(p.incremental, undefined);
  assert.deepEqual(p.review, { review_mode: 'full', review_triggers: null, review_changed: null, review_audit: null });
});

test('reviewRoundPlan, switch on and incremental: the package carries the previous review, the changed files, the failing checks and the open threads', async () => {
  const prev = buildRecord({ pr: PR, head: HEAD_A, mode: 'full', verdict: 'changes', summary: 'the lint step is wrong', contract: [{ rule: 'the brief rule', source: 'brief', carried: false }], comments: [{ path: 'factory/lib/a.mjs', line: 4, severity: 'blocking', body: 'off by one', thread: 'T9' }], files: BASE, pins: pinHashes(PINS), at: AT });
  const threads = {
    repository: { pullRequest: { reviewThreads: { nodes: [
      { id: 'T9', isResolved: false, isOutdated: false, path: 'factory/lib/a.mjs', line: 4, comments: { nodes: [{ databaseId: 1, author: { login: BOT }, body: 'off by one\n\n<sub>Found by: code-reviewer</sub>' }] } },
      { id: 'T8', isResolved: true, isOutdated: false, path: 'factory/lib/a.mjs', line: 9, comments: { nodes: [{ databaseId: 2, author: { login: BOT }, body: 'closed one\n\n<sub>Found by: code-reviewer</sub>' }] } },
      { id: 'T7', isResolved: false, isOutdated: false, path: 'factory/lib/b.mjs', line: 2, comments: { nodes: [{ databaseId: 3, author: { login: 'someone' }, body: 'human nit on the helper' }] } },
      { id: 'T6', isResolved: false, isOutdated: false, path: 'docs/factory.md', line: 1, comments: { nodes: [{ databaseId: 4, author: { login: BOT }, body: '**Too close to:** an existing scene\n\nWrite it fresh.' }] } },
    ], pageInfo: { hasNextPage: false } } } },
  };
  const gh = ghWithRecord({ files: DOC_CHANGE, comments: [{ id: 1, author: BOT, body: prev.marker }], ...CHECKS_RED, 'gql:122': threads });
  const p = await planOn(gh);
  assert.ok(p.incremental, 'an incremental package');
  assert.equal(p.review.review_mode, 'incremental');
  assert.deepEqual(p.review.review_triggers, []);
  assert.deepEqual(p.review.review_changed, ['docs/factory.md']);
  assert.equal(p.review.review_audit, false);
  const t = p.incremental;
  assert.match(t, /<ctx-abc123def456 section="previous-review">\nVerdict: changes\nthe lint step is wrong/);
  assert.match(t, /- \[blocking\] factory\/lib\/a\.mjs:4 \(thread T9\) off by one/);
  assert.match(t, /section="carried-contract">\n- the brief rule \(source: brief\)/);
  assert.match(t, /section="requirements">\nThe pinned brief, plan and amendments are unchanged/);
  assert.match(t, /section="failing-tests">\n- SkidPatrol\.Skid tests/);
  assert.doesNotMatch(t.match(/section="failing-tests">[\s\S]*?<\/ctx-/)[0], /lint/, 'a passing check is not listed');
  assert.match(t, /### docs\/factory\.md/);
  assert.doesNotMatch(t, /### factory\/lib\/a\.mjs/, 'an unchanged file is not in the package');
  // The open-threads section carries the thread's text, not an empty line (the normalized thread keeps firstBody).
  assert.match(t, /- T9 factory\/lib\/a\.mjs:4: off by one/);
  assert.doesNotMatch(t, /T8/, 'a resolved thread is not open');
  assert.doesNotMatch(t, /T7|human nit/, 'a human thread is not the code-reviewer\'s to judge');
  assert.doesNotMatch(t, /T6|Too close/, 'an originality thread is not the code-reviewer\'s to judge');
});

// The audit sample (#165): an incremental round is audited when the sample says so; a full round never is.
const NO_THREADS = { repository: { pullRequest: { reviewThreads: { nodes: [], pageInfo: { hasNextPage: false } } } } };

test('reviewRoundPlan: an incremental round is audited when the sample says so, and not when it does not', async () => {
  const prev = buildRecord({ pr: PR, head: HEAD_A, mode: 'full', verdict: 'pass', files: BASE, pins: pinHashes(PINS), at: AT });
  const gh = () => ghWithRecord({ files: DOC_CHANGE, comments: [{ id: 1, author: BOT, body: prev.marker }], ...CHECKS_OK, 'gql:122': NO_THREADS });
  const on = await planOn(gh(), { auditSample: true });
  assert.equal(on.review.review_mode, 'incremental');
  assert.equal(on.review.review_audit, true);
  const off = await planOn(gh(), { auditSample: false });
  assert.equal(off.review.review_mode, 'incremental');
  assert.equal(off.review.review_audit, false);
});

test('reviewRoundPlan: a full round is never audited, whatever the sample says', async () => {
  const gh = ghWithRecord({ files: DOC_CHANGE, comments: [], ...CHECKS_OK, 'gql:122': NO_THREADS });
  const p = await planOn(gh, { auditSample: true });
  assert.equal(p.review.review_mode, 'full');
  assert.equal(p.review.review_audit, null);
});

test('reviewRoundPlan: the round is full, with no package, when the record says so (a boundary path)', async () => {
  const prev = buildRecord({ pr: PR, head: HEAD_A, mode: 'full', verdict: 'pass', files: BASE, pins: pinHashes(PINS), at: AT });
  const files = [...BASE, file('.github/workflows/factory-agent.yml', '+on: push')];
  const gh = ghWithRecord({ files, comments: [{ id: 1, author: BOT, body: prev.marker }], ...CHECKS_OK });
  const p = await planOn(gh);
  assert.equal(p.incremental, undefined);
  assert.equal(p.review.review_mode, 'full');
  assert.ok(p.review.review_triggers.map((t) => t.trigger).includes('boundary'));
});

test('reviewRoundPlan: a changed brief pin forces full (contract-changed)', async () => {
  const prev = buildRecord({ pr: PR, head: HEAD_A, mode: 'full', verdict: 'pass', files: BASE, pins: pinHashes(PINS), at: AT });
  const gh = ghWithRecord({ files: DOC_CHANGE, comments: [{ id: 1, author: BOT, body: prev.marker }], ...CHECKS_OK });
  const changedPins = { ...PINS, brief: { id: 7765074512, sha256: 'ffffffffffff' } };
  const p = await reviewRoundPlan({ gh, pr: PR, head: HEAD_B, pins: changedPins, bot: BOT, enabled: true });
  assert.equal(p.incremental, undefined);
  assert.deepEqual(p.review.review_triggers.map((t) => t.trigger), ['contract-changed']);
});

test('reviewRoundPlan: a forged record is ignored, so the round is full (no-record)', async () => {
  const prev = buildRecord({ pr: PR, head: HEAD_A, mode: 'full', verdict: 'pass', files: BASE, pins: pinHashes(PINS), at: AT });
  const gh = ghWithRecord({ files: DOC_CHANGE, comments: [{ id: 1, author: 'someone', body: prev.marker }], ...CHECKS_OK });
  const p = await planOn(gh);
  assert.equal(p.incremental, undefined);
  assert.deepEqual(p.review.review_triggers.map((t) => t.trigger), ['no-record']);
});

test('reviewRoundPlan: unreadable checks make an otherwise incremental round full', async () => {
  const prev = buildRecord({ pr: PR, head: HEAD_A, mode: 'full', verdict: 'pass', files: BASE, pins: pinHashes(PINS), at: AT });
  const gh = ghWithRecord({
    files: DOC_CHANGE,
    comments: [{ id: 1, author: BOT, body: prev.marker }],
    'req:GET:/status': () => { throw new Error('GET -> 503'); },
    'req:GET:/check-runs': { total_count: 0, check_runs: [] },
  });
  const p = await planOn(gh);
  assert.equal(p.incremental, undefined);
  assert.deepEqual(p.review.review_triggers, [{ trigger: 'untrusted-record', detail: 'checks-unreadable' }]);
});

// ---------- the round record write is best-effort (part 2a-ii) ----------

/** A fake gh for the record write: no PR comments or files yet; POSTs fail when `failPost` is set. */
function recordGh({ failPost = false } = {}) {
  const writes = [];
  return {
    writes,
    repo: 'SandboxServers/skid-patrol-2219',
    async paged() { return []; },
    async req(method, path) {
      if (method !== 'GET') writes.push(`${method} ${path}`);
      if (method === 'POST' && failPost) throw new Error(`${method} ${path} -> 500`);
      return method === 'GET' ? {} : { id: 1 };
    },
  };
}

/** A run folder for a code-reviewer apply: run.json (optionally incremental) and nothing else. */
function reviewRunDir(run = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'round-record-'));
  writeFileSync(join(dir, 'run.json'), JSON.stringify({ agent: 'code-reviewer', ...run }));
  return dir;
}
const reviewWake = { agent: 'code-reviewer', subject: { type: 'pr', number: PR, headSha: HEAD_B } };
const passResult = { verdict: 'pass', summary_markdown: 'looks right', contract: [], comments: [] };

async function quietErrors(fn) {
  const err = console.error;
  const logged = [];
  console.error = (m) => logged.push(String(m));
  try { return { value: await fn(), logged }; } finally { console.error = err; }
}

test('a full review writes its round record after its effects', async () => {
  const gh = recordGh();
  const { value } = await quietErrors(() => storeRoundRecord({ gh, agent: 'code-reviewer', w: reviewWake, result: passResult, outDir: reviewRunDir() }));
  assert.equal(value, true);
  assert.deepEqual(gh.writes, ['POST /repos/{repo}/issues/122/comments']);
});

test('a failed record write is logged and does not throw, so the apply carries on', async () => {
  const gh = recordGh({ failPost: true });
  const { value, logged } = await quietErrors(() => storeRoundRecord({ gh, agent: 'code-reviewer', w: reviewWake, result: passResult, outDir: reviewRunDir() }));
  assert.equal(value, false);
  assert.ok(logged.some((m) => /round record not written: POST .* -> 500/.test(m)), `logged: ${logged}`);
});

test('an incremental round writes no record and makes no write', async () => {
  const gh = recordGh();
  const { value } = await quietErrors(() => storeRoundRecord({ gh, agent: 'code-reviewer', w: reviewWake, result: passResult, outDir: reviewRunDir({ review_mode: 'incremental' }) }));
  assert.equal(value, false);
  assert.deepEqual(gh.writes, []);
});

// ---------- the apply side: reviewRecordWrite (2a-ii) ----------

const REVIEW = { verdict: 'pass', summary_markdown: 'looks right', contract: [{ rule: 'the brief rule', source: 'brief', carried: false }], comments: [] };
const writeOpts = (gh, extra = {}) => ({ gh, pr: PR, head: HEAD_B, pins: PINS, bot: BOT, result: REVIEW, at: AT, ...extra });
const markerOf = (body) => body.match(/data=([A-Za-z0-9_-]+)/) && body.slice(body.indexOf('<!--'));

test('reviewRecordWrite: no record comment yet, so it posts one that reads back as a full record at the reviewed head', async () => {
  const gh = fakeGh({ 'paged:/issues/122/comments': [], 'paged:/pulls/122/files': BASE.map((f) => ({ filename: f.path, status: f.status, sha: f.sha, patch: f.patch })) });
  const fx = await reviewRecordWrite(writeOpts(gh));
  assert.equal(fx.length, 1);
  assert.equal(fx[0].op, 'comment');
  assert.equal(fx[0].issue, PR);
  assert.ok(fx[0].body.startsWith('Review-round record: verdict pass'));
  const back = readRecord({ comments: [{ id: 1, author: BOT, body: fx[0].body }], bot: BOT, pr: PR });
  assert.equal(back.status, 'ok');
  assert.equal(back.record.mode, 'full');
  assert.equal(back.record.head, HEAD_B);
  assert.equal(back.record.verdict, 'pass');
  assert.deepEqual(back.record.contract.map((c) => c.rule), ['the brief rule']);
  assert.deepEqual(back.record.pins, pinHashes(PINS));
});

test('reviewRecordWrite: an existing bot record is edited in place, never duplicated', async () => {
  const old = buildRecord({ pr: PR, head: HEAD_A, mode: 'full', verdict: 'changes', files: BASE, pins: pinHashes(PINS), at: AT });
  const gh = ghWithRecord({ comments: [{ id: 41, author: BOT, body: old.marker }] });
  const fx = await reviewRecordWrite(writeOpts(gh));
  assert.equal(fx.length, 1);
  assert.equal(fx[0].op, 'updateComment');
  assert.equal(fx[0].id, 41);
  const back = readRecord({ comments: [{ id: 41, author: BOT, body: fx[0].body }], bot: BOT, pr: PR });
  assert.equal(back.record.head, HEAD_B, 'the new record replaces the old one');
});

test('reviewRecordWrite: the areas seen so far carry over from the previous valid record', async () => {
  const docsOnly = [file('docs/factory.md', '+new line')];
  const codeOnly = [file('factory/lib/a.mjs', '+const x = 1;')];
  const old = buildRecord({ pr: PR, head: HEAD_A, mode: 'full', verdict: 'pass', files: docsOnly, pins: pinHashes(PINS), at: AT });
  const gh = ghWithRecord({
    files: codeOnly,
    comments: [{ id: 41, author: BOT, body: old.marker }],
  });
  const fx = await reviewRecordWrite(writeOpts(gh));
  const back = readRecord({ comments: [{ id: 41, author: BOT, body: fx[0].body }], bot: BOT, pr: PR });
  assert.deepEqual(back.record.areas, areasOf(['docs/factory.md', 'factory/lib/a.mjs']).sort());
});

test('reviewRecordWrite: unreadable comments post an invalid marker, which the next round reads as untrusted', async () => {
  const gh = fakeGh({ 'paged:/issues/122/comments': () => { throw new Error('GET -> 503'); }, 'paged:/pulls/122/files': [] });
  const fx = await reviewRecordWrite(writeOpts(gh));
  assert.equal(fx.length, 1);
  assert.equal(fx[0].op, 'comment');
  assert.ok(fx[0].body.includes('not stored: the PR comments could not be read'));
  const next = readRecord({ comments: [{ id: 1, author: BOT, body: fx[0].body }], bot: BOT, pr: PR });
  assert.deepEqual(next, { status: 'untrusted', reason: 'bad-record' });
});

test('reviewRecordWrite: unreadable files edit the existing record into an invalid one, so the next round is full', async () => {
  const old = buildRecord({ pr: PR, head: HEAD_A, mode: 'full', verdict: 'pass', files: BASE, pins: pinHashes(PINS), at: AT });
  const gh = ghWithRecord({
    comments: [{ id: 41, author: BOT, body: old.marker }],
    'paged:/pulls/122/files': () => { throw new Error('GET -> 502'); },
  });
  const fx = await reviewRecordWrite(writeOpts(gh));
  assert.equal(fx[0].op, 'updateComment');
  assert.equal(fx[0].id, 41);
  assert.ok(fx[0].body.includes('not stored: the PR files could not be read'));
  const next = readRecord({ comments: [{ id: 41, author: BOT, body: fx[0].body }], bot: BOT, pr: PR });
  assert.equal(next.status, 'untrusted');
});

test('reviewRecordWrite: a record over RECORD_MAX_CHARS says so and writes the invalid marker', async () => {
  const many = Array.from({ length: 220 }, (_, i) => ({ filename: `factory/${'deep/'.repeat(30)}file-${i}.mjs`, status: 'added', sha: 'f'.repeat(40), patch: '+x' }));
  const gh = fakeGh({ 'paged:/issues/122/comments': [], 'paged:/pulls/122/files': many });
  const fx = await reviewRecordWrite(writeOpts(gh));
  assert.ok(fx[0].body.includes('not stored: it is over 50000 characters'), fx[0].body.slice(0, 200));
  assert.equal(readRecord({ comments: [{ id: 1, author: BOT, body: fx[0].body }], bot: BOT, pr: PR }).status, 'untrusted');
});

test('reviewRecordWrite: a result the record cannot hold says why, and the next round is full', async () => {
  const gh = fakeGh({ 'paged:/issues/122/comments': [], 'paged:/pulls/122/files': [] });
  const fx = await reviewRecordWrite(writeOpts(gh, { result: { ...REVIEW, verdict: 'maybe' } }));
  assert.match(fx[0].body, /not stored: it could not be built \(/);
  assert.equal(readRecord({ comments: [{ id: 1, author: BOT, body: fx[0].body }], bot: BOT, pr: PR }).status, 'untrusted');
});
