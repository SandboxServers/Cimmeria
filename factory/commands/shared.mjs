// Helpers every command module shares: argument parsing, outputs, git and the GitHub client seam.
import { client } from '../lib/github.mjs';
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { failureRecord } from '../lib/recorded.mjs';
import { loadPolicy, PolicyRejection } from '../cimmeria/policy.mjs';
import { guard } from '../cimmeria/guard.mjs';
import { operationCheck } from '../cimmeria/pipeline.mjs';
import { snapshotPauseClient } from '../cimmeria/pause.mjs';
import { meter } from '../cimmeria/meter.mjs';
import { spentSeconds } from '../cimmeria/outage.mjs';

// The seam tests use to hand every command a raw transport (`{ repo, req, paged, upload, gql }`). The guard wraps
// it like the real client, so a test cannot reach an unguarded write (FR-30).
let transport = null;
export function setTransportFactory(fn) { transport = fn || null; }

// The issue or PR the run acts on, set by the CLI entry after admit() (C5): the guard checks writes against it.
let subject = null;
export const setSubject = (s) => { subject = s; };
export const currentSubject = () => subject;
// One line per write, never the body: the log must not carry issue text.
const logWrite = ({ op, method, path, sent }) => console.error(`::notice::factory write ${op} ${method} ${path} sent=${sent}`);

/**
 * The only caller of client(). Mode off throws MODE_OFF before the transport or client() runs, so no token is
 * read and nothing touches the network; otherwise every transport goes under the guard (C5a, D-FR8).
 */
export function ghClient() {
  const policy = loadPolicy();
  if (policy.mode === 'off') throw new PolicyRejection({ code: 'MODE_OFF', reason: policy.offReason ?? 'factory mode is off' });
  const raw = transport ? transport() : client();
  const counted = meter(raw);
  reportRequests(counted.counts);
  // FW-09 (D-FW12): a job that sets FACTORY_PAUSED_SNAPSHOT reads the pause from it; a job that writes does not set
  // it and reads the variable live before each write (D-R4-33). The snapshot sits above the meter and
  // under the guard: a pause read it answers locally is not counted as a request, and the guard and the live check
  // both read the pause through it.
  const snapshot = process.env.FACTORY_PAUSED_SNAPSHOT;
  const view = snapshot === undefined ? counted.client : snapshotPauseClient(counted.client, snapshot);
  // triage and pilot: each forwarded write passes the live check (FR-31, C10); shadow sends nothing to check.
  // One live check per subject for this client (C18): the live check reads the approval once per operation (the
  // completion check reads it again, FR-50), and the pause variable before every write. The pause read is not
  // memoised: a cached pause verdict would miss the next write.
  let guarded = null;
  let waited = spentSeconds();
  const live = policy.mode === 'triage' || policy.mode === 'pilot'
    ? (w) => {
      const check = operationCheck(guarded, view, currentSubject(), policy);
      // This write waited, or a read since the last write did: the approval read before the wait is stale (D-R4-37).
      if (w.again || spentSeconds() !== waited) { check.refresh(); waited = spentSeconds(); }
      return check(w);
    }
    : null;
  guarded = guard(view, policy, { subject: currentSubject(), live, onWrite: logWrite });
  return guarded;
}

// The meters of every client this process built; one notice at exit sums them (C18: `command` is the CLI verb).
const meters = [];
let noticeArmed = false;
function reportRequests(counts) {
  meters.push(counts);
  if (noticeArmed) return;
  noticeArmed = true;
  process.once('exit', () => {
    const { reads, writes, core, graphql } = requestTotals();
    // FR-45: the variable the token came from, by name only; the value is never printed.
    const tokenFrom = process.env.GH_TOKEN ? 'GH_TOKEN' : process.env.GITHUB_TOKEN ? 'GITHUB_TOKEN' : 'none';
    console.error(`::notice::factory api command=${process.argv[2] ?? 'factory'} reads=${reads} writes=${writes} core=${core} graphql=${graphql} token=${tokenFrom}`);
  });
}

