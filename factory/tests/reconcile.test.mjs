import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reconcile, renderTracking, scanNote, trackingSignature, MERGED_LOOKUP_CAP } from '../lib/reconcile.mjs';
import { readSnapshot } from '../lib/reconcile-gh.mjs';
import { marker } from '../lib/hop.mjs';
import { route } from '../lib/routes.mjs';
import { LABELS, MAX_HOPS, MAX_FIX_ROUNDS } from '../lib/config.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const FIXTURES = join(ROOT, 'factory', 'tests', 'fixtures', 'reconcile');
const NOW = Date.parse('2026-06-01T12:00:00Z');
const env = { FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' };
const human = { login: 'rhea-dev', type: 'User' };
const bot = { login: 'cimmeria-factory[bot]', type: 'Bot' };
const repo = { full_name: 'o/r' };
const issue = (n, labels = []) => ({ number: n, labels: labels.map((name) => ({ name })) });

const load = (name) => JSON.parse(readFileSync(join(FIXTURES, name), 'utf8'));
const byKey = (list, key) => list.find((x) => x.key === key);
const minutes = (m) => new Date(NOW + m * 60 * 1000).toISOString();

test('fixtures exist for each check and for the healthy repo', () => {
  const names = readdirSync(FIXTURES).sort();
  for (const n of ['healthy.json', 'check1-approved-no-run.json', 'check2-orphan-started.json', 'check3-pr-missing-review.json',
    'check4-closed-pr-in-pr.json', 'check5-apply-failed.json', 'check6-milestone-ready.json', 'check7-review-stalled.json']) {
    assert.ok(names.includes(n), n);
  }
});

test('check 1: approved issue with no run and no PR is repaired by a factory.reconcile dispatch to its implementer', () => {
  const { findings, repairs } = reconcile(load('check1-approved-no-run.json'), NOW);
  assert.deepEqual(findings, [{ key: 'approved:12', check: 1, message: findings[0].message, action: 'repair' }]);
  assert.match(findings[0].message, /approved with no run and no PR/);
  assert.deepEqual(repairs, [{
    key: 'approved:12', check: 1, attempt: 1,
    effect: { op: 'dispatch', type: 'factory.reconcile', payload: { subject: { type: 'issue', number: 12 }, wake: 'cpp-implementer', hop: 1, round: 0 } },
  }]);
});

test('check 1: a spec-writer hop from before the human approval does not block the repair, and the repair is hop 1', () => {
  // Real threads look like this: the spec-writer (hop 2) posted before the approval, so the approval restarts the chain.
  const { findings, repairs } = reconcile(load('check1-approved-after-spec-thread.json'), NOW);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].action, 'repair');
  assert.deepEqual(repairs, [{
    key: 'approved:12', check: 1, attempt: 1,
    effect: { op: 'dispatch', type: 'factory.reconcile', payload: { subject: { type: 'issue', number: 12 }, wake: 'cpp-implementer', hop: 1, round: 0 } },
  }]);
});

test('check 1: a factory marker posted after the human approval means the chain is already moving (no repair)', () => {
  const s = load('check1-approved-after-spec-thread.json');
  s.issues[0].comments.push({ id: 7003, body: `Implementer picked it up. ${marker(1, 'cpp-implementer', 0)}`, createdAt: '2026-06-01T10:05:00Z', author: 'cimmeria-factory[bot]', authorType: 'Bot', association: 'NONE' });
  assert.deepEqual(reconcile(s, NOW).findings, []);
});

test('active run scope: an unrelated active run (not linked from the issue) does not hold a repair back', () => {
  const s = load('check1-approved-no-run.json');
  s.runs = [{ id: 777, name: 'Factory agents', path: '.github/workflows/factory.yml', status: 'in_progress', conclusion: null,
    headSha: 'ffff000111222', createdAt: '2026-06-01T11:55:00Z', updatedAt: '2026-06-01T11:56:00Z', url: 'https://github.com/o/r/actions/runs/777' }];
  const { findings, repairs } = reconcile(s, NOW);
  assert.equal(findings[0].action, 'repair');
  assert.equal(repairs.length, 1);
});

test('active run scope: a run linked from the item\'s started comment means the item is waiting', () => {
  const s = load('check1-approved-no-run.json');
  s.issues[0].comments = [{ id: 8001, body: '⏳ **cpp-implementer** started · [watch the run](https://github.com/o/r/actions/runs/555)', createdAt: '2026-06-01T11:50:00Z', author: 'cimmeria-factory[bot]', authorType: 'Bot', association: 'NONE' }];
  s.runs = [{ id: 555, name: 'Factory agents', path: '.github/workflows/factory.yml', status: 'in_progress', conclusion: null,
    headSha: null, createdAt: '2026-06-01T11:50:00Z', updatedAt: '2026-06-01T11:51:00Z', url: 'https://github.com/o/r/actions/runs/555' }];
  const { findings, repairs } = reconcile(s, NOW);
  assert.equal(findings[0].action, 'waiting');
  assert.deepEqual(repairs, []);
});

