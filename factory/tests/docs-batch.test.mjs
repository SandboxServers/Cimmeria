import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { route } from '../lib/routes.mjs';
import { resolveDocsBase, docsTrigger, docsHintApplies, watermarkProblem } from '../lib/docs.mjs';
import { planEffects } from '../lib/effects.mjs';
import { validate } from '../lib/validate.mjs';
import { incomingHop, nextHop, marker } from '../lib/hop.mjs';
import { buildPrompt } from '../lib/prompts.mjs';
import { docsFacts } from '../cli.mjs';
import { DOCS_BRANCH, DOCS_WATERMARK } from '../lib/config.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHA = '7633c7b06f89e8dae32017429d14496de2f1f36f';   // the watermark
const SHA2 = '0123456789abcdef0123456789abcdef01234567';  // main
const NOW = new Date('2026-12-15T12:00:00Z');
const daysAgo = (d) => new Date(NOW.getTime() - d * 86400000).toISOString();
const readJson = (rel) => JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));
const CODE = ['Source/SkidPatrolSkid/Private/Skid.cpp'];
const DOCS_ONLY = ['docs/factory.md'];

// A merged pull request since the watermark. `days` is how long ago it merged.
const pr = (number, days, files = CODE, mergeCommitSha = SHA2) => ({ number, mergedAt: daysAgo(days), mergeCommitSha, files });
const facts = (over = {}) => ({
  head: SHA2, watermarkText: `${SHA}\n`, reachable: true, watermarkSetAt: daysAgo(1),
  milestoneAtWatermark: 'M1', milestoneAtHead: 'M1', mergedPrs: [], openDocsPr: null, now: NOW, ...over,
});
const closedMerge = (number = 9) => ({
  action: 'closed',
  pull_request: { number, merged: true, base: { ref: 'main' }, head: { ref: 'steve/feature' } },
  repository: { default_branch: 'main' },
  sender: { login: 'steve', type: 'User' },
});
const docsWakes = (r) => r.wake.filter((w) => w.agent === 'docs-keeper');

test('schedule with no code pull request since the watermark: nothing wakes, with a reason', () => {
  const r = route('schedule', {}, { docs: facts({ mergedPrs: [pr(3, 2, DOCS_ONLY)] }) });
  assert.equal(r.wake.length, 0);
  assert.match(r.ignore, /nothing changed/);
});

test('four code pull requests on a young watermark wait; the fifth wakes, and a merged-PR close decides the same way', () => {
  const four = [1, 2, 3, 4].map((n) => pr(n, n));
  const five = [1, 2, 3, 4, 5].map((n) => pr(n, n));
  assert.equal(docsWakes(route('schedule', {}, { docs: facts({ mergedPrs: four }) })).length, 0);
  assert.equal(docsWakes(route('schedule', {}, { docs: facts({ mergedPrs: five }) })).length, 1);
  assert.equal(docsWakes(route('pull_request', closedMerge(5), { docs: facts({ mergedPrs: four }) })).length, 0);
  assert.equal(docsWakes(route('pull_request', closedMerge(5), { docs: facts({ mergedPrs: five }) })).length, 1);
});

test('one code pull request on a watermark seven or more days old wakes; six days does not', () => {
  assert.equal(docsWakes(route('schedule', {}, { docs: facts({ mergedPrs: [pr(1, 1)], watermarkSetAt: daysAgo(8) }) })).length, 1);
  assert.equal(docsWakes(route('schedule', {}, { docs: facts({ mergedPrs: [pr(1, 1)], watermarkSetAt: daysAgo(6) }) })).length, 0);
});

test('docs-only merges never count toward the threshold or the age rule', () => {
  const docsMerges = [1, 2, 3, 4, 5, 6].map((n) => pr(n, n, DOCS_ONLY));
  const r = route('schedule', {}, { docs: facts({ mergedPrs: docsMerges, watermarkSetAt: daysAgo(30) }) });
  assert.equal(docsWakes(r).length, 0);
  assert.match(r.ignore, /nothing changed/);
});

test('a changed milestone wakes the batch even with no code pull request', () => {
  const r = route('schedule', {}, { docs: facts({ milestoneAtHead: 'M2' }) });
  const [w] = docsWakes(r);
  assert.ok(w, 'docs-keeper wakes');
  assert.equal(w.data.reason, 'the milestone changed');
  assert.deepEqual(w.data.mergedPrs, []);
});

