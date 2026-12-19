// Reads the factory's state into the snapshot reconcile.mjs documents. Read-only: every call is a GET, so the
// scan job's token (read on contents, issues, pull requests and actions) is enough. The decisions are in
// reconcile.mjs; this file only shapes what GitHub says.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { linkedIssueNumber, note, prFiles } from './github.mjs';
import { factoryBotLogin, autofixOn, LABELS } from './config.mjs';
import { parseMarkers } from './hop.mjs';
import { findSpec } from './contract.mjs';
import { isFactoryBranch } from './effects.mjs';
import { windowFor, parseWatermark, atWakePoint, deliveredPr, MERGED_LOOKUP_CAP } from './reconcile.mjs';

const DAY = 24 * 60 * 60 * 1000;
/** Apply artifacts are kept 14 days; failed apply runs older than this are not worth a report. */
const APPLY_LOOKBACK_MS = 14 * DAY;
const MEMBER = new Set(['OWNER', 'MEMBER', 'COLLABORATOR']);
const FACTORY_WORKFLOW_PATH = '.github/workflows/factory.yml';
/**
 * The runs endpoint returns at most 1,000 results for one filtered query, and pages of 100. A window holding more
 * is cut into slices no wider than SLICE_MS, and a slice still over the limit is halved until it fits.
 */
const RESULT_LIMIT = 1000;
const PAGE = 100;
const SLICE_MS = 6 * 60 * 60 * 1000;
const MIN_SLICE_MS = 60 * 1000;

