// The outcome of one code lane round: whether the change is ready, goes back for another
// round, or stops. It posts the round's pull request comment, updates the status comment,
// writes the feedback for the next round, and writes the note when a build stops.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { LANE, laneRefusal, stopText } from './lane.mjs';
import { cleanText, renderStatus } from './status.mjs';
import { codeClient, rawClient } from './client.mjs';
import { args, readJson, runUrlOf, setOutput } from '../../commands/shared.mjs';

const LOG_LIMIT = 60000;
const TEXT_LIMIT = 4000;
const FINDING_LIMIT = 1000;
const CELL_LIMIT = 500;

const stop = (code) => ({ outcome: 'stopped', code });
const hasBlocking = (review) => Array.isArray(review.comments) && review.comments.some((c) => c?.severity === 'blocking');

/**
 * Decides a round's outcome. The first matching row wins: a CI timeout or a partial CI run stops
 * the build; a missing review is a model failure; a passing review with no blocking finding and
 * green CI is ready; anything else goes back for another round until the rounds run out.
 * @param {{ review?: object | null, ci?: object | null, round: number, fixRounds: number }} input
 * @returns {{ outcome: 'ready' | 'changes' | 'stopped', code?: string }}
 */
export function decide({ review, ci, round, fixRounds }) {
  const state = ci?.state;
  if (state === 'timeout') return stop('CI_TIMEOUT');
  if (state === 'not_full') return stop('CI_NOT_FULL');
  if (!review) return stop('MODEL_FAILED');
  if (review.verdict === 'pass' && !hasBlocking(review) && state === 'green') return { outcome: 'ready' };
  if (round < fixRounds) return { outcome: 'changes' };
  return stop('ROUNDS_EXHAUSTED');
}

/**
 * The feedback for the next round. Nits are left out; the CI log keeps its last characters.
 * @param {{ round: number, review?: object | null, ci?: object | null, log?: unknown }} input
 * @returns {{ round: number, review: object | null, ci: { state: string | null, failed_jobs: unknown[], log: string } }}
 */
export function makeFeedback({ round, review, ci, log }) {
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
  };
}

/** The file at `path` read by `read`, or `fallback` when no path was given or the file is absent. */
export function readOptional(path, fallback, read = readJson) {
  return typeof path === 'string' && existsSync(path) ? read(path) : fallback;
}

/** Model text on one line, with table and code-span characters removed. */
const inline = (text, max) => cleanText(text, max).replace(/[\r\n]+/g, ' ').replace(/\|/g, '\\|').replace(/`/g, "'");

/** The pull request comment for one round: verdict, contract table, findings, and the CI result. */
function roundComment({ gh, round, decision, review, ci, runUrl }) {
  const lines = [`**Factory build, round ${round + 1}**`, ''];
  if (decision.outcome === 'ready') lines.push('The review passes and the checks are green.');
  else if (decision.outcome === 'changes') lines.push('Changes are needed. The next round will fix the findings and the failed checks.');
  else lines.push(`The build stopped: ${decision.code}. ${stopText(decision.code)}`);
  if (review) {
    lines.push('', `Review: ${inline(review.verdict, 20)}`);
    if (review.summary_markdown) lines.push('', cleanText(review.summary_markdown, TEXT_LIMIT));
    const contract = Array.isArray(review.contract) ? review.contract : [];
    if (contract.length) {
      lines.push('', '| Criterion | Met | Evidence |', '|---|---|---|');
      for (const row of contract) {
        lines.push(`| ${inline(row?.criterion, CELL_LIMIT)} | ${row?.met === true ? 'yes' : 'no'} | ${inline(row?.evidence, CELL_LIMIT)} |`);
      }
    }
    const findings = Array.isArray(review.comments) ? review.comments : [];
    for (const f of findings) {
      const at = `${inline(f?.path, 200).replace(/\s/g, '')}:${Number.isSafeInteger(f?.line) ? f.line : 0}`;
      lines.push(`- \`${at}\` (${inline(f?.severity, 20)}) ${inline(f?.body, FINDING_LIMIT)}`);
    }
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
  return `${cleanText(lines.join('\n'), TEXT_LIMIT * 3)}\n${cleanText(tail.join('\n'), TEXT_LIMIT)}`;
}

/**
 * Closes one round: posts the pull request comment, edits the status comment to ready, stopped, or
 * running with the next round, and writes feedback.json into `outDir`. Returns the decision.
 * @param {{ gh: object, brief: object, round: number, pr: number, review?: object | null, ci?: object | null, log?: unknown, outDir: string, fixRounds?: number, runUrl?: string }} input
 */