test('active run scope: the reconcile scan run itself never holds a repair back', () => {
  const s = load('check1-approved-no-run.json');
  s.runs = [{ id: 888, name: 'Factory reconcile', path: '.github/workflows/factory-reconcile.yml', status: 'in_progress', conclusion: null,
    headSha: 'main0000', createdAt: '2026-06-01T11:59:00Z', updatedAt: '2026-06-01T11:59:00Z', url: 'https://github.com/o/r/actions/runs/888' }];
  const { findings, repairs } = reconcile(s, NOW);
  assert.equal(findings[0].action, 'repair');
  assert.equal(repairs.length, 1);
});

test('check 2: an orphaned started comment whose run completed is edited in place to its outcome', () => {
  const { findings, repairs } = reconcile(load('check2-orphan-started.json'), NOW);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].key, 'orphan-started:14:9001');
  assert.equal(findings[0].action, 'repair');
  assert.match(findings[0].message, /run ended \(failure\)/);
  assert.equal(repairs.length, 1);
  assert.deepEqual(repairs[0], {
    key: 'orphan-started:14:9001', check: 2, attempt: 1,
    effect: { op: 'updateComment', id: 9001, body: `**cpp-implementer** run ended: failure ${marker(0, 'reconcile', 0)}` },
  });
  // the edit wakes nothing: its marker is the reconcile marker at the thread's current hop (0 here) and round
  assert.equal(repairs[0].effect.body, '**cpp-implementer** run ended: failure <!-- cimmeria-factory:hop=0 agent=reconcile -->');
});

test('check 3: open PR missing its code-review status is woken at the next hop, with the PR round', () => {
  const { findings, repairs } = reconcile(load('check3-pr-missing-review.json'), NOW);
  const f = byKey(findings, 'pr-missing:21:abc1234:factory/code-review');
  assert.ok(f, 'finding exists');
  assert.equal(f.action, 'repair');
  assert.equal(f.check, 3);
  // the PR's own latest marker is hop=1, so the next step is hop 2
  assert.deepEqual(repairs, [{
    key: 'pr-missing:21:abc1234:factory/code-review', check: 3, attempt: 1,
    effect: {
      op: 'dispatch', type: 'factory.reconcile',
      payload: { subject: { type: 'pr', number: 21, headRef: 'factory/issue-12', headSha: 'abc1234def5678' }, wake: 'code-reviewer', hop: 2, round: 0 },
    },
  }]);
  // the CI run for the head exists, so no CI finding
  assert.equal(findings.some((x) => x.key.endsWith(':ci')), false);
});

test('check 3: a missing Factory CI run for the head is reported only, never woken', () => {
  const s = load('check3-pr-missing-review.json');
  s.runs = [];
  const { findings, repairs } = reconcile(s, NOW);
  const ci = byKey(findings, 'pr-missing:21:abc1234:ci');
  assert.ok(ci);
  assert.equal(ci.action, 'reported');
  assert.match(ci.message, /no Factory CI run for abc1234/);
  // the code-review repair is still planned; the CI finding adds no repair and no wake
  assert.equal(repairs.some((r) => r.key.endsWith(':ci')), false);
});

test('check 3: a missing perf status is reported only and never woken', () => {
  const s = load('check3-pr-missing-review.json');
  s.prs[0].statuses = [{ context: 'factory/code-review', state: 'success' }];
  s.prs[0].files = ['Source/SkidPatrolSkid/Private/Skid.cpp'];
  const { findings, repairs } = reconcile(s, NOW);
  const perf = byKey(findings, 'pr-missing:21:abc1234:factory/perf');
  assert.ok(perf, 'a perf status is required for a runtime path');
  assert.equal(perf.action, 'reported');
  assert.equal(repairs.some((r) => r.key.includes('factory/perf')), false);
  // the originality status is also required for Source/ only if the path is a story path: it is not
  assert.equal(byKey(findings, 'pr-missing:21:abc1234:factory/originality'), undefined);
});

test('check 4: closed PR still marked factory:in-pr has the label removed; nothing else is written', () => {
  const { findings, repairs } = reconcile(load('check4-closed-pr-in-pr.json'), NOW);
  assert.deepEqual(findings.map((f) => f.key), ['closed-pr-in-pr:9']);
  assert.equal(findings[0].action, 'repair');
  assert.deepEqual(repairs, [{
    key: 'closed-pr-in-pr:9', check: 4, attempt: 1,
    effect: { op: 'removeLabel', issue: 9, label: LABELS.inPr },
  }]);
});

