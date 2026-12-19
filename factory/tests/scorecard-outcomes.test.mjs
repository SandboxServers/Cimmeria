import test from 'node:test';
import assert from 'node:assert/strict';
import {
  runEntry, republishEntry, addRun, countOutcomes, summarize, render, failedPublications, aggregate, renderReport, parseLedger, ledgerMarker,
} from '../lib/scorecard.mjs';

const base = (over = {}) => ({
  run_id: 1001, run_attempt: 1, agent: 'cpp-implementer', model: 'opus', effort: 'high', hop: 1, started_at: '2026-12-01T10:00:00Z',
  wall_ms: 12000, model_calls: 4, num_turns: 9, cost_usd: 0.5, usage: { input_tokens: 10, output_tokens: 20 }, outcome: 'completed', ...over,
});

test('runEntry keeps the outcome string as the run gave it', () => {
  assert.equal(runEntry(base({ outcome: 'publication_failed' })).outcome, 'publication_failed');
  assert.equal(runEntry(base({ outcome: 'result' })).outcome, 'result');
});

test('runEntry writes republished_from only when given', () => {
  assert.equal('republished_from' in runEntry(base()), false);
  assert.equal(runEntry(base({ republished_from: 1001 })).republished_from, 1001);
});

test('republishEntry: a republish is its own run with no model calls and no cost, linked to the original', () => {
  const e = republishEntry(base({ run_id: 2002, outcome: 'publication_failed' }), { from: 1001, outcome: 'completed' });
  assert.equal(e.outcome, 'completed');
  assert.equal(e.calls, 0);
  assert.equal(e.turns, 0);
  assert.equal(e.cost, 0);
  assert.equal(e.tin, 0);
  assert.equal(e.republished_from, 1001);
  assert.equal(e.run_id, 2002);
  assert.notEqual(e.key, runEntry(base({ run_id: 1001 })).key);
});

test('addRun keeps the first entry for a key by default, and replaces in place when asked', () => {
  const first = runEntry(base({ outcome: 'publication_failed' }));
  const later = runEntry(base({ outcome: 'completed' }));
  const l0 = { v: 1, runs: [], threads: [] };
  const l1 = addRun(l0, first);
  const kept = addRun(l1, later);
  assert.equal(kept.runs.length, 1);
  assert.equal(kept.runs[0].outcome, 'publication_failed');
  const replaced = addRun(l1, later, { replace: true });
  assert.equal(replaced.runs.length, 1);
  assert.equal(replaced.runs[0].outcome, 'completed');
  const other = addRun(l1, runEntry(base({ run_id: 1002, outcome: 'blocked' })), { replace: true });
  assert.deepEqual(other.runs.map((r) => r.outcome), ['publication_failed', 'blocked']);
});

test('addRun replace keeps the position of the run it replaces', () => {
  let l = { v: 1, runs: [], threads: [] };
  l = addRun(l, runEntry(base({ run_id: 1, outcome: 'completed' })));
  l = addRun(l, runEntry(base({ run_id: 2, outcome: 'publication_failed' })));
  l = addRun(l, runEntry(base({ run_id: 3, outcome: 'completed' })));
  l = addRun(l, runEntry(base({ run_id: 2, outcome: 'completed' })), { replace: true });
  assert.deepEqual(l.runs.map((r) => r.run_id), [1, 2, 3]);
  assert.deepEqual(l.runs.map((r) => r.outcome), ['completed', 'completed', 'completed']);
});

test('countOutcomes counts each canonical outcome once, in vocabulary order, and maps legacy names', () => {
  const runs = [
    { outcome: 'completed' }, { outcome: 'result' }, { outcome: 'stopped' }, { outcome: 'failed' },
    { outcome: 'publication_failed' }, { outcome: 'permission_denied' }, { outcome: 'permission_denied' }, { outcome: 'mystery' }, {},
  ];
  const c = countOutcomes(runs);
  assert.deepEqual(Object.keys(c), ['completed', 'blocked', 'agent_failed', 'publication_failed', 'permission_denied']);
  assert.deepEqual(c, { completed: 2, blocked: 1, agent_failed: 1, publication_failed: 1, permission_denied: 2 });
});

test('countOutcomes of nothing is empty', () => {
  assert.deepEqual(countOutcomes([]), {});
});

test('summarize: failed is every run that is not completed, legacy success counts as completed', () => {
  const runs = [
    runEntry(base({ run_id: 1, outcome: 'result' })),
    runEntry(base({ run_id: 2, outcome: 'completed' })),
    runEntry(base({ run_id: 3, outcome: 'stopped' })),
    runEntry(base({ run_id: 4, outcome: 'failed' })),
    runEntry(base({ run_id: 5, outcome: 'publication_failed' })),
    runEntry(base({ run_id: 6, outcome: 'unknown_thing' })),
    runEntry(base({ run_id: 7, outcome: undefined })),
  ].map((e, i) => ({ ...e, key: `k${i}` }));
  const s = summarize(runs);
  assert.equal(s.total.runs, 7);
  assert.equal(s.total.failed, 5);
  assert.deepEqual(s.total.outcomes, { completed: 2, blocked: 1, agent_failed: 1, publication_failed: 1 });
  assert.equal(s.byAgent[0].failed, 5);
});

