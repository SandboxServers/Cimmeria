// Offline tests for the CI wait. A fake clock replaces the sleeps and a stub read
// client answers from the fake time; nothing reaches the network or the gh CLI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { changedPathsOf, judgeRuns, waitForCi } from '../../cimmeria/code/ci-wait.mjs';

const SHA = 'a'.repeat(40);
const MIN = 60_000;
const TEST = '.github/workflows/test.yml';
const LINT = '.github/workflows/lint.yml';
const SEC = '.github/workflows/security.yml';

/** A run with invented ids; completed unless told otherwise. */
const run = (id, path, conclusion, extra = {}) => ({
  id, path, run_number: id, run_attempt: 1, status: 'completed', conclusion, ...extra,
});

/** A fake clock: sleep moves time forward and nothing really waits. */
function clock() {
  const c = { t: 0 };
  c.now = () => c.t;
  c.sleep = async (ms) => { c.t += ms; };
  return c;
}

/**
 * A stub read client. `runsAt(t)` answers the runs list at fake time t; `jobs` answers the
 * jobs read; `failCall(n)` makes the nth call throw. Every path asked is recorded.
 */
function stubGh(c, { runsAt = () => [], jobs = [], failCall = () => false }) {
  const calls = [];
  return {
    calls,
    req: async (method, path) => {
      calls.push(path);
      if (failCall(calls.length)) throw new Error('network hiccup');
      if (path.includes('/jobs')) return { jobs };
      return { workflow_runs: runsAt(c.t) };
    },
  };
}

const BUILD_OK = [{ name: 'cargo build + nextest (linux)', conclusion: 'success' }];
const BUILD_SKIPPED = [{ name: 'cargo build + nextest (linux)', conclusion: 'skipped' }];
const TOUCH = '.github/workflows/spec-touch.yml';
const CRATES = { changedPaths: ['crates/x/src/lib.rs'] };

/** The time fields of a run that started and ended at these mm:ss marks. */
const at = (mark) => `2026-12-23T14:${mark}Z`;
const span = (start, end) => ({ created_at: at(start), run_started_at: at(start), updated_at: at(end) });

test('judgeRuns: all green, one red, a red replaced by a newer green, a cancelled run with a newer one', () => {
  const docs = { changedPaths: ['docs/a.md'] };
  assert.deepEqual(judgeRuns([run(1, TEST, 'success'), run(2, LINT, 'success')], [], docs).state, 'green');
  const red = judgeRuns([run(1, TEST, 'success'), run(3, LINT, 'failure')], [], docs);
  assert.equal(red.state, 'red');
  assert.deepEqual(red.failed, [3]);
  assert.equal(judgeRuns([run(1, TEST, 'success'), run(4, LINT, 'failure'), run(5, LINT, 'success')], [], docs).state, 'green');
  assert.equal(judgeRuns([run(1, TEST, 'success'), run(6, LINT, 'cancelled'), run(7, LINT, 'success')], [], docs).state, 'green');
  // The same run number: the higher attempt is the newer run.
  const attempts = [run(8, TEST, 'success'), run(9, LINT, 'failure'), run(10, LINT, 'success', { run_number: 9, run_attempt: 2 })];
  assert.equal(judgeRuns(attempts, [], docs).state, 'green');
  // The API lists the newest run first, so the newest run must win whatever the order.
  assert.equal(judgeRuns([run(5, LINT, 'failure'), run(4, LINT, 'success'), run(1, TEST, 'success')], [], docs).state, 'red');
  assert.equal(judgeRuns([run(10, LINT, 'success', { run_number: 9, run_attempt: 2 }), run(9, LINT, 'failure'), run(8, TEST, 'success')], [], docs).state, 'green');
});

test('judgeRuns: waits while a kept run is pending or test.yml has no run', () => {
  const docs = { changedPaths: ['docs/a.md'] };
  assert.equal(judgeRuns([run(1, TEST, 'success', { status: 'in_progress', conclusion: null })], [], docs), null);
  assert.equal(judgeRuns([run(2, LINT, 'success')], [], docs), null);
  assert.equal(judgeRuns([run(1, TEST, 'success'), run(3, LINT, null, { status: 'queued' })], [], docs), null);
});

