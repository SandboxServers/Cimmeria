// The reconcile cadence (#135): the watchdog's staleness decision, the watchdog's failure handling, the scan's cadence
// lines, and the workflow shape (cron off the busy minutes, watchdog permissions, route unchanged).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shouldDispatchReconcile, runWatchdog, cadenceLines, STALE_MS, SLIP_MS } from '../lib/reconcile-cadence.mjs';

const MIN = 60 * 1000;
const NOW = Date.parse('2026-12-16T12:00:00Z');
const at = (minAgo) => new Date(NOW - minAgo * MIN).toISOString();
const run = (minAgo, status = 'completed') => ({ createdAt: at(minAgo), status });

test('the staleness threshold is 25 minutes and the slip warning is 45', () => {
  assert.equal(STALE_MS, 25 * MIN);
  assert.equal(SLIP_MS, 45 * MIN);
});

test('no reconcile run on record dispatches one', () => {
  assert.equal(shouldDispatchReconcile([], NOW).dispatch, true);
});

test('a newest run 24 minutes old does not dispatch', () => {
  assert.equal(shouldDispatchReconcile([run(24)], NOW).dispatch, false);
});

test('a newest run 26 minutes old dispatches', () => {
  assert.equal(shouldDispatchReconcile([run(26)], NOW).dispatch, true);
});

test('a run exactly at the threshold does not dispatch (more than 25 minutes is stale)', () => {
  assert.equal(shouldDispatchReconcile([run(25)], NOW).dispatch, false);
});

test('a queued or in-progress run does not dispatch, however old the newest finished run is', () => {
  assert.equal(shouldDispatchReconcile([run(90, 'queued')], NOW).dispatch, false);
  assert.equal(shouldDispatchReconcile([run(60, 'in_progress'), run(5)], NOW).dispatch, false);
  assert.equal(shouldDispatchReconcile([run(60, 'in_progress')], NOW).dispatch, false);
});

test('a newest run dated in the future does not dispatch', () => {
  const future = { createdAt: new Date(NOW + 5 * MIN).toISOString(), status: 'completed' };
  assert.equal(shouldDispatchReconcile([future], NOW).dispatch, false);
  assert.match(shouldDispatchReconcile([future], NOW).note, /future/);
});

test('an unreadable list does not dispatch, gives a note and does not throw', () => {
  for (const bad of [null, undefined, 'not json', { runs: [] }]) {
    const d = shouldDispatchReconcile(bad, NOW);
    assert.equal(d.dispatch, false);
    assert.match(d.note, /unreadable/);
  }
  const noTime = shouldDispatchReconcile([{ status: 'completed' }], NOW);
  assert.equal(noTime.dispatch, false);
  assert.doesNotThrow(() => shouldDispatchReconcile([null, 42], NOW));
});

test('the watchdog dispatches once when stale, and reports the decision', () => {
  const logged = [];
  let dispatched = 0;
  const r = runWatchdog({ now: NOW, log: (l) => logged.push(l), listRuns: () => [run(40)], dispatch: () => { dispatched++; } });
  assert.equal(dispatched, 1);
  assert.equal(r.dispatched, true);
  assert.ok(logged.some((l) => /dispatched one reconcile run/.test(l)));
});

test('the watchdog starts nothing within 25 minutes of a run', () => {
  let dispatched = 0;
  const r = runWatchdog({ now: NOW, log: () => {}, listRuns: () => [run(10)], dispatch: () => { dispatched++; } });
  assert.equal(dispatched, 0);
  assert.equal(r.dispatched, false);
});

test('a failed lookup is logged and never throws: no dispatch', () => {
  const logged = [];
  let dispatched = 0;
  const r = runWatchdog({
    now: NOW,
    log: (l) => logged.push(l),
    listRuns: () => { throw new Error('HTTP 503'); },
    dispatch: () => { dispatched++; },
  });
  assert.equal(dispatched, 0);
  assert.equal(r.dispatched, false);
  assert.ok(logged.some((l) => /could not read reconcile runs \(HTTP 503\)/.test(l)));
});

