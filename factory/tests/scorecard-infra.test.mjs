// Scorecard fixtures for infrastructure failures (#93): the ledger keeps the infra facts, the agent failure count
// leaves them out, and the report shows runner health.

import test from 'node:test';
import assert from 'node:assert/strict';
import { runEntry, summarize, aggregate, renderReport } from '../lib/scorecard.mjs';
import { infraTelemetry, describeClass, runnerStamp } from '../lib/infra.mjs';

const started = '2026-12-16T10:00:00.000Z';

function infraRun({ runner = 'runner-a', slot = 'slot-1', cls = 'workspace_corrupt', attempt = 1, recovery = 'cleaned', wall_ms = 4000 } = {}) {
  const c = describeClass(cls, { check: 'git', runner, slot, infraAttempt: attempt });
  c.recovery = recovery;
  return runEntry({
    run_id: 1, agent: 'cpp-implementer', model: 'm', effort: 'high', started_at: started, wall_ms,
    ...infraTelemetry(c, { runner, slot }),
  });
}

// A healthy run as finalize writes it: the runner.json stamp from the preflight, not a hand-written shape.
const okRun = (runner = 'runner-a', slot = 'slot-1', infraAttempt = 2) => runEntry({
  run_id: 2, agent: 'cpp-implementer', model: 'm', effort: 'high', started_at: '2026-12-16T11:00:00.000Z',
  outcome: 'completed', cost_usd: 0.5, wall_ms: 60000, ...runnerStamp({ runner, slot, infraAttempt }),
});

test('the ledger entry keeps the infra facts, the runner and the slot', () => {
  const e = infraRun({ runner: 'runner-b', slot: 'slot-2' });
  assert.equal(e.outcome, 'infrastructure_failed');
  assert.equal(e.runner, 'runner-b');
  assert.equal(e.slot, 'slot-2');
  assert.equal(e.infra.class, 'workspace_corrupt');
  assert.equal(e.infra.check, 'git');
  assert.equal(e.infra.recovery, 'cleaned');
  assert.equal(e.infra.infra_attempt, 1);
  assert.equal(e.cost, 0);
});

test('a run without infra facts gets no infra fields', () => {
  const e = runEntry({ run_id: 3, agent: 'x', outcome: 'completed', started_at: started });
  assert.equal('infra' in e, false);
  assert.equal('runner' in e, false);
});

test('an infrastructure failure is not counted as an agent failure', () => {
  const runs = [infraRun(), okRun(), runEntry({ run_id: 4, agent: 'cpp-implementer', model: 'm', effort: 'high', outcome: 'agent_failed', started_at: started })];
  const s = summarize(runs);
  assert.equal(s.total.runs, 3);
  assert.equal(s.total.failed, 1, 'only the agent_failed run counts as failed');
  assert.equal(s.total.outcomes.infrastructure_failed, 1);
});

test('aggregate builds runner health and the report shows it', () => {
  const items = [{
    number: 93, kind: 'pr', facts: {},
    ledger: { runs: [
      infraRun({ runner: 'runner-a', slot: 'slot-1', cls: 'workspace_corrupt', recovery: 'cleaned', wall_ms: 4000 }),
      okRun('runner-a', 'slot-1'),
      infraRun({ runner: 'runner-b', slot: 'slot-2', cls: 'disk_low', recovery: 'human', wall_ms: 1000 }),
    ], threads: [] },
  }];
  const agg = aggregate(items);
  const a = agg.runner_health.find((h) => h.runner === 'runner-a');
  const b = agg.runner_health.find((h) => h.runner === 'runner-b');
  assert.equal(a.preflights, 2);
  assert.equal(a.failures.workspace_corrupt, 1);
  assert.equal(a.cleaned, 1);
  assert.equal(a.time_lost_s, 4);
  assert.equal(a.last_healthy, '2026-12-16T11:00:00.000Z');
  assert.equal(a.retries_landed, 1, 'the healthy attempt-2 run counts as a retry that landed');
  assert.equal(b.failures.disk_low, 1);
  assert.equal(b.last_healthy, null);

  const text = renderReport(agg);
  assert.match(text, /Runner health/);
  assert.match(text, /\| runner-a \| slot-1 \| 2 \| workspace_corrupt ×1 \| 1 \| 1 \| 4 s \| 2026-12-16T11:00:00.000Z \|/);
  assert.match(text, /\| runner-b \| slot-2 \| 1 \| disk_low ×1 \| 0 \| 0 \| 1 s \| – \|/);
});

test('a report with no infrastructure runs has no runner health section', () => {
  const plain = runEntry({ run_id: 5, agent: 'cpp-implementer', model: 'm', effort: 'high', outcome: 'completed', started_at: started });
  const agg = aggregate([{ number: 1, kind: 'pr', facts: {}, ledger: { runs: [plain], threads: [] } }]);
  assert.deepEqual(agg.runner_health, []);
  assert.doesNotMatch(renderReport(agg), /Runner health/);
});

test('a healthy run keeps its runner and slot in the ledger entry', () => {
  const e = okRun('runner-c', 'slot-3', 1);
  assert.equal(e.outcome, 'completed');
  assert.equal(e.runner, 'runner-c');
  assert.equal(e.slot, 'slot-3');
  assert.equal(e.infra.infra_attempt, 1);
  assert.equal(e.infra.class, null);
});
