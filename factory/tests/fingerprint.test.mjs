// Failure fingerprints: same failure, same fingerprint; any real change, a different one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fingerprint, firstErrorLines, normalizeError, parseFailures, parseFailureMarkers, failureMarker, canonicalJson } from '../lib/fingerprint.mjs';

const CHECK = 'unreal / Automation tests';
const dep = { kind: 'lore', assets: ['Content/Maps/Course/MI_Course_Bend.uasset'], revision: '8b85c435' };
const SHA_A = 'a'.repeat(40);
const SHA_B = 'b'.repeat(40);
const changed = [
  { path: 'Source/SkidPatrolMissions/Private/Tests/CourseMapTests.cpp', sha: SHA_A },
  { path: 'docs/factory.md', sha: SHA_B },
];

const logFor = ({ stamp = '2026-05-01T10:00:00.123Z', run = 4411, dir = 'C:\\actions-runner\\_work\\skid\\skid', guid = '1A2B3C4D-0000-4000-8000-00000000ABCD', sha = 'c'.repeat(40), extra = '' } = {}) => [
  `[${stamp}] LogAutomationController: Display: Run ${run} started in ${dir}\\Saved\\Logs`,
  `[${stamp}] LogAutomationController: Error: Test ${guid} failed at 0xDEADBEEF commit ${sha} took 12.5 s`,
  `[${stamp}] LogAutomationController: Display: Test Completed. Result={Fail} Name={CourseMap} Path={SkidPatrol.Game.Possession.CourseMap}`,
  extra,
].join('\n');

test('equal for the same failure with different timestamps, run ids, paths, GUIDs and SHAs', () => {
  const a = fingerprint({ check: CHECK, logTail: logFor(), changed, dependency: dep });
  const b = fingerprint({
    check: CHECK,
    logTail: logFor({ stamp: '2026-06-30T23:59:59.999Z', run: 99999, dir: '/home/runner/work/x/y', guid: '99999999-1111-4222-8333-444444444444', sha: 'd'.repeat(40) }),
    changed,
    dependency: dep,
  });
  assert.equal(a, b);
});

test('different when the failed test changes', () => {
  const other = logFor().replace('SkidPatrol.Game.Possession.CourseMap', 'SkidPatrol.Game.Possession.Other');
  assert.notEqual(fingerprint({ check: CHECK, logTail: logFor(), changed, dependency: dep }), fingerprint({ check: CHECK, logTail: other, changed, dependency: dep }));
});

test('different when the error text changes', () => {
  const a = logFor();
  const b = a.replace('failed at', 'timed out at');
  assert.notEqual(fingerprint({ check: CHECK, logTail: a, changed, dependency: dep }), fingerprint({ check: CHECK, logTail: b, changed, dependency: dep }));
});

test('keeps the asserted numbers of a MAP DEFECT line, so a new wrong value is a new failure', () => {
  const log = (z) => `LogMapCheck: Error: MAP DEFECT PlayerStart Z ${z} vs hover 105.0\nLogAutomationController: Display: Test Completed. Result={Fail} Path={SkidPatrol.Game.Course.Start}`;
  assert.notEqual(fingerprint({ check: CHECK, logTail: log('100.0'), changed, dependency: dep }), fingerprint({ check: CHECK, logTail: log('90.0'), changed, dependency: dep }));
  assert.equal(normalizeError('MAP DEFECT PlayerStart Z 100.0 vs hover 105.0'), 'MAP DEFECT PlayerStart Z 100.0 vs hover 105.0');
});

test('different when a runtime changed file changes its blob SHA', () => {
  const moved = [changed[0], { path: changed[1].path, sha: changed[1].sha }];
  const src = changed.map((f) => (f.path.startsWith('Source/') ? { ...f, sha: SHA_B } : f));
  assert.notEqual(fingerprint({ check: CHECK, logTail: logFor(), changed, dependency: dep }), fingerprint({ check: CHECK, logTail: logFor(), changed: src, dependency: dep }));
  assert.equal(fingerprint({ check: CHECK, logTail: logFor(), changed, dependency: dep }), fingerprint({ check: CHECK, logTail: logFor(), changed: moved, dependency: dep }));
});

test('equal after a docs-only push (docs are not runtime paths)', () => {
  const docsChanged = changed.map((f) => (f.path === 'docs/factory.md' ? { ...f, sha: 'e'.repeat(40) } : f));
  assert.equal(fingerprint({ check: CHECK, logTail: logFor(), changed, dependency: dep }), fingerprint({ check: CHECK, logTail: logFor(), changed: docsChanged, dependency: dep }));
});