const time = (iso) => (iso ? Date.parse(iso) : NaN);
const labelsOf = (x) => (x.labels ?? []).map((l) => (typeof l === 'string' ? l : l.name));
const isBot = (u) => Boolean(u) && (u.type === 'Bot' || /\[bot\]$/.test(u.login ?? ''));
const memberOf = (login, association, env) => login === factoryBotLogin(env) || MEMBER.has(association);
const toComment = (c) => ({ id: c.id, body: c.body ?? '', createdAt: c.created_at, author: c.user?.login, authorType: c.user?.type, association: c.author_association });
const toRun = (r) => ({
  id: r.id, runAttempt: r.run_attempt ?? 1, name: r.name, path: r.path, status: r.status, conclusion: r.conclusion ?? null,
  headSha: r.head_sha, createdAt: r.created_at, updatedAt: r.updated_at, url: r.html_url,
});
/** Whole seconds, as the runs filter takes them: `from` rounded down, `to` rounded up, so no run is cut off. */
const secs = (ms, up = false) => new Date(up ? Math.ceil(ms / 1000) * 1000 : Math.floor(ms / 1000) * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');

/** Issues: open, not pull requests. Each carries every comment (for the started and orphan checks) and its approval. */
async function readIssues(gh, env, trackingIssue) {
  const open = (await gh.paged('/repos/{repo}/issues?state=open')).filter((i) => !i.pull_request && i.number !== trackingIssue);
  const out = [];
  for (const i of open) {
    const labels = labelsOf(i);
    const raw = await gh.paged(`/repos/{repo}/issues/${i.number}/comments`);
    const comments = raw.map(toComment);
    const item = {
      number: i.number, state: i.state, labels, bot: isBot(i.user), member: memberOf(i.user?.login, i.author_association, env),
      fork: false, texts: [i.body ?? '', ...comments.map((c) => c.body)], comments,
      approvedAt: null, approvedBot: false, hasBrief: false, hasPlan: false,
    };
    if (labels.includes(LABELS.specApproved)) {
      const events = await gh.paged(`/repos/{repo}/issues/${i.number}/events`);
      const ev = events.findLast((e) => e.event === 'labeled' && e.label?.name === LABELS.specApproved);
      item.approvedAt = ev?.created_at ?? null;
      item.approvedBot = Boolean(ev) && (isBot(ev.actor) || ev.actor?.login === factoryBotLogin(env));
      const spec = findSpec({ comments: raw.map((c) => ({ id: c.id, author: c.user?.login, authorType: c.user?.type, association: c.author_association, body: c.body ?? '' })) }, { bot: factoryBotLogin(env) });
      item.hasBrief = Boolean(spec.brief);
      item.hasPlan = Boolean(spec.plan);
    }
    out.push(item);
  }
  return out;
}

/** Pull requests: all open ones, and the 30 most recently updated closed ones (enough for the closed-work checks). */
async function readPrs(gh, env) {
  const open = await gh.paged('/repos/{repo}/pulls?state=open');
  const closed = await gh.req('GET', '/repos/{repo}/pulls?state=closed&sort=updated&direction=desc&per_page=30');
  const out = [];
  for (const p of [...open, ...closed]) {
    const isOpen = p.state === 'open';
    const comments = (await gh.paged(`/repos/{repo}/issues/${p.number}/comments`)).map(toComment);
    const fork = !p.head?.repo || p.head.repo.full_name !== p.base?.repo?.full_name;
    const item = {
      number: p.number, state: p.state, draft: Boolean(p.draft), fork,
      bot: isBot(p.user), member: memberOf(p.user?.login, p.author_association, env),
      labels: labelsOf(p), linked: linkedIssueNumber(p.body, p.head?.ref) ?? null,
      agent: parseMarkers(p.body ?? '')[0]?.agent ?? null,
      autofix: autofixOn({ labels: labelsOf(p), author: p.user?.login }, env),
      factoryBranch: isFactoryBranch(p.head?.ref ?? ''),
      merged: Boolean(p.merged_at), mergedAt: p.merged_at ?? null,
      headRef: p.head?.ref, headSha: p.head?.sha,
      // updated_at is at or after the head commit's push, so grace measured from it is never too short.
      headAt: p.updated_at ?? null, closedAt: p.closed_at ?? null,
      texts: [p.body ?? '', ...comments.map((c) => c.body)], comments,
      reviews: [], files: [], statuses: [],
    };
    if (isOpen) {
      item.reviews = (await gh.paged(`/repos/{repo}/pulls/${p.number}/reviews`)).map((r) => ({ state: r.state, commitId: r.commit_id, submittedAt: r.submitted_at ?? null }));
      if (!item.draft) {
        item.files = await prFiles(gh, p.number);
        const combined = await gh.req('GET', `/repos/{repo}/commits/${p.head.sha}/status?per_page=100`);
        item.statuses = (combined.statuses ?? []).map((s) => ({ context: s.context, state: s.state }));
      }
    }
    out.push(item);
  }
  return out;
}

/**
 * Merged pull requests that GitHub links to an issue, found through its timeline's cross-references. The closed
 * pull request list holds only the 30 most recent, so an older merge is found here. A pull request counts only when
 * it merged and links this issue (by its body or its factory/issue-<n> head branch).
 */
async function mergedLinkedPrs(gh, n) {
  const events = await gh.paged(`/repos/{repo}/issues/${n}/timeline`);
  const numbers = [...new Set(events
    .filter((e) => e.event === 'cross-referenced' && e.source?.issue?.pull_request)
    .map((e) => e.source.issue.number))];
  const out = [];
  for (const num of numbers) {
    const p = await gh.req('GET', `/repos/{repo}/pulls/${num}`);
    if (!p.merged_at || linkedIssueNumber(p.body, p.head?.ref) !== n) continue;
    out.push({ number: p.number, merged: true, mergedAt: p.merged_at, linked: n });
  }
  return out;
}

/**
 * Sets `mergedPrs` on the approved issues at the wake point, for the planner's delivered check. At most
 * MERGED_LOOKUP_CAP are read, lowest number first; a failed read leaves `mergedPrs` null and is noted, and the
 * planner then wakes the issue as before.
 */
async function readMergedPrs(gh, issues, prs, now) {
  const candidates = issues
    .filter((i) => atWakePoint(i, prs, now) && deliveredPr(i, prs) === null)
    .sort((a, b) => a.number - b.number)
    .slice(0, MERGED_LOOKUP_CAP);
  for (const i of candidates) {
    try {
      i.mergedPrs = await mergedLinkedPrs(gh, i.number);
    } catch (e) {
      i.mergedPrs = null;
      note(`reconcile: could not read the merged pull requests of #${i.number}: ${e.message}`);
    }
  }
}

/** One page of runs created in [from, to] (epoch ms). */
const runsPath = (from, to, page) => `/repos/{repo}/actions/runs?per_page=${PAGE}&page=${page}&created=${encodeURIComponent(`${secs(from)}..${secs(to, true)}`)}`;

/**
 * Every run created in [from, to], newest slice first. The API lists runs by creation and caps a filtered query at
 * RESULT_LIMIT results, so a slice over the cap is halved. Throws, rather than return a partial list, when a slice
 * cannot be split further or its pages do not add up to the count the API reported: a partial read must not
 * move the watermark.
 */
export async function readRunsWindow(gh, { since, until }) {
  const found = new Map();
  for (let to = until; to > since; to -= SLICE_MS) {
    await collectSlice(gh, Math.max(since, to - SLICE_MS), to, found);
  }
  return [...found.values()];
}

async function collectSlice(gh, from, to, found) {
  const first = await gh.req('GET', runsPath(from, to, 1));
  const total = Number(first.total_count ?? 0);
  // At the cap the API may have truncated the count, so a slice that reports RESULT_LIMIT is split too.
  if (total >= RESULT_LIMIT) {
    if (to - from <= MIN_SLICE_MS) throw new Error(`reconcile: ${total} runs were created between ${secs(from)} and ${secs(to)}, more than the ${RESULT_LIMIT} the API returns, and the slice cannot be split further`);
    const mid = from + Math.floor((to - from) / 2);
    await collectSlice(gh, mid, to, found);
    await collectSlice(gh, from, mid, found);
    return;
  }
  // Pages stop at a short page or once the reported total is listed; a short page before the total is a failure.
  let got = 0;
  let batch = first.workflow_runs ?? [];
  for (let page = 1; ; page += 1) {
    for (const r of batch) { const run = toRun(r); found.set(`${run.id}:${run.runAttempt}`, run); }
    got += batch.length;
    if (batch.length < PAGE || got >= total) break;
    batch = (await gh.req('GET', runsPath(from, to, page + 1))).workflow_runs ?? [];
  }
  if (got < total) throw new Error(`reconcile: the API reported ${total} runs between ${secs(from)} and ${secs(to)} but listed ${got}`);
}

/**
 * Workflow runs: every attempt of every run created in the window, plus any run a started comment links to that
 * falls outside it (check 2 needs its conclusion). A run that no longer exists is left out; the check then skips
 * that comment. One run per (id, attempt).
 */
async function readRuns(gh, items, window) {
  const found = new Map((await readRunsWindow(gh, window)).map((r) => [`${r.id}:${r.runAttempt}`, r]));
  const wanted = new Set();
  for (const x of items) {
    for (const c of x.comments ?? []) {
      if (!/^⏳ \*\*/m.test(c.body)) continue;
      for (const m of c.body.matchAll(/\/actions\/runs\/(\d+)/g)) wanted.add(Number(m[1]));
    }
  }
  for (const id of wanted) {
    if ([...found.values()].some((r) => r.id === id)) continue;
    try { const run = toRun(await gh.req('GET', `/repos/{repo}/actions/runs/${id}`)); found.set(`${run.id}:${run.runAttempt}`, run); } catch (e) {
      if (!/404/.test(e.message)) throw e;
    }
  }
  return [...found.values()];
}

/**
 * Failed factory runs whose apply job failed, with each apply artifact (`factory-<agent>`) still in retention.
 * Only runs from the last 14 days are looked at.
 */
async function readApplyFailures(gh, runs, now) {
  const out = [];
  for (const r of runs) {
    if (r.path !== FACTORY_WORKFLOW_PATH || r.conclusion !== 'failure' || !(time(r.createdAt) >= now - APPLY_LOOKBACK_MS)) continue;
    // The attempt's own jobs: a re-run that fails again is a new failure, not the old one.
    const jobs = (await gh.req('GET', `/repos/{repo}/actions/runs/${r.id}/attempts/${r.runAttempt ?? 1}/jobs?per_page=100`)).jobs ?? [];
    if (!jobs.some((j) => j.name?.startsWith('apply') && j.conclusion === 'failure')) continue;
    const artifacts = (await gh.req('GET', `/repos/{repo}/actions/runs/${r.id}/artifacts?per_page=100`)).artifacts ?? [];
    for (const a of artifacts) {
      const m = /^factory-([\w-]+)$/.exec(a.name ?? '');
      if (!m || a.expired) continue;
      out.push({ runId: r.id, attempt: r.runAttempt ?? 1, url: r.url, agent: m[1], artifactExpiresAt: a.expires_at ?? null });
    }
  }
  return out;
}

/**
 * Brief-to-issue links from factory/milestone.json's `items`: { file, issue }. Malformed entries, entries naming no
 * brief in the milestone, and repeat `file`s are ignored, each with a note; the first entry for a brief wins.
 */
export function milestoneLinks(raw, files, log = note) {
  const links = new Map();
  if (raw === undefined || raw === null) return links;
  if (!Array.isArray(raw)) { log(`milestone.json items is not an array; no links used`); return links; }
  for (const entry of raw) {
    const shown = String(JSON.stringify(entry)).slice(0, 80);
    if (!entry || typeof entry !== 'object' || typeof entry.file !== 'string' || !Number.isSafeInteger(entry.issue) || entry.issue < 1) {
      log(`milestone.json items: ignored malformed entry ${shown}`);
      continue;
    }
    if (!files.includes(entry.file)) { log(`milestone.json items: ${entry.file} is not a brief in this milestone; ignored`); continue; }
    if (links.has(entry.file)) { log(`milestone.json items: ${entry.file} is linked twice; kept #${links.get(entry.file)}, ignored #${entry.issue}`); continue; }
    links.set(entry.file, entry.issue);
  }
  return links;
}

/**
 * A linked issue, read directly (no scan window). Null when the link is bad (a pull request, or a 404), and the
 * brief then falls back to the slug search. Any other read failure throws, so the watermark does not move.
 */
async function readLinkedIssue(gh, file, number, log) {
  let issue;
  try {
    issue = await gh.req('GET', `/repos/{repo}/issues/${number}`);
  } catch (e) {
    if (!/ -> 404:/.test(e.message)) throw e;
    log(`milestone link ${file} -> #${number} was not found; falling back to the slug search`);
    return null;
  }
  if (issue.pull_request) {
    log(`milestone link ${file} -> #${number} is a pull request; falling back to the slug search`);
    return null;
  }
  return { opened: true, merged: issue.state === 'closed' };
}

/**
 * The current milestone's issue files. An item is opened when its linked issue exists (factory/milestone.json
 * `items`), or, for an unlinked brief, when a recent issue names its file slug (title or body). It is merged when
 * that issue is closed. The latest 100 issues are fetched only if some brief needs the slug search. `Needs:` lines
 * give its dependencies by ordinal.
 */
async function readMilestone(gh, root, log = note) {
  const mf = join(root, 'factory', 'milestone.json');
  if (!existsSync(mf)) return null;
  const raw = JSON.parse(readFileSync(mf, 'utf8'));
  const id = raw.id;
  const dir = join(root, 'docs', 'milestones', String(id));
  if (!/^M\d+$/.test(String(id)) || !existsSync(dir)) return null;
  const files = readdirSync(dir).filter((f) => /^\d\d-.*\.md$/.test(f)).sort();
  const links = milestoneLinks(raw.items, files, log);
  let recent = null;
  const recentIssues = async () => {
    recent ??= (await gh.req('GET', '/repos/{repo}/issues?state=all&sort=created&direction=desc&per_page=100')).filter((i) => !i.pull_request);
    return recent;
  };
  const items = [];
  for (const file of files) {
    const text = readFileSync(join(dir, file), 'utf8');
    const needs = /\*\*Needs:\*\*\s*issues?\s+([\d,\sand]+)/i.exec(text);
    const linked = links.has(file) ? await readLinkedIssue(gh, file, links.get(file), log) : null;
    let state = linked;
    if (!state) {
      const slug = file.replace(/\.md$/, '');
      const hit = (await recentIssues()).find((i) => `${i.title}\n${i.body ?? ''}`.includes(slug));
      state = { opened: Boolean(hit), merged: Boolean(hit && hit.state === 'closed') };
    }
    items.push({
      file, ordinal: Number(file.slice(0, 2)), opened: state.opened, merged: state.merged,
      needs: needs ? [...needs[1].matchAll(/\d+/g)].map((m) => Number(m[0])) : [],
    });
  }
  return { id: String(id), items };
}

/**
 * Build the snapshot. `gh` is a client from github.mjs (only its GET paths are used here). `env` supplies the bot
 * login and FACTORY_RECONCILE_ISSUE; `root` is the checkout the milestone files are read from.
 */
export async function readSnapshot(gh, { env = process.env, root = process.cwd(), now = Date.now(), log = note } = {}) {
  const tracking = Number(env.FACTORY_RECONCILE_ISSUE) > 0 ? Number(env.FACTORY_RECONCILE_ISSUE) : null;
  let trackingComment = null;
  if (tracking) {
    // Only the factory's own comment is the summary: a human's copy of the heading must not be edited.
    const mine = (await gh.paged(`/repos/{repo}/issues/${tracking}/comments`))
      .filter((c) => c.user?.login === factoryBotLogin(env) && String(c.body ?? '').includes('### Factory reconcile'));
    const last = mine.at(-1);
    trackingComment = last ? { id: last.id, body: last.body ?? '' } : null;
  }
  // The runs read start at the stored watermark (less an overlap), so the scan's cost follows the activity since
  // the last one, not the repo's history. Any read failure throws: the watermark is then not moved.
  const stored = parseWatermark(trackingComment?.body);
  const window = windowFor({ watermark: stored, now, tracked: Boolean(tracking) });
  const issues = await readIssues(gh, env, tracking);
  const prs = await readPrs(gh, env);
  await readMergedPrs(gh, issues, prs, now);
  const runs = await readRuns(gh, [...issues, ...prs], { since: window.since, until: now });
  const applyFailures = await readApplyFailures(gh, runs, now);
  const milestone = await readMilestone(gh, root, log);
  const runWindow = { since: new Date(window.since).toISOString(), until: new Date(now).toISOString(), mode: window.mode, note: window.note, watermark: stored };
  return { trackingIssue: tracking, tracking: trackingComment, issues, prs, runs, runWindow, applyFailures, milestone };
}
