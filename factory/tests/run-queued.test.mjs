// cmdRun itself: queued_s is written to out/run.json (and the ledger entry built from it) on every path, and a
// failing or missing lookup leaves it null without changing how the run finishes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cmdRun } from '../cli.mjs';
import { runEntry } from '../lib/scorecard.mjs';

const RUN_ENV = ['GITHUB_RUN_ID', 'GITHUB_RUN_ATTEMPT', 'GITHUB_STEP_SUMMARY'];

/** Runs `fn` with the given environment variables set (undefined removes one), then restores them. Console output is kept out of the test log. */
async function withEnv(env, fn) {
  const saved = Object.fromEntries(RUN_ENV.map((k) => [k, process.env[k]]));
  const savedErr = console.error;
  const logs = [];
  console.error = (...m) => logs.push(m.join(' '));
  try {
    for (const k of RUN_ENV) if (k in env) { if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
    return await fn(logs);
  } finally {
    console.error = savedErr;
    for (const k of RUN_ENV) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
  }
}

/**
 * A fake GitHub for one cmdRun: the two Actions reads queuedFor makes (run record and job list), the issue read
 * an implementer makes before it starts, and the PR read a verify run makes. Any other path is a test error.
 */
function runGh({ created = '2026-12-14T10:00:00Z', started = '2026-12-14T10:00:42Z', jobName = 'agent-windows (cpp-implementer)', actionsFail = false, issueFail = true } = {}) {
  const gh = { calls: [] };
  gh.req = async (method, path) => {
    gh.calls.push(`${method} ${path}`);
    if (/\/actions\//.test(path)) {
      if (actionsFail) throw new Error('GET -> 503');
      if (/\/actions\/runs\/\d+$/.test(path)) return { id: 77, created_at: created };
      if (/\/actions\/runs\/\d+\/jobs/.test(path)) return { jobs: [{ name: jobName, started_at: started }] };
    }
    if (/\/issues\/\d+$/.test(path) && issueFail) throw new Error('GET issue -> 404');
    if (/\/pulls\/\d+$/.test(path)) return { body: 'no linked issue', head: { ref: 'factory/docs-x' } };
    throw new Error(`unexpected ${method} ${path}`);
  };
  gh.paged = async () => [];
  return gh;
}

const implementerWake = { agent: 'cpp-implementer', hop: 1, round: 0, subject: { type: 'issue', number: 5 } };
// A verify run whose route skipped the capture: it finishes with a result and never calls a model.
const skippedVerifyWake = { agent: 'verify', hop: 2, round: 0, skip: 'docs only', subject: { type: 'pr', number: 9, headRef: 'factory/docs-x', headSha: 'a'.repeat(40) } };

function dirs() {
  const dir = mkdtempSync(join(tmpdir(), 'run-queued-'));
  return { dir, out: join(dir, 'result.json') };
}
const readRun = (dir) => JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8'));
const GH_ENV = { GITHUB_RUN_ID: '77', GITHUB_RUN_ATTEMPT: '1', GITHUB_STEP_SUMMARY: undefined };

test('cmdRun writes queued_s (42 s here) to run.json and the ledger entry when the agent job is stopped', async () => {
  const { dir, out } = dirs();
  const gh = runGh({ started: '2026-12-14T10:00:42Z' });
  await withEnv(GH_ENV, () => cmdRun({ wake: implementerWake, out }, { gh }));
  const run = readRun(dir);
  assert.equal(run.outcome, 'stopped');
  assert.equal(run.queued_s, 42, 'started minus created, in seconds');
  assert.equal(runEntry(run).queued_s, 42, 'the ledger entry carries it');
  assert.ok(existsSync(join(dir, 'stop.json')), 'the stop is still recorded');
  assert.ok(gh.calls.some((c) => /\/actions\/runs\/77\/jobs/.test(c)), 'the job list was read');
});

test('cmdRun writes queued_s when the run completes, and the run still finishes with its result', async () => {
  const { dir, out } = dirs();
  const gh = runGh({ started: '2026-12-14T10:01:10Z', jobName: 'agent-hosted (verify)' });
  await withEnv(GH_ENV, () => cmdRun({ wake: skippedVerifyWake, out }, { gh }));
  const run = readRun(dir);
  assert.equal(run.outcome, 'result');
  assert.equal(run.queued_s, 70);
  assert.equal(JSON.parse(readFileSync(out, 'utf8')).status, 'skipped', 'the result was written');
});

test('cmdRun leaves queued_s null when the Actions lookup fails, and the run still finishes', async () => {
  const { dir, out } = dirs();
  const gh = runGh({ actionsFail: true });
  const logs = await withEnv(GH_ENV, async (captured) => {
    await cmdRun({ wake: implementerWake, out }, { gh });
    return captured;
  });
  const run = readRun(dir);
  assert.equal(run.queued_s, null);
  assert.equal(run.outcome, 'stopped', 'the run completed as it would have without the lookup');
  assert.equal(runEntry(run).queued_s, undefined, 'the ledger entry carries no queued_s');
  assert.ok(logs.some((m) => /queued_s not recorded/.test(m)), 'the failure is logged');
});

test('cmdRun leaves queued_s null with no GITHUB_RUN_ID, and makes no Actions call', async () => {
  const { dir, out } = dirs();
  const gh = runGh();
  await withEnv({ ...GH_ENV, GITHUB_RUN_ID: undefined }, () => cmdRun({ wake: implementerWake, out }, { gh }));
  const run = readRun(dir);
  assert.equal(run.queued_s, null);
  assert.equal(run.outcome, 'stopped');
  assert.ok(!gh.calls.some((c) => /\/actions\//.test(c)), 'no Actions call without a run id');
});

test('cmdRun with --offline records queued_s null and makes no GitHub call', async () => {
  const { dir, out } = dirs();
  const gh = runGh();
  await withEnv(GH_ENV, () => cmdRun({ wake: skippedVerifyWake, out, offline: true }, { gh }));
  const run = readRun(dir);
  assert.equal(run.queued_s, null);
  assert.equal(run.outcome, 'result');
  assert.equal(gh.calls.length, 0, 'offline runs never touch GitHub');
});
