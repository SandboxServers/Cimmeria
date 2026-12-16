// The docs batch: the watermark, what counts as a code change, when docs-keeper runs, and what its
// pull request may touch. Pure: the CLI reads git and GitHub and passes the facts in.

import { DOCS_BRANCH, DOCS_WATERMARK, DOCS_PR_THRESHOLD, DOCS_MAX_AGE_DAYS, DOCS_FIRST_RUN_DAYS } from './config.mjs';

const DAY_MS = 86400000;

/** The SHA in the watermark file: exactly one full 40-character lowercase SHA, then an optional newline. Else null. */
export function parseWatermark(text) {
  if (typeof text !== 'string') return null;
  const m = /^([0-9a-f]{40})\r?\n?$/.exec(text);
  return m ? m[1] : null;
}

/** Paths a docs batch may change, and that do not count as code: docs/, CLAUDE.md and the watermark. */
export const isDocsOnlyPath = (f) => /^docs\//.test(f) || f === 'CLAUDE.md' || f === DOCS_WATERMARK;

/** A merged pull request is a code PR when it changed at least one path outside the docs batch's own paths. */
export const isCodePr = (files) => Array.isArray(files) && files.some((f) => !isDocsOnlyPath(f));

/** Paths docs-keeper never writes, even though they sit under docs/: story data and the story-side folders. */
const REFUSED_DIRS = [/^Content\/Data\/Story\//, /^docs\/story\//, /^docs\/art-briefs\//, /^docs\/originality\//];
/** Binary files: git holds text only, so a binary (art, audio, Unreal assets) never goes in a docs pull request. */
const BINARY = /\.(png|jpe?g|gif|webp|bmp|tga|tiff?|ico|psd|pdf|wav|mp3|ogg|flac|mp4|webm|mov|zip|gz|tar|bin|ttf|otf|woff2?|exr|hdr|fbx|glb|uasset|umap|ubulk|uexp|ufont)$/i;

/**
 * The paths in `files` that a docs batch may not change, in order. Empty means the change is allowed. A path
 * is refused when it is outside docs/, CLAUDE.md and the watermark, is story data, is binary, or tries to escape
 * the tree (`..`, an absolute path, a backslash).
 */
export function docsPathViolations(files) {
  const bad = [];
  for (const f of Array.isArray(files) ? files : []) {
    if (typeof f !== 'string' || !f || f.startsWith('/') || f.includes('\\') || f.split('/').includes('..')) { bad.push(String(f)); continue; }
    if (!isDocsOnlyPath(f) || REFUSED_DIRS.some((re) => re.test(f)) || BINARY.test(f)) bad.push(f);
  }
  return [...new Set(bad)];
}

/**
 * Why the watermark file's content is wrong for this docs pull request, or null when it is right: it must hold
 * exactly the SHA the run diffed main to (`expected`), and that SHA must be a full SHA.
 */
export function watermarkProblem(text, expected) {
  if (parseWatermark(expected) == null) return `the result names no valid watermark SHA (${String(expected).slice(0, 60)})`;
  if (text == null) return `${DOCS_WATERMARK} is missing`;
  const sha = parseWatermark(text);
  if (sha == null) return `${DOCS_WATERMARK} must hold one 40-character SHA and nothing else`;
  if (sha !== expected) return `${DOCS_WATERMARK} holds ${sha.slice(0, 12)}, not the diffed main SHA ${expected.slice(0, 12)}`;
  return null;
}

/** Days between an ISO date and now (a Date or ISO string), or null when either is not a date. */
export function watermarkAgeDays(setAt, now = new Date()) {
  const t = Date.parse(setAt);
  const n = now instanceof Date ? now.getTime() : Date.parse(now);
  if (!Number.isFinite(t) || !Number.isFinite(n)) return null;
  return Math.max(0, (n - t) / DAY_MS);
}

/**
 * The first-run base: the merge commit of the newest merged pull request within `days` days, or null. Changes
 * merged before that pull request are not in the first run; the docs pull request body says so.
 * `mergedPrs`: [{ number, mergedAt, mergeCommitSha }].
 */
export function firstRunBase({ mergedPrs = [], now = new Date(), days = DOCS_FIRST_RUN_DAYS } = {}) {
  const n = now instanceof Date ? now.getTime() : Date.parse(now);
  let best = null;
  for (const pr of mergedPrs) {
    const t = Date.parse(pr?.mergedAt);
    if (!Number.isFinite(t) || n - t > days * DAY_MS || t > n) continue;
    if (!/^[0-9a-f]{40}$/.test(pr.mergeCommitSha ?? '')) continue;
    if (!best || t > best.t) best = { number: pr.number, sha: pr.mergeCommitSha, t };
  }
  return best ? { number: best.number, sha: best.sha, mergedAt: new Date(best.t).toISOString() } : null;
}

/**
 * Where the docs diff starts. A valid watermark that is reachable is the base (`mode: 'watermark'`). A missing,
 * malformed or unreachable watermark takes the bounded first run (`mode: 'first-run'`). With no merged pull request
 * in the window there is nothing to diff (`mode: 'none'`, base null). It never diffs from the repo root.
 * `reachable` must be true for a watermark to count; it defaults to false, so the bounded path is the fallback.
 */
export function resolveDocsBase({ watermarkText, reachable = false, mergedPrs = [], now = new Date() } = {}) {
  const sha = parseWatermark(watermarkText);
  if (sha && reachable === true) return { mode: 'watermark', base: sha, reason: `watermark ${sha.slice(0, 12)}` };
  const why = sha ? 'watermark is unreachable' : 'watermark is missing or malformed';
  const first = firstRunBase({ mergedPrs, now });
  if (!first) return { mode: 'none', base: null, reason: `${why}, and no pull request merged in the last ${DOCS_FIRST_RUN_DAYS} days; nothing to diff` };
  return { mode: 'first-run', base: first.sha, reason: `${why}; first run from the merge of #${first.number}`, firstRunFrom: first.number };
}

/**
 * Should the docs batch run now? `mergedSince`: [{ number, files }], the pull requests merged to main since the
 * watermark. `openDocsPr`: the number of an open factory/docs pull request, or null. Returns { wake, reason, codePrs }.
 * - An open docs pull request always wins: nothing wakes, and the backlog waits for it to merge or close.
 * - A changed milestone wakes it, even with no code PRs.
 * - No code PRs and no milestone change: nothing changed, no model call.
 * - At least `threshold` code PRs wake it. So does at least one code PR when the watermark is `maxAgeDays` old
 *   (or older), or is missing or malformed (`watermarkValid: false`).
 */
export function docsTrigger({ mergedSince = [], milestoneChanged = false, openDocsPr = null, ageDays = null, watermarkValid = true, threshold = DOCS_PR_THRESHOLD, maxAgeDays = DOCS_MAX_AGE_DAYS } = {}) {
  if (openDocsPr != null) return { wake: false, reason: `pull request #${openDocsPr} from ${DOCS_BRANCH} is open; the backlog waits for it to merge or close`, codePrs: 0 };
  const codePrs = mergedSince.filter((p) => isCodePr(p.files)).length;
  if (milestoneChanged) return { wake: true, reason: 'the milestone changed', codePrs };
  if (codePrs === 0) return { wake: false, reason: 'nothing changed: no code pull request merged since the watermark and the milestone is the same', codePrs };
  if (codePrs >= threshold) return { wake: true, reason: `${codePrs} code pull requests merged since the watermark (threshold ${threshold})`, codePrs };
  const stale = !watermarkValid || (ageDays != null && ageDays >= maxAgeDays);
  if (stale) return { wake: true, reason: watermarkValid ? `the watermark is ${Math.floor(ageDays)} days old and ${codePrs} code pull request(s) merged since` : `the watermark is missing or malformed and ${codePrs} code pull request(s) merged since`, codePrs };
  return { wake: false, reason: `${codePrs} code pull request(s) since the watermark, below ${threshold}, and the watermark is recent`, codePrs };
}

/**
 * Does the code reviewer's docs hint apply to this pull request? Silent on the docs batch's own pull request, on
 * a pull request with no files, on docs-only changes, and on any pull request that already touches docs/ or CLAUDE.md.
 */
export function docsHintApplies({ files = [], headRef = '' } = {}) {
  if (headRef === DOCS_BRANCH) return false;
  const list = (Array.isArray(files) ? files : []).filter((f) => typeof f === 'string' && f);
  if (!list.length) return false;
  return !list.some((f) => /^docs\//.test(f) || f === 'CLAUDE.md');
}