test('an open factory/docs pull request holds the batch; after it closes, the next trigger wakes exactly once', () => {
  const five = [1, 2, 3, 4, 5].map((n) => pr(n, n));
  const held = route('schedule', {}, { docs: facts({ mergedPrs: five, openDocsPr: 42 }) });
  assert.equal(held.wake.length, 0);
  assert.match(held.ignore, /#42/);
  // The apply step refuses a second docs pull request while one is open.
  const refused = planEffects('docs-keeper', docsOut(), docsCtx({ openDocsPr: 42 }));
  assert.equal(refused.some((e) => e.op === 'createPr'), false);
  assert.ok(refused.some((e) => e.op === 'note' && /is open/.test(e.message)));
  // Closed: the same backlog now wakes once.
  const after = route('schedule', {}, { docs: facts({ mergedPrs: five, openDocsPr: null }) });
  assert.equal(docsWakes(after).length, 1);
  assert.equal(after.wake.length, 1);
});

test('an unreachable or malformed watermark takes a bounded first run from a recent merge, never the repo root', () => {
  const recent = [pr(7, 3, CODE, SHA2)];
  for (const f of [{ reachable: false }, { watermarkText: 'not a sha\n', reachable: true }, { watermarkText: null, reachable: false }]) {
    const [w] = docsWakes(route('schedule', {}, { docs: facts({ ...f, mergedPrs: recent, watermarkSetAt: null }) }));
    assert.ok(w, JSON.stringify(f));
    assert.equal(w.data.base.mode, 'first-run');
    assert.equal(w.data.base.sha, SHA2);
    assert.equal(w.data.base.firstRunFrom, 7);
    assert.match(w.data.base.sha, /^[0-9a-f]{40}$/);
  }
});

test('with no usable watermark and no merge in 14 days there is no base at all: nothing wakes', () => {
  const r = route('schedule', {}, { docs: facts({ watermarkText: null, reachable: false, mergedPrs: [pr(3, 20)] }) });
  assert.equal(r.wake.length, 0);
  assert.match(r.ignore, /nothing to diff/);
  assert.equal(resolveDocsBase({ watermarkText: null, reachable: false, mergedPrs: [pr(3, 20)], now: NOW }).mode, 'none');
});

test('no merge in 14 days on a valid watermark: nothing wakes', () => {
  assert.equal(docsWakes(route('schedule', {}, { docs: facts({ mergedPrs: [] }) })).length, 0);
});

test('unreadable facts wake nothing, and say why', () => {
  const unreadable = route('schedule', {}, { docs: { unreadable: 'GET /repos/{repo}/commits/main -> 500: boom' } });
  assert.equal(unreadable.wake.length, 0);
  assert.match(unreadable.ignore, /could not be read/);
  assert.equal(route('schedule', {}, {}).wake.length, 0);
  assert.match(route('schedule', {}, {}).ignore, /not read/);
  assert.equal(route('schedule', {}, { docs: facts({ head: 'main' }) }).wake.length, 0);
  assert.equal(route('schedule', {}, { docs: facts({ openDocsPr: undefined }) }).wake.length, 0);
});

test('a schedule wakes the nit-sweeper and the docs-keeper together, nit sweeper first, neither suppressing the other', () => {
  const nits = { number: 7, open: [{ key: 'k1', area: 'factory', path: 'factory/lib/x.mjs', line: 4, rule: 'r', text: 't' }] };
  const both = route('schedule', {}, { nits, docs: facts({ mergedPrs: [1, 2, 3, 4, 5].map((n) => pr(n, n)) }) });
  assert.deepEqual(both.wake.map((w) => w.agent), ['nit-sweeper', 'docs-keeper']);
  const onlyDocs = route('schedule', {}, { nits: { number: 7, open: [] }, docs: facts({ mergedPrs: [1, 2, 3, 4, 5].map((n) => pr(n, n)) }) });
  assert.deepEqual(onlyDocs.wake.map((w) => w.agent), ['docs-keeper']);
  const onlyNits = route('schedule', {}, { nits, docs: facts({ mergedPrs: [] }) });
  assert.deepEqual(onlyNits.wake.map((w) => w.agent), ['nit-sweeper']);
});

test('the docs wake carries the base mode and SHA, the head SHA, the reason and the merged pull requests', () => {
  const [w] = docsWakes(route('schedule', {}, { docs: facts({ mergedPrs: [1, 2, 3, 4, 5].map((n) => pr(n, n)) }) }));
  assert.equal(w.lane, 'hosted');
  assert.equal(w.model, 'sonnet');
  assert.equal(w.effort, 'medium');
  assert.deepEqual(w.subject, { type: 'docs' });
  assert.deepEqual(w.data.base, { mode: 'watermark', sha: SHA, reason: `watermark ${SHA.slice(0, 12)}`, firstRunFrom: null });
  assert.equal(w.data.head, SHA2);
  assert.match(w.data.reason, /5 code pull requests/);
  assert.deepEqual(w.data.mergedPrs.map((p) => p.number), [1, 2, 3, 4, 5]);
  assert.deepEqual(Object.keys(w.data.mergedPrs[0]).sort(), ['mergeCommitSha', 'mergedAt', 'number']);
});

test('a scheduled wake is hop 1: no human sender, no dispatch hop, no earlier marker', () => {
  const incoming = incomingHop({ senderIsHuman: false, dispatchHop: undefined, threadTexts: [] });
  assert.equal(incoming, 0);
  assert.equal(nextHop(incoming), 1);
  assert.equal(nextHop(5), null);
});

test('a docs batch result that is ready is a pull request on factory/docs whose body carries the hop marker', () => {
  const fx = planEffects('docs-keeper', docsOut(), docsCtx({ hop: 1 }));
  const pr1 = fx.find((e) => e.op === 'createPr');
  assert.ok(pr1);
  assert.equal(pr1.head, DOCS_BRANCH);
  assert.ok(pr1.body.includes(marker(1, 'docs-keeper', 0)), 'hop marker present');
});

test('the watermark must equal the head SHA the batch documented up to', () => {
  assert.equal(watermarkProblem(`${SHA2}\n`, SHA2), null);
  assert.match(watermarkProblem(`${SHA}\n`, SHA2), /not the diffed main SHA/);
  assert.match(watermarkProblem(null, SHA2), /missing/);
  assert.match(watermarkProblem(`${SHA2}\nextra\n`, SHA2), /one 40-character SHA/);
});

test('a no-drift run still moves the watermark through a watermark-only pull request', () => {
  const fx = planEffects('docs-keeper', docsOut({ fixes: [], first_run: false }), docsCtx());
  const pr1 = fx.find((e) => e.op === 'createPr');
  assert.match(pr1.body, /Watermark only/);
});

test('the docs-hint applies to a code pull request, and never to docs-only, mixed docs or factory/docs pull requests', () => {
  assert.equal(docsHintApplies({ files: CODE, headRef: 'steve/feature' }), true);
  assert.equal(docsHintApplies({ files: DOCS_ONLY, headRef: 'steve/feature' }), false);
  assert.equal(docsHintApplies({ files: ['CLAUDE.md'], headRef: 'steve/feature' }), false);
  assert.equal(docsHintApplies({ files: [...CODE, 'docs/factory.md'], headRef: 'steve/feature' }), false);
  assert.equal(docsHintApplies({ files: CODE, headRef: DOCS_BRANCH }), false);
  assert.equal(docsHintApplies({ files: [], headRef: 'steve/feature' }), false);
});

test('the code-reviewer prompt asks for the fifth check only where the hint applies', () => {
  const base = { subject: { type: 'pr', number: 9, headRef: 'steve/feature', headSha: SHA2 }, hop: 2, event: 'pull_request' };
  const on = buildPrompt('code-reviewer', { ...base, data: { docsHint: true } });
  const off = buildPrompt('code-reviewer', { ...base, data: { docsHint: false } });
  const none = buildPrompt('code-reviewer', { ...base, data: undefined });
  assert.match(on, /fifth check/);
  assert.match(on, /docs-hint/);
  assert.doesNotMatch(off, /fifth check/);
  assert.doesNotMatch(none, /fifth check/);
});

test('the docs-keeper prompt names the reason, the base, the head and the merged pull requests', () => {
  const text = buildPrompt('docs-keeper', {
    subject: { type: 'docs' }, hop: 1, event: 'schedule',
    data: { reason: '5 code pull requests', base: { sha: SHA, mode: 'watermark', reason: 'watermark' }, head: SHA2, mergedPrs: [{ number: 11 }] },
  });
  assert.match(text, /5 code pull requests/);
  assert.ok(text.includes(SHA));
  assert.ok(text.includes(SHA2));
  assert.match(text, /#11/);
  assert.match(text, /docs\/factory\.md|docs\//);
});

// --- code-reviewer docs hint -------------------------------------------------------------------------

// A factory branch, so review.changes would be dispatched if a blocking finding asked for it.
const crCtx = (over = {}) => ({
  hop: 2, round: 0, subject: { type: 'pr', number: 9, headRef: 'factory/issue-9', headSha: SHA2 },
  data: { docsHint: true }, defaultBranch: 'main', runUrl: 'https://example.test/run', ...over,
});
const hint = (over = {}) => ({ path: 'docs/factory.md', line: 1, body: 'The routing table still names the old trigger.', severity: 'nit', blocking_reason: null, lenses: ['contract'], tag: 'docs-hint', ...over });
const crOut = (comments, over = {}) => ({ verdict: 'pass', summary_markdown: 'Looks right.', contract: [], thread_resolutions: [], comments, ...over });

test('a docs-hint-only review keeps the pass verdict with no blocking status, thread or review.changes', () => {
  const fx = planEffects('code-reviewer', crOut([hint()]), crCtx());
  const review = fx.find((e) => e.op === 'review');
  assert.equal(review.event, 'COMMENT');
  assert.match(review.body, /\n\nDocs hint: The routing table still names the old trigger\./);
  assert.deepEqual(review.comments, []);
  const status = fx.find((e) => e.op === 'status');
  assert.equal(status.state, 'success');
  assert.equal(fx.some((e) => e.op === 'dispatch'), false);
  assert.equal(fx.some((e) => e.op === 'thread' || /thread/i.test(e.op)), false);
  assert.equal(fx.some((e) => e.op === 'recordNits'), false, 'a hint is never filed as a nit');
});

test('a second docs hint in one review is dropped, with a note', () => {
  const fx = planEffects('code-reviewer', crOut([hint({ body: 'First.' }), hint({ body: 'Second.' })]), crCtx());
  const review = fx.find((e) => e.op === 'review');
  assert.match(review.body, /Docs hint: First\./);
  assert.doesNotMatch(review.body, /Second/);
  assert.ok(fx.some((e) => e.op === 'note' && /1 extra docs hint\(s\) dropped/.test(e.message)));
});

test('a docs hint tagged blocking is demoted to a hint: shown, noted, and it still does not block', () => {
  const blocking = hint({ severity: 'blocking', blocking_reason: 'correctness-bug', evidence: 'the doc is wrong' });
  const fx = planEffects('code-reviewer', crOut([blocking]), crCtx());
  assert.equal(fx.find((e) => e.op === 'review').event, 'COMMENT');
  assert.equal(fx.find((e) => e.op === 'status').state, 'success');
  assert.equal(fx.some((e) => e.op === 'dispatch'), false);
  assert.ok(fx.some((e) => e.op === 'note' && /a docs hint cannot block/.test(e.message)));
  assert.match(fx.find((e) => e.op === 'review').body, /Docs hint:/);
});

test('a docs hint is dropped, with a note, where the route says the hint does not apply', () => {
  const fx = planEffects('code-reviewer', crOut([hint()]), crCtx({ data: { docsHint: false } }));
  assert.doesNotMatch(fx.find((e) => e.op === 'review').body, /Docs hint:/);
  assert.ok(fx.some((e) => e.op === 'note' && /does not apply/.test(e.message)));
});

test('a docs hint next to a blocking finding leaves the blocking finding in charge', () => {
  const blocker = { path: 'Source/a.cpp', line: 3, body: 'leak', severity: 'blocking', blocking_reason: 'correctness-bug', evidence: 'reproduced', lenses: ['bugs'] };
  const fx = planEffects('code-reviewer', crOut([hint(), blocker], { verdict: 'changes' }), crCtx());
  assert.equal(fx.find((e) => e.op === 'status').state, 'failure');
  assert.equal(fx.some((e) => e.op === 'dispatch' && e.type === 'review.changes'), true);
  assert.match(fx.find((e) => e.op === 'review').body, /Docs hint:/);
});

test('the code-reviewer schema accepts a comment with or without the docs-hint tag, and refuses any other tag', () => {
  const schema = readJson('factory/schemas/code-reviewer.json');
  const plain = { path: 'a.cpp', line: 1, body: 'b', severity: 'nit', blocking_reason: null, lenses: ['rules'] };
  assert.deepEqual(validate(schema, crOut([plain])), []);
  assert.deepEqual(validate(schema, crOut([{ ...plain, tag: 'docs-hint' }])), []);
  assert.notDeepEqual(validate(schema, crOut([{ ...plain, tag: 'blocking' }])), []);
  assert.notDeepEqual(validate(schema, crOut([{ ...plain, tag: 'docs' }])), []);
});

// --- docs facts from GitHub ----------------------------------------------------------------------------

test('docsFacts reads the head, the watermark, the milestone and the merged code pull requests; a failed read is unreadable', async () => {
  const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
  const saved = process.env.GITHUB_REPOSITORY;
  process.env.GITHUB_REPOSITORY = 'owner/repo';
  try {
    const calls = [];
    const gh = {
      async req(method, path) {
        calls.push(path);
        if (path === '/repos/{repo}/commits/main') return { sha: SHA2 };
        if (path.includes(`/contents/${DOCS_WATERMARK}?ref=main`)) return { encoding: 'base64', content: b64(`${SHA}\n`) };
        if (path.includes(`/contents/factory/milestone.json?ref=${SHA}`)) return { encoding: 'base64', content: b64('{"id":"M1"}') };
        if (path.includes('/contents/factory/milestone.json?ref=main')) return { encoding: 'base64', content: b64('{"id":"M1"}') };
        if (path.startsWith(`/repos/{repo}/compare/${SHA}...${SHA2}`)) return { status: 'ahead' };
        if (path.includes(`/commits?sha=main&path=${DOCS_WATERMARK}`)) return [{ commit: { committer: { date: daysAgo(8) } } }];
        if (path === `/repos/{repo}/commits/${SHA}`) return { commit: { committer: { date: daysAgo(8) } } };
        if (path.includes('/pulls?state=closed')) return [{ number: 3, merged_at: daysAgo(1), updated_at: daysAgo(1), merge_commit_sha: SHA2 }];
        if (path.includes('/pulls?state=open')) return [];
        throw new Error(`unexpected ${path}`);
      },
      async paged(path) {
        if (path === '/repos/{repo}/pulls/3/files') return [{ filename: CODE[0] }];
        throw new Error(`unexpected ${path}`);
      },
    };
    const f = await docsFacts(gh, NOW);
    assert.equal(f.unreadable, undefined);
    assert.equal(f.head, SHA2);
    assert.equal(f.reachable, true);
    assert.equal(f.openDocsPr, null);
    assert.deepEqual(f.mergedPrs.map((p) => [p.number, p.files]), [[3, CODE]]);
    const r = route('schedule', {}, { docs: f });
    assert.equal(docsWakes(r).length, 1, 'stale watermark with one code PR wakes');
    const broken = { async req() { throw new Error('GET /repos/{repo}/commits/main -> 500: boom'); }, async paged() { return []; } };
    const u = await docsFacts(broken, NOW);
    assert.match(u.unreadable, /500/);
    assert.equal(route('schedule', {}, { docs: u }).wake.length, 0);
  } finally {
    if (saved === undefined) delete process.env.GITHUB_REPOSITORY; else process.env.GITHUB_REPOSITORY = saved;
  }
});

// --- workflow ----------------------------------------------------------------------------------------

test('factory.yml keeps the weekly schedule and manual dispatch, with no workflow-level concurrency and one new job (ready, #102)', { skip: 'R3: reads .github/workflows/factory.yml' }, () => {
  const text = readFileSync(join(ROOT, '.github/workflows/factory.yml'), 'utf8');
  assert.match(text, /cron: '0 9 \* \* 1'/);
  assert.match(text, /^  workflow_dispatch:/m);
  assert.match(text, /^permissions: \{\}$/m);
  assert.doesNotMatch(text, /^concurrency:/m, 'concurrency is job-level only');
  // Job ids live under the top-level `jobs:` key only (not under `on:`).
  const jobsBlock = text.slice(text.indexOf('\njobs:\n'));
  const jobs = [...jobsBlock.matchAll(/^  ([a-z][a-z-]*):$/gm)].map((m) => m[1]);
  // `decompose` (#92) runs after route on approval of a decomposed parent; no agent runs in it.
  // `reconcile-watchdog` (#135) starts a reconcile run when the last one is stale; it holds only actions: write.
  assert.deepEqual(jobs, ['route', 'reconcile-watchdog', 'agent-hosted', 'agent-windows', 'republish', 'ready', 'decompose', 'apply']);
});

test('the hosted agent job holds a read-only token and a per-agent concurrency group; apply has its own group', { skip: 'R3: reads .github/workflows/factory.yml' }, () => {
  const text = readFileSync(join(ROOT, '.github/workflows/factory.yml'), 'utf8');
  const block = (name) => {
    const start = text.indexOf(`\n  ${name}:\n`);
    assert.ok(start >= 0, `job ${name} exists`);
    const rest = text.slice(start + 1);
    const next = rest.slice(1).search(/\n  [a-z][a-z-]*:\n/);
    return next < 0 ? rest : rest.slice(0, next + 1);
  };
  const hosted = block('agent-hosted');
  assert.match(hosted, /contents: read/);
  assert.doesNotMatch(hosted, /: write/, 'no write token in the agent job');
  assert.match(hosted, /group: factory-agent-\$\{\{ matrix\.wake\.subject\.type \}\}/);
  assert.match(hosted, /matrix\.wake\.agent \}\}/);
  assert.match(block('apply'), /group: factory-apply-/);
});

test('actionlint passes on the factory workflows when it is installed', { skip: 'R3: reads .github/workflows/factory.yml' }, (t) => {
  const probe = spawnSync('actionlint', ['-version'], { encoding: 'utf8' });
  if (probe.error || probe.status !== 0) { t.skip('actionlint is not installed here'); return; }
  const files = ['factory.yml', 'factory-reconcile.yml'].map((f) => join(ROOT, '.github/workflows', f));
  const r = spawnSync('actionlint', files, { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('factory-reconcile.yml: scheduled, default-branch code, read-only scan, no workflow-level concurrency', { skip: 'R3: reads .github/workflows/factory-reconcile.yml' }, () => {
  const text = readFileSync(join(ROOT, '.github/workflows/factory-reconcile.yml'), 'utf8');
  // Off the busy :00/:20/:40 minutes, 20 minutes apart (#135).
  assert.match(text, /cron: '7,27,47 \* \* \* \*'/);
  assert.match(text, /workflow_dispatch/);
  assert.match(text, /^permissions: \{\}$/m);
  assert.doesNotMatch(text, /^concurrency:/m, 'concurrency must not be at workflow level');
  assert.equal((text.match(/cancel-in-progress: false/g) ?? []).length, 2, 'both jobs');
  assert.match(text, /ref: \$\{\{ github\.event\.repository\.default_branch \}\}/);
  for (const line of text.split('\n').filter((l) => /^\s*run:/.test(l))) {
    assert.doesNotMatch(line, /github\.event/, `event text interpolated into a run: script: ${line}`);
  }
});

test('CLAUDE.md stays under 200 lines', { skip: 'R3: reads docs/factory.md' }, () => {
  const lines = readFileSync(join(ROOT, 'CLAUDE.md'), 'utf8').split('\n').length;
  assert.ok(lines < 200, `CLAUDE.md has ${lines} lines`);
  assert.ok(existsSync(join(ROOT, 'docs/factory.md')));
});

// --- shared fixtures ----------------------------------------------------------------------------------

function docsOut(over = {}) {
  return {
    status: 'ready', branch: DOCS_BRANCH, title: 'Docs: catch up with 5 merged pull requests',
    body_markdown: 'Documented the factory and the trigger.',
    watermark_from: SHA, watermark_to: SHA2, first_run: false, code_prs: 5,
    fixes: [{ path: 'docs/factory.md', summary: 'Describe the docs batch.', caused_by_pr: 42 }],
    open_questions: [],
    ...over,
  };
}
const docsCtx = (over = {}) => ({ hop: 1, round: 0, subject: {}, defaultBranch: 'main', openDocsPr: null, pushed: true, ...over });