test('a failed dispatch is logged and never throws', () => {
  const logged = [];
  const r = runWatchdog({
    now: NOW,
    log: (l) => logged.push(l),
    listRuns: () => [],
    dispatch: () => { throw new Error('HTTP 403 Resource not accessible'); },
  });
  assert.equal(r.dispatched, false);
  assert.ok(logged.some((l) => /dispatch failed \(HTTP 403/.test(l)));
});

test('the scan names the previous run with its age and event', () => {
  const runs = [
    { databaseId: 300, createdAt: at(0), event: 'schedule' },
    { databaseId: 200, createdAt: at(20), event: 'workflow_dispatch' },
  ];
  assert.deepEqual(cadenceLines(runs, 300, NOW), ['Previous reconcile run: ' + at(20).replace('.000Z', 'Z') + ' (20 min ago, workflow_dispatch)']);
});

test('a gap over 45 minutes adds the slip warning', () => {
  const runs = [
    { databaseId: 300, createdAt: at(0), event: 'schedule' },
    { databaseId: 200, createdAt: at(60), event: 'schedule' },
  ];
  const lines = cadenceLines(runs, 300, NOW);
  assert.equal(lines.length, 2);
  assert.equal(lines[1], 'Reconcile cadence slipped: last run 60 min before this one');
});

test('a gap of exactly 45 minutes is not a slip', () => {
  const runs = [{ databaseId: 300, createdAt: at(0), event: 'schedule' }, { databaseId: 200, createdAt: at(45), event: 'schedule' }];
  assert.equal(cadenceLines(runs, 300, NOW).length, 1);
});

test('with no earlier run the line says so, and this run is never its own previous run', () => {
  assert.deepEqual(cadenceLines([{ databaseId: 300, createdAt: at(0), event: 'schedule' }], 300, NOW), ['Previous reconcile run: none on record']);
  assert.deepEqual(cadenceLines([], 300, NOW), ['Previous reconcile run: none on record']);
});

// --- the workflow shape -------------------------------------------------------------------------------------------

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const reconcileYml = '';
const factoryYml = '';
const jobBlock = (text, name) => {
  const start = text.indexOf(`\n  ${name}:\n`);
  assert.notEqual(start, -1, `job ${name} exists`);
  const rest = text.slice(start + 1);
  const next = rest.slice(1).search(/\n(?:  #[^\n]*\n)*  [a-z][a-z0-9-]*:\n/);
  return next === -1 ? rest : rest.slice(0, next + 1);
};

test('the reconcile cron avoids :00, :20 and :40 and keeps 20-minute spacing', { skip: 'R3: reads .github/workflows/factory-reconcile.yml' }, () => {
  const m = reconcileYml.match(/cron: '([\d,]+) \* \* \* \*'/);
  assert.ok(m, 'a fixed-minute cron');
  const minutes = m[1].split(',').map(Number);
  for (const busy of [0, 20, 40]) assert.ok(!minutes.includes(busy), `avoids :${busy}`);
  const gaps = minutes.map((x, i) => ((minutes[(i + 1) % minutes.length] - x + 60) % 60) || 60);
  assert.deepEqual(gaps, [20, 20, 20]);
});

test('the reconcile workflow still has workflow_dispatch and no write permission on the scan job', { skip: 'R3: reads .github/workflows/factory-reconcile.yml' }, () => {
  assert.match(reconcileYml, /workflow_dispatch:/);
  assert.match(jobBlock(reconcileYml, 'scan'), /contents: read\n\s+issues: read\n\s+pull-requests: read\n\s+actions: read/);
  assert.doesNotMatch(jobBlock(reconcileYml, 'scan'), /: write/);
});

test('the cadence line runs in the scan job after the plan, never fails it, and reads only', { skip: 'R3: reads .github/workflows/factory-reconcile.yml' }, () => {
  const scan = jobBlock(reconcileYml, 'scan');
  const cadence = scan.indexOf('node factory/reconcile-cadence.mjs');
  assert.ok(cadence > scan.indexOf('--mode scan'), 'after the plan step');
  assert.match(scan, /Cadence line[\s\S]*continue-on-error: true/);
  assert.match(scan, /Cadence line[\s\S]*if: always\(\)/);
});

test('the route job keeps its permissions: no actions: write is added to it', { skip: 'R3: reads .github/workflows/factory.yml' }, () => {
  const route = jobBlock(factoryYml, 'route');
  assert.doesNotMatch(route, /actions: write/);
  assert.match(route, /contents: write/);
  assert.match(route, /issues: write/);
  assert.match(route, /statuses: write/);
  assert.match(route, /pull-requests: read/);
});

test('the watchdog is its own job beside route, holds actions: write only, and cannot fail the wake', { skip: 'R3: reads .github/workflows/factory.yml' }, () => {
  const dog = jobBlock(factoryYml, 'reconcile-watchdog');
  assert.match(dog, /continue-on-error: true/);
  assert.match(dog, /actions: write/);
  assert.doesNotMatch(dog, /(issues|pull-requests|contents|statuses): write/);
  assert.doesNotMatch(dog, /needs:/, 'routing does not wait on the watchdog');
  assert.match(dog, /node factory\/reconcile-watchdog\.mjs/);
  assert.doesNotMatch(dog, /node factory\/cli\.mjs/, 'it wakes no agent through cli.mjs');
  assert.match(dog, /if: github\.event_name != 'issue_comment'/);
});