test('check 4: a closed PR inside the grace period is left alone', () => {
  const s = load('check4-closed-pr-in-pr.json');
  s.prs[0].closedAt = minutes(-5);
  assert.deepEqual(reconcile(s, NOW).findings, []);
});

test('check 5: a failed apply with an unexpired artifact is reported with the exact re-run command; no write', () => {
  const { findings, repairs } = reconcile(load('check5-apply-failed.json'), NOW);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].key, 'apply-failed:55:1');
  assert.equal(findings[0].action, 'reported');
  assert.match(findings[0].message, /gh run rerun 55 --failed/);
  assert.deepEqual(repairs, []);
});

test('check 5: an expired artifact is no longer reported', () => {
  const s = load('check5-apply-failed.json');
  s.applyFailures[0].artifactExpiresAt = '2026-05-30T00:00:00Z';
  assert.deepEqual(reconcile(s, NOW).findings, []);
});

test('check 6: the next milestone issue whose dependencies merged is reported only', () => {
  const { findings, repairs } = reconcile(load('check6-milestone-ready.json'), NOW);
  assert.deepEqual(findings.map((f) => [f.key, f.action]), [['milestone-ready:02-courier-route.md', 'reported']]);
  assert.match(findings[0].message, /ready to open 02-courier-route\.md/);
  assert.deepEqual(repairs, []);
});

test('check 7: a blocking review with no fixer after it is repaired by waking the PR agent at the next hop, with the PR round', () => {
  const { findings, repairs } = reconcile(load('check7-review-stalled.json'), NOW);
  assert.deepEqual(findings.map((f) => [f.key, f.action]), [['review-stalled:21:abc1234', 'repair']]);
  assert.deepEqual(repairs, [{
    key: 'review-stalled:21:abc1234', check: 7, attempt: 1,
    effect: {
      op: 'dispatch', type: 'factory.reconcile',
      payload: { subject: { type: 'pr', number: 21, headRef: 'factory/issue-12', headSha: 'abc1234def5678' }, wake: 'cpp-implementer', hop: 3, round: 1 },
    },
  }]);
});

test('check 7: a fixer that started after the review (its comment on the PR) means the review is not stalled', () => {
  const s = load('check7-review-stalled.json');
  s.prs[0].comments = [{ id: 1, body: '⏳ **cpp-implementer** started · [watch the run](https://example.test/run/1)', createdAt: '2026-06-01T10:30:00Z' }];
  assert.deepEqual(reconcile(s, NOW).findings, []);
});

test('check 7: a fixer that ended blocked after the review is not re-dispatched', () => {
  const s = load('check7-review-stalled.json');
  s.prs[0].comments = [{ id: 2, body: '⛔ **cpp-implementer** blocked\n\n<!-- cimmeria-factory:hop=3 agent=cpp-implementer round=1 -->', createdAt: '2026-06-01T10:40:00Z' }];
  const { findings, repairs } = reconcile(s, NOW);
  assert.deepEqual(findings, []);
  assert.deepEqual(repairs, []);
});

test('check 7: a CI run created after the review does not count as a fixer', () => {
  const s = load('check7-review-stalled.json');
  s.runs = [{ ...s.runs[0], createdAt: '2026-06-01T10:30:00Z' }];
  assert.equal(reconcile(s, NOW).repairs.length, 1);
});

test('check 7: a blocker or no-autofix label means no repair', () => {
  for (const label of [LABELS.blocker, LABELS.noAutofix]) {
    const s = load('check7-review-stalled.json');
    s.prs[0].labels = [label];
    assert.deepEqual(reconcile(s, NOW).repairs, [], label);
  }
});

test('check 7: an active run on the head SHA means the review is not stalled (the item is waiting)', () => {
  const s = load('check7-review-stalled.json');
  s.runs = [{ ...s.runs[0], status: 'in_progress', conclusion: null, createdAt: '2026-06-01T09:00:00Z' }];
  const { findings, repairs } = reconcile(s, NOW);
  assert.equal(findings[0].action, 'waiting');
  assert.deepEqual(repairs, []);
});

test('check 7: a hop-5 chain halts: no dispatch, and the finding says so', () => {
  const s = load('check7-review-stalled.json');
  s.prs[0].texts = [marker(MAX_HOPS, 'cpp-implementer', 1)];
  const { findings, repairs } = reconcile(s, NOW);
  assert.equal(findings[0].action, 'halted');
  assert.match(findings[0].why, /5 steps/);
  assert.deepEqual(repairs, []);
});

test('check 7: round 7 is reported only, never dispatched', () => {
  const s = load('check7-review-stalled.json');
  s.prs[0].texts = [marker(2, 'cpp-implementer', MAX_FIX_ROUNDS)];
  const { findings, repairs } = reconcile(s, NOW);
  assert.equal(findings[0].action, 'reported');
  assert.match(findings[0].message, /7 fix rounds/);
  assert.deepEqual(repairs, []);
});