test('different when the dependency state changes', () => {
  assert.notEqual(fingerprint({ check: CHECK, logTail: logFor(), changed, dependency: dep }), fingerprint({ check: CHECK, logTail: logFor(), changed, dependency: null }));
  assert.notEqual(fingerprint({ check: CHECK, logTail: logFor(), changed, dependency: dep }), fingerprint({ check: CHECK, logTail: logFor(), changed, dependency: { ...dep, assets: [] } }));
});

test('stable under reordered failed tests', () => {
  const one = 'LogAutomationController: Display: Test Completed. Result={Fail} Path={SkidPatrol.A.One}\nLogAutomationController: Display: Test Completed. Result={Fail} Path={SkidPatrol.A.Two}';
  const two = 'LogAutomationController: Display: Test Completed. Result={Fail} Path={SkidPatrol.A.Two}\nLogAutomationController: Display: Test Completed. Result={Fail} Path={SkidPatrol.A.One}';
  assert.equal(fingerprint({ check: CHECK, logTail: one, changed, dependency: dep }), fingerprint({ check: CHECK, logTail: two, changed, dependency: dep }));
});

// Logs with no `Result={Fail}` line: a harness failure (TAP-style and plain) and a compile error.
const harnessLog = (n, what, stamp = '2026-05-01T10:00:00.123Z') => `[${stamp}] harness run ${n} started in /home/runner/work/skid/skid\nnot ok ${n} - ${what}\n  error: expected ${n} got ${n + 1}\n`;
const compileLog = (code, what, line = 41) => `C:\\actions-runner\\_work\\skid\\Source/SkidPatrolSkid/Private/Hull.cpp(${line}): error ${code}: ${what}\nBuild FAILED\n`;

test('harness logs with no test line: unrelated errors are different fingerprints', () => {
  const a = fingerprint({ check: 'harness / npm test', firstStep: 'harness', logTail: 'not ok 1 - foo\n error: expected 1 got 2', changed });
  const b = fingerprint({ check: 'harness / npm test', firstStep: 'harness', logTail: 'not ok 7 - bar\n error: totally different', changed });
  assert.notEqual(a, b);
});

test('harness logs with no test line: the same error on another run is the same fingerprint', () => {
  assert.equal(
    fingerprint({ check: 'harness / npm test', firstStep: 'harness', logTail: harnessLog(3, 'parses story csv'), changed }),
    fingerprint({ check: 'harness / npm test', firstStep: 'harness', logTail: harnessLog(3, 'parses story csv', '2026-07-09T08:30:00.000Z'), changed }),
  );
});

test('compile logs with no test line: different compile errors are different fingerprints', () => {
  const a = fingerprint({ check: 'unreal / compile', firstStep: 'unreal', logTail: compileLog('C2065', "'Speed': undeclared identifier"), changed, dependency: dep });
  const b = fingerprint({ check: 'unreal / compile', firstStep: 'unreal', logTail: compileLog('C1234', 'cannot open include file'), changed, dependency: dep });
  assert.notEqual(a, b);
});

test('firstErrorLines keeps the first distinct error lines, normalized, and stops at the limit', () => {
  const log = ['start', 'error: one 1', 'error: one 2', 'error: two', 'not ok 3 - three', 'fail four'].join('\n');
  assert.deepEqual(firstErrorLines(log), ['error: one <n>', 'error: two', 'not ok <n> - three']);
  assert.deepEqual(firstErrorLines(''), []);
});

test('with no parsed test, the first failing step names the failure', () => {
  assert.notEqual(fingerprint({ check: 'harness / npm test', firstStep: 'npm test', changed }), fingerprint({ check: 'harness / npm test', firstStep: 'story validate', changed }));
});

test('parses failed tests and their first error once each', () => {
  const failures = parseFailures(logFor());
  assert.deepEqual(failures.map((f) => f.test), ['SkidPatrol.Game.Possession.CourseMap']);
  assert.match(failures[0].error, /<n>|failed at/);
});

test('canonical JSON sorts keys at every depth', () => {
  assert.equal(canonicalJson({ b: 1, a: { d: 2, c: [3] } }), '{"a":{"c":[3],"d":2},"b":1}');
});

test('failure markers round-trip', () => {
  const fp = 'f'.repeat(64);
  const body = `Diagnosis\n${failureMarker({ fingerprint: fp, run: 12, head: SHA_A })}`;
  assert.deepEqual(parseFailureMarkers(body), [{ fingerprint: fp, run: '12', head: SHA_A }]);
});
