import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  lifecycle, renderMetrics, parseLoad, loadSummary, ratio, percentile, reviewVerdicts, stageOf,
} from '../lib/metrics.mjs';

const fixture = (name) => JSON.parse(readFileSync(new URL(`./fixtures/factory-metrics/${name}`, import.meta.url), 'utf8'));

/** Map a fixture card (top-level fields) to the shape lifecycle() reads: { number, kind, ledger, facts }. */
function toItem(f) {
  return {
    number: f.number,
    kind: f.kind,
    ledger: f.ledger,
    facts: { closed_at: f.closed_at, approved_at: f.approved_at, merged_at: f.merged_at, commits: f.commits },
  };
}

const ITEMS = [toItem(fixture('ledger-43.json')), toItem(fixture('ledger-56.json'))];

test('the #43/#56 fixtures give 14 runs and 11 model calls', () => {
  const m = lifecycle(ITEMS);
  assert.equal(m.items, 2);
  assert.equal(m.runs, 14);
  assert.equal(m.calls, 11);
});

test('the #43/#56 fixtures split into the hand-counted per-agent runs and calls', () => {
  const tally = {};
  for (const it of ITEMS) {
    for (const r of it.ledger.runs) {
      tally[r.agent] ??= { runs: 0, calls: 0 };
      tally[r.agent].runs++;
      tally[r.agent].calls += r.calls;
    }
  }
  assert.deepEqual(tally, {
    triage: { runs: 1, calls: 1 },
    'spec-writer': { runs: 1, calls: 1 },
    architect: { runs: 1, calls: 1 },
    'cpp-implementer': { runs: 4, calls: 4 },
    'code-reviewer': { runs: 3, calls: 3 },
    'test-engineer': { runs: 1, calls: 1 },
    'perf-sentinel': { runs: 3, calls: 0 },
  });
});

test('#56 is not first-pass: it had two review.changes fix rounds, so strict and loose are both 0/1', () => {
  const m = lifecycle(ITEMS);
  assert.equal(m.merged, 1);
  assert.deepEqual(m.first_pass.strict, { n: 0, d: 1, pct: 0 });
  assert.deepEqual(m.first_pass.loose, { n: 0, d: 1, pct: 0 });
});

test('#56 has three code-reviewer reviews; two were followed by a fix round before the next review', () => {
  const m = lifecycle(ITEMS);
  assert.deepEqual(m.reviews.blocked, { n: 2, d: 3, pct: 66.7 });
  const verdicts = reviewVerdicts(ITEMS[1].ledger.runs);
  assert.deepEqual(verdicts.map((v) => v.blocked), [true, true, false]);
});