test('healthy repo: no findings and zero writes', () => {
  const { findings, repairs } = reconcile(load('healthy.json'), NOW);
  assert.deepEqual(findings, []);
  assert.deepEqual(repairs, []);
});

test('healthy repo: the tracking comment says nothing is stuck and the signature is stable', () => {
  const first = renderTracking({ findings: [], repairs: [], prev: undefined, now: NOW });
  assert.match(first.body, /Nothing is stuck\./);
  // repeat run: same signature, so the caller does not edit the comment
  const second = renderTracking({ findings: [], repairs: [], prev: first.body, now: NOW + 30 * 60 * 1000 });
  assert.equal(second.sig, first.sig);
  assert.equal(trackingSignature(first.body), first.sig);
});

test('repeat run with a report-only finding keeps the same signature: no summary edit', () => {
  const s = load('check5-apply-failed.json');
  const r1 = reconcile(s, NOW);
  const t1 = renderTracking({ ...r1, prev: undefined, now: NOW });
  const r2 = reconcile(s, NOW + 5 * 60 * 1000);
  const t2 = renderTracking({ ...r2, prev: t1.body, now: NOW + 5 * 60 * 1000 });
  assert.equal(t2.sig, t1.sig);
  assert.equal(trackingSignature(t1.body), t2.sig);
});

test('an approved repair is attempted once; while its grace period runs the outcome is skipped; then the summary is stable', () => {
  const s = load('check1-approved-no-run.json');
  const r1 = reconcile(s, NOW);
  assert.equal(r1.findings[0].action, 'repair');
  const t1 = renderTracking({ ...r1, prev: undefined, now: NOW });
  assert.match(t1.body, /<!-- cimmeria-factory:reconcile item=approved:12 n=1 at=/);

  // Five minutes later the attempt is inside grace: skipped once, the signature changes once.
  s.tracking = { id: 1, body: t1.body };
  const r2 = reconcile(s, NOW + 5 * 60 * 1000);
  assert.equal(r2.findings[0].action, 'skipped');
  assert.match(r2.findings[0].why, /grace/);
  assert.deepEqual(r2.repairs, []);
  const t2 = renderTracking({ ...r2, prev: t1.body, now: NOW + 5 * 60 * 1000 });
  assert.notEqual(t2.sig, t1.sig);

  // Ten minutes later: same outcome, same signature, no further edit.
  s.tracking = { id: 1, body: t2.body };
  const r3 = reconcile(s, NOW + 10 * 60 * 1000);
  const t3 = renderTracking({ ...r3, prev: t2.body, now: NOW + 10 * 60 * 1000 });
  assert.equal(t3.sig, t2.sig);
});

test('per-item guard: an item already attempted twice is skipped, never repaired', () => {
  const s = load('check1-approved-no-run.json');
  s.tracking = { id: 1, body: '<!-- cimmeria-factory:reconcile item=approved:12 n=2 at=2026-06-01T10:00:00Z -->' };
  const { findings, repairs } = reconcile(s, NOW);
  assert.equal(findings[0].action, 'skipped');
  assert.match(findings[0].why, /already attempted 2 times/);
  assert.deepEqual(repairs, []);
});

test('per-item guard: a first attempt older than grace allows a second attempt', () => {
  const s = load('check1-approved-no-run.json');
  s.tracking = { id: 1, body: '<!-- cimmeria-factory:reconcile item=approved:12 n=1 at=2026-06-01T10:00:00Z -->' };
  const { repairs } = reconcile(s, NOW);
  assert.equal(repairs.length, 1);
  assert.equal(repairs[0].attempt, 2);
});

test('no tracking issue (FACTORY_RECONCILE_ISSUE unset): every repair is report-only, nothing is dispatched, and the findings stay', () => {
  // Without the tracking comment the attempt guard cannot persist, so no repair may be planned on any fixture.
  for (const name of ['check1-approved-no-run.json', 'check1-approved-after-spec-thread.json', 'check2-orphan-started.json',
    'check3-pr-missing-review.json', 'check4-closed-pr-in-pr.json', 'check7-review-stalled.json']) {
    const s = load(name);
    const withRepair = reconcile(s, NOW);
    assert.ok(withRepair.repairs.length > 0, `${name} plans a repair when the tracking issue is set`);
    s.trackingIssue = null;
    const unset = reconcile(s, NOW);
    assert.deepEqual(unset.repairs, [], name);
    assert.equal(unset.findings.length, withRepair.findings.length, name);
    assert.deepEqual(unset.findings.map((f) => f.key), withRepair.findings.map((f) => f.key), name);
    assert.ok(unset.findings.every((f) => f.action !== 'repair'), name);
  }
  const s = load('check1-approved-no-run.json');
  s.trackingIssue = null;
  const { findings } = reconcile(s, NOW);
  assert.equal(findings[0].action, 'report-only');
  assert.match(findings[0].why, /FACTORY_RECONCILE_ISSUE is not set/);
});

