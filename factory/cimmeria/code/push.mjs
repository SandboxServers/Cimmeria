// The push step (R4-11). It gates a patch, then creates its commit and moves the factory branch through the Git data
// API. The push App has no Issues permission, so the issue check is its own subcommand (`check`) that runs with the
// read-only workflow token. Nothing here names refs/heads/main as a target, and force is never true.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inputHash } from '../approval.mjs';
import { setOutput } from '../../commands/shared.mjs';
import { codeClient, rawClient } from './client.mjs';
import { gateChange, parseNumstat, parseRaw } from './change-gate.mjs';
import { LANE, laneRefusal } from './lane.mjs';
import { orStop } from './live.mjs';
import { safeText } from './status.mjs';
import { buildTree, gitPlain } from './tree.mjs';

const SHA = /^[0-9a-f]{40}$/;
const CONCURRENCY = 4;
const MAX_STOPS = 20;
const TITLE_MAX = 72;
// Control, format and line or paragraph separator characters: none may reach a commit subject. Format characters
// include U+202E and the like. safeText runs after this removal, because its U+200B breakers are format characters too.
const CONTROL = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;
const ROUNDS = [0, 1, 2];

/** refuse: a stop as { ok: false, code, detail }. */
const refuse = (code, detail) => ({ ok: false, code, detail: String(detail ?? '') });

/** oneLine: a stop's detail text with line breaks turned into spaces, so each stop stays on one line. */
const oneLine = (text) => String(text ?? '').replace(/[\r\n]+/g, ' ');