export async function finishRound({ gh, brief, round, pr, review, ci, log, outDir, fixRounds = LANE.fixRounds, runUrl = runUrlOf() }) {
  const decision = decide({ review, ci, round, fixRounds });
  await gh.req('POST', `/repos/{repo}/issues/${pr}/comments`, {
    body: roundComment({ gh, round, decision, review, ci, runUrl }),
  });
  const next = decision.outcome === 'changes' ? round + 1 : round;
  const state = decision.outcome === 'changes' ? 'running' : decision.outcome;
  const text = decision.outcome === 'stopped' ? stopText(decision.code) : undefined;
  const fields = { issue: brief.issue, gen: brief.generation, run: brief.run_id, state, round: next, pr };
  await gh.req('PATCH', `/repos/{repo}/issues/comments/${brief.status_id}`, {
    body: renderStatus(fields, { text, runUrl }),
  });
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'feedback.json'), `${JSON.stringify(makeFeedback({ round, review, ci, log }), null, 2)}\n`);
  return decision;
}

/** Lines that say what was blocked, or which gate paths and codes stopped the push. */
function noteBody({ code, detail, result }) {
  const lines = [`The factory build stopped: ${code}.`, '', stopText(code)];
  if (code === 'MODEL_BLOCKED') {
    if (result?.blocked_reason) lines.push('', `Blocked because: ${inline(result.blocked_reason, TEXT_LIMIT)}`);
    const open = Array.isArray(result?.open_decisions) ? result.open_decisions : [];
    if (open.length) lines.push('', 'Open decisions:', ...open.map((d) => `- ${inline(d, FINDING_LIMIT)}`));
  }
  // push.mjs writes `{ code, detail }` where detail is one `CODE: path` string per line; accept that, a list, or a bare string.
  const inner = Array.isArray(detail) || typeof detail === 'string' ? detail : detail?.detail;
  const items = (Array.isArray(inner) ? inner : String(inner ?? '').split('\n')).filter(Boolean);
  if (items.length) lines.push('', 'Details:', ...items.map((d) => `- ${inline(d, FINDING_LIMIT)}`));
  return `${cleanText(lines.join('\n'), TEXT_LIMIT * 3)}\n\nTo go on, fix the issue text, then remove and add \`factory:build\`.`;
}

/**
 * Stops a build: edits the status comment to stopped, then posts the note on the issue.
 * Exactly two writes, in that order. `pr` is null when no pull request exists yet.
 * @param {{ gh: object, brief: object, round: number, pr: number | null, code: string, detail?: unknown, result?: object, runUrl?: string }} input
 */
export async function stopNote({ gh, brief, round, pr, code, detail, result, runUrl }) {
  const fields = { issue: brief.issue, gen: brief.generation, run: brief.run_id, state: 'stopped', round, pr: pr ?? 0 };
  await gh.req('PATCH', `/repos/{repo}/issues/comments/${brief.status_id}`, {
    body: renderStatus(fields, { text: stopText(code), runUrl }),
  });
  await gh.req('POST', `/repos/{repo}/issues/${brief.issue}/comments`, {
    body: noteBody({ code, detail, result }),
  });
}

/** The CLI: `finish` closes a round, `stop` stops a build. Expected stops exit 0 with `state` and `code` set. */
async function main(argv) {
  const a = args(argv);
  const refusal = laneRefusal(process.env);
  if (refusal) {
    setOutput('state', 'stop');
    setOutput('code', refusal.code);
    return;
  }
  const brief = readJson(a.brief);
  const round = Number(a.round);
  const pr = a.pr && a.pr !== true ? Number(a.pr) : null;
  const gh = codeClient(rawClient(), 'outcome', { issue: brief.issue, statusId: brief.status_id, pr });
  if (a._[0] === 'stop') {
    const detail = readOptional(a.detail, undefined);
    const result = readOptional(a.result, undefined);
    await stopNote({ gh, brief, round, pr, code: a.code, detail, result });
    setOutput('state', 'stopped');
    setOutput('code', a.code);
    return;
  }
  if (a._[0] === 'finish') {
    const review = readOptional(a.review, null);
    const ci = readJson(a.ci);
    const log = readOptional(a.log, '', (p) => readFileSync(p, 'utf8'));
    const decision = await finishRound({ gh, brief, round, pr, review, ci, log, outDir: a.out });
    setOutput('state', decision.outcome);
    if (decision.code) setOutput('code', decision.code);
    return;
  }
  throw new Error('usage: outcome.mjs finish|stop --brief <file> ...');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(err?.message ?? err);
    process.exitCode = 1;
  });
}
