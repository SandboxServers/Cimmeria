// Actions reader: queue time and publish outcome, read from GitHub Actions run and job records.
//
// Read-only (GET only), so it runs under the factory's read token. Every lookup is cached per run, and the
// whole reader stops asking GitHub after ACTIONS_CALL_CAP calls, so a report over a long history has a fixed
// API budget. A run that could not be read is counted and left alone; it never guesses.
//
// What the job names give us. factory.yml's agent jobs (agent-hosted, agent-windows) and apply are matrix jobs
// over wake objects with no `name:`, so GitHub's job names do not reliably carry the agent. The reader therefore
// uses only the prefixes the workflow guarantees: an agent job starts with "agent-", the apply job with "apply".
// Where the names do not settle which job belongs to a ledger run, the reader leaves the field unset.

export const ACTIONS_CALL_CAP = 300;

const isApplyJob = (j) => /^apply\b/i.test(String(j?.name ?? ''));
const isAgentJob = (j) => /^agent-/i.test(String(j?.name ?? ''));
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The agent named as a whole word in a job name, such as "agent-windows (cpp-implementer)". */
const namesAgent = (name, agent) => new RegExp(`(^|[^a-z0-9-])${escapeRe(agent)}($|[^a-z0-9-])`, 'i').test(name);

/** Seconds from a run's creation to a job's start: the time it waited for a runner. Null if either is unknown. */
export function queuedSeconds(createdAt, startedAt) {
  const a = Date.parse(createdAt);
  const b = Date.parse(startedAt);
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < a) return null;
  return Math.round((b - a) / 1000);
}

/**
 * The job that ran an agent, or the apply job for agent 'apply'. Null unless exactly one job matches: two apply
 * jobs in one workflow run (one per wake) cannot be told apart by name, so neither is returned.
 */
export function jobFor(jobs, agent) {
  const want = String(agent ?? '').toLowerCase();
  if (!want) return null;
  const list = jobs ?? [];
  if (want === 'apply') {
    const applies = list.filter(isApplyJob);
    return applies.length === 1 ? applies[0] : null;
  }
  const hits = list.filter((j) => isAgentJob(j) && namesAgent(String(j.name ?? ''), want));
  return hits.length === 1 ? hits[0] : null;
}

/**
 * A reader over the Actions API. `gh` is the github.mjs client (req(method, path)). Each run's record and job
 * list is fetched at most once; `stats()` says how many calls were made, whether the cap was hit, and how
 * many lookups failed.
 */
export function createActionsReader({ gh, cap = ACTIONS_CALL_CAP } = {}) {
  const runs = new Map();
  const jobs = new Map();
  let calls = 0;
  let errors = 0;
  let capped = false;

  async function get(path, cache, key) {
    if (cache.has(key)) return cache.get(key);
    if (calls >= cap) {
      capped = true;
      return null;
    }
    calls++;
    let value = null;
    try {
      value = await gh.req('GET', path);
    } catch {
      errors++;
    }
    cache.set(key, value);
    return value;
  }

  return {
    /** The run record (created_at, run_started_at, ...), or null. */
    run: (runId) => get(`/repos/{repo}/actions/runs/${runId}`, runs, String(runId)),
    /** The run's job list, or null. */
    jobs: async (runId) => (await get(`/repos/{repo}/actions/runs/${runId}/jobs?per_page=100`, jobs, String(runId)))?.jobs ?? null,
    stats: () => ({ calls, errors, capped, cap }),
  };
}

/**
 * Fill in what the ledger does not yet know, from Actions.
 * - queued_s: run created to the agent job's start. The job is the one jobFor() names; failing that, the only
 *   started agent job in a workflow run that holds exactly one ledger run.
 * - publish: the apply job's conclusion ('ok' on success, { failed: [] } on failure). It is written only when the
 *   workflow run has exactly one apply job and exactly one ledger run that ended in a result (or has no outcome
 *   recorded). Otherwise the apply job cannot be tied to a run, and publish stays unset.
 * A field already set is never overwritten, and a run without a run_id is left as it is.
 * Returns the runs plus what was filled.
 */
export async function backfillRuns(runs, reader) {
  const filled = { queued: 0, publish: 0, unreadable: 0 };
  const groups = new Map();
  for (const r of runs) {
    if (r.run_id == null) continue;
    const k = String(r.run_id);
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const out = [];
  for (const r of runs) {
    if (r.run_id == null || (r.queued_s != null && r.publish != null)) {
      out.push(r);
      continue;
    }
    const group = groups.get(String(r.run_id)) ?? [r];
    const jobs = await reader.jobs(r.run_id);
    if (!jobs) {
      filled.unreadable++;
      out.push(r);
      continue;
    }
    const next = { ...r };
    if (next.queued_s == null) {
      let job = jobFor(jobs, r.agent);
      if (!job && group.length === 1) {
        const started = jobs.filter((j) => isAgentJob(j) && j.started_at);
        job = started.length === 1 ? started[0] : null;
      }
      const run = job?.started_at ? await reader.run(r.run_id) : null;
      const q = run ? queuedSeconds(run.created_at, job.started_at) : null;
      if (q != null) {
        next.queued_s = q;
        filled.queued++;
      }
    }
    if (next.publish == null) {
      const applies = jobs.filter(isApplyJob);
      const candidates = group.filter((g) => g.outcome == null || g.outcome === 'result');
      if (applies.length === 1 && candidates.length === 1 && candidates[0] === r) {
        const c = applies[0].conclusion;
        if (c === 'success') {
          next.publish = 'ok';
          filled.publish++;
        } else if (c === 'failure') {
          next.publish = { failed: [] };
          filled.publish++;
        }
      }
    }
    out.push(next);
  }
  return { runs: out, filled, ...reader.stats() };
}