test('summarize: a clean ledger has zero failures', () => {
  const s = summarize([{ ...runEntry(base({ outcome: 'completed' })), key: 'a' }]);
  assert.equal(s.total.failed, 0);
});

test('render says "not completed" and lists outcome counts', () => {
  const runs = [
    { ...runEntry(base({ run_id: 1, outcome: 'completed' })), key: 'a' },
    { ...runEntry(base({ run_id: 2, outcome: 'publication_failed' })), key: 'b' },
  ];
  const md = render({ ledger: { v: 1, runs, threads: [] }, facts: {}, subject: {} });
  assert.match(md, /1 run\(s\) not completed/);
  assert.match(md, /Outcomes: completed 1, publication_failed 1\./);
  assert.doesNotMatch(md, /stopped or failed/);
  assert.ok(md.endsWith(ledgerMarker({ v: 1, runs, threads: [] })));
});

test('render with no recognised outcomes leaves the outcomes line out', () => {
  const md = render({ ledger: { v: 1, runs: [], threads: [] }, facts: {}, subject: {} });
  assert.doesNotMatch(md, /Outcomes:/);
  assert.doesNotMatch(md, /not completed/);
});

test('the ledger round-trips outcomes and republished_from through the comment marker', () => {
  const ledger = { v: 1, runs: [{ ...republishEntry(base({ run_id: 9 }), { from: 8, outcome: 'completed' }), key: 'r' }], threads: [] };
  const back = parseLedger(ledgerMarker(ledger));
  assert.equal(back.runs[0].republished_from, 8);
  assert.equal(back.runs[0].outcome, 'completed');
});

test('failedPublications lists preserved runs and marks the ones a later republish covered', () => {
  const items = [
    {
      number: 47, kind: 'issue', facts: {},
      ledger: { v: 1, threads: [], runs: [
        { ...runEntry(base({ run_id: 100, outcome: 'permission_denied', started_at: '2026-12-01T10:00:00Z' })), key: 'a' },
        { ...runEntry(base({ run_id: 101, outcome: 'completed' })), key: 'b' },
      ] },
    },
    {
      number: 50, kind: 'pr', facts: {},
      ledger: { v: 1, threads: [], runs: [
        { ...runEntry(base({ run_id: 200, outcome: 'publication_failed', started_at: '2026-12-02T10:00:00Z' })), key: 'c' },
        { ...republishEntry(base({ run_id: 300 }), { from: 200, outcome: 'completed' }), key: 'd' },
        { ...runEntry(base({ run_id: 400, outcome: 'publication_failed' })), key: 'e' },
      ] },
    },
  ];
  const f = failedPublications(items);
  assert.deepEqual(f.map((x) => [x.number, x.outcome, x.run, x.republished]), [
    [47, 'permission_denied', 100, false],
    [50, 'publication_failed', 200, true],
    [50, 'publication_failed', 400, false],
  ]);
});

test('aggregate returns outcomes and failed publications; renderReport shows both', () => {
  const items = [
    {
      number: 47, kind: 'issue', facts: {},
      ledger: { v: 1, threads: [], runs: [
        { ...runEntry(base({ run_id: 100, outcome: 'permission_denied', started_at: '2026-12-01T10:00:00Z' })), key: 'a' },
        { ...runEntry(base({ run_id: 101, outcome: 'completed' })), key: 'b' },
      ] },
    },
  ];
  const agg = aggregate(items);
  assert.deepEqual(agg.outcomes, { completed: 1, permission_denied: 1 });
  assert.equal(agg.failed_publications.length, 1);
  assert.equal(agg.total.failed, 1);
  const md = renderReport(agg);
  assert.match(md, /Outcomes: completed 1, permission_denied 1\./);
  assert.match(md, /Failed publications \(1\)/);
  assert.match(md, /- issue #47: `permission_denied`, run 100 \(2026-12-01T10:00:00Z\), not yet republished/);
});

test('renderReport with no preserved runs has no failed-publications section', () => {
  const agg = aggregate([{ number: 1, kind: 'pr', facts: {}, ledger: { v: 1, threads: [], runs: [{ ...runEntry(base({ outcome: 'completed' })), key: 'a' }] } }]);
  assert.deepEqual(agg.failed_publications, []);
  assert.doesNotMatch(renderReport(agg), /Failed publications/);
});
