import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLoad, loadSummary, lifecycle, renderMetrics } from '../lib/metrics.mjs';
import { runEntry } from '../lib/scorecard.mjs';

// ---------- the runner load file ----------

const FIXTURE = `time,ram_gb,active,cpu,gpu
2026-12-15T10:00:00Z,8,0,10,20
2026-12-15T10:10:00Z,6,1,30,40
2026-12-15T11:00:00Z,4,2,50,60
2026-12-15T11:30:00Z,5,3,70,80
2026-12-15T12:00:00Z,5,1.5,10,10
notatime,5,1,10,10
`;

test('a load file: active jobs, free RAM, CPU and GPU figures are right, and bad rows are skipped and counted', () => {
  const parsed = parseLoad(FIXTURE);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.malformed, 2, 'a fractional job count and an unreadable time are both bad rows');
  const s = loadSummary(parsed);
  assert.equal(s.samples, 4);
  assert.equal(s.active.mean, 1.5);
  assert.equal(s.active.max, 3);
  assert.equal(s.active.p95, 3);
  assert.equal(s.ram_free_min_gb, 4);
  assert.equal(s.cpu.mean, 40);
  assert.equal(s.gpu.mean, 50);
  assert.deepEqual(s.levels, { 0: 0, 1: 1, 2: 0, '3+': 1 }, 'hour 10 peaked at 1 job, hour 11 at 3');
  assert.equal(s.hours, 2);
  assert.equal(s.peak.active, 3);
  assert.equal(s.lowest_ram_busy.ram_gb, 4);
});

test('load headers match case-insensitively, and a RAM column in MB is scaled to GB', () => {
  const parsed = parseLoad('TIME,RAM_MB,ACTIVE_JOBS,CPU_PERCENT\n2026-12-15T10:00:00Z,8192,2,55\n');
  assert.equal(parsed.ok, true);
  assert.equal(parsed.rows[0].ram_gb, 8);
  assert.equal(parsed.rows[0].active, 2);
  assert.equal(parsed.rows[0].cpu, 55);
});

test('a missing required column is reported, not guessed', () => {
  assert.deepEqual(parseLoad('time,cpu\n2026-12-15T10:00:00Z,20\n'), { ok: false, error: 'missing columns: ram, active' });
});

test('a missing file and an empty file each render as one line of the report, never a throw', () => {
  assert.equal(parseLoad(null).ok, false);
  assert.match(parseLoad(null).error, /^missing/);
  assert.equal(parseLoad('').ok, false);
  assert.match(parseLoad('  \n\n').error, /^empty/);
  assert.equal(loadSummary(parseLoad(null)), null);
  const md = renderMetrics(lifecycle([], { load: parseLoad('') }));
  assert.match(md, /No load data: empty/);
  assert.match(renderMetrics(lifecycle([], { load: null })), /No load data: no load file given/);
});

test('the editor-slot figure is descriptive: the 5th-percentile free RAM divided by a session size, rounded down', () => {
  const s = loadSummary(parseLoad(FIXTURE), { editorRamGb: 2 });
  assert.equal(s.editor_slots, 2);
  assert.equal(loadSummary(parseLoad(FIXTURE)).editor_slots, null);
});

// ---------- the work package size, in the ledger and the report ----------

test('runEntry copies the work package into the ledger entry, and leaves it out when a run has none', () => {
  const base = { agent: 'cpp-implementer', model: 'sonnet', effort: 'high', hop: 1, run_id: 5, outcome: 'result', started_at: '2026-12-14T10:00:00Z', wall_ms: 1000, model_calls: 2, cost_usd: 0.1, usage: {} };
  const work = { criteria: 4, review_round: 0, modules: ['SkidPatrolSkid'], files_added: 2, unattended: true };
  assert.deepEqual(runEntry({ ...base, work }).work, work);
  assert.ok(!('work' in runEntry(base)));
});

const item = (number, runs) => ({ kind: 'pr', number, facts: {}, ledger: { runs, threads: [] } });

test('the lifecycle report lists each implementer run with its work package, and says so when there are none', () => {
  const run = runEntry({
    agent: 'cpp-implementer', model: 'sonnet', effort: 'high', hop: 1, run_id: 9, outcome: 'result',
    started_at: '2026-12-14T10:00:00Z', wall_ms: 1000, model_calls: 2, cost_usd: 0.1, usage: {}, num_turns: 7,
    work: { criteria: 5, review_round: 1, modules: ['SkidPatrolSkid', 'SkidPatrolCore'], files_added: 3, unattended: false },
  });
  const m = lifecycle([item(43, [run])]);
  assert.equal(m.work.length, 1);
  assert.equal(m.work[0].subject, 'pr #43');
  assert.equal(m.work[0].criteria, 5);
  assert.equal(m.work[0].turns, 7);
  assert.equal(m.work[0].unattended, false);
  const md = renderMetrics(m);
  assert.match(md, /## Work package size/);
  assert.match(md, /\| pr #43 \| cpp-implementer \| 5 \| SkidPatrolSkid, SkidPatrolCore \| 3 \| 7 \|/);
  assert.match(renderMetrics(lifecycle([])), /No implementer run has recorded its work package yet/);
});

test('runs recorded before the new fields render as a dash, never undefined or NaN', () => {
  const old = runEntry({ agent: 'triage', model: 'haiku', effort: 'low', hop: 1, run_id: 1, outcome: 'result', started_at: '2026-12-14T10:00:00Z', wall_ms: 500, model_calls: 1, cost_usd: 0.01, usage: {} });
  assert.equal(old.queued_s, undefined);
  assert.equal(old.disposition, undefined);
  const md = renderMetrics(lifecycle([item(3, [old])], { load: parseLoad(FIXTURE) }));
  assert.ok(!/undefined|NaN/.test(md), 'no raw undefined or NaN in the report');
  assert.match(md, /Queue time covers/);
});