/** The request totals of every client this process built: the sums the exit notice prints. */
export function requestTotals() {
  const sum = (k) => meters.reduce((n, c) => n + c[k], 0);
  return { reads: sum('reads'), writes: sum('writes'), core: sum('core'), graphql: sum('graphql') };
}

// The entry's policy gate on a route decision (C4, FR-22): runs before route writes anything. Identity when unset.
let routeGateFn = null;
export function setRouteGate(fn) { routeGateFn = fn || null; }
export const gateRoute = (decision) => (routeGateFn ? routeGateFn(decision) : decision);

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export function args(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
      out[k] = v;
    } else out._.push(a);
  }
  return out;
}

export function setOutput(name, value) {
  const line = `${name}=${typeof value === 'string' ? value : JSON.stringify(value)}\n`;
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, line);
  else process.stdout.write(line);
}

export function summary(md) {
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${md}\n`);
  console.error(md);
}

export const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
export const parseWake = (a) => (typeof a.wake === 'string' ? JSON.parse(a.wake) : a.wake);
export function runUrlOf() {
  return process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_SERVER_URL ?? 'https://github.com'}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}` : undefined;
}
/** A client, or null when no token is set: for best-effort reads that can do without one. */
export const tryClient = () => { try { return ghClient(); } catch { return null; } };
export const git = (args, opts = {}) => {
  const r = spawnSync('git', ['-c', 'core.hooksPath=' + (process.platform === 'win32' ? 'NUL' : '/dev/null'), ...args], { cwd: ROOT, encoding: 'utf8', ...opts });
  if (r.status !== 0) {
    // The status travels with the error so failure.json can record an exit code; the message keeps git's words for the log.
    const e = new Error(`git ${args[0]} failed: ${r.stderr || r.stdout}`);
    e.status = r.status || 1;
    throw e;
  }
  return (r.stdout ?? '').trim();
};

/** The remote tip of a branch as this checkout knows it, or null when origin has no such branch. */
export const remoteTip = (branch) => {
  const r = spawnSync('git', ['rev-parse', '-q', '--verify', `refs/remotes/origin/${branch}`], { cwd: ROOT, encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : null;
};

/**
 * Paths a branch adds or changes relative to main. A tree diff from the merge base, not `git log --name-only`:
 * log prints no files for merge commits and hides the source half of a rename, so an agent-built merge could
 * smuggle a file past a path guard. Renames are off so both the old and the new path are listed.
 */
export const changedVsMain = (ref) => git(['diff', '--name-only', '--no-renames', `refs/remotes/origin/main...${ref}`]).split('\n').filter(Boolean);
/**
 * failure.json for a failed push or apply step: the step, its exit code and a sanitized class, beside the
 * result. The first failure is kept: it is the one that stopped the rest of the run.
 */
function recordFailure(a, step, e) {
  try {
    const dir = a.result ? (dirname(String(a.result)) || '.') : String(a.out ?? 'out');
    const f = join(dir, 'failure.json');
    if (existsSync(f)) return;
    mkdirSync(dir, { recursive: true });
    writeFileSync(f, JSON.stringify(failureRecord(step, e), null, 2));
  } catch (werr) { console.error(`failure not recorded: ${werr.message}`); }
}

/** Runs a push or apply step; a failure is recorded in out/failure.json, then rethrown so the step fails. */
export const recordingFailures = (step, fn) => async (a) => {
  try { return await fn(a); }
  catch (e) { recordFailure(a, step, e); throw e; }
};

export const readIfExists = (f) => (existsSync(f) ? readJson(f) : null);

/** Add fields to out/run.json when it exists, so the finalizer can name what landed or was dropped. Never throws. */
export function mergeRunJson(outDir, fields) {
  try {
    const f = join(outDir, 'run.json');
    if (existsSync(f)) writeFileSync(f, JSON.stringify({ ...readJson(f), ...fields }, null, 2));
  } catch (e) { console.error(`run.json not updated: ${e.message}`); }
}

/** The short reason a checkpoint step gives in its log line: the first line of the message, capped. */
export const briefReason = (e) => String(e?.message ?? e).split('\n')[0].slice(0, 200);
