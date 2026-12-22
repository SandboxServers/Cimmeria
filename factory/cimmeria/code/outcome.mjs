// The outcome of one code lane round: whether the change is ready, goes back for another
// round, or stops. It posts the round's pull request comment, updates the status comment,
// writes the feedback for the next round, and says on the status comment why a build stopped.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { LANE, laneRefusal, stopText } from './lane.mjs';
import { orStop } from './live.mjs';
import { gradeContract } from './criteria.mjs';
import { cleanText, renderStatus } from './status.mjs';
import { codeClient, rawClient } from './client.mjs';
import { args, readJson, runUrlOf, setOutput } from '../../commands/shared.mjs';

const LOG_LIMIT = 60000;
const TEXT_LIMIT = 4000;
const FINDING_LIMIT = 1000;
const CELL_LIMIT = 500;
/** The evidence of a criterion the review left out. */
const MISSING_EVIDENCE = 'The reviewer gave no answer for this one. Check it yourself and say how.';
/** The word for each graded status in the contract table. */
const RESULT_WORD = { met: 'met', not_met: 'not met', cannot_check: 'a person must check', missing: 'no answer' };

const stop = (code) => ({ outcome: 'stopped', code });
const hasBlocking = (review) => Array.isArray(review.comments) && review.comments.some((c) => c?.severity === 'blocking');
const HASH = /^[0-9a-f]{64}$/;

/** The SHA-256 of a file's bytes as 64 hex characters, or null when the file cannot be read. */
export function fileHash(path) {
  try {
    return createHash('sha256').update(readFileSync(path)).digest('hex');
  } catch {
    return null;
  }
}

/** The run.json in `dir` as an object, or null when it is missing, unparsable or not an object. */
function runOf(dir) {
  try {
    const run = JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8'));
    return run && typeof run === 'object' ? run : null;
  } catch {
    return null;
  }
}

/**
 * handoffCheck: whether both runs read this round's files. With a review, both run.json files must hold the brief hash
 * computed here, and the reviewer's must hold the patch hash computed here. Returns 'BAD_HANDOFF' on a difference or a
 * missing hash, and logs which check failed, else null.
 */
export function handoffCheck({ review, briefHash, patchHash, codeRun, reviewRun }) {
  if (!review) return null;
  const same = (got, want) => typeof want === 'string' && HASH.test(want) && got === want;
  let failed = null;
  if (!same(codeRun?.inputs?.brief, briefHash)) failed = 'the brief hash of the implementer differs or is missing';
  else if (!same(reviewRun?.inputs?.brief, briefHash)) failed = 'the brief hash of the reviewer differs or is missing';
  else if (!same(reviewRun?.inputs?.patch, patchHash)) failed = 'the patch hash of the reviewer differs or is missing';
  if (failed === null) return null;
  console.error(`factory: outcome: handoff check failed: ${failed}`);
  return 'BAD_HANDOFF';
}

/** The round's build line: the plan (when there is one), the patch, and the patch the review read, each in 12 characters. */
function builtLine({ plan, patchHash, reviewedHash }) {
  const short = (hash) => (typeof hash === 'string' && HASH.test(hash) ? hash.slice(0, 12) : 'none');
  const parts = [];
  if (plan !== null && plan !== undefined) parts.push(`plan ${short(plan.sha)}`);
  parts.push(`patch ${short(patchHash)}`);
  if (reviewedHash !== undefined) parts.push(`reviewed patch ${short(reviewedHash)}`);
  return `Built from ${parts.join(', ')}.`;
}

/**
 * The graded row of each criterion, in order. A criterion the review left out gets the missing-answer evidence.
 * @returns {{ id: string, text: string, status: string, evidence: string }[]}
 */
function gradeRows(criteria, contract) {
  return gradeContract(criteria ?? [], contract).rows.map((row) => (
    row.status === 'missing' ? { ...row, evidence: MISSING_EVIDENCE } : row
  ));
}

/**
 * Decides a round's outcome. The first matching row wins: a CI timeout or a partial CI run stops
 * the build; a missing review is a model failure; a brief with no criteria is a bad handoff; a passing
 * review with no blocking finding, green CI and every criterion graded met or left for a person to check
 * is ready; anything else goes back for another round until the rounds run out.
 * A handoff code from handoffCheck stops the build before the criteria are read.
 * @param {{ review?: object | null, ci?: object | null, round: number, fixRounds: number, criteria?: object[], handoff?: string | null }} input
 * @returns {{ outcome: 'ready' | 'changes' | 'stopped', code?: string }}
 */
