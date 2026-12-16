// Scorecards: what a piece of factory work cost and how it went, kept on the issue or PR itself.
//
// Every agent run already writes out/run.json. The apply job folds each one into a ledger carried by one
// sticky comment per issue or PR (a hidden JSON block, plus a table for humans), so the record outlives
// artifact retention and needs no new infrastructure. `report` adds the ledgers up for retros.
// Nothing here calls a model, and nothing here decides anything: it only measures.

import { OUTCOMES, normalizeOutcome, isCompleted, isPreserved } from './outcome.mjs';
import { runnerHealth } from './infra.mjs';

export const SCORECARD_TAG = 'cimmeria-factory:scorecard';
const LEDGER_RE = new RegExp(`<!-- ${SCORECARD_TAG} (\\{[\\s\\S]*?\\}) -->`);
const REPAIR_EVENT_RE = /(^|\.)factory\.reconcile$/;
/** The review modes a reviewer run can record (run.json review_mode). Anything else is not recorded. */
export const REVIEW_MODES = ['full', 'incremental'];
/** Misses kept per audit in the ledger. The exact count is always kept (audit_misses); this bounds the detail (#165). */
const AUDIT_MISS_LEDGER = 10;
const MAX_RUNS = 100;
/** Review threads kept per ledger: a thread is a short record, so this bounds the card well under MAX_BODY. */
export const MAX_THREADS = 150;
/** GitHub rejects comments over 65,536 characters; stay well under with the table and prose. */
export const MAX_BODY = 60000;

/**
 * The fields of one run worth keeping. The lifecycle fields (run_id, attempt, disposition, publish, queued_s,
 * findings, republished_from) are optional: they are written only when known, so entries from before they existed
 * look the same. `outcome` is stored as the run gave it; readers map legacy values with normalizeOutcome.
 */
export function runEntry(t) {
  const u = t.usage ?? {};
  const entry = {
    key: `${t.run_id ?? `local-${t.started_at ?? ''}`}:${t.run_attempt ?? 1}:${t.agent}:${t.hop ?? 0}`,
    agent: t.agent, model: t.model, effort: t.effort, lane: t.lane ?? null, hop: t.hop ?? null, event: t.event ?? null,
    outcome: t.outcome, at: t.started_at, sha: t.subject?.head_sha ?? null,
    wall_s: Math.round((t.wall_ms ?? 0) / 100) / 10, calls: t.model_calls ?? 0, turns: t.num_turns ?? 0,
    cost: Number(t.cost_usd ?? 0), tin: u.input_tokens ?? 0, tout: u.output_tokens ?? 0,
    cread: u.cache_read_input_tokens ?? 0, cwrite: u.cache_creation_input_tokens ?? 0,
  };
  if (t.run_id != null) entry.run_id = t.run_id;
  if (t.run_attempt != null) entry.attempt = t.run_attempt;
  if (t.disposition != null) entry.disposition = t.disposition;
  if (t.disposition_reason != null) entry.disposition_reason = t.disposition_reason;
  if (t.publish != null) entry.publish = t.publish;
  if (t.queued_s != null) entry.queued_s = t.queued_s;
  if (t.findings != null) entry.findings = t.findings;
  if (t.republished_from != null) entry.republished_from = t.republished_from;
  // A self-hosted run carries its runner whether it passed or failed (runnerStamp); a failed one also carries infra.
  const runner = t.infra?.runner ?? t.runner ?? null;
  if (t.infra != null) {
    entry.infra = { class: t.infra.class ?? null, check: t.infra.check ?? null, recovery: t.infra.recovery ?? null, infra_attempt: t.infra.infra_attempt ?? null };
  }
  if (runner != null) {
    entry.runner = runner;
    entry.slot = t.infra?.slot ?? t.slot ?? null;
  }
  if (t.work != null) entry.work = t.work;
  // A reviewer's review mode (#122): full or incremental, the escalation triggers when the decision ran (else null), and
  // the files an incremental round covered. Triggers are stored by name; the detail stays in run.json.
  if (REVIEW_MODES.includes(t.review_mode)) {
    entry.review_mode = t.review_mode;
    if (Array.isArray(t.review_triggers)) entry.review_triggers = t.review_triggers.map((x) => (typeof x === 'string' ? x : x?.trigger)).filter(Boolean);
    else entry.review_triggers = null;
    if (t.review_mode === 'incremental' && Array.isArray(t.review_changed)) entry.review_files = t.review_changed.length;
  }
  // The audit of an incremental round (#165). An incremental run says whether its round was sampled (review_audit) and,
  // when it was not audited, why (audit_skip). A shadow full review says which run it audits (audit_of), what it found
  // and what it missed. Missing fields stay missing: a reader shows them as –, never as zero.
  if (typeof t.review_audit === 'boolean') entry.review_audit = t.review_audit;
  if (t.review_audit_of != null) entry.audit_of = String(t.review_audit_of);
  if (t.audit_result != null) entry.audit_result = t.audit_result;
  if (t.audit_skip != null) entry.audit_skip = t.audit_skip;
  for (const k of ['audit_findings', 'audit_misses', 'audit_missed_in_unchanged']) if (Number.isInteger(t[k])) entry[k] = t[k];
  if (Array.isArray(t.audit_miss_detail)) entry.audit_miss_detail = t.audit_miss_detail.slice(0, AUDIT_MISS_LEDGER).map((m) => ({ path: String(m.path ?? ''), lens: m.lens ?? null, changed: m.changed === true, area: m.area ?? null }));
  // A run woken by factory.reconcile is a repair, not first-time work: tagged, so the roll-up can say what repairs cost.
  if (REPAIR_EVENT_RE.test(entry.event ?? '')) entry.repair = true;
  return entry;
}