test('judgeRuns: test.yml must be success, so a skipped test.yml is red', () => {
  const verdict = judgeRuns([run(11, TEST, 'skipped')], [], { changedPaths: [] });
  assert.equal(verdict.state, 'red');
  assert.deepEqual(verdict.failed, [11]);
});

test('judgeRuns: a crates change with the build job skipped is not_full; a docs change is green', () => {
  const runs = [run(12, TEST, 'success')];
  assert.equal(judgeRuns(runs, BUILD_SKIPPED, { changedPaths: ['crates/x/src/lib.rs'] }).state, 'not_full');
  assert.equal(judgeRuns(runs, BUILD_SKIPPED, { changedPaths: ['docs/a.md'] }).state, 'green');
  assert.equal(judgeRuns(runs, BUILD_OK, { changedPaths: ['db/a.sql'] }).state, 'green');
  assert.equal(judgeRuns(runs, BUILD_SKIPPED, { changedPaths: ['Cargo.lock'] }).state, 'not_full');
});

test('waitForCi: all green on a docs change returns green after the first 3 minutes', async () => {
  const c = clock();
  const gh = stubGh(c, { runsAt: () => [run(20, TEST, 'success'), run(21, LINT, 'success')] });
  const ci = await waitForCi({ gh, headSha: SHA, changedPaths: ['docs/a.md'], minutes: 60, now: c.now, sleep: c.sleep });
  assert.equal(ci.state, 'green');
  assert.deepEqual(ci.failed, []);
  assert.equal(c.t, 3 * MIN);
});

test('waitForCi: one red run returns red with its id', async () => {
  const c = clock();
  const gh = stubGh(c, { runsAt: () => [run(22, TEST, 'success'), run(23, LINT, 'failure')] });
  const ci = await waitForCi({ gh, headSha: SHA, changedPaths: ['docs/a.md'], minutes: 60, now: c.now, sleep: c.sleep });
  assert.equal(ci.state, 'red');
  assert.deepEqual(ci.failed, [23]);
});

test('waitForCi: no test.yml run until the limit is timeout', async () => {
  const c = clock();
  const gh = stubGh(c, { runsAt: () => [run(24, LINT, 'success')] });
  const ci = await waitForCi({ gh, headSha: SHA, changedPaths: ['docs/a.md'], minutes: 5, now: c.now, sleep: c.sleep });
  assert.equal(ci.state, 'timeout');
  assert.equal(c.t, 5 * MIN);
});

test('waitForCi: a crates change with the build job skipped is not_full, a docs change is green', async () => {
  const runsAt = () => [run(25, TEST, 'success')];
  const c1 = clock();
  const crates = await waitForCi({
    gh: stubGh(c1, { runsAt, jobs: BUILD_SKIPPED }), headSha: SHA, changedPaths: ['crates/a/src/x.rs'], minutes: 60, now: c1.now, sleep: c1.sleep,
  });
  assert.equal(crates.state, 'not_full');
  const c2 = clock();
  const docs = await waitForCi({
    gh: stubGh(c2, { runsAt, jobs: BUILD_SKIPPED }), headSha: SHA, changedPaths: ['docs/a.md'], minutes: 60, now: c2.now, sleep: c2.sleep,
  });
  assert.equal(docs.state, 'green');
});

test('waitForCi: green at minute 1, then a second workflow fails at minute 2, is red', async () => {
  const c = clock();
  const runsAt = (t) => (t < 2 * MIN
    ? [run(26, TEST, 'success')]
    : [run(26, TEST, 'success'), run(27, SEC, 'failure')]);
  const ci = await waitForCi({ gh: stubGh(c, { runsAt }), headSha: SHA, changedPaths: ['docs/a.md'], minutes: 60, now: c.now, sleep: c.sleep });
  assert.equal(ci.state, 'red');
  assert.deepEqual(ci.failed, [27]);
});