export function decide({ review, ci, round, fixRounds, criteria, handoff = null }) {
  const state = ci?.state;
  if (state === 'timeout') return stop('CI_TIMEOUT');
  if (state === 'not_full') return stop('CI_NOT_FULL');
  if (!review) return stop('MODEL_FAILED');
  if (handoff) return stop(handoff);
  if (!Array.isArray(criteria) || criteria.length === 0) return stop('BAD_HANDOFF');
  const grade = gradeContract(criteria, review.contract);
  if (review.verdict === 'pass' && !hasBlocking(review) && state === 'green' && grade.ok) return { outcome: 'ready' };
  if (round < fixRounds) return { outcome: 'changes' };
  return stop('ROUNDS_EXHAUSTED');
}

/**
 * The feedback for the next round. Nits are left out; the CI log keeps its last characters; `criteria` holds
 * only the criteria the review did not meet (or did not answer).
 * @param {{ round: number, review?: object | null, ci?: object | null, log?: unknown, criteria?: object[] }} input
 * @returns {{ round: number, review: object | null, ci: { state: string | null, failed_jobs: unknown[], log: string }, criteria: object[] }}
 */
export function makeFeedback({ round, review, ci, log, criteria }) {
  const text = String(log ?? '');
  const tail = text.length > LOG_LIMIT ? text.slice(-LOG_LIMIT).replace(/^[\uDC00-\uDFFF]/, '') : text;
  const runs = Array.isArray(ci?.runs) ? ci.runs : [];
  const name = (id) => {
    const run = runs.find((r) => r?.id === id);
    return run?.path ? `${run.path} (run ${id})` : String(id);
  };
  return {
    round,
    review: review
      ? {
        verdict: review.verdict,
        summary_markdown: review.summary_markdown,
        comments: (Array.isArray(review.comments) ? review.comments : []).filter((c) => c?.severity === 'blocking'),
      }
      : null,
    ci: { state: ci?.state ?? null, failed_jobs: Array.isArray(ci?.failed) ? ci.failed.map(name) : [], log: tail },
    criteria: gradeRows(criteria, review?.contract).filter((row) => row.status === 'not_met' || row.status === 'missing'),
  };
}

/** The file at `path` read by `read`, or `fallback` when no path was given or the file is absent. */
export function readOptional(path, fallback, read = readJson) {
  return typeof path === 'string' && existsSync(path) ? read(path) : fallback;
}

