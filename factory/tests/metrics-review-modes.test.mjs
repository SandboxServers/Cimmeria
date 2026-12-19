import test from 'node:test';
import assert from 'node:assert/strict';
import { lifecycle, renderMetrics, repeatsOn } from '../lib/metrics.mjs';

/** A reviewer run, with the fields runEntry() writes for a review. */
const review = (at, extra = {}) => ({ agent: 'code-reviewer', at, cost: 0.1, calls: 1, wall_s: 10, work: {}, ...extra });
const fix = (at) => ({ agent: 'cpp-implementer', at, cost: 0.05, calls: 1, wall_s: 20, work: {} });

/** A thread as the ledger keeps it: opened at a round, with the identity the factory records. */
const thread = (id, opened, path, fingerprint, mode = 'full') => ({ id, agent: 'code-reviewer', opened, resolved: null, reopened: false, path, fingerprint, mode });

/** A merged PR item: { number, kind, ledger, facts } as lifecycle() reads it. */
const pr = (number, { runs = [], threads = [], merged_at = null, commits = [] } = {}) => ({
  number, kind: 'pr', ledger: { runs, threads }, facts: { merged_at, commits },
});

test('repeatsOn: a later thread on the same path with the same words repeats; a different words or path does not', () => {
  const threads = [
    thread('a', 1, 'x.mjs', 'f1'),
    thread('b', 2, 'x.mjs', 'f1', 'incremental'),
    thread('c', 2, 'x.mjs', 'f2', 'full'),
    thread('d', 3, 'y.mjs', 'f1', 'full'),
  ];
  const rows = repeatsOn(threads);
  assert.deepEqual(rows, [
    { mode: 'incremental', repeat: true },
    { mode: 'full', repeat: false },
    { mode: 'full', repeat: false },
  ]);
});

test('repeatsOn: the first round is the baseline, so threads opened only in it have no denominator', () => {
  assert.deepEqual(repeatsOn([thread('a', 1, 'x.mjs', 'f1'), thread('b', 1, 'x.mjs', 'f1')]), []);
});

test('repeatsOn: threads from before path and fingerprint were kept are unknown, not counted', () => {
  const legacy = { id: 'old', agent: 'code-reviewer', opened: 2, resolved: null, reopened: false };
  assert.deepEqual(repeatsOn([thread('a', 1, 'x.mjs', 'f1'), legacy]), []);
});

test('repeated findings split by the mode of the repeating thread, and render as n/d', () => {
  const items = [pr(7, { threads: [
    thread('a', 1, 'x.mjs', 'f1'),
    thread('b', 2, 'x.mjs', 'f1', 'incremental'),
    thread('c', 2, 'x.mjs', 'f2', 'full'),
  ] })];
  const m = lifecycle(items);
  assert.deepEqual(m.repeated_finding, { n: 1, d: 2, pct: 50, by_mode: {
    full: { n: 0, d: 1, pct: 0 },
    incremental: { n: 1, d: 1, pct: 100 },
  } });
  const md = renderMetrics(m);
  assert.match(md, /\| Repeated findings \(.*\) \| 1\/2 \(50%\) \|/);
  assert.match(md, /\| Repeated findings \| 0\/1 \(0%\) \| 1\/1 \(100%\) \|/);
});

test('review cost by mode: cost and calls per review, and cost per merged PR', () => {
  const items = [
    pr(1, { merged_at: '2026-01-02T00:00:00Z', runs: [
      review('2026-01-01T10:00:00Z', { review_mode: 'full', review_triggers: [], cost: 0.2, calls: 2, wall_s: 30 }),
      review('2026-01-01T12:00:00Z', { review_mode: 'incremental', review_triggers: [], cost: 0.1, calls: 1, wall_s: 10 }),
    ] }),
    pr(2, { merged_at: '2026-01-03T00:00:00Z', runs: [
      review('2026-01-02T10:00:00Z', { review_mode: 'incremental', review_triggers: [], cost: 0.3, calls: 3, wall_s: 20 }),
    ] }),
  ];
  const { by_mode } = lifecycle(items).review_modes;
  assert.equal(by_mode.full.reviews, 1);
  assert.equal(by_mode.full.cost_per_review, 0.2);
  assert.equal(by_mode.full.calls_per_review, 2);
  assert.equal(by_mode.full.wall_per_review_s, 30);
  assert.equal(by_mode.full.cost_per_merged_pr, 0.1);
  assert.equal(by_mode.incremental.reviews, 2);
  assert.equal(by_mode.incremental.cost_per_review, 0.2);
  assert.equal(by_mode.incremental.cost_per_merged_pr, 0.2);
});