test('waitForCi: two failed polls then success is fine; five failed polls in a row throw', async () => {
  const c = clock();
  const gh = stubGh(c, {
    runsAt: () => [run(28, TEST, 'success')],
    failCall: (n) => n <= 2,
  });
  const ci = await waitForCi({ gh, headSha: SHA, changedPaths: ['docs/a.md'], minutes: 60, now: c.now, sleep: c.sleep });
  assert.equal(ci.state, 'green');

  const c2 = clock();
  const dead = stubGh(c2, { failCall: () => true });
  await assert.rejects(
    waitForCi({ gh: dead, headSha: SHA, changedPaths: ['docs/a.md'], minutes: 60, now: c2.now, sleep: c2.sleep }),
    /network hiccup/,
  );
  assert.equal(dead.calls.length, 5);
});

test('waitForCi: polls at minutes 0, 2, 3, 5 and 7 (D-R4-38)', async () => {
  const c = clock();
  const polls = [];
  const runsAt = (t) => {
    polls.push(t / MIN);
    return [run(31, TEST, 'success', t < 7 * MIN ? { status: 'in_progress', conclusion: null } : {})];
  };
  await waitForCi({ gh: stubGh(c, { runsAt }), headSha: SHA, changedPaths: ['docs/a.md'], minutes: 60, now: c.now, sleep: c.sleep });
  assert.deepEqual(polls, [0, 2, 3, 5, 7]);
});

test('waitForCi: a rate-limited poll waits as long as GitHub says, and is no failed poll', async () => {
  const c = clock();
  const asked = [];
  const gh = {
    req: async () => {
      asked.push(c.t / MIN);
      if (asked.length > 6) return { workflow_runs: [run(32, TEST, 'success')] };
      throw Object.assign(new Error('rate limit'), { rateLimit: { seconds: 300 } });
    },
  };
  const ci = await waitForCi({ gh, headSha: SHA, changedPaths: ['docs/a.md'], minutes: 60, now: c.now, sleep: c.sleep });
  assert.equal(ci.state, 'green');
  assert.deepEqual(asked, [0, 5, 10, 15, 20, 25, 30]);
});

test('waitForCi: a rate limit past the time limit ends as timeout at the limit', async () => {
  const c = clock();
  const gh = { req: async () => { throw Object.assign(new Error('rate limit'), { rateLimit: { seconds: 3600 } }); } };
  const ci = await waitForCi({ gh, headSha: SHA, minutes: 10, now: c.now, sleep: c.sleep });
  assert.equal(ci.state, 'timeout');
  assert.equal(c.t, 10 * MIN);
});

test('waitForCi: the runs list is asked for by head sha, event and page size', async () => {
  const c = clock();
  const gh = stubGh(c, { runsAt: () => [run(29, TEST, 'success')] });
  await waitForCi({ gh, headSha: SHA, changedPaths: ['docs/a.md'], minutes: 60, now: c.now, sleep: c.sleep });
  assert.equal(gh.calls[0], `/repos/{repo}/actions/runs?head_sha=${SHA}&event=pull_request&per_page=100`);
});

test('waitForCi: a head sha that is not 40 hex characters is refused before any read', async () => {
  const c = clock();
  const gh = stubGh(c, {});
  await assert.rejects(waitForCi({ gh, headSha: 'main', minutes: 1, now: c.now, sleep: c.sleep }), /bad head sha/);
  assert.equal(gh.calls.length, 0);
});

test('changedPathsOf: a renamed file counts under its old and its new name', () => {
  assert.deepEqual(
    changedPathsOf([{ filename: 'tools/a.sql', previous_filename: 'db/a.sql' }, { filename: 'docs/a.md' }]),
    ['tools/a.sql', 'db/a.sql', 'docs/a.md'],
  );
});

test('waitForCi: a good poll resets the failed-poll count', async () => {
  const c = clock();
  const runsAt = (t) => [run(30, TEST, 'success', t < 10 * MIN ? { status: 'in_progress', conclusion: null } : {})];
  const gh = stubGh(c, { runsAt, failCall: (n) => n <= 4 || (n >= 6 && n <= 9) });
  const ci = await waitForCi({ gh, headSha: SHA, changedPaths: ['docs/a.md'], minutes: 60, now: c.now, sleep: c.sleep });
  assert.equal(ci.state, 'green');
});

