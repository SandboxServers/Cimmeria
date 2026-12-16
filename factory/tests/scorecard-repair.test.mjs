// Repair dispatches in the scorecard (#121): a run woken by factory.reconcile is tagged, and the roll-up counts it and
// its cost, so the report can say what repairs cost.

import test from 'node:test';
import assert from 'node:assert/strict';
import { runEntry, summarize, aggregate, render, renderReport, isRepair } from '../lib/scorecard.mjs';

const started = '2026-12-16T10:00:00.000Z';
const run = (over = {}) => runEntry({
  run_id: 10, agent: 'cpp-implementer', model: 'm', effort: 'high', outcome: 'completed', started_at: started,
  cost_usd: 1.5, ...over,
});

test('a run woken by factory.reconcile is tagged as a repair', () => {
  const e = run({ event: 'repository_dispatch.factory.reconcile' });
  assert.equal(e.repair, true);
  assert.ok(isRepair(e));
});

test('a run woken by any other event is not tagged', () => {
  const e = run({ event: 'issues.labeled' });
  assert.equal(e.repair, undefined);
  assert.equal(isRepair(e), false);
  assert.equal(run({ event: null }).repair, undefined);
});

test('summarize counts repair dispatches and their cost', () => {
  const runs = [run({ run_id: 1, event: 'repository_dispatch.factory.reconcile', cost_usd: 0.5 }), run({ run_id: 2, cost_usd: 2 })];
  const s = summarize(runs);
  assert.equal(s.total.repairs, 1);
  assert.equal(s.total.repair_cost, 0.5);
  assert.equal(s.total.runs, 2);
});

test('render says how many repair dispatches there were', () => {
  const ledger = { v: 1, runs: [run({ event: 'repository_dispatch.factory.reconcile' })], threads: [] };
  const md = render({ ledger, facts: {}, subject: { kind: 'pr', number: 1 } });
  assert.match(md, /repair dispatches: 1/);
});

test('renderReport says how many repair dispatches there were', () => {
  const items = [{ kind: 'issue', number: 121, ledger: { v: 1, runs: [run({ event: 'repository_dispatch.factory.reconcile' }), run({ run_id: 11 })], threads: [] }, facts: {} }];
  const report = renderReport(aggregate(items));
  assert.match(report, /Repair dispatches: 1 \(runs woken by factory\.reconcile\)/);
});

test('a ledger with no reconcile-woken runs has no repair wording', () => {
  const ledger = { v: 1, runs: [run()], threads: [] };
  assert.doesNotMatch(render({ ledger, facts: {}, subject: { kind: 'pr', number: 1 } }), /repair/i);
  const items = [{ kind: 'issue', number: 1, ledger, facts: {} }];
  assert.doesNotMatch(renderReport(aggregate(items)), /Repair dispatches/);
});