test('escalation rate: decided reviews only; by trigger and by mode; a review with no trigger list is not counted', () => {
  const items = [pr(3, { runs: [
    review('2026-01-01T10:00:00Z', { review_mode: 'incremental', review_triggers: [] }),
    review('2026-01-01T11:00:00Z', { review_mode: 'incremental', review_triggers: ['reviewer-request'] }),
    review('2026-01-01T12:00:00Z', { review_mode: 'full', review_triggers: ['size'] }),
    review('2026-01-01T13:00:00Z', { review_mode: 'full', review_triggers: null }),
  ] })];
  const { escalation } = lifecycle(items).review_modes;
  assert.deepEqual(escalation.escalated, { n: 2, d: 3, pct: 66.7 });
  assert.deepEqual(escalation.by_mode.incremental, { n: 1, d: 2, pct: 50 });
  assert.deepEqual(escalation.by_mode.full, { n: 1, d: 1, pct: 100 });
  assert.deepEqual(escalation.by_trigger, {
    'reviewer-request': { n: 1, d: 3, pct: 33.3 },
    size: { n: 1, d: 3, pct: 33.3 },
  });
});

test('old ledgers show – for every mode figure and never zero; unknown-mode reviews are counted, not split', () => {
  const items = [pr(4, { merged_at: '2026-01-02T00:00:00Z', runs: [review('2026-01-01T10:00:00Z')] })];
  const m = lifecycle(items);
  assert.equal(m.review_modes.unknown, 1);
  const md = renderMetrics(m);
  assert.match(md, /\| Reviews \(reviewer runs\) \| – \| – \|/);
  assert.match(md, /\| Cost per review, est\. \| – \| – \|/);
  assert.match(md, /\| Review cost per merged PR, est\. \| – \| – \|/);
  assert.match(md, /1 review\(s\) have no recorded mode/);
  assert.match(md, /\| Any trigger \| – \(0\/0\) \|/);
});

test('time to acceptance: first review to last unblocked review, and first commit to merge, in hours', () => {
  const items = [pr(5, { merged_at: '2026-01-01T14:00:00Z', commits: [{ at: '2026-01-01T08:00:00Z' }], runs: [
    review('2026-01-01T10:00:00Z'),
    fix('2026-01-01T11:00:00Z'),
    review('2026-01-01T12:00:00Z'),
  ] })];
  const { acceptance } = lifecycle(items);
  assert.deepEqual(acceptance.review_to_pass, { n: 1, d: 1, median: 2, mean: 2 });
  assert.deepEqual(acceptance.commit_to_merge, { n: 1, d: 1, median: 6, mean: 6 });
});

test('time to acceptance: a PR with no commit dates shows commit-to-merge as unknown, and an unmerged PR is not counted', () => {
  const items = [
    pr(6, { merged_at: '2026-01-01T14:00:00Z', runs: [review('2026-01-01T10:00:00Z')] }),
    pr(8, { merged_at: null, runs: [review('2026-01-01T10:00:00Z')] }),
  ];
  const { acceptance } = lifecycle(items);
  assert.deepEqual(acceptance.commit_to_merge, { n: 0, d: 1, median: null, mean: null });
  assert.equal(acceptance.review_to_pass.d, 1);
  assert.match(renderMetrics(lifecycle(items)), /Time from first commit \(a proxy for first push\) to merge \(h\) \| – \(0\/1 merged PR\(s\)\) \|/);
});

test('escaped defects are always unknown, never a number', () => {
  const md = renderMetrics(lifecycle([]));
  assert.match(md, /\| Escaped defects \| – \(unknown: no source yet, #72\) \|/);
});