/** A run woken by a reconcile repair dispatch. Old ledgers have no tag, so the event is checked too. */
export const isRepair = (r) => r.repair === true || REPAIR_EVENT_RE.test(r.event ?? '');

/**
 * The entry a republish writes: its own run, with no model calls and no cost, linked to the run whose bundle it
 * published. The original entry is left as it was, so the history stays honest.
 */
export function republishEntry(t, { from, outcome }) {
  return runEntry({ ...t, outcome, model_calls: 0, num_turns: 0, cost_usd: 0, usage: {}, republished_from: from });
}

/** The ledger travels inside an HTML comment, so nothing in it may close the comment or open a tag. */
export const ledgerMarker = (ledger) => `<!-- ${SCORECARD_TAG} ${JSON.stringify(ledger).replace(/</g, '\\u003c').replace(/>/g, '\\u003e')} -->`;

export function parseLedger(body) {
  const m = LEDGER_RE.exec(body ?? '');
  if (!m) return { v: 1, runs: [], threads: [] };
  try {
    const l = JSON.parse(m[1]);
    return { v: 1, runs: Array.isArray(l.runs) ? l.runs : [], threads: Array.isArray(l.threads) ? l.threads : [] };
  } catch { return { v: 1, runs: [], threads: [] }; }
}

/** One review thread seen twice: the earliest open and resolve rounds win, and reopened is kept if either says so. */
const mergeThread = (a, b) => (a ? { ...a, resolved: a.resolved ?? b.resolved ?? null, reopened: Boolean(a.reopened || b.reopened) } : b);

/** Combine ledgers (duplicate cards, a racing writer): each run once, oldest first; each thread once. */
export function mergeLedgers(...ledgers) {
  const seen = new Map();
  for (const l of ledgers) for (const r of l.runs) if (!seen.has(r.key)) seen.set(r.key, r);
  const threads = new Map();
  for (const l of ledgers) for (const t of l.threads ?? []) threads.set(t.id, mergeThread(threads.get(t.id), t));
  return {
    v: 1,
    runs: [...seen.values()].sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(-MAX_RUNS),
    threads: [...threads.values()].sort((a, b) => (a.opened ?? 0) - (b.opened ?? 0)).slice(-MAX_THREADS),
  };
}

/**
 * Add a run, once: a re-delivered job must not count twice. `replace` swaps the entry that has the same key, so a
 * finalizer that writes the outcome after the run was recorded updates the run in place rather than adding it again.
 */
export function addRun(ledger, entry, { replace = false } = {}) {
  const has = ledger.runs.some((r) => r.key === entry.key);
  const runs = !has ? [...ledger.runs, entry]
    : replace ? ledger.runs.map((r) => (r.key === entry.key ? entry : r))
      : ledger.runs;
  return { v: 1, runs: runs.slice(-MAX_RUNS), threads: ledger.threads ?? [] };
}

/**
 * Record what one apply run did to review threads (threadEvents in threads.mjs). Idempotent: an opened thread
 * is recorded once, and a resolve is recorded once, so a re-delivered job changes nothing.
 */
