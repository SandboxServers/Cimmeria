// Merge-only pushes (issue #123): a push that only merges the base into a factory PR carries the review of the
// previous head to the new head, and wakes the reviewers whenever the PR's own change cannot be shown unchanged.
import test from 'node:test';
import assert from 'node:assert/strict';
import { patchFingerprint, mergeOnlyVerdict, carriedDescription, carriedFromOf, carriedAnnouncedOf, reviewText, changedLines, pingedBefore, pingedHead, COMPARE_FILE_LIMIT } from '../lib/merge-only.mjs';
import { gatherMergeOnly, latestStatuses, ORIGINALITY_TOUCHED } from '../lib/merge-only-gh.mjs';
import { route } from '../lib/routes.mjs';
import { readyPlan, readyMarker } from '../lib/ready.mjs';
import { STATUS, LABELS, factoryBotLogin } from '../lib/config.mjs';

const A = 'a'.repeat(40);   // the reviewed head (before)
const B = 'b'.repeat(40);   // the merge push's head (after)
const BASE = 'c'.repeat(40); // main
const env = { FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' };
const human = { login: 'rhea-dev', type: 'User' };
const repo = { full_name: 'o/r' };

/** A compare API file entry. */
const file = (filename, patch, extra = {}) => ({ filename, status: 'modified', patch, changes: 2, ...extra });
const PR_FILE = file('factory/lib/x.mjs', '@@ -1,3 +1,4 @@\n const a = 1;\n-const b = 2;\n+const b = 3;\n+const c = 4;\n const d = 5;');

// ---------- the fingerprint ----------

test('fingerprint: hunk headers and context lines do not count, the PR\'s own +/- lines do', () => {
  const nearby = file('factory/lib/x.mjs', '@@ -10,3 +10,4 @@\n main changed this context\n-const b = 2;\n+const b = 3;\n+const c = 4;\n const d = 5;');
  assert.equal(patchFingerprint([PR_FILE]).hash, patchFingerprint([nearby]).hash);
  const edited = file('factory/lib/x.mjs', '@@ -1,3 +1,4 @@\n const a = 1;\n-const b = 2;\n+const b = 9;\n+const c = 4;\n const d = 5;');
  assert.notEqual(patchFingerprint([PR_FILE]).hash, patchFingerprint([edited]).hash);
});

test('fingerprint: order of files does not matter; an added or removed file does', () => {
  const other = file('factory/lib/y.mjs', '+export const y = 1;');
  assert.equal(patchFingerprint([PR_FILE, other]).hash, patchFingerprint([other, PR_FILE]).hash);
  assert.notEqual(patchFingerprint([PR_FILE, other]).hash, patchFingerprint([PR_FILE]).hash);
  assert.notEqual(patchFingerprint([PR_FILE]).hash, patchFingerprint([PR_FILE, other]).hash);
});

test('fingerprint: a rename counts (the new and old paths are part of it); a pure rename needs no patch', () => {
  const renamed = { filename: 'factory/lib/z.mjs', previous_filename: 'factory/lib/x.mjs', status: 'renamed', changes: 0 };
  const plain = patchFingerprint([{ filename: 'factory/lib/z.mjs', status: 'added', patch: '+export const x = 1;' }]);
  assert.equal(patchFingerprint([renamed]).ok, true);
  assert.notEqual(patchFingerprint([renamed]).hash, plain.hash);
  const renamedBack = { ...renamed, filename: 'factory/lib/x.mjs', previous_filename: 'factory/lib/z.mjs' };
  assert.notEqual(patchFingerprint([renamed]).hash, patchFingerprint([renamedBack]).hash);
});

test('fingerprint fails closed: a truncated list, a missing list, a file without a name, a file without a patch', () => {
  assert.equal(patchFingerprint(undefined).ok, false);
  assert.equal(patchFingerprint('not a list').ok, false);
  const many = Array.from({ length: COMPARE_FILE_LIMIT }, (_, i) => file(`f${i}.mjs`, '+x'));
  const truncated = patchFingerprint(many);
  assert.equal(truncated.ok, false);
  assert.match(truncated.reason, /truncated/);
  assert.equal(patchFingerprint(many.slice(1)).ok, true, 'one short of the limit is still proven');
  assert.equal(patchFingerprint([{ status: 'modified', patch: '+x' }]).ok, false);
  const noPatch = patchFingerprint([file('factory/lib/x.mjs', undefined)]);
  assert.equal(noPatch.ok, false);
  assert.match(noPatch.reason, /factory\/lib\/x\.mjs/);
  assert.equal(patchFingerprint([{ filename: 'a.bin', status: 'modified', changes: 1 }]).ok, false, 'a binary file has no patch and is not proven');
});

test('changedLines keeps only added and removed lines, in order', () => {
  assert.deepEqual(changedLines('@@ -1 +1 @@\n context\n-old\n+new\n\\ No newline at end of file'), ['-old', '+new']);
});

// ---------- carried descriptions ----------

test('a carried description names the reviewed head, keeps the original text and stays within 140 characters', () => {
  const d = carriedDescription(A, 'No blocking findings');
  assert.equal(d, `Carried forward from ${'a'.repeat(7)}: No blocking findings`);
  assert.equal(carriedFromOf(d), 'a'.repeat(7));
  assert.equal(reviewText(d), 'No blocking findings');
  const long = carriedDescription(A, 'x'.repeat(300));
  assert.ok(long.length <= 140);
  assert.ok(long.startsWith('Carried forward from aaaaaaa: '));
});

test('a chained carry keeps the head that was actually reviewed', () => {
  const first = carriedDescription(A, 'No blocking findings');
  const second = carriedDescription(carriedFromOf(first) ?? B, first);
  assert.equal(carriedFromOf(second), 'a'.repeat(7));
  assert.equal(reviewText(second), 'No blocking findings');
});

// ---------- the verdict ----------

const fp = (files) => patchFingerprint(files);
const same = () => ({ before: fp([PR_FILE]), after: fp([PR_FILE]) });
const passing = { state: 'success', description: 'No blocking findings', createdAt: '2026-12-01T10:00:00Z' };
const base = (over = {}) => ({ ...same(), beforeSha: A, codeReview: passing, originality: null, touchesOriginality: false, pinnedSince: false, blocking: 0, error: null, ...over });

test('merge-only push: the PR\'s own change is unchanged, so the review is carried and the reviewers are not woken', () => {
  const v = mergeOnlyVerdict(base());
  assert.equal(v.skip, true);
  assert.equal(v.from7, 'aaaaaaa');
  assert.equal(v.reason, "merge-only push: the PR's own change is unchanged; review carried from aaaaaaa");
  assert.deepEqual(v.statuses, [{ context: STATUS.codeReview, state: 'success', description: 'Carried forward from aaaaaaa: No blocking findings' }]);
});

test('an edited PR file wakes the reviewers', () => {
  const edited = fp([file('factory/lib/x.mjs', '@@ -1 +1 @@\n-const b = 2;\n+const b = 3;')]);
  assert.equal(mergeOnlyVerdict(base({ after: edited })).skip, false);
});

test('an added or removed PR file wakes the reviewers', () => {
  assert.equal(mergeOnlyVerdict(base({ after: fp([PR_FILE, file('factory/lib/y.mjs', '+x')]) })).skip, false);
  assert.equal(mergeOnlyVerdict(base({ after: fp([]) })).skip, false);
});

test('a renamed PR file wakes the reviewers', () => {
  const renamed = { filename: 'factory/lib/renamed.mjs', previous_filename: 'factory/lib/x.mjs', status: 'renamed', changes: 0 };
  assert.equal(mergeOnlyVerdict(base({ after: fp([renamed]) })).skip, false);
});

test('a hand-resolved conflict that edits the PR\'s own lines wakes the reviewers', () => {
  const resolved = fp([file('factory/lib/x.mjs', '@@ -1,3 +1,4 @@\n const a = 1;\n-const b = 2;\n+const b = 3 /* merged */;\n+const c = 4;\n const d = 5;')]);
  assert.equal(mergeOnlyVerdict(base({ after: resolved })).skip, false);
});

test('main changing nearby lines, with the PR\'s own +/- lines identical, is skipped', () => {
  const nearby = fp([file('factory/lib/x.mjs', '@@ -40,3 +44,4 @@\n const nearby = "main";\n-const b = 2;\n+const b = 3;\n+const c = 4;\n const d = 5;')]);
  assert.equal(mergeOnlyVerdict(base({ after: nearby })).skip, true);
});

test('a missing or pending code-review on the previous head wakes the reviewers', () => {
  assert.equal(mergeOnlyVerdict(base({ codeReview: null })).skip, false);
  assert.equal(mergeOnlyVerdict(base({ codeReview: { state: 'pending', description: 'Review running' } })).skip, false);
});

test('a failing review is carried as failing, not as passing', () => {
  const failing = { state: 'failure', description: 'Blocking review comments open', createdAt: '2026-12-01T10:00:00Z' };
  const v = mergeOnlyVerdict(base({ codeReview: failing, blocking: 1 }));
  assert.equal(v.skip, true);
  assert.equal(v.statuses[0].state, 'failure');
  assert.equal(v.statuses[0].description, 'Carried forward from aaaaaaa: Blocking review comments open');
});

test('a blocking thread that is open on a passing review wakes the reviewers', () => {
  assert.equal(mergeOnlyVerdict(base({ blocking: 1 })).skip, false);
});

test('a contract pin newer than the review wakes the reviewers; an unknown pin state does too', () => {
  assert.equal(mergeOnlyVerdict(base({ pinnedSince: true })).skip, false);
  assert.equal(mergeOnlyVerdict(base({ pinnedSince: null })).skip, false);
});

test('unreadable threads wake the reviewers', () => {
  assert.equal(mergeOnlyVerdict(base({ blocking: null })).skip, false);
});

test('an error in any read wakes the reviewers', () => {
  assert.equal(mergeOnlyVerdict(base({ error: 'the statuses on the previous head could not be read' })).skip, false);
  assert.equal(mergeOnlyVerdict({ ...base(), before: { ok: false, reason: 'the compare failed' } }).skip, false);
  assert.equal(mergeOnlyVerdict({ ...base(), after: { ok: false, reason: 'no patch for a.mjs' } }).skip, false);
  assert.equal(mergeOnlyVerdict({}).skip, false, 'no facts at all');
});

test('originality: when the PR touches story or art paths, its status is carried too; missing or pending wakes', () => {
  const orig = { state: 'success', description: 'No originality concerns', createdAt: '2026-12-01T10:00:00Z' };
  const v = mergeOnlyVerdict(base({ touchesOriginality: true, originality: orig }));
  assert.equal(v.skip, true);
  assert.deepEqual(v.statuses.map((s) => s.context), [STATUS.codeReview, STATUS.originality]);
  assert.equal(v.statuses[1].description, 'Carried forward from aaaaaaa: No originality concerns');
  assert.equal(mergeOnlyVerdict(base({ touchesOriginality: true, originality: null })).skip, false);
  assert.equal(mergeOnlyVerdict(base({ touchesOriginality: true, originality: { state: 'pending', description: '' } })).skip, false);
});

test('a chained merge-only push carries the original reviewed head, not the previous carry', () => {
  const carried = { state: 'success', description: carriedDescription(A, 'No blocking findings'), createdAt: '2026-12-02T10:00:00Z' };
  const v = mergeOnlyVerdict(base({ beforeSha: B, codeReview: carried }));
  assert.equal(v.skip, true);
  assert.equal(v.from7, 'aaaaaaa');
  assert.equal(v.statuses[0].description, 'Carried forward from aaaaaaa: No blocking findings');
});

test('announced: a carry says so when the previous head was pinged, and the flag stays on along the chain', () => {
  const v = mergeOnlyVerdict(base({ announced: true }));
  assert.equal(v.statuses[0].description, 'Carried forward from aaaaaaa (announced): No blocking findings');
  const carried = { state: 'success', description: carriedDescription(A, 'No blocking findings', true), createdAt: '2026-12-02T10:00:00Z' };
  const chained = mergeOnlyVerdict(base({ beforeSha: B, codeReview: carried, announced: false }));
  assert.equal(chained.statuses[0].description, 'Carried forward from aaaaaaa (announced): No blocking findings', 'a carry of an announced review stays announced');
  assert.equal(carriedAnnouncedOf(chained.statuses[0].description), true);
  assert.equal(carriedFromOf(chained.statuses[0].description), 'aaaaaaa');
});

test('announced: a carry of a review nobody pinged is not announced; the flag does not apply to the review text', () => {
  const v = mergeOnlyVerdict(base({ announced: false }));
  assert.equal(v.statuses[0].description, 'Carried forward from aaaaaaa: No blocking findings');
  assert.equal(carriedAnnouncedOf(v.statuses[0].description), false);
  assert.equal(reviewText(carriedDescription(A, 'No blocking findings', true)), 'No blocking findings');
  assert.equal(carriedDescription(A, 'x', true).length <= 140, true);
});

// ---------- the reads (fake gh) ----------

/**
 * A fake gh: compare results by head sha, a commit's statuses, comments and threads. Comments are answered per issue
 * number: `comments` are the PR's (PR 7), `issueComments` the linked issue's (issue 123), where the contract pins live.
 * Any other number is an error, so a read from the wrong thread fails the test.
 */
function fakeGh({ compare = {}, statuses = {}, comments = [], issueComments = [], threads = [], failCompare = false, failStatuses = false, failThreads = false, failComments = false, failIssueComments = false, files = null } = {}) {
  const calls = [];
  const gh = { repo: 'o/r', calls };
  gh.req = async (method, path) => {
    calls.push(`${method} ${path}`);
    if (failCompare) throw new Error('compare 500');
    const head = path.split('...')[1];
    if (compare[head]) return { files: compare[head] };
    return { files: files ?? [PR_FILE] };
  };
  gh.paged = async (path) => {
    calls.push(`PAGED ${path}`);
    if (/\/statuses$/.test(path)) {
      if (failStatuses) throw new Error('statuses 502');
      const sha = path.split('/commits/')[1].split('/')[0];
      return statuses[sha] ?? [];
    }
    const thread = path.match(/\/issues\/(\d+)\/comments$/);
    if (thread) {
      if (thread[1] === '7') {
        if (failComments) throw new Error('comments 503');
        return comments;
      }
      if (thread[1] === '123') {
        if (failIssueComments) throw new Error('issue comments 503');
        return issueComments;
      }
      throw new Error(`unexpected comments read on issue ${thread[1]}`);
    }
    return [];
  };
  gh.gql = async () => {
    if (failThreads) throw new Error('graphql down');
    return { repository: { pullRequest: { reviewThreads: { nodes: threads, pageInfo: { hasNextPage: false } } } } };
  };
  return gh;
}

const prBody = 'Closes #123';
const passStatus = (sha, created = '2026-12-01T10:00:00Z', description = 'No blocking findings') => ({ context: STATUS.codeReview, state: 'success', description, created_at: created });
const gather = (gh, over = {}) => gatherMergeOnly(gh, { number: 7, pr: { body: prBody, head: { ref: 'factory/issue-123' } }, before: A, after: B, baseSha: BASE, touchesOriginality: false, ...over });

test('gather: a merge-only push reads both heads, the reviewed statuses and the threads, and the verdict skips', async () => {
  const gh = fakeGh({ compare: { [A]: [PR_FILE], [B]: [PR_FILE] }, statuses: { [A]: [passStatus(A)] } });
  const facts = await gather(gh);
  assert.equal(facts.error, null);
  assert.equal(facts.before.ok, true);
  assert.equal(facts.before.hash, facts.after.hash);
  assert.equal(facts.codeReview.state, 'success');
  assert.equal(facts.pinnedSince, false);
  assert.equal(facts.blocking, 0);
  assert.equal(mergeOnlyVerdict(facts).skip, true);
  assert.ok(gh.calls.some((c) => c === `GET /repos/{repo}/compare/${BASE}...${A}`));
  assert.ok(gh.calls.some((c) => c === `GET /repos/{repo}/compare/${BASE}...${B}`));
});

test('gather: a compare that fails leaves the fingerprint unproven, so the verdict wakes', async () => {
  const facts = await gather(fakeGh({ failCompare: true, statuses: { [A]: [passStatus(A)] } }));
  assert.equal(facts.before.ok, false);
  assert.match(facts.before.reason, /compare/);
  assert.equal(mergeOnlyVerdict(facts).skip, false);
});

test('gather: a file list of 300 or more wakes the reviewers', async () => {
  const many = Array.from({ length: COMPARE_FILE_LIMIT }, (_, i) => file(`factory/f${i}.mjs`, '+x'));
  const facts = await gather(fakeGh({ files: many, statuses: { [A]: [passStatus(A)] } }));
  assert.equal(mergeOnlyVerdict(facts).skip, false);
});

test('gather: a missing patch wakes the reviewers', async () => {
  const facts = await gather(fakeGh({ files: [{ filename: 'factory/lib/x.mjs', status: 'modified' }], statuses: { [A]: [passStatus(A)] } }));
  assert.equal(mergeOnlyVerdict(facts).skip, false);
});

test('gather: a status read that fails wakes the reviewers', async () => {
  const facts = await gather(fakeGh({ failStatuses: true }));
  assert.match(facts.error, /statuses on the previous head/);
  assert.equal(mergeOnlyVerdict(facts).skip, false);
});

test('gather: unreadable threads wake the reviewers', async () => {
  const facts = await gather(fakeGh({ statuses: { [A]: [passStatus(A)] }, failThreads: true }));
  assert.equal(facts.blocking, null);
  assert.equal(mergeOnlyVerdict(facts).skip, false);
});

test('gather: a blocking thread that is open is counted, and a passing review then wakes', async () => {
  const blockingNode = { id: 'T1', isResolved: false, isOutdated: false, path: 'factory/lib/x.mjs', line: 2, comments: { nodes: [{ databaseId: 1, author: { login: factoryBotLogin() }, authorAssociation: 'NONE', body: '**Blocking:** fix it', createdAt: '2026-12-01T11:00:00Z', commit: { oid: A } }] } };
  const facts = await gather(fakeGh({ statuses: { [A]: [passStatus(A)] }, threads: [blockingNode] }));
  assert.equal(facts.blocking, 1);
  assert.equal(mergeOnlyVerdict(facts).skip, false);
});

test('gather: a contract pin newer than the review wakes the reviewers; an older pin does not', async () => {
  const pin = (created) => ({ body: '<!-- cimmeria-factory:contract brief=x plan=y amend=z -->', created_at: created });
  const newer = await gather(fakeGh({ statuses: { [A]: [passStatus(A)] }, issueComments: [pin('2026-12-03T00:00:00Z')] }));
  assert.equal(newer.pinnedSince, true);
  assert.equal(mergeOnlyVerdict(newer).skip, false);
  const older = await gather(fakeGh({ statuses: { [A]: [passStatus(A)] }, issueComments: [pin('2026-11-30T00:00:00Z')] }));
  assert.equal(older.pinnedSince, false);
  assert.equal(mergeOnlyVerdict(older).skip, true);
});

test('gather: a pin between the original review and a carry counts, even though the carry is newer', async () => {
  // B carries A's review (made 12-01). A contract pin on 12-03 is newer than that review, but older than the carry (12-05).
  const carried = { context: STATUS.codeReview, state: 'success', description: carriedDescription(A, 'No blocking findings'), created_at: '2026-12-05T00:00:00Z' };
  const origin = passStatus(A, '2026-12-01T10:00:00Z');
  const pin = { body: '<!-- cimmeria-factory:contract brief=x plan=y amend=z -->', created_at: '2026-12-03T00:00:00Z' };
  // The origin's status is read by the 7-character SHA the carry description names.
  const gh = fakeGh({ statuses: { [B]: [carried], aaaaaaa: [origin] }, issueComments: [pin] });
  const facts = await gather(gh, { before: B, after: 'd'.repeat(40) });
  assert.equal(facts.pinnedSince, true);
  assert.ok(gh.calls.includes('PAGED /repos/{repo}/commits/aaaaaaa/statuses'));
  assert.equal(mergeOnlyVerdict(facts).skip, false);
});

test('gather: a pin that lives only on the linked issue (not the PR) is read and wakes the reviewers', async () => {
  // cli.mjs posts the contract pin on the approved issue. The PR has no pin, so the read must go to the issue.
  const pin = { body: '<!-- cimmeria-factory:contract brief=x plan=y amend=z -->', created_at: '2026-12-03T00:00:00Z' };
  const gh = fakeGh({ statuses: { [A]: [passStatus(A)] }, comments: [], issueComments: [pin] });
  const facts = await gather(gh);
  assert.ok(gh.calls.includes('PAGED /repos/{repo}/issues/123/comments'), 'the pins are read from the linked issue');
  assert.equal(facts.pinnedSince, true);
  assert.equal(mergeOnlyVerdict(facts).skip, false);
});

test('gather: a pin is not read from the PR thread, and an unreadable issue wakes the reviewers (fail closed)', async () => {
  const pin = { body: '<!-- cimmeria-factory:contract brief=x plan=y amend=z -->', created_at: '2026-12-03T00:00:00Z' };
  // A pin that sits on the PR alone is not a contract pin for this issue: the PR comments are only read for ready markers.
  const onPr = await gather(fakeGh({ statuses: { [A]: [passStatus(A)] }, comments: [pin] }));
  assert.equal(onPr.pinnedSince, false);
  const unreadable = await gather(fakeGh({ statuses: { [A]: [passStatus(A)] }, failIssueComments: true }));
  assert.equal(unreadable.pinnedSince, null);
  assert.equal(mergeOnlyVerdict(unreadable).skip, false);
});

test('gather: a PR with no linked issue has no contract to pin, so pinnedSince is false', async () => {
  const facts = await gather(fakeGh({ statuses: { [A]: [passStatus(A)] } }), { pr: { body: 'no link', head: { ref: 'feature/x' } } });
  assert.equal(facts.pinnedSince, false);
});

test('gather: a missing previous head, new head or base is an error, and wakes', async () => {
  const facts = await gather(fakeGh(), { before: undefined });
  assert.ok(facts.error);
  assert.equal(mergeOnlyVerdict(facts).skip, false);
});

test('gather: the PR comments that cannot be read wake the reviewers (fail closed)', async () => {
  const facts = await gather(fakeGh({ statuses: { [A]: [passStatus(A)] }, failComments: true }));
  assert.match(facts.error, /comments on the pull request could not be read/);
  assert.equal(mergeOnlyVerdict(facts).skip, false);
});

test('gather: announced is true when a ready ping went out for the previous head, false otherwise', async () => {
  const ping = (sha) => ({ body: readyMarker(sha), created_at: '2026-12-02T00:00:00Z' });
  const yes = await gather(fakeGh({ statuses: { [A]: [passStatus(A)] }, comments: [ping(A)] }));
  assert.equal(yes.announced, true);
  assert.equal(mergeOnlyVerdict(yes).statuses[0].description, 'Carried forward from aaaaaaa (announced): No blocking findings');
  const no = await gather(fakeGh({ statuses: { [A]: [passStatus(A)] }, comments: [ping(B)] }));
  assert.equal(no.announced, false, 'a marker for another head does not count');
  assert.equal(mergeOnlyVerdict(no).statuses[0].description, 'Carried forward from aaaaaaa: No blocking findings');
});

test('latestStatuses keeps the newest status per context', () => {
  const m = latestStatuses([
    { context: 'x', state: 'failure', created_at: '2026-12-01T00:00:00Z' },
    { context: 'x', state: 'success', created_at: '2026-12-02T00:00:00Z' },
    { context: 'y', state: 'pending', created_at: '2026-12-01T00:00:00Z' },
  ]);
  assert.equal(m.get('x').state, 'success');
  assert.equal(m.get('y').state, 'pending');
});

test('ORIGINALITY_TOUCHED matches story and art-brief paths only', () => {
  assert.equal(ORIGINALITY_TOUCHED(['Content/Data/Story/Dialogue.csv']), true);
  assert.equal(ORIGINALITY_TOUCHED(['docs/art-briefs/ship.md']), true);
  assert.equal(ORIGINALITY_TOUCHED(['factory/lib/x.mjs']), false);
});

// ---------- the ping ----------

test('pingedBefore: true only when a ready marker for an earlier head of the carried review exists', () => {
  const earlier = readyMarker('a'.repeat(40));
  assert.equal(pingedBefore([earlier], 'aaaaaaa', 'b'.repeat(40)), true);
  assert.equal(pingedBefore([earlier], 'aaaaaaa', 'a'.repeat(40)), false, 'the same head is not an earlier one');
  assert.equal(pingedBefore([earlier], 'ccccccc', 'b'.repeat(40)), false);
  assert.equal(pingedBefore([earlier], null, 'b'.repeat(40)), false);
  assert.equal(pingedBefore(['no marker here'], 'aaaaaaa', 'b'.repeat(40)), false);
});

test('pingedBefore finds a marker on any earlier head of the chain, not only on the original reviewed head', () => {
  // A (never pinged) -> B (pinged) -> C: the marker on B is an earlier head of the same carried review.
  assert.equal(pingedBefore([readyMarker(B)], 'aaaaaaa', 'd'.repeat(40)), false, 'the original head is the only one named by from');
  assert.equal(pingedBefore([readyMarker(B)], 'bbbbbbb', 'd'.repeat(40)), true);
});

test('pingedHead: true only for a ready marker on exactly this head', () => {
  assert.equal(pingedHead([readyMarker(B)], B), true);
  assert.equal(pingedHead([readyMarker(A)], B), false);
  assert.equal(pingedHead(['no marker here'], B), false);
  assert.equal(pingedHead([], B), false);
  assert.equal(pingedHead([readyMarker(B)], null), false);
});

const readyPr = (sha = B) => ({ number: 7, state: 'open', draft: false, head: { ref: 'factory/issue-123', sha }, labels: [] });
const readyCi = { conclusion: 'success', status: 'completed', html_url: 'https://example.test/run' };
const carriedStatuses = [
  { context: STATUS.codeReview, state: 'success', description: carriedDescription(A, 'No blocking findings') },
  { context: STATUS.perf, state: 'success', description: 'Perf within budget' },
];

test('ready: a carried review whose head was already pinged gets a quiet marker only, no request and no mention', () => {
  const plan = readyPlan({ pr: readyPr(), statuses: carriedStatuses, files: ['factory/lib/x.mjs'], comments: [readyMarker(A)], reviewers: ['fixture-maintainer'], ci: readyCi, verifyOn: false, threads: [] });
  assert.equal(plan.ready, true);
  assert.deepEqual(plan.effects.map((e) => e.op), ['comment', 'addLabels']);
  assert.deepEqual(plan.effects[1].labels, ['factory:ready']);
  assert.ok(plan.effects.every((e) => e.op !== 'requestReviewers'));
  const body = plan.effects[0].body;
  assert.doesNotMatch(body, /@/);
  assert.match(body, /No new notification/);
  assert.ok(body.includes(readyMarker(B)));
});

test('ready: a carried review whose head was never pinged takes the full ping, with the review request', () => {
  const plan = readyPlan({ pr: readyPr(), statuses: carriedStatuses, files: ['factory/lib/x.mjs'], comments: [], reviewers: ['fixture-maintainer'], ci: readyCi, verifyOn: false, threads: [] });
  assert.equal(plan.ready, true);
  assert.ok(plan.effects.some((e) => e.op === 'requestReviewers' && e.reviewers.includes('fixture-maintainer')));
  assert.match(plan.effects.find((e) => e.op === 'comment').body, /@fixture-maintainer/);
});

test('ready: no ready signal until Factory CI passes on the new head', () => {
  const plan = readyPlan({ pr: readyPr(), statuses: carriedStatuses, files: ['factory/lib/x.mjs'], comments: [readyMarker(A)], reviewers: ['fixture-maintainer'], ci: { conclusion: 'failure' }, verifyOn: false, threads: [] });
  assert.equal(plan.ready, false);
});

test('ready: no ready signal while perf is not green on the new head, even with a carried review', () => {
  const statuses = carriedStatuses.map((s) => (s.context === STATUS.perf ? { ...s, state: 'pending' } : s));
  const plan = readyPlan({ pr: readyPr(), statuses, files: ['factory/lib/x.mjs'], comments: [readyMarker(A)], reviewers: ['fixture-maintainer'], ci: readyCi, verifyOn: false, threads: [] });
  assert.equal(plan.ready, false);
  assert.match(plan.reason, /perf/i);
});

const C = 'd'.repeat(40);
const perfOk = { context: STATUS.perf, state: 'success', description: 'Perf within budget' };
const readyFor = (sha, reviewStatus, comments) => readyPlan({ pr: readyPr(sha), statuses: [reviewStatus, perfOk], files: ['factory/lib/x.mjs'], comments, reviewers: ['fixture-maintainer'], ci: readyCi, verifyOn: false, threads: [] });

test('ready: a chain A (never pinged) -> B (pinged in full) -> C is quiet for C: the flag travels with the carry', async () => {
  // A is reviewed and its CI was red, so nobody was pinged. B merges main: the review is carried, not announced yet, so B gets the full ping.
  const vB = mergeOnlyVerdict(await gather(fakeGh({ statuses: { [A]: [passStatus(A)] }, comments: [] }), { before: A, after: B }));
  assert.equal(vB.skip, true);
  assert.doesNotMatch(vB.statuses[0].description, /announced/);
  const planB = readyFor(B, vB.statuses[0], []);
  assert.ok(planB.effects.some((e) => e.op === 'requestReviewers'), 'B was never announced: the full ping');
  const pingB = planB.effects.find((e) => e.op === 'comment').body;
  assert.ok(pingB.includes(readyMarker(B)));
  // C merges main again: B's ping is now on the PR, so the carry from A is announced and C's ping is quiet.
  const gC = await gather(fakeGh({ statuses: { [B]: [{ ...vB.statuses[0], created_at: '2026-12-02T00:00:00Z' }], aaaaaaa: [passStatus(A)] }, comments: [{ body: pingB, created_at: '2026-12-02T00:00:01Z' }] }), { before: B, after: C });
  const vC = mergeOnlyVerdict(gC);
  assert.equal(vC.skip, true);
  assert.equal(vC.statuses[0].description, 'Carried forward from aaaaaaa (announced): No blocking findings');
  const planC = readyFor(C, vC.statuses[0], [pingB]);
  assert.equal(planC.ready, true);
  assert.ok(planC.effects.every((e) => e.op !== 'requestReviewers'), 'C is quiet: no review request');
  assert.doesNotMatch(planC.effects.find((e) => e.op === 'comment').body, /@/);
  assert.ok(planC.effects.find((e) => e.op === 'comment').body.includes(readyMarker(C)));
});

test('ready: a fresh review of B that was never pinged gives C the full ping, even though A was announced', async () => {
  // A was pinged. B's review is fresh (not carried) and B was never pinged. C carries B's review: not announced, so the full ping.
  const bReview = { context: STATUS.codeReview, state: 'success', description: 'No blocking findings', created_at: '2026-12-02T00:00:00Z' };
  const gC = await gather(fakeGh({ statuses: { [B]: [bReview] }, comments: [{ body: readyMarker(A), created_at: '2026-12-01T00:00:01Z' }] }), { before: B, after: C });
  const vC = mergeOnlyVerdict(gC);
  assert.equal(vC.skip, true);
  assert.equal(vC.statuses[0].description, 'Carried forward from bbbbbbb: No blocking findings');
  const planC = readyFor(C, vC.statuses[0], [readyMarker(A)]);
  assert.ok(planC.effects.some((e) => e.op === 'requestReviewers' && e.reviewers.includes('fixture-maintainer')));
});

test('ready: a carry marked announced is quiet on its own, with no marker for the reviewed head in the comments', () => {
  const announced = { context: STATUS.codeReview, state: 'success', description: carriedDescription(A, 'No blocking findings', true) };
  const plan = readyFor(B, announced, []);
  assert.equal(plan.ready, true);
  assert.ok(plan.effects.every((e) => e.op !== 'requestReviewers'));
  assert.doesNotMatch(plan.effects.find((e) => e.op === 'comment').body, /@/);
});

// ---------- routing ----------

const pr = (action, over = {}) => ({ action, sender: human, repository: repo, before: A, pull_request: { number: 7, draft: false, labels: [], base: { sha: BASE }, head: { ref: 'factory/issue-123', sha: B, repo }, body: prBody, ...over } });
const names = (r) => r.wake.map((w) => w.agent).sort();
const skipFacts = { ...base(), beforeSha: A };
const wakeFacts = { ...base({ after: fp([file('factory/lib/x.mjs', '+changed')]) }), beforeSha: A };

test('route: a merge-only synchronize wakes no one, carries the review to the new head and names the carried-from SHA', () => {
  const r = route('pull_request', pr('synchronize'), { env, mergeOnly: skipFacts, files: ['factory/lib/x.mjs'] });
  assert.deepEqual(r.wake, []);
  assert.equal(r.carry.pr, 7);
  assert.equal(r.carry.sha, B);
  assert.deepEqual(r.carry.statuses.map((s) => s.context), [STATUS.codeReview]);
  assert.match(r.ignore, /review carried from aaaaaaa/);
});

test('route: an edited PR file on a synchronize wakes code-reviewer and says why in the summary note', () => {
  const r = route('pull_request', pr('synchronize'), { env, mergeOnly: wakeFacts, files: ['factory/lib/x.mjs'] });
  assert.deepEqual(names(r), ['code-reviewer']);
  assert.equal(r.carry, undefined);
  assert.match(r.reviewNote, /Reviewers woken on a merge-only push/);
});

test('route: a synchronize without merge-only facts is routed as before (no note, no carry)', () => {
  const r = route('pull_request', pr('synchronize'), { env, files: ['factory/lib/x.mjs'] });
  assert.deepEqual(names(r), ['code-reviewer']);
  assert.equal(r.carry, undefined);
  assert.equal(r.reviewNote, undefined);
});

test('route: a merge-only push never wakes test-engineer (it wakes only on opened or ready_for_review)', () => {
  const r = route('pull_request', pr('synchronize'), { env, mergeOnly: wakeFacts, files: ['factory/lib/x.mjs'] });
  assert.ok(!names(r).includes('test-engineer'));
});

test('route: opened, reopened and ready_for_review are never skipped, even with merge-only facts', () => {
  for (const action of ['opened', 'reopened', 'ready_for_review']) {
    const r = route('pull_request', pr(action), { env, mergeOnly: skipFacts, files: ['factory/lib/x.mjs'] });
    assert.ok(names(r).includes('code-reviewer'), `${action} wakes code-reviewer`);
    assert.equal(r.carry, undefined, `${action} carries nothing`);
  }
  assert.ok(names(route('pull_request', pr('opened'), { env, files: [] })).includes('test-engineer'));
});

test('route: draft, halted and fork pull requests are unchanged by a merge-only push', () => {
  const draft = route('pull_request', pr('synchronize', { draft: true }), { env, mergeOnly: skipFacts, files: [] });
  assert.equal(draft.wake.length, 0);
  assert.equal(draft.carry, undefined);
  assert.match(draft.ignore, /draft/);
  const halted = route('pull_request', pr('synchronize', { labels: [{ name: LABELS.halted }] }), { env, mergeOnly: skipFacts, files: [] });
  assert.equal(halted.wake.length, 0);
  assert.equal(halted.carry, undefined);
  const fork = route('pull_request', pr('synchronize', { head: { ref: 'factory/issue-123', sha: B, repo: { full_name: 'fork/r' } } }), { env, mergeOnly: skipFacts, files: [] });
  assert.equal(fork.wake.length, 0);
  assert.equal(fork.carry, undefined);
});

test('route: a skipped wake leaves no hop or round to count (no agent wakes, so no marker is needed)', () => {
  const r = route('pull_request', pr('synchronize'), { env, mergeOnly: skipFacts, files: ['factory/lib/x.mjs'] });
  assert.equal(r.wake.length, 0);
});