test('judgeRuns: a cancelled duplicate with the higher run number gives way to the run GitHub kept (R4-70)', () => {
  const runs = [
    run(5805, TEST, 'cancelled', span('44:35', '44:49')),
    run(5804, TEST, 'success', span('44:35', '58:43')),
    run(3555, TOUCH, 'cancelled', span('44:35', '44:37')),
    run(3554, TOUCH, 'success', span('44:35', '44:50')),
    run(2667, LINT, 'cancelled', span('44:35', '44:37')),
    run(2668, LINT, 'success', span('44:35', '47:09')),
  ];
  for (const list of [runs, [...runs].reverse()]) {
    const verdict = judgeRuns(list, BUILD_OK, CRATES);
    assert.equal(verdict.state, 'green');
    assert.deepEqual(verdict.failed, []);
    assert.deepEqual(verdict.runs.map((r) => r.id).sort(), [2668, 3554, 5804]);
  }
  assert.equal(judgeRuns(runs, BUILD_SKIPPED, CRATES).state, 'not_full');
});

test('waitForCi: waits for the surviving run and reads its jobs, not those of the cancelled one (R4-70)', async () => {
  const c = clock();
  const runsAt = (t) => [
    run(5805, TEST, 'cancelled', span('44:35', '44:49')),
    run(5804, TEST, 'success', {
      ...span('44:35', '58:43'),
      ...(t < 10 * MIN ? { status: 'in_progress', conclusion: null, updated_at: at('44:35') } : {}),
    }),
  ];
  const gh = stubGh(c, { runsAt, jobs: BUILD_OK });
  const ci = await waitForCi({ gh, headSha: SHA, ...CRATES, minutes: 60, now: c.now, sleep: c.sleep });
  assert.equal(ci.state, 'green');
  assert.equal(c.t, 11 * MIN);
  assert.deepEqual(gh.calls.filter((p) => p.includes('/jobs')), ['/repos/{repo}/actions/runs/5804/jobs?per_page=100']);
});

test('judgeRuns: a genuine cancel or failure is never green (R4-70)', () => {
  const cancelled = (id) => run(id, LINT, 'cancelled', span('44:35', '44:49'));
  const rerun = { created_at: at('44:35'), run_started_at: at('50:00'), updated_at: at('50:30'), run_attempt: 2 };
  const cases = [
    ['no other run', [cancelled(2)], 2],
    ['both cancelled', [cancelled(1), cancelled(2)], 2],
    ['the success ended before the cancelled run started', [run(1, LINT, 'success', span('44:10', '44:20')), cancelled(2)], 2],
    ['the success started more than a minute earlier', [run(1, LINT, 'success', span('40:00', '50:00')), cancelled(2)], 2],
    ['a re-run was cancelled', [run(1, LINT, 'success', span('44:35', '47:00')), run(2, LINT, 'cancelled', rerun)], 2],
    ['no times', [run(1, LINT, 'success'), run(2, LINT, 'cancelled')], 2],
    ['the surviving run failed', [run(1, LINT, 'failure', span('44:35', '47:00')), cancelled(2)], 1],
    ['the newest run failed', [run(1, LINT, 'success', span('44:35', '47:00')), run(2, LINT, 'failure', span('44:35', '47:00'))], 2],
    ['a failure is newer than the success', [
      run(1, LINT, 'success', span('44:35', '47:00')), run(2, LINT, 'failure', span('44:35', '47:00')), cancelled(3),
    ], 2],
  ];
  for (const [name, runs, failed] of cases) {
    const verdict = judgeRuns([run(100, TEST, 'success'), ...runs], [], { changedPaths: ['docs/a.md'] });
    assert.equal(verdict.state, 'red', name);
    assert.deepEqual(verdict.failed, [failed], name);
  }
});