// What a run's apply did (disposition, publish), when its work was queued, and the size of an implementer's work
// package. Pure helpers plus one best-effort Actions lookup. Nothing here may fail a job: callers still decide
// what to write, and every helper degrades to null rather than throwing.
import { createActionsReader, jobFor, queuedSeconds } from './actions.mjs';

export const QUEUE_TIMEOUT_MS = 5000;
const TIMED_OUT = Symbol('timed out');

const CREDENTIAL_URL = /(https?:\/\/)[^\s/@]+@/gi;
const TOKEN = /\b(gh[pousr]_[A-Za-z0-9]{8,}|github_pat_[A-Za-z0-9_]{8,}|x-access-token:[^\s@]+)/g;

/** One line, at most `max` characters, with credentials and tokens redacted. Used for every recorded reason. */
export function reasonLine(text, max = 200) {
  const flat = String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(CREDENTIAL_URL, '$1[redacted]@')
    .replace(TOKEN, '[redacted]');
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
}

/**
 * The fields for a run whose result was dropped because its head moved or its PR closed. The outcome is `stale`
 * (not `result`): nothing was published for this run, so the run must not read as a completed one.
 */
export function droppedFields(stale) {
  return { outcome: 'stale', dropped: stale, disposition: 'dropped', disposition_reason: reasonLine(stale) };
}

/** The fields for a run whose result was applied. `landed` lists the ops that reached GitHub, in order. */
export function appliedFields(effects, landed, failed) {
  if (!failed) return { disposition: 'applied', publish: 'ok' };
  // execute() calls onEffect only once a write has landed, and runs the plan in order: the landed ops are a prefix,
  // so the failed ones are the op that threw plus every op never attempted after it.
  return { disposition: 'applied', publish: { failed: effects.slice(landed.length).map((e) => e.op) } };
}

/**
 * Seconds the agent's job waited in the queue: run created to job started. Best effort: no run id, no client, a
 * failed or slow lookup, or a gap that runs backwards all give null. One try, bounded by a timeout. Never throws.
 */
export async function queuedFor({ runId, agent, gh, timeoutMs = QUEUE_TIMEOUT_MS, log = (m) => console.error(m) } = {}) {
  if (!runId) return null;
  if (!gh) { log('queued_s not recorded: no GitHub token'); return null; }
  try {
    const reader = createActionsReader({ gh, cap: 2 });
    const lookup = (async () => {
      const run = await reader.run(runId);
      const jobs = await reader.jobs(runId);
      const job = jobFor(jobs ?? [], agent);
      if (!run || !job) return null;
      return queuedSeconds(run.created_at, job.started_at);
    })();
    let timer;
    const limit = new Promise((resolve) => { timer = setTimeout(() => resolve(TIMED_OUT), timeoutMs); });
    const value = await Promise.race([lookup, limit]);
    clearTimeout(timer);
    if (value === TIMED_OUT) { log(`queued_s not recorded: the Actions lookup took longer than ${timeoutMs / 1000} s`); return null; }
    if (value == null) log(reader.stats().errors ? 'queued_s not recorded: the Actions lookup failed' : 'queued_s not recorded: no run or job record');
    return value;
  } catch (e) {
    log(`queued_s not recorded: ${reasonLine(e.message, 120)}`);
    return null;
  }
}

/**
 * Whether an implementer finished with no human step: it reported ready, its commit was pushed and published, and
 * nothing it made needs a human. Binary assets listed under `lore_assets` are submitted to Lore by a human from the
 * editor before merging, so a run that listed any is not unattended, however cleanly its commit went in.
 */
export function finishedUnattended(pushedSha, result = {}) {
  const lore = Array.isArray(result?.lore_assets) ? result.lore_assets : [];
  return Boolean(pushedSha) && result?.status === 'ready' && lore.length === 0;
}

/** The modules a change touched: the directory under Source/ for each path. */
export function modulesOf(paths = []) {
  return [...new Set(paths.map((p) => /^Source\/([^/]+)\//.exec(p)?.[1]).filter(Boolean))].sort();
}
