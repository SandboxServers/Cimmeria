// Escape check: for a defect filed after merge, name the merged PR most likely to have let it through.
//
// Attribution is computed, not guessed: git history on the touched paths, mapped to PR numbers from commit
// subjects, ranked by how many of the defect's paths each PR touched. Nothing here calls a model or writes
// anywhere. The only side effect is read-only `git` calls in `candidates`. Triage proposes one test from the
// candidates; a human accepts, edits or discards it with `/escape`.

import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, normalize, sep } from 'node:path';

export const ESCAPE_TAG = 'cimmeria-factory:escape';
export const LOOKBACK_DAYS = 60;
export const LOOKBACK_PRS = 40;
export const MAX_CANDIDATES = 5;
export const MAX_PROPOSAL = 1200;
/** Skip PRs merged this close before the issue's own fix: they are the fix's neighbours, not the culprit. */
export const FIX_WINDOW_MS = 24 * 60 * 60 * 1000;
export const MISS_TAGS = ['coder', 'reviewer', 'both', 'unknown'];
export const OUTCOMES_ESCAPE = ['pending', 'accepted', 'edited', 'discarded', 'none'];
/** Repo roots whose changes are never the cause of a Source/ defect. */
const NON_CODE = [/^docs\//, /^Content\/Data\/Story\//, /\.md$/i, /\.csv$/i];

/** The PR number a commit subject names: squash `Title (#n)` or merge `Merge pull request #n`. */
export function prNumberOf(subject = '') {
  const merge = /^Merge pull request #(\d+)\b/.exec(subject);
  if (merge) return Number(merge[1]);
  const squash = /\(#(\d+)\)\s*$/.exec(subject);
  return squash ? Number(squash[1]) : null;
}

const isUnder = (file, p) => file === p || file.startsWith(p.endsWith('/') ? p : `${p}/`);
const pathsHit = (files, paths) => paths.filter((p) => files.some((f) => isUnder(f, p)));
const isNonCode = (file) => NON_CODE.some((re) => re.test(file));

/**
 * Paths the defect names, from its text: explicit repo paths (`Source/...`, `tests/...`, `Content/...`), and
 * module names (`SkidPatrolSkid` becomes `Source/SkidPatrolSkid`). Only paths that `exists` accepts survive.
 */
export function extractPaths(text = '', exists = () => true) {
  const found = new Set();
  for (const m of text.matchAll(/\b((?:Source|tests|Content|factory|docs|plugins)\/[A-Za-z0-9_./-]+)/g)) {
    found.add(m[1].replace(/[./]+$/, ''));
  }
  for (const m of text.matchAll(/\bSkidPatrol[A-Za-z]*\b/g)) found.add(`Source/${m[0]}`);
  return [...found].filter((p) => p && !p.includes('..') && exists(p)).sort();
}

/**
 * Rank PRs from commit records. `commits` is newest first: `{sha, subject, merged_at, files: string[]}`, where
 * files are every file the commit changed. Pure: no git, no network.
 */
export function attribute({ commits, paths, issuePr = null, defectIsSource = false, fixMergedAt = null, now = Date.now(), limit = MAX_CANDIDATES }) {
  if (!paths.length) return [];
  const cutoff = now - LOOKBACK_DAYS * 86400000;
  const byPr = new Map();
  for (const c of commits) {
    const pr = prNumberOf(c.subject);
    if (pr === null) continue;
    if (!byPr.has(pr)) {
      if (byPr.size >= LOOKBACK_PRS) break;
      const at = Date.parse(c.merged_at);
      if (Number.isFinite(at) && at < cutoff) break;
      byPr.set(pr, { pr, title: c.subject.replace(/\s*\(#\d+\)\s*$/, '').trim(), merged_at: c.merged_at, files: [] });
    }
    byPr.get(pr).files.push(...(c.files ?? []));
  }
  const fixAt = fixMergedAt ? Date.parse(fixMergedAt) : null;
  const ranked = [];
  for (const entry of byPr.values()) {
    if (entry.pr === issuePr) continue;
    const at = Date.parse(entry.merged_at);
    if (fixAt !== null && Number.isFinite(at) && Math.abs(fixAt - at) < FIX_WINDOW_MS) continue;
    if (defectIsSource && entry.files.length && entry.files.every(isNonCode)) continue;
    const hit = pathsHit(entry.files, paths);
    if (!hit.length) continue;
    ranked.push({ pr: entry.pr, title: entry.title, merged_at: entry.merged_at, paths_hit: hit, score: hit.length });
  }
  ranked.sort((a, b) => b.score - a.score || Date.parse(b.merged_at) - Date.parse(a.merged_at) || b.pr - a.pr);
  return ranked.slice(0, limit);
}

/**
 * Read-only git history for `paths` on `ref`. Returns `attribute` results. Paths that are not in the tree are
 * dropped, and with no resolvable path the answer is `[]` without touching history.
 */
export function candidates({ repoDir, ref = 'origin/main', paths = [], issuePr = null, defectIsSource, fixMergedAt = null, now = Date.now(), limit = MAX_CANDIDATES }) {
  const resolved = paths.filter((p) => !p.includes('..') && existsIn(repoDir, p));
  if (!resolved.length) return { candidates: [], searched: [] };
  const git = (argv) => execFileSync('git', ['-C', repoDir, ...argv], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const log = git(['log', ref, '--first-parent', '--format=%x1e%H%x1f%s%x1f%cI', '-n', '400', '--', ...resolved]);
  const commits = [];
  for (const rec of log.split('\x1e').filter(Boolean)) {
    const [sha, subject, merged_at] = rec.trim().split('\x1f');
    const files = git(['show', '--first-parent', '-m', '--name-only', '--format=', sha]).split('\n').filter(Boolean);
    commits.push({ sha, subject, merged_at, files });
  }
  const ranked = attribute({ commits, paths: resolved, issuePr, defectIsSource, fixMergedAt, now, limit });
  return { candidates: ranked, searched: resolved };
}

function existsIn(repoDir, p) {
  const full = join(repoDir, normalize(p));
  return existsSync(full) && (statSync(full).isDirectory() || statSync(full).isFile()) && !normalize(p).startsWith(`..${sep}`);
}

/**
 * Miss tag from two readable sides. `coder`: the culprit's brief covered the behaviour and its tests did not
 * exercise it, or it changed behaviour with no test. `reviewer`: one of the four blocking reasons held and the
 * factory reviews did not raise it. A side that cannot be read (null) makes the tag `unknown`. Never default to coder.
 */
export function missTag({ criterionCovers = null, testExercises = null, noTestForChange = false, blocking = null, reviewRaised = null } = {}) {
  let coder;
  if (noTestForChange === true) coder = true;
  else if (criterionCovers === null || testExercises === null || noTestForChange === null) coder = null;
  else coder = criterionCovers === true && testExercises === false;
  const reviewer = blocking === null || reviewRaised === null ? null : blocking === true && reviewRaised === false;
  if (coder === null || reviewer === null) return 'unknown';
  if (coder && reviewer) return 'both';
  if (coder) return 'coder';
  if (reviewer) return 'reviewer';
  return 'unknown';
}

/**
 * A `/escape` reply from a human with write access. Returns `{outcome, text}` or null. `edit` needs wording.
 */
export function parseEscapeReply(body = '') {
  const m = /^\/escape\s+(accept|edit|discard)\b([\s\S]*)$/i.exec(body.trim());
  if (!m) return null;
  const outcome = { accept: 'accepted', edit: 'edited', discard: 'discarded' }[m[1].toLowerCase()];
  const text = m[2].trim();
  if (outcome === 'edited' && !text) return null;
  return { outcome, text: outcome === 'edited' ? text : '' };
}

const WRITE_ROLES = ['write', 'maintain', 'admin'];

/**
 * The latest valid `/escape` reply. Only comments from a human (not a bot) whose permission is write or above
 * count. `comments` are `{id, body, login, type, permission, created_at}`; the newest valid one wins.
 */
export function latestEscapeReply(comments = [], { botLogin = null } = {}) {
  let best = null;
  for (const c of comments) {
    if (c.type === 'Bot' || (botLogin && c.login === botLogin)) continue;
    if (!WRITE_ROLES.includes(c.permission)) continue;
    const reply = parseEscapeReply(c.body ?? '');
    if (!reply) continue;
    if (!best || Date.parse(c.created_at) >= Date.parse(best.created_at)) best = { ...reply, id: c.id, login: c.login, created_at: c.created_at };
  }
  return best;
}

/** Distinct test names a proposal names: `SkidPatrol.<Module>...` and `tests/*.test.mjs` cases. */
export function testsNamed(proposal = '') {
  const names = new Set([
    ...[...proposal.matchAll(/SkidPatrol\.[A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)+/g)].map((m) => m[0]),
    ...[...proposal.matchAll(/tests\/[A-Za-z0-9_.-]+\.test\.mjs/g)].map((m) => m[0]),
  ]);
  return [...names];
}

/** A proposal is valid when it is a string within the length cap and names at most one test. */
export function proposalProblem(proposal) {
  if (typeof proposal !== 'string' || !proposal.trim()) return 'empty proposal';
  if (proposal.length > MAX_PROPOSAL) return `proposal over ${MAX_PROPOSAL} characters`;
  if (testsNamed(proposal).length > 1) return 'proposal names more than one test';
  return null;
}

export const proposalHash = (proposal) => createHash('sha256').update(proposal ?? '').digest('hex').slice(0, 12);

/**
 * The escape decision triage's output is checked against. `escape.pr` must be one the helper returned; a bad
 * PR or a bad proposal degrades to the no-candidate result (`pr: null`, `miss: unknown`).
 */
export function checkEscape(escape, candidateList = []) {
  const none = { pr: null, confidence: null, proposal: '', miss: 'unknown', miss_reason: 'no merged PR clearly owns this', degraded: false };
  if (!escape || typeof escape !== 'object') return none;
  const pr = escape.pr ?? null;
  if (pr === null) return none;
  if (!candidateList.some((c) => c.pr === pr)) return { ...none, degraded: true, miss_reason: 'proposed PR was not a candidate' };
  if (proposalProblem(escape.proposal)) return { ...none, degraded: true, miss_reason: proposalProblem(escape.proposal) };
  const miss = MISS_TAGS.includes(escape.miss) ? escape.miss : 'unknown';
  return {
    pr,
    confidence: escape.confidence === 'high' ? 'high' : 'low',
    proposal: escape.proposal.trim(),
    miss,
    miss_reason: String(escape.miss_reason ?? '').split('\n')[0].slice(0, 300),
    degraded: false,
  };
}

const marker = (data) => `<!-- ${ESCAPE_TAG} ${JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e')} -->`;

/**
 * The `## Escape check (proposal)` comment body (unsigned; the apply step adds the footer). With no PR it says
 * no PR owns the defect, lists the paths searched and proposes nothing.
 */
export function renderEscapeComment({ issue, check, candidate = null, searched = [] }) {
  if (!check || check.pr === null) {
    const lines = [
      '## Escape check (proposal)',
      '',
      'No merged PR clearly owns this; the touched paths have no recent history.',
      '',
      `Paths searched: ${searched.length ? searched.map((p) => `\`${p}\``).join(', ') : 'none resolved in the tree'}`,
      '',
      'Nothing is proposed. Reply `/escape discard` to close this check.',
    ];
    return `${lines.join('\n')}\n\n${marker({ issue, pr: null, miss: 'unknown', outcome: 'none' })}`;
  }
  const hash = proposalHash(check.proposal);
  const lines = [
    '## Escape check (proposal)',
    '',
    `Likely escape: #${check.pr}${candidate?.title ? ` ${candidate.title}` : ''} (${candidate?.merged_at ?? 'merged'}), confidence ${check.confidence}.`,
    `Paths hit: ${(candidate?.paths_hit ?? []).map((p) => `\`${p}\``).join(', ') || 'none'}.`,
    '',
    'Proposed test or playtest step (one):',
    '',
    check.proposal,
    '',
    `Miss: **${check.miss}**. ${check.miss_reason}`,
    '',
    '👤 **You:** reply `/escape accept`, `/escape edit <your wording>` or `/escape discard`. Nothing is filed for you.',
  ];
  return `${lines.join('\n')}\n\n${marker({ issue, pr: check.pr, miss: check.miss, proposal_sha: hash })}`;
}

/** Upsert one escape entry on a scorecard ledger, keyed by issue. The latest write wins. */
export function upsertEscape(ledger, entry) {
  const escapes = (ledger.escapes ?? []).filter((e) => e.issue !== entry.issue);
  return { ...ledger, escapes: [...escapes, entry] };
}