test('the fixtures carry no blocking-finding counts, so findings per review has no data; repeated findings have no thread identity, so they are 0/0 and never a rate', () => {
  const m = lifecycle(ITEMS);
  assert.equal(m.reviews.findings_per_review.d, 0);
  assert.equal(m.reviews.findings_per_review.mean, null);
  assert.deepEqual(m.repeated_finding, { n: 0, d: 0, pct: null, by_mode: { full: { n: 0, d: 0, pct: null }, incremental: { n: 0, d: 0, pct: null } } });
  assert.doesNotMatch(renderMetrics(m), /#50/);
});

test('the PR has three bot commits and no human interventions; #43 and #56 are the approval and merge gates', () => {
  const m = lifecycle(ITEMS);
  assert.deepEqual(m.commits_known, { n: 1, d: 1, pct: 100 });
  assert.equal(m.interventions.n, 0);
  assert.equal(m.interventions.d, 1);
  assert.deepEqual(m.gates, { approvals: 1, merges: 1 });
});

test('reopened defects: #43 was closed and never reopened, so 0 of 1 closed issues', () => {
  const m = lifecycle(ITEMS);
  assert.deepEqual(m.reopened, { n: 0, d: 1, pct: 0, numbers: [] });
});

test('queue time is unknown in the fixtures (no Actions backfill), and the coverage says so', () => {
  const m = lifecycle(ITEMS);
  assert.deepEqual(m.queue.coverage, { n: 0, d: 14, pct: 0 });
  assert.equal(m.queue.by_stage.every((g) => g.queue.n === 0 && g.queue.median === null), true);
});

test('the stage mapping sends review.changes cpp-implementer runs to the fix stage', () => {
  const runs = ITEMS[1].ledger.runs;
  assert.equal(stageOf(runs[0]), 'review');
  assert.equal(stageOf(runs[3]), 'fix');
  assert.equal(stageOf(runs[4]), 'review');
  assert.equal(stageOf(runs[6]), 'fix');
  assert.equal(stageOf({ agent: 'build-doctor' }), 'build');
});

test('the rendered report shows each rate as numerator/denominator', () => {
  const md = renderMetrics(lifecycle(ITEMS, { load: null }));
  assert.match(md, /First-pass acceptance, strict \(no fix round, no human commit\) \| 0\/1 \(0%\) \|/);
  assert.match(md, /Reviews blocked \(a fix round followed\) \| 2\/3 \(66\.7%\) \|/);
  assert.match(md, /Reopened defects \| 0\/1 \(0%\)/);
  assert.match(md, /No load data: no load file given/);
});

test('an empty history renders as – (0/0), not as a silent zero', () => {
  const m = lifecycle([]);
  assert.equal(m.runs, 0);
  assert.deepEqual(m.first_pass.strict, { n: 0, d: 0, pct: null });
  const md = renderMetrics(m);
  assert.match(md, /– \(0\/0\)/);
});

test('ratio and percentile: one decimal, null when there is nothing to divide by', () => {
  assert.deepEqual(ratio(1, 3), { n: 1, d: 3, pct: 33.3 });
  assert.deepEqual(ratio(0, 0), { n: 0, d: 0, pct: null });
  assert.equal(percentile([], 90), null);
  assert.equal(percentile([10, 20, 30, 40], 90), 40);
});

/** A small history with a dropped run, a failed publish, an error, and a recovery without inference. */
function recoveryItems() {
  const run = (o) => ({ agent: 'cpp-implementer', lane: 'windows', outcome: 'result', at: '2026-12-15T10:00:00Z', wall_s: 100, calls: 1, cost: 0, ...o });
  const pr = {
    number: 900, kind: 'pr', facts: { merged_at: '2026-12-15T12:00:00Z' }, ledger: {
      v: 1, runs: [
        run({ key: '1000:1:cpp-implementer:1', run_id: 1000, attempt: 1, cost: 0.5, disposition: 'dropped', disposition_reason: 'stale-head', at: '2026-12-15T10:00:00Z' }),
        run({ key: '1000:2:cpp-implementer:1', run_id: 1000, attempt: 2, calls: 0, cost: 0, wall_s: 5, disposition: 'published', at: '2026-12-15T10:10:00Z' }),
        run({ key: '1001:1:code-reviewer:2', run_id: 1001, attempt: 1, agent: 'code-reviewer', cost: 0.2, publish: { failed: ['review'] }, at: '2026-12-15T10:20:00Z' }),
        run({ key: '1002:1:triage:3', run_id: 1002, attempt: 1, agent: 'triage', cost: 0.1, publish: 'ok', disposition: 'published', at: '2026-12-15T10:30:00Z' }),
        run({ key: '1003:1:test-engineer:4', run_id: 1003, attempt: 1, agent: 'test-engineer', outcome: 'error', cost: 0.3, wall_s: 50, at: '2026-12-15T10:40:00Z' }),
      ],
    },
  };
  return [pr];
}

test('dropped results: 1 of 3 dispositioned runs, with the reason', () => {
  const m = lifecycle(recoveryItems());
  assert.deepEqual(m.dropped.rate, { n: 1, d: 3, pct: 33.3 });
  assert.deepEqual(m.dropped.by_reason, { 'stale-head': 1 });
});

test('publication failures: 1 of 2 runs with a publish outcome', () => {
  const m = lifecycle(recoveryItems());
  assert.deepEqual(m.publish_failed, { n: 1, d: 2, pct: 50 });
});

test('recovery without inference: 1 of 3 incidents, the dropped run re-run with 0 calls; the others did not recover', () => {
  const m = lifecycle(recoveryItems());
  assert.deepEqual(m.recovery, { n: 1, d: 3, pct: 33.3 });
});

test('spend and wasted spend: wasted is the dropped run and the errored run, 0.80 of 1.10', () => {
  const m = lifecycle(recoveryItems());
  assert.equal(m.spend.usd, 1.1);
  assert.deepEqual(m.spend.wasted, { n: 0.8, d: 1.1, pct: 72.7 });
});

test('the recovery figures show in the rendered report', () => {
  const md = renderMetrics(lifecycle(recoveryItems()));
  assert.match(md, /Dropped results \(by disposition\) \| 1\/3 \(33\.3%\) stale-head: 1/);
  assert.match(md, /Publication failures \| 1\/2 \(50%\)/);
  assert.match(md, /Incidents recovered without inference \| 1\/3 \(33\.3%\)/);
});

test('a re-run that still made a model call does not count as recovery', () => {
  const items = recoveryItems();
  items[0].ledger.runs[1].calls = 1;
  assert.deepEqual(lifecycle(items).recovery, { n: 0, d: 3, pct: 0 });
});

test('reopened defects count closed issues that were reopened, and name them', () => {
  const items = [
    { number: 10, kind: 'issue', facts: { closed_at: '2026-12-15T10:00:00Z', reopened: 1 }, ledger: { v: 1, runs: [] } },
    { number: 11, kind: 'issue', facts: { closed_at: '2026-12-15T10:00:00Z' }, ledger: { v: 1, runs: [] } },
    { number: 12, kind: 'issue', facts: {}, ledger: { v: 1, runs: [] } },
  ];
  const m = lifecycle(items);
  assert.deepEqual(m.reopened, { n: 1, d: 2, pct: 50, numbers: [10] });
});

// --- load CSV ---

const GOOD_LOAD = [
  'time,free_ram_gb,active_jobs,cpu_pct,gpu_pct',
  '2026-12-15T10:00:00Z,14,0,5,2',
  '2026-12-15T10:30:00Z,12,0,7,3',
  '2026-12-15T11:00:00Z,10,2,60,80',
  '2026-12-15T12:00:00Z,8,3,90,95',
  '2026-12-15T12:30:00Z,9,4,88,92',
].join('\n');

test('a good load file parses every row, with the aliased columns found', () => {
  const p = parseLoad(GOOD_LOAD);
  assert.equal(p.ok, true);
  assert.equal(p.rows.length, 5);
  assert.equal(p.malformed, 0);
  assert.deepEqual(p.columns, { time: 'time', ram: 'free_ram_gb', active: 'active_jobs', cpu: 'cpu_pct', gpu: 'gpu_pct' });
});

test('load aliases: Timestamp, RAM Free GB, Jobs, and CRLF line endings', () => {
  const p = parseLoad('Timestamp,RAM Free GB,Jobs\r\n2026-12-15T10:00:00Z,12,1\r\n');
  assert.equal(p.ok, true);
  assert.equal(p.rows[0].ram_gb, 12);
  assert.equal(p.rows[0].active, 1);
  assert.equal(p.columns.ram, 'ram_free_gb');
});

test('a bad row is counted as malformed and skipped, and the good rows still count', () => {
  const text = [
    'time,free_ram_gb,active_jobs',
    '2026-12-15T10:00:00Z,14,0',
    '2026-12-15T10:30:00Z,lots,0',
    '2026-12-15T11:00:00Z,12',
    'not-a-time,12,1',
    '2026-12-15T11:30:00Z,10,2',
  ].join('\n');
  const p = parseLoad(text);
  assert.equal(p.ok, true);
  assert.equal(p.rows.length, 2);
  assert.equal(p.malformed, 3);
  assert.equal(loadSummary(p).malformed, 3);
});

test('a missing load file is reported, not parsed', () => {
  const p = parseLoad(null);
  assert.equal(p.ok, false);
  assert.match(p.error, /^missing/);
  assert.equal(loadSummary(p), null);
});

test('an empty load file is reported as empty', () => {
  assert.match(parseLoad('').error, /^empty/);
  assert.match(parseLoad('   \n\n').error, /^empty/);
});

test('a header with no valid rows is reported as empty, with the malformed count', () => {
  const p = parseLoad('time,free_ram_gb,active_jobs\nbad,row\n');
  assert.equal(p.ok, false);
  assert.match(p.error, /^empty: no valid rows \(1 malformed\)/);
});

test('missing required columns are named', () => {
  const p = parseLoad('time,cpu_pct\n2026-12-15T10:00:00Z,5\n');
  assert.equal(p.ok, false);
  assert.equal(p.error, 'missing columns: ram, active');
});

test('a RAM column in MB is converted to GB', () => {
  const p = parseLoad('time,free_ram_mb,active_jobs\n2026-12-15T10:00:00Z,8192,0\n');
  assert.equal(p.ok, true);
  assert.equal(p.rows[0].ram_gb, 8);
});

test('the hourly summary: levels by the busiest sample in each hour, RAM percentiles, and descriptive editor slots', () => {
  const s = loadSummary(parseLoad(GOOD_LOAD), { editorRamGb: 4 });
  assert.equal(s.samples, 5);
  assert.equal(s.hours, 3);
  // 10:00 busiest 0; 11:00 busiest 2; 12:00 busiest 4 (3+)
  assert.deepEqual(s.levels, { 0: 1, 1: 0, 2: 1, '3+': 1 });
  assert.equal(s.ram_free_min_gb, 8);
  assert.equal(s.ram_free_p5_gb, 8);
  assert.equal(s.editor_slots, 2);
  assert.equal(s.editor_ram_gb, 4);
});

test('the load section of the report shows the level counts and the descriptive slot count', () => {
  const md = renderMetrics(lifecycle(ITEMS, { load: parseLoad(GOOD_LOAD), editorRamGb: 4 }));
  assert.match(md, /Hours by busiest active jobs: 0 \/ 1 \/ 2 \/ 3\+ \| 1 \/ 0 \/ 1 \/ 1/);
  assert.match(md, /Editor slots of 4 GB that the 5th-percentile free RAM would hold \(descriptive\) \| 2/);
});

test('the load summary gives the mean active jobs and the CPU and GPU mean and p95', () => {
  const s = loadSummary(parseLoad(GOOD_LOAD));
  assert.equal(s.active_mean, 1.8);
  assert.equal(s.cpu.mean, 50);
  assert.equal(s.gpu.mean, 54.4);
  assert.ok(s.cpu.p95 >= 88 && s.cpu.p95 <= 90, `cpu p95 ${s.cpu.p95}`);
  assert.ok(s.gpu.p95 >= 92 && s.gpu.p95 <= 95, `gpu p95 ${s.gpu.p95}`);
  assert.equal(s.editor_slots, null);
});

test('active jobs: mean, p95 and max over the samples (GOOD_LOAD: 1.8, 4, 4)', () => {
  const s = loadSummary(parseLoad(GOOD_LOAD));
  assert.deepEqual(s.active, { mean: 1.8, p95: 4, max: 4 });
});

test('the peak is the most active jobs at any sample, and when it happened (UTC)', () => {
  const s = loadSummary(parseLoad(GOOD_LOAD));
  assert.deepEqual(s.peak, { active: 4, at: '2026-12-15T12:30:00.000Z' });
});

test('lowest free RAM while jobs were active ignores idle samples, even when the idle sample has the lowest RAM', () => {
  // the 3 GB sample is idle, so the busy minimum is the 7 GB sample
  const text = [
    'time,free_ram_gb,active_jobs',
    '2026-12-15T10:00:00Z,3,0',
    '2026-12-15T10:30:00Z,9,2',
    '2026-12-15T11:00:00Z,7,1',
  ].join('\n');
  const s = loadSummary(parseLoad(text));
  assert.equal(s.ram_free_min_gb, 3);
  assert.deepEqual(s.lowest_ram_busy, { ram_gb: 7, active: 1, at: '2026-12-15T11:00:00.000Z' });
  const g = loadSummary(parseLoad(GOOD_LOAD));
  assert.deepEqual(g.lowest_ram_busy, { ram_gb: 8, active: 3, at: '2026-12-15T12:00:00.000Z' });
});

test('no busy sample: lowest_ram_busy is null and the report says so', () => {
  const text = 'time,free_ram_gb,active_jobs\n2026-12-15T10:00:00Z,14,0\n';
  const s = loadSummary(parseLoad(text));
  assert.equal(s.lowest_ram_busy, null);
  assert.match(renderMetrics(lifecycle(ITEMS, { load: parseLoad(text) })), /Lowest free RAM while jobs were active \| – \(no sample with an active job\)/);
});

test('hourly figures: each UTC hour has its own active mean, p95, max and RAM minimum', () => {
  const s = loadSummary(parseLoad(GOOD_LOAD));
  const byHour = Object.fromEntries(s.hourly.map((h) => [h.hour, h]));
  assert.deepEqual(Object.keys(byHour), ['2026-12-15T10', '2026-12-15T11', '2026-12-15T12']);
  assert.deepEqual(byHour['2026-12-15T10'].active, { mean: 0, p95: 0, max: 0 });
  assert.equal(byHour['2026-12-15T10'].ram.min, 12);
  assert.deepEqual(byHour['2026-12-15T11'].active, { mean: 2, p95: 2, max: 2 });
  assert.equal(byHour['2026-12-15T11'].ram.min, 10);
  assert.deepEqual(byHour['2026-12-15T12'].active, { mean: 3.5, p95: 4, max: 4 });
  assert.equal(byHour['2026-12-15T12'].ram.min, 8);
  assert.equal(byHour['2026-12-15T12'].ram.p5, 8);
});

test('by hour of day: the same clock hour on different days is one group, and by day groups by UTC date', () => {
  const text = [
    'time,free_ram_gb,active_jobs,cpu_pct,gpu_pct',
    '2026-12-15T23:00:00Z,6,1,40,30',
    '2026-12-16T00:00:00Z,7,0,10,5',
    '2026-12-16T23:30:00Z,9,2,70,60',
  ].join('\n');
  const s = loadSummary(parseLoad(text));
  const hod = Object.fromEntries(s.by_hour_of_day.map((h) => [h.hour, h]));
  assert.deepEqual(s.by_hour_of_day.map((h) => h.hour), ['00', '23']);
  assert.equal(hod['23'].samples, 2);
  assert.deepEqual(hod['23'].active, { mean: 1.5, p95: 2, max: 2 });
  assert.equal(hod['23'].ram.min, 6);
  assert.equal(hod['00'].samples, 1);
  const days = Object.fromEntries(s.by_day.map((d) => [d.day, d]));
  assert.deepEqual(Object.keys(days), ['2026-12-15', '2026-12-16']);
  assert.equal(days['2026-12-15'].samples, 1);
  assert.deepEqual(days['2026-12-16'].active, { mean: 1, p95: 2, max: 2 });
  assert.equal(days['2026-12-16'].ram.min, 7);
  assert.deepEqual(days['2026-12-16'].cpu, { mean: 40, p95: 70 });
  assert.equal(s.hours, 3);
});

test('the hourly levels count each hour once across days, and their sum is the hour count', () => {
  const text = [
    'time,free_ram_gb,active_jobs',
    '2026-12-15T23:00:00Z,6,1',
    '2026-12-16T00:00:00Z,7,0',
    '2026-12-16T23:30:00Z,9,2',
  ].join('\n');
  const s = loadSummary(parseLoad(text));
  assert.deepEqual(s.levels, { 0: 1, 1: 1, 2: 1, '3+': 0 });
  assert.equal(Object.values(s.levels).reduce((a, b) => a + b, 0), s.hours);
});

test('a fractional or negative active-jobs value is a malformed row, not a level bucket', () => {
  const text = [
    'time,free_ram_gb,active_jobs',
    '2026-12-15T10:00:00Z,14,1.5',
    '2026-12-15T10:30:00Z,12,-1',
    '2026-12-15T11:00:00Z,10,2',
  ].join('\n');
  const p = parseLoad(text);
  assert.equal(p.ok, true);
  assert.equal(p.rows.length, 1);
  assert.equal(p.malformed, 2);
  const s = loadSummary(p);
  assert.ok(Object.values(s.levels).every((v) => Number.isFinite(v)), JSON.stringify(s.levels));
  assert.deepEqual(s.levels, { 0: 0, 1: 0, 2: 1, '3+': 0 });
});

test('the load section shows active p95 and max, the peak, the busy-RAM minimum, and the hour-of-day and day tables', () => {
  const md = renderMetrics(lifecycle(ITEMS, { load: parseLoad(GOOD_LOAD), editorRamGb: 4 }));
  assert.match(md, /\| Active jobs, mean \/ p95 \/ max \| 1\.8 \/ 4 \/ 4 \|/);
  assert.match(md, /\| Peak active jobs \| 4 at 2026-12-15T12:30:00\.000Z \|/);
  assert.match(md, /\| Lowest free RAM while jobs were active \| 8 GB while 3 job\(s\) were active \(2026-12-15T12:00:00\.000Z\) \|/);
  assert.match(md, /By hour of day \(UTC, all days together\)/);
  assert.match(md, /\| 12 \| 2 \| 3\.5 \| 4 \| 4 \| 8 \| 8 \| 89 \/ 90 \| 93\.5 \/ 95 \|/);
  assert.match(md, /By day \(UTC\)/);
  assert.match(md, /\| 2026-12-15 \| 5 \| 1\.8 \| 4 \| 4 \| 8 \| 8 \| 50 \/ 90 \| 54\.4 \/ 95 \|/);
});

test('a long load file is summarised without overflowing the argument limit or going quadratic', () => {
  const lines = ['time,free_ram_gb,active_jobs,cpu_pct,gpu_pct'];
  const start = Date.parse('2026-12-15T00:00:00Z');
  for (let i = 0; i < 200000; i++) {
    lines.push(`${new Date(start + i * 1000).toISOString()},${8 + (i % 7)},${i % 4},${i % 100},${i % 90}`);
  }
  const t0 = Date.now();
  const s = loadSummary(parseLoad(lines.join('\n')));
  assert.equal(s.samples, 200000);
  assert.equal(s.active.max, 3);
  assert.equal(s.ram_free_min_gb, 8);
  assert.ok(Date.now() - t0 < 5000, `took ${Date.now() - t0} ms`);
});
