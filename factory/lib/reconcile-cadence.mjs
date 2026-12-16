// The reconcile cadence (#135). `schedule` is best-effort, so two things keep reconcile running without relying on it:
//   - the watchdog (factory/reconcile-watchdog.mjs, run on every factory wake) starts one sweep when the newest
//     reconcile run is older than STALE_MS, and nothing otherwise;
//   - the scan's job summary names the previous run and warns when the gap before this one was longer than SLIP_MS.
// Both decisions are pure. The scripts read GitHub with `gh` and pass the lists in; nothing here reads or writes.

export const RECONCILE_WORKFLOW = 'factory-reconcile.yml';
const MIN = 60 * 1000;
/** Start a sweep when the newest run is older than this. Reconcile's grace period is 30 minutes, so 25 keeps it inside that. */
export const STALE_MS = 25 * MIN;
/** The scan warns when the gap between this run and the previous one is longer than this. */
export const SLIP_MS = 45 * MIN;
/** GitHub run statuses that mean a run has not finished (a run in any of these holds the watchdog back). */
const UNFINISHED = new Set(['queued', 'in_progress', 'waiting', 'requested', 'pending']);

const minutes = (ms) => Math.floor(ms / MIN);

/**
 * Whether the watchdog should dispatch reconcile now.
 *
 * `runs` is the list `gh run list --workflow factory-reconcile.yml --json createdAt,status` returns, any event. The
 * decision is about the newest run by createdAt. Returns `{ dispatch, note }`; `note` says why, for the job summary.
 * It never throws: an unreadable list is a note and no dispatch.
 *
 *   - unreadable list, or a run with no readable createdAt -> no dispatch
 *   - a run queued or in progress -> no dispatch (one sweep at a time)
 *   - no run at all -> dispatch
 *   - newest run dated after `now` -> no dispatch
 *   - newest run older than STALE_MS -> dispatch; otherwise no dispatch
 */
export function shouldDispatchReconcile(runs, now) {
  if (!Array.isArray(runs)) return { dispatch: false, note: 'reconcile run list unreadable; no dispatch' };
  if (runs.length === 0) return { dispatch: true, note: 'no reconcile run on record' };
  const seen = runs.map((r) => ({ status: r?.status, at: Date.parse(r?.createdAt) }));
  if (seen.some((r) => !Number.isFinite(r.at))) return { dispatch: false, note: 'a reconcile run has no readable createdAt; no dispatch' };
  if (seen.some((r) => UNFINISHED.has(r.status))) return { dispatch: false, note: 'a reconcile run is queued or in progress' };
  const newest = Math.max(...seen.map((r) => r.at));
  if (newest > now) return { dispatch: false, note: 'newest reconcile run is dated in the future; no dispatch' };
  const age = now - newest;
  if (age > STALE_MS) return { dispatch: true, note: `newest reconcile run is ${minutes(age)} min old` };
  return { dispatch: false, note: `newest reconcile run is ${minutes(age)} min old; within ${minutes(STALE_MS)} min` };
}

/**
 * Runs the watchdog step: read the list, decide, dispatch. Every failure is caught and becomes a note, so the wake
 * that started it is never failed. `io` is { listRuns(): runs|throws, dispatch(): void|throws, log(line), now }.
 * Returns the decision it acted on (`dispatched` says whether dispatch() was called and did not throw).
 */
export function runWatchdog(io) {
  let runs = null;
  try {
    runs = io.listRuns();
  } catch (e) {
    io.log(`reconcile watchdog: could not read reconcile runs (${short(e)}); no dispatch`);
    return { dispatch: false, dispatched: false, note: 'list unreadable' };
  }
  const decision = shouldDispatchReconcile(runs, io.now);
  io.log(`reconcile watchdog: ${decision.note}`);
  if (!decision.dispatch) return { ...decision, dispatched: false };
  try {
    io.dispatch();
    io.log('reconcile watchdog: dispatched one reconcile run (workflow_dispatch)');
    return { ...decision, dispatched: true };
  } catch (e) {
    io.log(`reconcile watchdog: dispatch failed (${short(e)}); the next wake tries again`);
    return { ...decision, dispatched: false };
  }
}

const short = (e) => String(e?.message ?? e).split('\n')[0].slice(0, 200);

/**
 * The scan's cadence lines, from `gh run list --workflow factory-reconcile.yml --json databaseId,createdAt,event`.
 * `currentRunId` is this scan's own run, left out of "previous". Returns the lines for the job summary: the previous
 * run with its age and event, and a warning when this run started more than SLIP_MS after it.
 */
export function cadenceLines(runs, currentRunId, now) {
  const list = Array.isArray(runs) ? runs : [];
  const current = list.find((r) => String(r?.databaseId) === String(currentRunId));
  const currentAt = current ? Date.parse(current.createdAt) : now;
  const others = list
    .filter((r) => String(r?.databaseId) !== String(currentRunId))
    .map((r) => ({ at: Date.parse(r?.createdAt), event: r?.event ?? 'unknown' }))
    .filter((r) => Number.isFinite(r.at) && r.at < (Number.isFinite(currentAt) ? currentAt : now))
    .sort((a, b) => b.at - a.at);
  if (others.length === 0) return ['Previous reconcile run: none on record'];
  const prev = others[0];
  const lines = [`Previous reconcile run: ${new Date(prev.at).toISOString().replace(/\.\d{3}Z$/, 'Z')} (${minutes(now - prev.at)} min ago, ${prev.event})`];
  const gap = (Number.isFinite(currentAt) ? currentAt : now) - prev.at;
  if (gap > SLIP_MS) lines.push(`Reconcile cadence slipped: last run ${minutes(gap)} min before this one`);
  return lines;
}
