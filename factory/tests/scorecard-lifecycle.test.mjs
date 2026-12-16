import test from 'node:test';
import assert from 'node:assert/strict';
import { runEntry, addRun, parseLedger, ledgerMarker } from '../lib/scorecard.mjs';

const base = {
  agent: 'cpp-implementer', model: 'haiku', effort: 'high', lane: 'windows', hop: 1, event: 'issues.labeled',
  outcome: 'result', started_at: '2026-12-15T10:00:00Z', wall_ms: 23200, model_calls: 1, num_turns: 4, cost_usd: 0.5,
  usage: { input_tokens: 6, output_tokens: 3119, cache_read_input_tokens: 62600, cache_creation_input_tokens: 25528 },
};

const OPTIONAL = ['run_id', 'attempt', 'disposition', 'disposition_reason', 'publish', 'queued_s', 'findings'];

test('an old-style run (no lifecycle fields) keeps exactly the original entry shape', () => {
  const e = runEntry(base);
  assert.deepEqual(Object.keys(e), [
    'key', 'agent', 'model', 'effort', 'lane', 'hop', 'event', 'outcome', 'at', 'sha',
    'wall_s', 'calls', 'turns', 'cost', 'tin', 'tout', 'cread', 'cwrite',
  ]);
  assert.equal(e.key, 'local-2026-12-15T10:00:00Z:1:cpp-implementer:1');
  assert.equal(e.wall_s, 23.2);
  for (const f of OPTIONAL) assert.equal(f in e, false, `${f} is absent, not null`);
});

test('the lifecycle fields are recorded when given, under the names the ledger uses', () => {
  const e = runEntry({
    ...base,
    run_id: 49530132085,
    run_attempt: 2,
    disposition: 'dropped',
    disposition_reason: 'stale-head',
    publish: { failed: ['review'] },
    queued_s: 150,
    findings: { blocking: 2 },
  });
  assert.equal(e.run_id, 49530132085);
  assert.equal(e.attempt, 2);
  assert.equal(e.disposition, 'dropped');
  assert.equal(e.disposition_reason, 'stale-head');
  assert.deepEqual(e.publish, { failed: ['review'] });
  assert.equal(e.queued_s, 150);
  assert.deepEqual(e.findings, { blocking: 2 });
  assert.equal(e.key, '49530132085:2:cpp-implementer:1');
});

test('a run with a run_id is keyed by it, so a re-run is a new entry and a re-delivery is not', () => {
  const first = runEntry({ ...base, run_id: 7, run_attempt: 1 });
  const again = runEntry({ ...base, run_id: 7, run_attempt: 1 });
  const rerun = runEntry({ ...base, run_id: 7, run_attempt: 2 });
  let l = addRun({ v: 1, runs: [], threads: [] }, first);
  l = addRun(l, again);
  assert.equal(l.runs.length, 1);
  l = addRun(l, rerun);
  assert.equal(l.runs.length, 2);
});

test('a dropped run with a stale head passes its disposition through the ledger round trip', () => {
  const e = runEntry({
    ...base, run_id: 8, subject: { head_sha: 'becea7a6d58d1558f7df08e4c249336b08fded48' },
    disposition: 'dropped', disposition_reason: 'stale-head',
  });
  const l = addRun({ v: 1, runs: [], threads: [] }, e);
  const back = parseLedger(ledgerMarker(l));
  assert.equal(back.runs[0].disposition, 'dropped');
  assert.equal(back.runs[0].disposition_reason, 'stale-head');
  assert.equal(back.runs[0].sha, 'becea7a6d58d1558f7df08e4c249336b08fded48');
});

test('an old ledger entry (no lifecycle fields) still parses and keeps its shape', () => {
  const old = { key: 'k1', agent: 'triage', model: 'haiku', effort: 'low', lane: 'hosted', hop: 1, event: 'issues.opened',
    outcome: 'result', at: '2026-12-15T07:08:24Z', sha: null, wall_s: 7.9, calls: 1, turns: 2, cost: 0.0015,
    tin: 2, tout: 627, cread: 3121, cwrite: 5843 };
  const body = ledgerMarker({ v: 1, runs: [old], threads: [] });
  const back = parseLedger(body);
  assert.deepEqual(back.runs, [old]);
  for (const f of OPTIONAL) assert.equal(f in back.runs[0], false);
});

test('a null lifecycle value is treated as unknown: the field is left out, not written as null', () => {
  const e = runEntry({ ...base, run_id: 9, queued_s: null, publish: null, disposition: null });
  assert.equal(e.run_id, 9);
  for (const f of ['queued_s', 'publish', 'disposition']) assert.equal(f in e, false);
});