export function addThreadEvents(ledger, events = []) {
  const threads = [...(ledger.threads ?? [])];
  for (const e of events) {
    const i = threads.findIndex((t) => t.id === e.id);
    if (e.type === 'opened' && i < 0) threads.push({ id: e.id, agent: e.agent ?? null, opened: e.round ?? 0, resolved: null, reopened: Boolean(e.reopened), path: e.path ?? null, fingerprint: e.fingerprint ?? null, mode: e.mode ?? null });
    else if (e.type === 'resolved' && i < 0) threads.push({ id: e.id, agent: e.agent ?? null, opened: null, resolved: e.round ?? 0, reopened: false });
    else if (e.type === 'resolved' && threads[i].resolved == null) threads[i] = { ...threads[i], resolved: e.round ?? 0 };
  }
  return { v: 1, runs: ledger.runs, threads: threads.slice(-MAX_THREADS) };
}

const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const r2 = (n) => Math.round(n * 100) / 100;

/** How many runs had each outcome, in OUTCOMES order. Legacy values count under their new names; unknown ones count nowhere here. */
export function countOutcomes(runs) {
  const counts = {};
  for (const r of runs) {
    const o = normalizeOutcome(r.outcome);
    if (o) counts[o] = (counts[o] ?? 0) + 1;
  }
  return Object.fromEntries(OUTCOMES.filter((o) => counts[o]).map((o) => [o, counts[o]]));
}

/**
 * Review threads, counted: how many the factory opened, how many were resolved, how many came back after
 * a resolve, how many are still open, and the median and worst rounds from open to resolve.
 */
export function threadStats(threads = []) {
  const resolved = threads.filter((t) => t.resolved != null);
  const rounds = resolved.filter((t) => t.opened != null).map((t) => t.resolved - t.opened).sort((a, b) => a - b);
  const mid = Math.floor(rounds.length / 2);
  const median = rounds.length ? (rounds.length % 2 ? rounds[mid] : (rounds[mid - 1] + rounds[mid]) / 2) : null;
  return {
    opened: threads.length, resolved: resolved.length, reopened: threads.filter((t) => t.reopened).length,
    left_open: threads.length - resolved.length,
    rounds_median: median == null ? null : r2(median),
    rounds_max: rounds.length ? rounds[rounds.length - 1] : null,
  };
}

/**
 * Totals, and the same per agent. Cache hit is the share of input tokens served from the cache. `failed` counts every
 * run whose outcome is not completed, including one with no recognised outcome, except `infrastructure_failed`: a
 * broken runner is not a game or agent failure, and it has its own section (runner health). `outcomes` counts each outcome.
 */
export function summarize(runs) {
  const roll = (rs) => {
    const input = sum(rs.map((r) => r.tin + r.cread + r.cwrite));
    const repairs = rs.filter(isRepair);
    return {
      runs: rs.length, calls: sum(rs.map((r) => r.calls)), cost: r2(sum(rs.map((r) => r.cost))), wall_s: Math.round(sum(rs.map((r) => r.wall_s))),
      turns: sum(rs.map((r) => r.turns)), tokens_out: sum(rs.map((r) => r.tout)), cache_hit: input ? Math.round((100 * sum(rs.map((r) => r.cread))) / input) : null,
      failed: rs.filter((r) => !isCompleted(r.outcome) && normalizeOutcome(r.outcome) !== 'infrastructure_failed').length,
      outcomes: countOutcomes(rs),
      // Runs woken by factory.reconcile, and their estimated cost: how much of the spend was repair rather than first-time work.
      repairs: repairs.length, repair_cost: r2(sum(repairs.map((r) => r.cost))),
    };
  };
  const by = {};
  for (const r of runs) (by[`${r.agent} (${r.model}/${r.effort})`] ??= []).push(r);
  return { total: roll(runs), byAgent: Object.entries(by).map(([k, rs]) => ({ agent: k, ...roll(rs) })).sort((a, b) => b.cost - a.cost) };
}

const hours = (a, b) => (a && b ? Math.round(((Date.parse(b) - Date.parse(a)) / 36e5) * 10) / 10 : null);
const FIXERS = new Set(['review-fixer', 'build-doctor']);

/**
 * Process facts that GitHub already knows. `facts` is what the CLI fetched:
 * { kind, created_at, merged_at?, closed_at?, approved_at?, commits?: [{author, bot}], reviews?: n, files?, additions?, deletions?, human_threads? }.
 * Rework is what a human had to do or what the factory had to redo: human commits, fix runs.
 */
