// Line review: the weekly pure logic. Reads evidence (ledger runs per PR, nit items) and proposes
// factory changes with fixed rules. No network, no model: the caller supplies the evidence and does the I/O.
// Thresholds live here, in one place (issue #73 brief, amendment 7773156938).

export const THRESHOLDS = Object.freeze({
  windowDays: 7,
  repeatPrs: 3,            // repeated finding: the same nit class in 3+ distinct PRs within the window
  watchPrs: 2,             // watching: the same class in 2 PRs
  slowPrs: 3,              // slow to ship: 3+ PRs ...
  slowFixRounds: 3,        // ... each with 3+ fix rounds sharing a cause
  costlyShare: 0.25,       // costly stage: wasted spend >= 25% ...
  costlyRuns: 5,           // ... across >= 5 runs
  stalledChains: 2,        // stalled chain: 2+ chains stopped at the same step
  minPrs: 5,               // too little data: fewer than 5 PRs with a ledger
  minRuns: 20,             //   or fewer than 20 runs
  cooldownDays: 14,        // a merged or open line-review PR blocks its classes for 14 days
  maxProposals: 3,
  maxChangedLines: 200,
});

const DAY = 86400000;

// Forbidden for a line-review PR (brief): policy, hop and fix-round limits, label allowlist and gates, workflows, Story data, binaries.
const ALLOWED_FILES = [/^plugins\/cimmeria-factory\/agents\/[^/]+\.md$/, /^factory\/tasks\/[^/]+\.md$/];

export function fileProblems(files) {
  return files.filter((f) => !ALLOWED_FILES.some((re) => re.test(f)));
}

export function inWindow(at, now, days = THRESHOLDS.windowDays) {
  const t = Date.parse(at);
  return Number.isFinite(t) && t <= now && t > now - days * DAY;
}

// Evidence shape (built by the CLI from the ledger and the nits issue):
//   prs:   [{ number, runs: [{ key, agent, hop, at, cost, stage, completed, fixRound }], halted?: bool, haltedAt?: agent }]
//   nits:  [{ key, rule, path, refs: [{ pr, key, at }] }]  (refs are reviewer run keys of the PR that raised the item)
export function detect({ prs, nits = [], now, days = THRESHOLDS.windowDays }) {
  const runs = prs.flatMap((p) => p.runs.filter((r) => inWindow(r.at, now, days)));
  const withLedger = prs.filter((p) => p.runs.some((r) => inWindow(r.at, now, days)));
  const enough = withLedger.length >= THRESHOLDS.minPrs && runs.length >= THRESHOLDS.minRuns;
  const out = { enough, sample: { prs: withLedger.length, runs: runs.length, days }, candidates: [], watching: [] };
  if (!enough) return out;

  // 1. Repeated finding: nits-keyed items only (itemKey), counted across distinct in-window PRs.
  for (const n of nits) {
    const refs = n.refs.filter((r) => inWindow(r.at, now, days));
    const pr = new Set(refs.map((r) => r.pr));
    const cls = `nit/${n.key}`;
    if (pr.size >= THRESHOLDS.repeatPrs) {
      out.candidates.push({ class_key: cls, signal: 'repeated', rule: n.rule, prs: [...pr], citations: refs.map((r) => r.key) });
    } else if (pr.size >= THRESHOLDS.watchPrs) {
      out.watching.push({ class_key: cls, signal: 'repeated', prs: [...pr] });
    }
  }

  // 2. Slow to ship: PRs with 3+ fix rounds, grouped by the common cause (most frequent non-completed outcome among fix runs).
  const slow = new Map();
  for (const p of prs) {
    const fix = p.runs.filter((r) => inWindow(r.at, now, days) && r.fixRound);
    if (fix.length < THRESHOLDS.slowFixRounds) continue;
    const causes = fix.filter((r) => !r.completed).map((r) => r.cause ?? 'unknown');
    const cause = mode(causes) ?? 'no-cause';
    if (!slow.has(cause)) slow.set(cause, []);
    slow.get(cause).push({ pr: p.number, key: fix[0].key });
  }
  for (const [cause, list] of slow) {
    if (list.length >= THRESHOLDS.slowPrs) {
      out.candidates.push({ class_key: `slow/${cause}`, signal: 'slow-to-ship', prs: list.map((x) => x.pr), citations: list.map((x) => x.key) });
    }
  }

  // 3. Costly stage: wasted spend (non-completed runs) per stage.
  const stages = new Map();
  for (const r of runs) {
    const s = stages.get(r.stage) ?? { runs: 0, total: 0, wasted: 0, keys: [] };
    s.runs += 1; s.total += r.cost ?? 0; if (!r.completed) { s.wasted += r.cost ?? 0; s.keys.push(r.key); }
    stages.set(r.stage, s);
  }
  // The share is the stage's wasted spend over that stage's own spend (brief §2: "at least 25% of its spend").
  for (const [stage, s] of stages) {
    if (s.runs >= THRESHOLDS.costlyRuns && s.total > 0 && s.wasted / s.total >= THRESHOLDS.costlyShare) {
      out.candidates.push({ class_key: `cost/${stage}`, signal: 'costly-stage', prs: [], citations: s.keys.slice(0, 5) });
    }
  }

  // 4. Stalled chain: 2+ chains halted at the same step.
  const halted = new Map();
  for (const p of prs) if (p.halted && p.haltedAt) halted.set(p.haltedAt, [...(halted.get(p.haltedAt) ?? []), p.number]);
  for (const [step, list] of halted) {
    if (list.length >= THRESHOLDS.stalledChains) out.candidates.push({ class_key: `stall/${step}`, signal: 'stalled-chain', prs: list, citations: [] });
  }

  return out;
}