test('no tracking issue: the job summary says that every repair is report-only and nothing is written', () => {
  assert.match(scanNote({ trackingIssue: null, changed: true }), /every repair is report-only, so this run writes nothing/);
  assert.match(scanNote({ trackingIssue: 50, changed: true }), /updated by the write job/);
  assert.match(scanNote({ trackingIssue: 50, changed: false }), /will not edit it/);
});

test('halted items are skipped: no findings on an approved issue, a PR or a closed issue marked factory:halted', () => {
  const issueHalted = load('check1-approved-no-run.json');
  issueHalted.issues[0].labels.push(LABELS.halted);
  assert.deepEqual(reconcile(issueHalted, NOW).findings, []);

  const prHalted = load('check3-pr-missing-review.json');
  prHalted.prs[0].labels = [LABELS.halted];
  assert.deepEqual(reconcile(prHalted, NOW).findings, []);

  const reviewHalted = load('check7-review-stalled.json');
  reviewHalted.prs[0].labels = [LABELS.halted];
  assert.deepEqual(reconcile(reviewHalted, NOW).findings, []);
});

test('forks and non-member bot-authored items get no repairs', () => {
  const fork = load('check3-pr-missing-review.json');
  fork.prs[0].fork = true;
  assert.deepEqual(reconcile(fork, NOW).findings, []);

  const botItem = load('check1-approved-no-run.json');
  botItem.issues[0].bot = true;
  botItem.issues[0].member = false;
  assert.deepEqual(reconcile(botItem, NOW).findings, []);
});

test('a spec:approved added by a bot is reported only and refused as an approval', () => {
  const s = load('check1-approved-no-run.json');
  s.issues[0].approvedBot = true;
  const { findings, repairs } = reconcile(s, NOW);
  assert.equal(findings[0].action, 'reported');
  assert.match(findings[0].message, /approved by a bot/);
  assert.deepEqual(repairs, []);

  // route refuses the same event from a bot sender (the human-only gate in routes.mjs)
  const v = route('issues', { action: 'labeled', sender: bot, label: { name: LABELS.specApproved }, issue: issue(12, ['spec:approved', 'kind:systems']) },
    { env, spec: { brief: { id: 1 }, plan: { id: 2 } } });
  assert.equal(v.wake.length, 0);
  assert.match(v.gateViolation, /only a human/);
});

test('a systems issue approved without a plan is reported, never woken', () => {
  const s = load('check1-approved-no-run.json');
  s.issues[0].hasPlan = false;
  const { findings, repairs } = reconcile(s, NOW);
  assert.equal(findings[0].action, 'reported');
  assert.match(findings[0].message, /no brief or plan/);
  assert.deepEqual(repairs, []);
});

test('no gate-label write is ever planned, across every fixture', () => {
  const gate = /^(spec:|needs-|factory:halted$|factory:autofix$|factory:no-autofix$)/;
  for (const name of readdirSync(FIXTURES).filter((n) => n.endsWith('.json'))) {
    const { repairs } = reconcile(load(name), NOW);
    for (const r of repairs) {
      const op = r.effect.op;
      assert.notEqual(op, 'addLabels', `${name}: ${r.key}`);
      if (op === 'removeLabel') {
        assert.equal(r.effect.label, LABELS.inPr, `${name}: ${r.key}`);
        assert.equal(gate.test(r.effect.label), false, `${name}: ${r.key}`);
      }
      assert.ok(['dispatch', 'updateComment', 'removeLabel'].includes(op), `${name}: ${r.key} op ${op}`);
    }
  }
});

test('every dispatch repair is within the chain and round caps', () => {
  for (const name of readdirSync(FIXTURES).filter((n) => n.endsWith('.json'))) {
    const { repairs } = reconcile(load(name), NOW);
    for (const r of repairs.filter((x) => x.effect.op === 'dispatch')) {
      assert.ok(r.effect.payload.hop >= 1 && r.effect.payload.hop <= MAX_HOPS, `${name}: ${r.key}`);
      assert.ok(r.effect.payload.round >= 0 && r.effect.payload.round <= MAX_FIX_ROUNDS, `${name}: ${r.key}`);
    }
  }
});