/** eachLimited: run fn for every item, at most `limit` at a time. It rejects on the first error. */
async function eachLimited(items, limit, fn) {
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const item = items[next];
      next += 1;
      await fn(item);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

/**
 * commitMessage: the subject is the result's title with control and format characters removed, its mentions and closing
 * keywords broken (safeText), its square brackets turned into round ones (so no CI skip marker survives), and cut to 72
 * characters. Then a blank line and the two trailers. A title cannot start a new trailer, because no line break survives.
 */
export function commitMessage({ title, issue, runId }) {
  const text = typeof title === 'string' ? title : '';
  const safe = safeText(text.replace(CONTROL, ''), 500).replace(/\[/g, '(').replace(/\]/g, ')').trim();
  const subject = Array.from(safe).slice(0, TITLE_MAX).join('').trim();
  return `${subject || `Factory change for issue #${issue}`}\n\nIssue: #${issue}\nFactory-Run: ${runId}\n`;
}

/** branchHead: the sha of the factory branch, or null when GitHub says it does not exist (404). */
async function branchHead(gh, branch) {
  try {
    const ref = await gh.req('GET', `/repos/{repo}/git/ref/heads/${branch}`);
    return ref?.object?.sha ?? '';
  } catch (err) {
    if (err?.status === 404) return null;
    throw err;
  }
}

/**
 * pushChange: gate the patch, then create its commit and move the branch. Returns { ok: true, pushed } or
 * { ok: false, code, detail }. Every refusal before step 4 happens before any write. A throw is a broken environment.
 * `env` is the environment the lane switch reads (process.env by default).
 */
export async function pushChange({
  gh, repoDir, brief, patchFile, result, round, previousHead, lane = LANE, env = process.env,
}) {
  const refused = laneRefusal(env, lane);
  if (refused) return refuse(refused.code, refused.reason);

  const built = buildTree({ repoDir, baseSha: brief.base_sha, patchFile });
  if (!built.ok) return refuse(built.code, built.detail);

  const records = parseRaw(built.raw);
  const gate = gateChange({ raw: records, numstat: parseNumstat(built.numstat) }, { caps: lane.caps });
  if (!gate.ok) {
    const detail = gate.stops.slice(0, MAX_STOPS).map((s) => `${s.code}: ${oneLine(s.detail)}`).join('\n');
    return refuse(gate.stops[0].code, detail);
  }

  if (round > 0 && !SHA.test(previousHead ?? '')) throw new Error('pushChange: a later round needs previousHead');
  const expected = round > 0 ? previousHead : (brief.prior?.head_sha ?? null);
  if (round === 0 && brief.prior && !SHA.test(brief.prior.head_sha ?? '')) {
    throw new Error('pushChange: brief.prior.head_sha is not a commit sha');
  }
  const branch = brief.branch;
  const head = await branchHead(gh, branch);
  if (expected === null ? head !== null : head !== expected) {
    return refuse('BRANCH_MOVED', `branch ${branch} is ${head ?? 'missing'}, expected ${expected ?? 'no branch'}`);
  }

  // Every added or modified blob must be the one the factory hashed: GitHub returns the same sha or nothing is written.
  let blobMismatch = null;
  await eachLimited(records.filter((r) => r.status !== 'D'), CONCURRENCY, async (r) => {
    const content = gitPlain(repoDir, ['cat-file', 'blob', r.sha], { buffer: true });
    const made = await gh.req('POST', '/repos/{repo}/git/blobs', { content: content.toString('base64'), encoding: 'base64' });
    if (made?.sha !== r.sha) blobMismatch ??= r.path;
  });
  if (blobMismatch !== null) return refuse('TREE_MISMATCH', `blob for ${oneLine(blobMismatch)} differs`);

  const baseTree = gitPlain(repoDir, ['rev-parse', `${brief.base_sha}^{tree}`]).trim();
  const entries = records.map((r) => (r.status === 'D'
    ? { path: r.path, mode: r.oldMode, type: 'blob', sha: null }
    : { path: r.path, mode: r.newMode, type: 'blob', sha: r.sha }));
  const madeTree = await gh.req('POST', '/repos/{repo}/git/trees', { base_tree: baseTree, tree: entries });
  if (madeTree?.sha !== built.tree) return refuse('TREE_MISMATCH', `tree is ${madeTree?.sha ?? 'missing'}, expected ${built.tree}`);

  const parents = round > 0 ? [previousHead] : (brief.prior ? [brief.prior.head_sha, brief.base_sha] : [brief.base_sha]);
  const message = commitMessage({ title: result.title, issue: brief.issue, runId: brief.run_id });
  const commit = await gh.req('POST', '/repos/{repo}/git/commits', { message, tree: built.tree, parents });
  if (!SHA.test(commit?.sha ?? '')) throw new Error('GitHub gave no commit sha');

  try {
    if (expected === null) {
      await gh.req('POST', '/repos/{repo}/git/refs', { ref: `refs/heads/${branch}`, sha: commit.sha });
    } else {
      await gh.req('PATCH', `/repos/{repo}/git/refs/heads/${branch}`, { sha: commit.sha, force: false });
    }
  } catch (err) {
    if (err?.status === 422) return refuse('BRANCH_MOVED', `branch ${branch} would not move to the new commit`);
    throw err;
  }

  const pushed = {
    head_sha: commit.sha, tree_sha: built.tree, files: gate.files, lines: gate.lines, sensitive: gate.sensitive,
  };
  return { ok: true, pushed };
}

/**
 * issueUnchanged: true when the issue is open and its text still has the brief's hash. A failed read is false.
 * `raw` is the read-only client; the issue number comes from the brief.
 */
export async function issueUnchanged({ raw, brief }) {
  if (!Number.isSafeInteger(brief?.issue)) return false;
  try {
    const issue = await raw.req('GET', `/repos/{repo}/issues/${brief.issue}`);
    return issue?.state === 'open' && inputHash(issue.body, issue.title) === brief.input_hash;
  } catch {
    return false;
  }
}

/** readJson: a JSON file from an artifact folder. Throws when it is missing or unreadable (a broken workflow). */
function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

/** writeJson: a JSON file with a final newline, the folder made first. */
function writeJson(file, value) {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

/**
 * runStep: one push subcommand. `check` decides whether the issue is still the one the brief hashed. `push` gates and
 * pushes the round's patch. `root` is the folder of the downloaded artifacts (code-brief, code-r<k>, push-r<k>).
 * Returns the outputs { state, code, head_sha? } and writes pushed.json or stop.json into push-r<round>.
 */
export async function runStep({ mode, raw, env, root, round, repoDir, lane = LANE }) {
  // A stop writes stop.json first: the upload step fails when the folder is empty.
  const stopWith = (code, detail) => {
    writeJson(join(root, `push-r${round}`, 'stop.json'), { code, detail });
    return { state: 'stop', code };
  };
  const refused = laneRefusal(env, lane);
  if (refused) return stopWith(refused.code, refused.reason);
  const brief = readJson(join(root, 'code-brief', 'brief.json'));

  if (mode === 'check') {
    const unchanged = await issueUnchanged({ raw, brief });
    if (unchanged) return { state: 'done', code: '' };
    return stopWith('ISSUE_CHANGED', '');
  }

  const outDir = join(root, `push-r${round}`);
  const codeDir = join(root, `code-r${round}`);
  const result = readJson(join(codeDir, 'result.json'));
  const previousHead = round > 0 ? readJson(join(root, `push-r${round - 1}`, 'pushed.json')).head_sha : undefined;
  const gh = codeClient(raw, 'push', { branch: brief.branch });
  const outcome = await orStop(
    () => pushChange({ gh, repoDir, brief, patchFile: join(codeDir, 'changes.patch'), result, round, previousHead, lane, env }),
    (stop) => { console.error(`factory: push: ${stop.message}`); return { ok: false, code: stop.code, detail: stop.reason }; },
  );
  if (!outcome.ok) return stopWith(outcome.code, outcome.detail);
  writeJson(join(outDir, 'pushed.json'), outcome.pushed);
  return { state: 'done', code: '', head_sha: outcome.pushed.head_sha };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2];
  const round = Number(process.env.FACTORY_ROUND ?? '0');
  if (!['check', 'push'].includes(mode) || !ROUNDS.includes(round)) {
    console.error('usage: push.mjs check|push, with FACTORY_ROUND 0, 1 or 2');
    process.exitCode = 1;
  } else {
    runStep({
      mode,
      raw: rawClient(),
      env: process.env,
      root: process.env.FACTORY_ARTIFACTS ?? process.cwd(),
      round,
      repoDir: process.env.GITHUB_WORKSPACE ?? process.cwd(),
    }).then((out) => {
      for (const [name, value] of Object.entries(out)) setOutput(name, value);
    }, (err) => {
      console.error(err.message);
      process.exitCode = 1;
    });
  }
}