export function processFacts(facts, runs) {
  const out = {};
  const end = facts.merged_at ?? facts.closed_at ?? null;
  out.open_h = hours(facts.created_at, end ?? new Date().toISOString());
  out.state = facts.merged_at ? 'merged' : facts.closed_at ? 'closed' : 'open';
  if (facts.approved_at) out.approval_wait_h = hours(facts.created_at, facts.approved_at);
  if (facts.commits) {
    out.commits = facts.commits.length;
    out.human_commits = facts.commits.filter((c) => !c.bot).length;
  }
  if (facts.reviews != null) out.factory_reviews = facts.reviews;
  if (facts.files != null) out.diff = `${facts.files} files, +${facts.additions ?? 0}/-${facts.deletions ?? 0}`;
  if (facts.human_threads) out.human_threads = facts.human_threads;
  out.fix_runs = runs.filter((r) => FIXERS.has(r.agent) || (/(^|\.)review\.changes$/.test(r.event ?? '') && !FIXERS.has(r.agent))).length;
  return out;
}

const usd = (n) => `$${n.toFixed(2)}`;
const cell = (v) => (v == null ? '–' : String(v));
const roundsNote = (ts) => (ts.rounds_median == null ? '' : `; median ${ts.rounds_median} round(s) to resolve`);

export function render({ ledger, facts, subject }) {
  const s = summarize(ledger.runs);
  const p = processFacts(facts ?? {}, ledger.runs);
  const ts = threadStats(ledger.threads ?? []);
  const lines = [`## Scorecard`, ''];
  const t = s.total;
  lines.push(`**${t.runs} run(s), ${t.calls} model call(s), est. ${usd(t.cost)}, ${t.wall_s} s of agent time**${t.cache_hit != null ? `, cache hit ${t.cache_hit}%` : ''}${t.failed ? `, ${t.failed} run(s) not completed` : ''}${t.repairs ? `, repair dispatches: ${t.repairs} (est. ${usd(t.repair_cost)})` : ''}.`, '');
  if (Object.keys(t.outcomes).length) lines.push(`Outcomes: ${outcomeText(t.outcomes)}.`, '');
  if (s.byAgent.length) {
    lines.push('| Agent (model/effort) | Runs | Calls | Cost | Agent time | Turns | Cache hit | Failed |', '|---|--:|--:|--:|--:|--:|--:|--:|');
    for (const a of s.byAgent) lines.push(`| ${a.agent} | ${a.runs} | ${a.calls} | ${usd(a.cost)} | ${a.wall_s} s | ${a.turns} | ${a.cache_hit == null ? '–' : `${a.cache_hit}%`} | ${a.failed} |`);
    lines.push('');
  }
  const facts2 = [
    ['State', p.state], ['Open time (h)', p.open_h], ['Wait for approval (h)', p.approval_wait_h],
    ['Commits (human)', p.commits != null ? `${p.commits} (${p.human_commits})` : null], ['Factory reviews', p.factory_reviews], ['Fix runs', p.fix_runs || null], ['Diff', p.diff],
    ['Review threads (factory)', ts.opened ? `${ts.opened} opened, ${ts.resolved} resolved${ts.reopened ? `, ${ts.reopened} reopened` : ''}, ${ts.left_open} open${roundsNote(ts)}` : null],
    ['Review threads (human)', p.human_threads ? `${p.human_threads.total} (${p.human_threads.resolved} resolved)` : null],
  ].filter(([, v]) => v != null);
  if (facts2.length) lines.push('| Process | |', '|---|---|', ...facts2.map(([k, v]) => `| ${k} | ${cell(v)} |`), '');
  lines.push('<sub>Costs are the CLI\'s estimates. Human commits and fix runs approximate rework. Written by the factory from run telemetry and GitHub; no model was called.</sub>');
  lines.push(ledgerMarker(ledger));
  return lines.join('\n');
}

const outcomeText = (counts) => Object.entries(counts).map(([o, n]) => `${o} ${n}`).join(', ');

/**
 * Runs whose work was saved but did not reach GitHub, across the items. `republished` is true when a later run
 * has republished it (its republished_from names this run), so a retro does not count it as still stuck.
 */