/** Model text on one line, with table and code-span characters removed. */
const inline = (text, max) => cleanText(text, max).replace(/[\r\n]+/g, ' ').replace(/\|/g, '\\|').replace(/`/g, "'");

/** The pull request comment for one round: verdict, contract table, findings, and the CI result. */
function roundComment({ gh, round, decision, review, ci, runUrl, criteria, built }) {
  const lines = [`**Factory build, round ${round + 1}**`, ''];
  // The person-check list and the closing line go after the findings, in their own cut, so they stay in the comment.
  const closing = [];
  if (decision.outcome === 'ready') lines.push('The review passes and the checks are green.');
  else if (decision.outcome === 'changes') lines.push('Changes are needed. The next round will fix the unmet criteria, the findings and the failed checks.');
  else lines.push(`The build stopped: ${decision.code}. ${stopText(decision.code)}`);
  if (review) {
    lines.push('', `Review: ${inline(review.verdict, 20)}`);
    if (review.summary_markdown) lines.push('', cleanText(review.summary_markdown, TEXT_LIMIT));
    const rows = gradeRows(criteria, review.contract);
    if (rows.length) {
      // The lines are cut at TEXT_LIMIT * 3 with the table in them, so the rows share a budget of 3,000 characters.
      const cell = Math.min(CELL_LIMIT, Math.floor(3000 / rows.length));
      lines.push('', '| No. | Criterion | Result | Evidence |', '|---|---|---|---|');
      for (const row of rows) {
        lines.push(`| ${inline(row.id, 20)} | ${inline(row.text, cell)} | ${RESULT_WORD[row.status]} | ${inline(row.evidence, cell)} |`);
      }
    }
    const findings = Array.isArray(review.comments) ? review.comments : [];
    for (const f of findings) {
      const at = `${inline(f?.path, 200).replace(/\s/g, '')}:${Number.isSafeInteger(f?.line) ? f.line : 0}`;
      lines.push(`- \`${at}\` (${inline(f?.severity, 20)}) ${inline(f?.body, FINDING_LIMIT)}`);
    }
    const toCheck = rows.filter((row) => row.status === 'cannot_check');
    if (decision.outcome === 'ready' && toCheck.length) {
      closing.push('', '**A person must check before merging:**');
      for (const row of toCheck) closing.push(`- ${inline(row.id, 20)}: ${inline(row.text, CELL_LIMIT)}`);
    }
    if (decision.outcome === 'ready') closing.push('', 'When this is merged and every item is checked, close this issue by hand.');
  } else {
    lines.push('', 'No review was returned for this round.');
  }
  // The CI lines go last and are cut on their own, so a long review cannot push them out of the comment.
  const tail = ['', `CI: ${inline(ci?.state, 20)}`];
  const base = process.env.GITHUB_SERVER_URL ?? 'https://github.com';
  for (const run of Array.isArray(ci?.runs) ? ci.runs : []) {
    if (!Number.isSafeInteger(run?.id)) continue;
    tail.push(`- ${inline(run.conclusion, 40)}: ${base}/${gh.repo}/actions/runs/${run.id}`);
  }
  if (runUrl) tail.push('', `Run log: ${runUrl}`);
  // The build line ends the comment, after the CI lines.
  return [
    cleanText(lines.join('\n'), TEXT_LIMIT * 3),
    cleanText(closing.join('\n'), TEXT_LIMIT * 4),
    cleanText(tail.join('\n'), TEXT_LIMIT),
    built ?? '',
  ].filter((part) => part !== '').join('\n');
}

/**
 * Closes one round: posts the pull request comment, edits the status comment to ready, stopped, or
 * running with the next round, and writes feedback.json into `outDir`. Returns the decision.
 * The criteria are `brief.criteria`. `files` names the round's inputs on disk: `briefFile`, the implementer's
 * output folder `codeDir` (changes.patch and run.json) and the reviewer's output folder `reviewDir` (run.json).
 * @param {{ gh: object, brief: object, round: number, pr: number, review?: object | null, ci?: object | null, log?: unknown, outDir: string, fixRounds?: number, runUrl?: string, files?: { briefFile?: string, codeDir?: string, reviewDir?: string } }} input
 */
export async function finishRound({ gh, brief, round, pr, review, ci, log, outDir, fixRounds = LANE.fixRounds, runUrl = runUrlOf(), files = {} }) {
  const criteria = brief.criteria;
  const patchHash = fileHash(files.codeDir === undefined ? undefined : join(files.codeDir, 'changes.patch'));
  const codeRun = files.codeDir === undefined ? null : runOf(files.codeDir);
  const reviewRun = review && files.reviewDir !== undefined ? runOf(files.reviewDir) : null;
  const handoff = handoffCheck({ review, briefHash: fileHash(files.briefFile), patchHash, codeRun, reviewRun });
  const decision = decide({ review, ci, round, fixRounds, criteria, handoff });
  const built = builtLine({ plan: brief.plan, patchHash, reviewedHash: review ? (reviewRun?.inputs?.patch ?? null) : undefined });
  await gh.req('POST', `/repos/{repo}/issues/${pr}/comments`, {
    body: roundComment({ gh, round, decision, review, ci, runUrl, criteria, built }),
  });
  const next = decision.outcome === 'changes' ? round + 1 : round;
  const state = decision.outcome === 'changes' ? 'running' : decision.outcome;
  const text = decision.outcome === 'stopped' ? stopText(decision.code) : undefined;
  const fields = { issue: brief.issue, gen: brief.generation, run: brief.run_id, state, round: next, pr };
  await gh.req('PATCH', `/repos/{repo}/issues/comments/${brief.status_id}`, {
    body: renderStatus(fields, { text, runUrl }),
  });
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'feedback.json'), `${JSON.stringify(makeFeedback({ round, review, ci, log, criteria }), null, 2)}\n`);
  return decision;
}