test('the tracking issue never wakes an agent (route ignores its events)', () => {
  const e = { ...env, FACTORY_RECONCILE_ISSUE: '50' };
  const spec = { brief: { id: 1 }, plan: { id: 2 } };
  assert.equal(route('issues', { action: 'opened', sender: human, issue: issue(50) }, { env: e }).wake.length, 0);
  assert.equal(route('issues', { action: 'labeled', sender: human, label: { name: LABELS.needsSpec }, issue: issue(50) }, { env: e }).wake.length, 0);
  assert.equal(route('issues', { action: 'labeled', sender: human, label: { name: LABELS.specApproved }, issue: issue(50, ['kind:systems']) }, { env: e, spec }).wake.length, 0);
  assert.equal(route('issue_comment', { action: 'created', sender: human, issue: issue(50), comment: { id: 1, body: 'hello' } }, { env: e }).wake.length, 0);
  // any other issue still wakes
  assert.equal(route('issues', { action: 'opened', sender: human, issue: issue(51) }, { env: e }).wake[0].agent, 'triage');
});

test('factory.yml dispatches factory.reconcile and never triggers on unlabeled (no loop)', { skip: 'R3: reads .github/workflows/factory.yml' }, () => {
  const text = readFileSync(join(ROOT, '.github', 'workflows', 'factory.yml'), 'utf8');
  assert.match(text, /factory\.reconcile/);
  // main's dependency wait clears on a PR unlabel; the reconcile dispatch itself must not.
  assert.doesNotMatch(text.replace(/^ {4}types: \[opened, synchronize, reopened, ready_for_review, closed, unlabeled\]\r?\n/m, ''), /\bunlabeled\b/);
});

