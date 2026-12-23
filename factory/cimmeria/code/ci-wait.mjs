// The CI wait for one pull request (R4-13). The job polls the workflow runs of the
// head commit until they settle, then returns the ci.json object: green, red,
// not_full or timeout. It reads GitHub with the workflow token and writes nothing there.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { laneRefusal, LANE } from './lane.mjs';
import { rawClient } from './client.mjs';
import { setOutput } from '../../commands/shared.mjs';

const TEST_WORKFLOW = '.github/workflows/test.yml';
const BUILD_JOB = 'cargo build + nextest';
const PASS = new Set(['success', 'skipped', 'neutral']);
const POLL_MS = 2 * 60_000;
const FIRST_MS = 3 * 60_000;
const FAILED_LIMIT = 5;
const SAME_START_MS = 60_000;
const SHA = /^[0-9a-f]{40}$/;

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** True when run `a` is newer than run `b`: by run_number, then run_attempt. */
const isNewer = (a, b) => (a.run_number - b.run_number || a.run_attempt - b.run_attempt) > 0;

/** The newest run of each workflow path, by run number and attempt. */
function newestByPath(runs) {
  const newest = new Map();
  for (const run of runs) {
    const have = newest.get(run.path);
    if (!have || isNewer(run, have)) newest.set(run.path, run);
  }
  return [...newest.values()];
}

const startOf = (run) => Date.parse(run.run_started_at ?? run.created_at);

/**
 * True when `run` is the one GitHub kept when it cancelled `cancelled`: both started within a minute, and `run` was
 * still going when `cancelled` started. A missing time gives false, so the cancelled run stays and reads as red.
 */
function isSurvivor(run, cancelled) {
  const start = startOf(cancelled);
  return Math.abs(startOf(run) - start) <= SAME_START_MS
    && (run.status !== 'completed' || Date.parse(run.updated_at) > start);
}

/**
 * The run to judge for each workflow path: the newest one. Two runs created in the same second can be numbered either
 * way round, so a newest run that was cancelled gives way to its survivor (R4-70). Any other cancelled run stays.
 */
function keptByPath(runs) {
  const others = new Map(newestByPath(runs.filter((r) => r.conclusion !== 'cancelled')).map((r) => [r.path, r]));
  return newestByPath(runs).map((run) => {
    const other = others.get(run.path);
    return run.conclusion === 'cancelled' && other && isSurvivor(other, run) ? other : run;
  });
}

/** The kept runs as the ci.json rows: { path, id, conclusion }. */
const rowsOf = (kept) => kept.map((r) => ({ path: r.path, id: r.id, conclusion: r.conclusion ?? null }));

/** A change that needs the full build job: crates, db, or the Cargo manifests. */
const needsBuildJob = (paths) => paths.some((p) => p.startsWith('crates/') || p.startsWith('db/')
  || p === 'Cargo.toml' || p === 'Cargo.lock');

/** The paths a pull request's file list touches; a rename counts under both names. */
export const changedPathsOf = (files) => files.flatMap((f) => [f.filename, f.previous_filename].filter(Boolean));

/**
 * judgeRuns: the verdict for the runs of one head commit, or null while still waiting.
 * `jobs` are the jobs of the test.yml run; they are read only when `needsBuildJob` says so.
 * Returns { state, runs, failed } with state green, red or not_full.
 */
export function judgeRuns(runs, jobs, { changedPaths = [] } = {}) {
  const kept = keptByPath(runs);
  const test = kept.find((r) => r.path === TEST_WORKFLOW);
  if (!test || kept.some((r) => r.status !== 'completed')) return null;
  const failed = kept
    .filter((r) => !PASS.has(r.conclusion) || (r === test && r.conclusion !== 'success'))
    .map((r) => r.id);
  const rows = rowsOf(kept);
  if (failed.length) return { state: 'red', runs: rows, failed };
  if (!needsBuildJob(changedPaths)) return { state: 'green', runs: rows, failed: [] };
  if (!Array.isArray(jobs)) return null;
  const build = jobs.find((j) => String(j.name).startsWith(BUILD_JOB));
  return { state: build?.conclusion === 'success' ? 'green' : 'not_full', runs: rows, failed: [] };
}

/** One poll: the verdict (or null) and the kept runs seen. A failed read throws. */
async function poll(gh, headSha, changedPaths) {
  const body = await gh.req('GET', `/repos/{repo}/actions/runs?head_sha=${headSha}&event=pull_request&per_page=100`);
  const runs = body?.workflow_runs ?? [];
  const kept = keptByPath(runs);
  const test = kept.find((r) => r.path === TEST_WORKFLOW);
  let jobs = null;
  if (needsBuildJob(changedPaths) && test?.status === 'completed') {
    const jobBody = await gh.req('GET', `/repos/{repo}/actions/runs/${test.id}/jobs?per_page=100`);
    jobs = jobBody?.jobs ?? [];
  }
  return { judged: judgeRuns(runs, jobs, { changedPaths }), seen: rowsOf(kept) };
}

/**
 * waitForCi: polls every 2 minutes, and at minute 3, until a verdict after the first 3 minutes, or until
 * `minutes` pass (timeout). Five failed polls in a row throw. A rate limit is no failed poll: the next poll comes
 * when GitHub allows it (D-R4-38). Returns the ci.json object.
 */
export async function waitForCi({
  gh, headSha, changedPaths = [], minutes, now = Date.now, sleep = pause, log = () => {},
}) {
  if (!SHA.test(String(headSha))) throw new Error('bad head sha');
  const start = now();
  let failures = 0;
  let seen = [];
  for (;;) {
    let judged = null;
    let told = 0;
    try {
      const got = await poll(gh, headSha, changedPaths);
      failures = 0;
      judged = got.judged;
      seen = got.seen;
    } catch (err) {
      if (err.rateLimit) {
        told = err.rateLimit.seconds * 1000;
        log(`ci poll met a rate limit: ${err.message}`);
      } else {
        failures += 1;
        log(`ci poll ${failures} failed: ${err.message}`);
        if (failures >= FAILED_LIMIT) throw err;
      }
    }
    const elapsed = now() - start;
    if (judged && elapsed >= FIRST_MS) return judged;
    if (elapsed >= minutes * 60_000) return { state: 'timeout', runs: seen, failed: [] };
    const toFirst = elapsed < FIRST_MS ? FIRST_MS - elapsed : POLL_MS;
    const next = told > 0 ? Math.max(POLL_MS, told) : Math.min(POLL_MS, toFirst);
    await sleep(Math.min(next, minutes * 60_000 - elapsed));
  }
}

/** The program: reads the PR's files, waits, writes ci.json and sets the outputs. */
async function main() {
  const refusal = laneRefusal(process.env);
  if (refusal) {
    setOutput('state', 'stop');
    setOutput('code', refusal.code);
    return;
  }
  const headSha = process.env.HEAD_SHA ?? '';
  const pr = process.env.PR_NUMBER ?? '';
  if (!/^\d+$/.test(pr)) throw new Error('PR_NUMBER is not a number');
  const outDir = process.env.OUT_DIR ?? '.';
  mkdirSync(outDir, { recursive: true });
  const gh = rawClient();
  const changedPaths = changedPathsOf(await gh.paged(`/repos/{repo}/pulls/${pr}/files`));
  const ci = await waitForCi({
    gh, headSha, changedPaths, minutes: LANE.ciWaitMinutes, log: (m) => console.error(m),
  });
  writeFileSync(join(outDir, 'ci.json'), `${JSON.stringify(ci, null, 2)}\n`);
  setOutput('state', ci.state);
  setOutput('failed', ci.failed.join(' '));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
}