/**
 * The text of a stopped status comment: the code, its sentence and how to go on, then what was blocked, or which
 * gate paths and codes stopped the push. The way to go on comes first, so a cut at the limit never loses it.
 */
function stopLines({ code, detail, result }) {
  const lines = [`Stop code: ${code}. ${stopText(code)}`, '', 'To go on, fix the issue text, then remove and add `factory:build`.'];
  if (code === 'MODEL_BLOCKED') {
    if (result?.blocked_reason) lines.push('', `Blocked because: ${inline(result.blocked_reason, TEXT_LIMIT)}`);
    const open = Array.isArray(result?.open_decisions) ? result.open_decisions : [];
    if (open.length) lines.push('', 'Open decisions:', ...open.map((d) => `- ${inline(d, FINDING_LIMIT)}`));
  }
  // push.mjs writes `{ code, detail }` where detail is one `CODE: path` string per line; accept that, a list, or a bare string.
  const inner = Array.isArray(detail) || typeof detail === 'string' ? detail : detail?.detail;
  const items = (Array.isArray(inner) ? inner : String(inner ?? '').split('\n')).filter(Boolean);
  if (items.length) lines.push('', 'Details:', ...items.map((d) => `- ${inline(d, FINDING_LIMIT)}`));
  return lines.join('\n');
}

/**
 * Stops a build: edits its status comment to stopped, with the reason in it. Exactly one write, so the issue has one
 * comment for the build (R4-67). `pr` is null when no pull request exists yet. renderStatus cleans the text.
 * @param {{ gh: object, brief: object, round: number, pr: number | null, code: string, detail?: unknown, result?: object, runUrl?: string }} input
 */
export async function stopNote({ gh, brief, round, pr, code, detail, result, runUrl }) {
  const fields = { issue: brief.issue, gen: brief.generation, run: brief.run_id, state: 'stopped', round, pr: pr ?? 0 };
  const text = stopLines({ code, detail, result });
  await gh.req('PATCH', `/repos/{repo}/issues/comments/${brief.status_id}`, {
    body: renderStatus(fields, { text, runUrl, limit: TEXT_LIMIT * 3 }),
  });
}

/** The CLI: `finish` closes a round, `stop` stops a build. Expected stops exit 0 with `state` and `code` set. */
export async function main(argv, { raw, env = process.env, emit = setOutput } = {}) {
  const a = args(argv);
  const refusal = laneRefusal(env);
  if (refusal) {
    emit('state', 'stop');
    emit('code', refusal.code);
    return;
  }
  const brief = readJson(a.brief);
  const round = Number(a.round);
  const pr = a.pr && a.pr !== true ? Number(a.pr) : null;
  const job = a._[0] === 'stop' ? 'note' : 'outcome';
  const gh = codeClient(raw ?? rawClient(), job, { issue: brief.issue, statusId: brief.status_id, pr });
  // A refused write changes nothing, so it ends as state=stop; state=stopped means the status comment says so.
  const stopped = (stop) => {
    console.error(`factory: outcome: ${stop.message}`);
    emit('state', 'stop');
    emit('code', stop.code);
  };
  if (a._[0] === 'stop') {
    return orStop(async () => {
      const detail = readOptional(a.detail, undefined);
      const result = readOptional(a.result, undefined);
      await stopNote({ gh, brief, round, pr, code: a.code, detail, result });
      emit('state', 'stopped');
      emit('code', a.code);
    }, stopped);
  }
  if (a._[0] === 'finish') {
    return orStop(async () => {
      const review = readOptional(a.review, null);
      const ci = readJson(a.ci);
      const log = readOptional(a.log, '', (p) => readFileSync(p, 'utf8'));
      const files = { briefFile: a.brief, codeDir: a['code-dir'], reviewDir: a['review-dir'] };
      const decision = await finishRound({ gh, brief, round, pr, review, ci, log, outDir: a.out, files });
      emit('state', decision.outcome);
      if (decision.code) emit('code', decision.code);
    }, stopped);
  }
  throw new Error('usage: outcome.mjs finish|stop --brief <file> ...');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(err?.message ?? err);
    process.exitCode = 1;
  });
}