export function failedPublications(items) {
  const out = [];
  for (const i of items) {
    const runs = i.ledger.runs;
    const republished = new Set(runs.map((r) => r.republished_from).filter((x) => x != null).map(String));
    for (const r of runs) {
      if (!isPreserved(r.outcome)) continue;
      out.push({
        number: i.number, kind: i.kind, outcome: normalizeOutcome(r.outcome), run: r.run_id ?? r.key, at: r.at ?? null,
        republished: r.run_id != null && republished.has(String(r.run_id)),
      });
    }
  }
  return out;
}

/** Retro view over many ledgers: [{ number, kind, ledger, facts }]. */
export function aggregate(items) {
  const all = items.flatMap((i) => i.ledger.runs);
  const merged = items.filter((i) => i.kind === 'pr' && i.facts?.merged_at);
  const cost = (i) => sum(i.ledger.runs.map((r) => r.cost));
  const total = summarize(all);
  return {
    items: items.length, runs: all.length, total: total.total, byAgent: total.byAgent,
    outcomes: total.total.outcomes, failed_publications: failedPublications(items), runner_health: runnerHealth(all),
    merged: merged.length, cost_per_merged_pr: merged.length ? r2(sum(merged.map(cost)) / merged.length) : null,
    human_commits_per_merged_pr: merged.length ? r2(sum(merged.map((i) => (i.facts.commits ?? []).filter((c) => !c.bot).length)) / merged.length) : null,
    threads: threadStats(items.flatMap((i) => i.ledger.threads ?? [])),
    most_expensive: [...items].sort((a, b) => cost(b) - cost(a)).slice(0, 5).map((i) => ({ number: i.number, kind: i.kind, cost: r2(cost(i)) })),
  };
}

export function renderReport(agg) {
  const L = ['# Factory scorecard report', '', `${agg.items} item(s), ${agg.runs} run(s), ${agg.total.calls} model call(s), est. ${usd(agg.total.cost)}.`, ''];
  if (Object.keys(agg.outcomes ?? {}).length) L.push(`Outcomes: ${outcomeText(agg.outcomes)}.`, '');
  if (agg.total?.repairs) L.push(`Repair dispatches: ${agg.total.repairs} (runs woken by factory.reconcile), est. ${usd(agg.total.repair_cost)} of agent cost.`, '');
  if (agg.merged) L.push(`Merged PRs: ${agg.merged}. Cost per merged PR: ${usd(agg.cost_per_merged_pr)}. Human commits per merged PR: ${agg.human_commits_per_merged_pr}.`, '');
  const ts = agg.threads;
  if (ts?.opened) L.push(`Review threads (factory): ${ts.opened} opened, ${ts.resolved} resolved, ${ts.reopened} reopened, ${ts.left_open} still open${roundsNote(ts)}.`, '');
  L.push('| Agent (model/effort) | Runs | Calls | Cost | Agent time | Cache hit | Failed |', '|---|--:|--:|--:|--:|--:|--:|');
  for (const a of agg.byAgent) L.push(`| ${a.agent} | ${a.runs} | ${a.calls} | ${usd(a.cost)} | ${a.wall_s} s | ${a.cache_hit == null ? '–' : `${a.cache_hit}%`} | ${a.failed} |`);
  if (agg.most_expensive.length) L.push('', 'Most expensive: ' + agg.most_expensive.map((m) => `#${m.number} ${usd(m.cost)}`).join(', '));
  const failed = agg.failed_publications ?? [];
  if (failed.length) {
    L.push('', `Failed publications (${failed.length}): the saved work did not reach GitHub.`);
    for (const f of failed) L.push(`- ${f.kind} #${f.number}: \`${f.outcome}\`, run ${f.run}${f.at ? ` (${f.at})` : ''}${f.republished ? ', republished' : ', not yet republished'}`);
  }
  const health = agg.runner_health ?? [];
  if (health.length) {
    L.push('', 'Runner health (preflight and infrastructure failures, not counted as agent failures):', '', '| Runner | Slot | Preflights | Infra failures | Cleaned | Retries landed | Time lost | Last healthy |', '|---|---|--:|---|--:|--:|--:|---|');
    for (const h of health) {
      const fails = Object.entries(h.failures).map(([c, n]) => `${c} ×${n}`).join(', ') || '–';
      L.push(`| ${h.runner} | ${h.slot ?? '–'} | ${h.preflights} | ${fails} | ${h.cleaned} | ${h.retries_landed} | ${h.time_lost_s} s | ${h.last_healthy ?? '–'} |`);
    }
  }
  return L.join('\n');
}