test('factory-reconcile.yml: no model call, scan job is read-only, only write job holds write scopes', { skip: 'R3: reads .github/workflows/factory-reconcile.yml' }, () => {
  const text = readFileSync(join(ROOT, '.github/workflows/factory-reconcile.yml'), 'utf8');
  const code = text.split('\n').filter((l) => !/^\s*#/.test(l)).join('\n');
  assert.doesNotMatch(code, /claude|anthropic|factory\/cli\.mjs run\b|self-hosted/i);
  const on = code.slice(code.indexOf('\non:'), code.indexOf('\npermissions:'));
  assert.doesNotMatch(on, /pull_request|push|issues|issue_comment|repository_dispatch|workflow_run/, 'only schedule and workflow_dispatch');
  const scan = code.slice(code.indexOf('\n  scan:'), code.indexOf('\n  write:'));
  const write = code.slice(code.indexOf('\n  write:'));
  assert.ok(scan.length > 0 && write.length > 0);
  assert.doesNotMatch(scan, /:\s*write/, 'scan job must hold no write scope');
  assert.doesNotMatch(scan, /create-github-app-token|FACTORY_APP_PRIVATE_KEY/);
  assert.match(scan, /reconcile --mode scan/);
  assert.match(write, /reconcile --mode write/);
  assert.match(write, /needs: scan/);
});

// Delivered work: a merged pull request linked to an approved issue, after the approval, means the work is done and
// only human acceptance remains. The planner reports it and never wakes the implementer.

test('delivered: a merged pull request linked after approval is reported as delivered, and nothing is woken', () => {
  const { findings, repairs } = reconcile(load('check1-delivered-merged-pr.json'), NOW);
  assert.deepEqual(findings, [{ key: 'delivered:12', check: 1, message: findings[0].message, action: 'report' }]);
  assert.match(findings[0].message, /merged in #40/);
  assert.deepEqual(repairs, []);
});

test('delivered: reported without the tracking comment too (it needs no attempt guard, so it is not report-only)', () => {
  const s = { ...load('check1-delivered-merged-pr.json'), trackingIssue: null };
  const { findings, repairs } = reconcile(s, NOW);
  assert.equal(findings[0].action, 'report');
  assert.deepEqual(repairs, []);
});

test('delivered: a closed pull request that did not merge is not delivery; the approved issue is still repaired', () => {
  const { findings, repairs } = reconcile(load('check1-closed-unmerged-pr.json'), NOW);
  assert.equal(findings[0].key, 'approved:12');
  assert.equal(findings[0].action, 'repair');
  assert.equal(repairs[0].effect.payload.wake, 'cpp-implementer');
});

test('delivered: a pull request merged before the approval is not delivery; the approved issue is still repaired', () => {
  const { findings, repairs } = reconcile(load('check1-merged-before-approval.json'), NOW);
  assert.equal(findings[0].key, 'approved:12');
  assert.equal(findings[0].action, 'repair');
  assert.equal(repairs.length, 1);
});

test('delivered: a merged pull request found by the reader (mergedPrs) before the approval is not delivery', () => {
  const s = load('check1-approved-no-run.json');
  s.issues[0].mergedPrs = [{ number: 39, merged: true, mergedAt: '2026-06-01T09:30:00Z', linked: 12 }];
  assert.equal(reconcile(s, NOW).findings[0].action, 'repair');
});

test('delivered: issue 122 replay (approved, no open PR, #137 merged after approval) wakes nothing', () => {
  const { findings, repairs } = reconcile(load('check1-issue122-replay.json'), NOW);
  assert.deepEqual(findings.map((f) => [f.key, f.action]), [['delivered:122', 'report']]);
  assert.match(findings[0].message, /merged in #137/);
  assert.deepEqual(repairs, []);
});

test('delivered: a repeated sweep keeps the same signature and records no attempt or dispatch', () => {
  const s = load('check1-delivered-merged-pr.json');
  const r1 = reconcile(s, NOW);
  const t1 = renderTracking({ ...r1, prev: undefined, now: NOW });
  const later = NOW + 5 * 60 * 1000;
  const r2 = reconcile(s, later);
  const t2 = renderTracking({ ...r2, prev: t1.body, now: later });
  assert.equal(t2.sig, t1.sig);
  assert.equal(trackingSignature(t1.body), t1.sig);
  assert.equal(trackingSignature(t2.body), t2.sig);
  assert.doesNotMatch(t2.body, /reconcile item=/);
  assert.doesNotMatch(t2.body, /reconcile-dispatch/);
  assert.match(t2.body, /delivered:12/);
});

// Reader: the merged-pull-request lookup, through a fake client. Paths are the literal ones the reader asks for.

const BOT = { login: 'cimmeria-factory[bot]', type: 'Bot' };
const HUMAN_USER = { login: 'rhea-dev', type: 'User' };
const NO_ROOT = '/nonexistent-reconcile-root';
/** The reader needs the tracking issue: without it every repair is report-only (the attempt guard lives there). */
const readerEnv = { ...env, FACTORY_RECONCILE_ISSUE: '50' };

/** A client for readSnapshot: `paged` and `req` answer from their tables; an unlisted path is a 404. */
function readerGh({ paged = {}, req = {}, fail = [] } = {}) {
  const calls = [];
  return {
    calls,
    async paged(path) {
      calls.push(`paged ${path}`);
      if (fail.includes(path)) throw new Error(`GET ${path} -> 500`);
      return paged[path] ?? [];
    },
    async req(method, path) {
      calls.push(`${method} ${path}`);
      if (path.startsWith('/repos/{repo}/actions/runs?')) return { total_count: 0, workflow_runs: [] };
      if (fail.includes(path)) throw new Error(`GET ${path} -> 500`);
      if (!(path in req)) throw new Error(`GET ${path} -> 404`);
      return req[path];
    },
  };
}

/** The GitHub records of an open issue approved by a human at `at`, with a brief and a plan from the factory. */
function approvedIssue(n, at = '2026-06-01T10:00:00Z') {
  const issueRecord = { number: n, title: `Issue ${n}`, body: 'Work.', state: 'open', labels: [{ name: 'spec:approved' }, { name: 'kind:systems' }], user: HUMAN_USER, author_association: 'OWNER' };
  const paged = {
    [`/repos/{repo}/issues/${n}/comments`]: [
      { id: 100 + n, body: '## Design brief\n\nBrief.', user: BOT, author_association: 'NONE', created_at: '2026-06-01T09:00:00Z' },
      { id: 200 + n, body: '## Module plan\n\nPlan.', user: BOT, author_association: 'NONE', created_at: '2026-06-01T09:01:00Z' },
    ],
    [`/repos/{repo}/issues/${n}/events`]: [{ event: 'labeled', label: { name: 'spec:approved' }, created_at: at, actor: HUMAN_USER }],
  };
  return { issueRecord, paged };
}

const CLOSED_PRS = '/repos/{repo}/pulls?state=closed&sort=updated&direction=desc&per_page=30';

test('reader: a merged pull request outside the closed list is found through the issue timeline and delivers the issue', async () => {
  const { issueRecord, paged } = approvedIssue(12);
  const gh = readerGh({
    paged: {
      ...paged,
      '/repos/{repo}/issues?state=open': [issueRecord],
      '/repos/{repo}/issues/12/timeline': [{ event: 'cross-referenced', source: { issue: { number: 40, pull_request: { url: 'x' } } } }],
    },
    req: {
      [CLOSED_PRS]: [],
      '/repos/{repo}/pulls/40': { number: 40, merged_at: '2026-06-01T10:30:00Z', body: 'Closes #12', head: { ref: 'cpp/feature' } },
    },
  });
  const s = await readSnapshot(gh, { env: readerEnv, root: NO_ROOT, now: NOW });
  assert.deepEqual(s.issues[0].mergedPrs, [{ number: 40, merged: true, mergedAt: '2026-06-01T10:30:00Z', linked: 12 }]);
  assert.ok(gh.calls.includes('paged /repos/{repo}/issues/12/timeline'));
  assert.ok(gh.calls.includes('GET /repos/{repo}/pulls/40'));
  const { findings, repairs } = reconcile(s, NOW);
  assert.deepEqual(findings.map((f) => [f.key, f.action]), [['delivered:12', 'report']]);
  assert.deepEqual(repairs, []);
});

test('reader: a timeline pull request that did not merge, or links another issue, is not delivery', async () => {
  const { issueRecord, paged } = approvedIssue(12);
  const gh = readerGh({
    paged: {
      ...paged,
      '/repos/{repo}/issues?state=open': [issueRecord],
      '/repos/{repo}/issues/12/timeline': [
        { event: 'cross-referenced', source: { issue: { number: 40, pull_request: { url: 'x' } } } },
        { event: 'cross-referenced', source: { issue: { number: 41, pull_request: { url: 'x' } } } },
      ],
    },
    req: {
      [CLOSED_PRS]: [],
      '/repos/{repo}/pulls/40': { number: 40, merged_at: null, body: 'Closes #12', head: { ref: 'factory/issue-12' } },
      '/repos/{repo}/pulls/41': { number: 41, merged_at: '2026-06-01T10:30:00Z', body: 'Closes #99', head: { ref: 'other' } },
    },
  });
  const s = await readSnapshot(gh, { env: readerEnv, root: NO_ROOT, now: NOW });
  assert.deepEqual(s.issues[0].mergedPrs, []);
  const { findings, repairs } = reconcile(s, NOW);
  assert.equal(findings[0].action, 'repair');
  assert.equal(repairs.length, 1);
});

test('reader: a failed lookup leaves mergedPrs null, and the approved issue is still repaired', async () => {
  const { issueRecord, paged } = approvedIssue(12);
  const gh = readerGh({
    paged: { ...paged, '/repos/{repo}/issues?state=open': [issueRecord] },
    req: { [CLOSED_PRS]: [] },
    fail: ['/repos/{repo}/issues/12/timeline'],
  });
  const s = await readSnapshot(gh, { env: readerEnv, root: NO_ROOT, now: NOW });
  assert.equal(s.issues[0].mergedPrs, null);
  const { findings, repairs } = reconcile(s, NOW);
  assert.equal(findings[0].action, 'repair');
  assert.equal(repairs[0].effect.payload.wake, 'cpp-implementer');
});

test('reader: at most MERGED_LOOKUP_CAP approved issues are looked up per sweep, lowest number first', async () => {
  const count = MERGED_LOOKUP_CAP + 2;
  const paged = { '/repos/{repo}/issues?state=open': [] };
  const req = { [CLOSED_PRS]: [] };
  for (let n = 1; n <= count; n += 1) {
    const { issueRecord, paged: p } = approvedIssue(n);
    paged['/repos/{repo}/issues?state=open'].push(issueRecord);
    Object.assign(paged, p);
    paged[`/repos/{repo}/issues/${n}/timeline`] = [];
  }
  const gh = readerGh({ paged, req });
  const s = await readSnapshot(gh, { env: readerEnv, root: NO_ROOT, now: NOW });
  const looked = gh.calls.filter((c) => c.endsWith('/timeline')).map((c) => Number(/issues\/(\d+)\/timeline/.exec(c)[1]));
  assert.deepEqual(looked, [1, 2, 3, 4, 5]);
  const byNumber = Object.fromEntries(s.issues.map((i) => [i.number, i]));
  assert.deepEqual(byNumber[5].mergedPrs, []);
  assert.equal(byNumber[6].mergedPrs, undefined);
  // Candidates past the cap are not looked up, so they still wake as before.
  const { findings, repairs } = reconcile(s, NOW);
  assert.equal(findings.filter((f) => f.action === 'repair').length, count);
  assert.deepEqual(repairs.map((r) => r.key), Array.from({ length: count }, (_, k) => `approved:${k + 1}`));
});

test('reader: an approved issue already delivered by the closed list is not looked up', async () => {
  const { issueRecord, paged } = approvedIssue(12);
  const gh = readerGh({
    paged: { ...paged, '/repos/{repo}/issues?state=open': [issueRecord] },
    req: {
      [CLOSED_PRS]: [{ number: 40, state: 'closed', merged_at: '2026-06-01T10:30:00Z', closed_at: '2026-06-01T10:30:00Z', updated_at: '2026-06-01T10:30:00Z', body: 'Closes #12', head: { ref: 'cpp/x', repo: { full_name: 'o/r' } }, base: { repo: { full_name: 'o/r' } }, user: HUMAN_USER, author_association: 'OWNER', draft: false, labels: [] }],
    },
  });
  const s = await readSnapshot(gh, { env: readerEnv, root: NO_ROOT, now: NOW });
  assert.equal(gh.calls.some((c) => c.includes('/issues/12/timeline')), false);
  assert.equal(reconcile(s, NOW).findings[0].key, 'delivered:12');
});