function mode(list) {
  const count = new Map();
  for (const x of list) count.set(x, (count.get(x) ?? 0) + 1);
  let best = null;
  for (const [k, v] of count) if (!best || v > best[1]) best = [k, v];
  return best ? best[0] : null;
}

// Keep citations that name a run key we actually have. Uncited or unknown citations are dropped.
export function checkCitations(proposal, knownKeys) {
  const cited = (proposal.evidence ?? []).filter((k) => knownKeys.has(k));
  return cited.length ? { ...proposal, evidence: cited } : null;
}

// Plan limits: at most 3 proposals and 200 changed lines per PR. Extras go in the report.
export function limitPlan(proposals, changedLines) {
  const kept = proposals.slice(0, THRESHOLDS.maxProposals);
  return { kept, extra: proposals.slice(THRESHOLDS.maxProposals), tooLarge: changedLines > THRESHOLDS.maxChangedLines };
}

// Cooldown: classes named in a line-review PR (hidden marker in its body). An open PR blocks its classes at any age
// (brief §2: "already has an open one"). A merged PR blocks them for 14 days. A PR closed without merging blocks nothing.
export const PR_MARKER = /<!-- cimmeria-factory:line-review (\{.*?\}) -->/;
export function coolingClasses(pulls, now) {
  const blocked = new Set();
  for (const p of pulls) {
    if (p.state !== 'open') {
      const at = Date.parse(p.merged_at ?? '');
      if (!Number.isFinite(at) || now - at > THRESHOLDS.cooldownDays * DAY) continue;
    }
    const m = PR_MARKER.exec(p.body ?? '');
    if (!m) continue;
    try { for (const c of JSON.parse(m[1]).classes ?? []) blocked.add(c); } catch { /* malformed marker: ignore */ }
  }
  return blocked;
}

export function reportMarker(week) {
  return `<!-- cimmeria-factory:line-review ${JSON.stringify({ week })} -->`;
}

export function prMarker(classes) {
  return `<!-- cimmeria-factory:line-review ${JSON.stringify({ classes })} -->`;
}

// Only these kinds change files in the line-review PR. Route and model ideas stay in the report (brief, issue #73).
export const PR_KINDS = Object.freeze(['prompt', 'lens']);

/**
 * Sorts the reviewer's proposals against the detector's output. Pure: no network, no files.
 * A proposal is accepted only when: its class is a detected candidate, it is not cooling down, it is not a duplicate,
 * it cites a run key we have, it is a prompt or lens, and every file it names passes the file guard.
 * Route and model proposals go to `reportOnly`. Over the plan limit goes to `dropped`.
 * The changed-line limit is checked by the caller after the edits exist (`tooLarge` is for that check).
 */
export function planChanges({ proposals = [], candidates = [], knownKeys, cooling = new Set(), changedLines = 0 }) {
  const classes = new Set(candidates.map((c) => c.class_key));
  const dropped = [];
  const reportOnly = [];
  const accepted = [];
  const seen = new Set();
  for (const p of proposals) {
    const drop = (reason) => dropped.push({ class_key: p.class_key, reason });
    if (seen.has(p.class_key)) { drop('duplicate'); continue; }
    seen.add(p.class_key);
    if (!classes.has(p.class_key)) { drop('not a detected candidate'); continue; }
    if (cooling.has(p.class_key)) { drop('cooling down: a recent line-review PR names this class'); continue; }
    const cited = checkCitations(p, knownKeys);
    if (!cited) { drop('no citation from this week\'s runs'); continue; }
    if (!PR_KINDS.includes(p.kind)) { reportOnly.push(cited); continue; }
    if (!cited.files?.length) { drop('no files named'); continue; }
    const bad = fileProblems(cited.files);
    if (bad.length) { drop(`file guard refused: ${bad.join(', ')}`); continue; }
    accepted.push(cited);
  }
  const { kept, extra, tooLarge } = limitPlan(accepted, changedLines);
  for (const e of extra) dropped.push({ class_key: e.class_key, reason: 'over the plan limit' });
  return { accepted: kept, reportOnly, dropped, tooLarge };
}

// Markdown can't carry a model's newlines or headings into the report: one line, capped.
function oneLine(text, max = 300) {
  return String(text ?? '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

/**
 * The weekly report body. Deterministic: the same evidence and plan give the same text, so the upsert is idempotent.
 * `inProgress` maps a class key to the number of an open issue or PR already working on it.
 */
export function buildReport({ week, detected, plan, inProgress = new Map() }) {
  const out = [reportMarker(week), '', `# Line review ${week}`, ''];
  const s = detected.sample;
  out.push(`Window: last ${s.days} days. ${s.prs} PRs with a run ledger, ${s.runs} runs.`, '');
  if (!detected.enough) {
    out.push(`Too little data this week: ${s.prs} PRs with a ledger (need ${THRESHOLDS.minPrs}) and ${s.runs} runs (need ${THRESHOLDS.minRuns}). No proposals.`, '');
    return out.join('\n') + '\n';
  }

  const status = new Map();
  for (const a of plan.accepted) status.set(a.class_key, 'proposed in this PR');
  for (const r of plan.reportOnly) status.set(r.class_key, 'report only, see below');
  for (const d of plan.dropped) status.set(d.class_key, `not opened: ${oneLine(d.reason, 160)}`);

  out.push('## Candidates', '');
  if (!detected.candidates.length) out.push('None this week.', '');
  for (const c of detected.candidates) {
    const prs = c.prs.length ? c.prs.join(', ') : 'none';
    const state = inProgress.has(c.class_key)
      ? `already in progress (#${inProgress.get(c.class_key)})`
      : (status.get(c.class_key) ?? 'no proposal from the reviewer');
    out.push(`- \`${c.class_key}\` (${c.signal}; PRs ${prs}): ${state}`);
  }
  if (detected.candidates.length) out.push('');

  out.push('## Watching', '');
  if (!detected.watching.length) out.push('Nothing yet.', '');
  for (const w of detected.watching) out.push(`- \`${w.class_key}\` in PRs ${w.prs.join(', ')}`);
  if (detected.watching.length) out.push('');

  if (plan.reportOnly.length) {
    out.push('## Report-only ideas', '', 'Route and model ideas are not opened as changes. A human decides them.', '');
    for (const r of plan.reportOnly) out.push(`- \`${r.class_key}\` (${oneLine(r.kind, 20)}): ${oneLine(r.summary)}`);
    out.push('');
  }
  return out.join('\n') + '\n';
}
