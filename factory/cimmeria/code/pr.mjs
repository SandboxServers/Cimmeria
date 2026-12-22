// The pull request job: opens the factory's pull request for a coding run, or updates the one that exists.
// Every model text goes through safeText or bodyText, so a mention, a closing keyword or a comment marker stays inert.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { safeText } from './status.mjs';
import { LANE, laneRefusal } from './lane.mjs';
import { LiveStop, orStop } from './live.mjs';
import { rawClient, codeClient } from './client.mjs';
import { factoryBotLogin } from '../../lib/config.mjs';
import { setOutput } from '../../commands/shared.mjs';

const LABEL = 'full-ci';
const BODY_LIMIT = 60000;
const TITLE_LIMIT = 72;
const HASH = /^[0-9a-f]{64}$/;
const REPO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const ITEM_LIMIT = 2000;
const REOPEN_TRIES = 3;
const CUT_NOTE = '\n\n_The coder\'s text was cut here to fit the 60,000 character limit._';
const NOTICE = 'The factory wrote this pull request from a model run. A person must review it before it merges.';

const HIDING_TAG = /<(?=\/?(?:a|code|details|div|plaintext|pre|script|style|summary|table|template|textarea|title|xmp)\b|!|\?)/gi;

/** safeText for the body: a tag that could hide the sections after it is shown as text. */
const bodyText = (text, max) => safeText(text, max).replace(HIDING_TAG, '&lt;');

const FENCE_OPEN = /^( {0,3}(?:(?:[-+*]|\d{1,9}[.)]) +)?)(`{3,}|~{3,})(.*)$/;
const LIST_MARKER = /^ {0,3}(?:[-+*]|\d{1,9}[.)]) +/;

/** `text` with a code fence it leaves open closed, so the sections and the last line after it render. */
function closeFences(text) {
  let open = null;
  let item = 0; // the column where the current list item's content starts; 0 outside a list
  for (const line of text.split(/\r\n|\r|\n/)) {
    const lead = line.length - line.trimStart().length;
    if (line.trim() && lead < item) { // the list item ends here, and so does a fence inside it
      item = 0;
      open = null;
    }
    if (open) {
      const end = /^ *(`{3,}|~{3,})\s*$/.exec(line);
      if (end && lead <= open.width + 3 && end[1][0] === open.fence[0] && end[1].length >= open.fence.length) open = null;
      continue;
    }
    item = LIST_MARKER.exec(line)?.[0].length ?? item;
    const [, prefix, fence, rest] = FENCE_OPEN.exec(line) ?? [];
    if (fence && (fence[0] === '~' || !rest.includes('`'))) open = { fence, width: prefix.length };
  }
  return open ? `${text}\n${' '.repeat(open.width)}${open.fence}` : text;
}

/** The cleaned items of a list field. Anything that is not a string is dropped. */
function items(list) {
  return (Array.isArray(list) ? list : [])
    .filter((item) => typeof item === 'string')
    .map((item) => bodyText(item.replace(/\s+/g, ' '), ITEM_LIMIT));
}

/** A `## heading` block with its content. */
const section = (heading, content) => `## ${heading}\n\n${content}`;
const bullets = (list) => list.map((item) => `- ${item}`).join('\n');

/** The number of denials and their shapes, from `{ count, shapes }` or a plain list. */
function denialText(denials) {
  const count = Array.isArray(denials) ? denials.length : Number(denials?.count) || 0;
  if (count === 0) return '0';
  const shapes = Array.isArray(denials?.shapes) ? denials.shapes : [];
  const text = shapes.map((shape) => bodyText((typeof shape === 'string' ? shape : JSON.stringify(shape) ?? '').replace(/\s+/g, ' '), ITEM_LIMIT));
  return text.length ? `${count} (${text.join('; ')})` : String(count);
}

/** The run lines: link, round, model, minutes, turns, tokens and denials. */
function runLines({ run, runUrl, round }) {
  const minutes = Number.isFinite(run?.duration_ms) ? (run.duration_ms / 60000).toFixed(1) : 'not reported';
  const turns = Number.isFinite(run?.turns) ? String(run.turns) : 'not reported';
  const usage = run?.usage;
  const tokens = Number.isFinite(usage?.input_tokens) && Number.isFinite(usage?.output_tokens)
    ? `${usage.input_tokens} in, ${usage.output_tokens} out`
    : 'not reported';
  return [
    `- Link: ${runUrl || 'not available'}`,
    `- Round: ${round}`,
    `- Model: ${bodyText(String(run?.model ?? 'not reported').replace(/\s+/g, ' '), ITEM_LIMIT)}`,
    `- Minutes: ${minutes}`,
    `- Turns: ${turns}`,
    `- Tokens: ${tokens}`,
    `- Permission denials: ${denialText(run?.denials)}`,
  ].join('\n');
}

/**
 * The acceptance criteria of the brief, one bullet each, with the coder's `how` under it. An `id` the coder did not number is ignored.
 * Returns no lines when the brief has no criteria.
 */
function criteriaLines(criteria, coder) {
  const hows = new Map();
  for (const entry of Array.isArray(coder) ? coder : []) {
    if (typeof entry?.id === 'string' && typeof entry.how === 'string') hows.set(entry.id, entry.how);
  }
  return (Array.isArray(criteria) ? criteria : []).map((criterion) => {
    const how = hows.get(criterion.id)?.trim();
    const said = how ? bodyText(how.replace(/\s+/g, ' '), ITEM_LIMIT) : 'the coder did not say how';
    const text = bodyText(String(criterion.text ?? '').replace(/\s+/g, ' '), ITEM_LIMIT);
    return `- ${bodyText(String(criterion.id ?? ''), ITEM_LIMIT)}: ${text}\n  - ${said}`;
  });
}

/**
 * The plan line for the first section, or '' when the brief has no approved plan. The link is built from the repository
 * and the issue; the comment's number and the hash are checked first.
 */
function planLine({ plan, issue }, repo) {
  if (!plan) return '';
  if (!Number.isSafeInteger(plan.comment_id) || plan.comment_id <= 0) throw new TypeError('plan.comment_id must be a positive integer');
  if (!HASH.test(plan.sha)) throw new TypeError('plan.sha must be 64 lower-case hex characters');
  if (!REPO.test(String(repo))) throw new TypeError('the repository must be owner/name');
  const url = `https://github.com/${repo}/issues/${issue}#issuecomment-${plan.comment_id}`;
  return `Plan: [${plan.sha.slice(0, 12)}](${url}), approved by the person who added factory:build.`;
}

/** The whole body with `markdown` as its first section. Empty sections are left out, except the checks and the proof. */
function render({ brief, result, run, pushed, runUrl, round, repo }, markdown) {
  const tests = items(result.tests_run);
  const remaining = items(result.remaining_criteria);
  const blocks = [NOTICE];
  if (markdown.trim()) blocks.push(section('What changed', markdown.trim()));
  const criteria = criteriaLines(brief.criteria, result.criteria);
  if (criteria.length) blocks.push(section('Acceptance criteria', criteria.join('\n')));
  const reverts = items(result.revert_proof);
  blocks.push(section('Shown to fail without the fix', reverts.length ? bullets(reverts) : 'None reported'));
  const docs = items(result.docs_checked);
  blocks.push(section('Docs checked', docs.length ? bullets(docs) : 'None reported'));
  blocks.push(section('Checks the coder ran', tests.length ? bullets(tests) : 'None reported'));
  if (remaining.length) blocks.push(section('Not done', bullets(remaining)));
  const decisions = items(result.open_decisions);
  if (decisions.length) blocks.push(section('Decisions needed', bullets(decisions)));
  const plan = planLine(brief, repo);
  if (plan) {
    // The first section is the one after the notice; its heading is followed by the plan line.
    const at = blocks.findIndex((block) => block.startsWith('## '));
    const cut = blocks[at].indexOf('\n\n') + 2;
    blocks[at] = `${blocks[at].slice(0, cut)}${plan}\n\n${blocks[at].slice(cut)}`;
  }
  const sensitive = items(pushed?.sensitive);
  if (sensitive.length) blocks.push(section('Sensitive files', bullets(sensitive)));
  const facts = items(result.facts);
  if (facts.length) blocks.push(section('Facts worth keeping', bullets(facts)));
  blocks.push(section('Run', runLines({ run, runUrl, round })));
  // Always a reference, never a closing keyword: a person closes the issue after checking it (D-R4-23).
  blocks.push(`Refs #${brief.issue}`);
  return blocks.join('\n\n');
}

/**
 * prBody: the pull request body in Markdown. The coder's text is cut first when the body would pass 60,000 characters.
 * @param {{ brief: object, result: object, run: object, pushed: object, runUrl: string, round: number, repo?: string }} input
 * `repo` is owner/name; it is needed only for a brief with an approved plan.
 * @returns {string}
 */
export function prBody(input) {
  // A "Refs #n" line in the coder's text would be read as the linked issue before the factory's own last line.
  const markdown = bodyText(input.result.body_markdown ?? '', BODY_LIMIT).trim().replace(/^([ \t]*Refs )#/gim, '$1#\u200B');
  let body = render(input, closeFences(markdown));
  let kept = markdown;
  while (body.length > BODY_LIMIT && kept.length > 0) {
    const excess = body.length - BODY_LIMIT;
    kept = kept.slice(0, Math.max(0, kept.length - excess - CUT_NOTE.length)).replace(/[\uD800-\uDBFF]$/, '');
    body = render(input, closeFences(kept) + CUT_NOTE);
  }
  if (body.length <= BODY_LIMIT) return body;
  // The other sections can pass the cap too: cut before "Run", so it and the Refs line stay.
  const tail = `${CUT_NOTE}\n\n${body.slice(body.lastIndexOf('\n\n## Run\n\n') + 2)}`;
  return body.slice(0, BODY_LIMIT - tail.length).replace(/[\uD800-\uDBFF]$/, '') + tail;
}

const hasLabel = (pr) => (pr.labels ?? []).some((label) => label?.name === LABEL);

/** Closes and opens the pull request again, so the checks run on it. A failed open is tried again, up to three times. */
async function reopen(bound, number) {
  let lastError = null;
  for (let attempt = 0; attempt < REOPEN_TRIES; attempt++) {
    try {
      return await bound.req('PATCH', `/repos/{repo}/pulls/${number}`, { state: 'open' });
    } catch (error) {
      if (error instanceof LiveStop) throw error;
      lastError = error;
    }
  }
  throw lastError;
}

/** Adds the full-ci label, then closes and reopens the pull request. */
async function relabel(bound, number) {
  await bound.req('POST', `/repos/{repo}/issues/${number}/labels`, { labels: [LABEL] });
  await bound.req('PATCH', `/repos/{repo}/pulls/${number}`, { state: 'closed' });
  await reopen(bound, number);
}

/**
 * upsertPr: opens the factory's pull request for the branch, or updates it. Returns { pr, created }.
 * An open pull request gets its title and body; a closed one from a failed run of the factory is opened again.
 * @param {{ gh: object, brief: object, result: object, run: object, pushed: object, runUrl: string, round: number }} input
 * `gh` is a code client bound to the issue and the branch.
 * @returns {Promise<{ pr: number, created: boolean }>}
 */
export async function upsertPr({ gh, brief, result, run, pushed, runUrl, round }) {
  const title = safeText(result.title || brief.title || '', TITLE_LIMIT);
  const body = prBody({ brief, result, run, pushed, runUrl, round, repo: gh.repo });
  const head = `${String(gh.repo).split('/')[0]}:${brief.branch}`;
  const open = await gh.req('GET', `/repos/{repo}/pulls?state=open&head=${head}`);
  const [current] = Array.isArray(open) ? open : [];
  if (current) {
    const bound = gh.bind({ pr: current.number });
    await bound.req('PATCH', `/repos/{repo}/pulls/${current.number}`, { title, body });
    if (!hasLabel(current)) await relabel(bound, current.number);
    return { pr: current.number, created: false };
  }
  const closed = await gh.req('GET', `/repos/{repo}/pulls?state=closed&head=${head}`);
  const [newest] = (Array.isArray(closed) ? closed : []).filter((pr) => pr.merged_at == null
    && pr.head?.ref === brief.branch
    && pr.user?.login === factoryBotLogin()
    && hasLabel(pr));
  // The list does not say who closed it; the issue does. A pull request a person closed stays closed.
  const closer = newest ? (await gh.req('GET', `/repos/{repo}/issues/${newest.number}`))?.closed_by?.login : null;
  const own = newest && closer === factoryBotLogin() ? newest : null;
  if (own) {
    const bound = gh.bind({ pr: own.number });
    await reopen(bound, own.number);
    await bound.req('PATCH', `/repos/{repo}/pulls/${own.number}`, { title, body });
    return { pr: own.number, created: false };
  }
  const made = await gh.req('POST', '/repos/{repo}/pulls', {
    title, body, head: brief.branch, base: 'main', draft: false,
  });
  await relabel(gh.bind({ pr: made.number }), made.number);
  return { pr: made.number, created: true };
}

/** The run's link on the Actions page, or '' when the environment does not name it. */
function runUrlOf(env) {
  if (!env.GITHUB_SERVER_URL || !env.GITHUB_REPOSITORY || !env.GITHUB_RUN_ID) return '';
  return `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}`;
}

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

/**
 * main: the job step. `dir` holds code-brief/brief.json, code-r<k>/ (result.json, run.json) and push-r<k>/pushed.json.
 * Writes pr-r<k>/pr.json and sets `pr`. An expected stop sets `state` and `code` and writes nothing.
 * @param {{ raw: object, env?: object, dir: string, round: number, emit?: Function, lane?: object }} options
 */
export async function main({ raw, env = process.env, dir, round, emit = setOutput, lane = LANE }) {
  const refusal = laneRefusal(env, lane);
  if (refusal) {
    emit('state', 'stop');
    emit('code', refusal.code);
    return;
  }
  if (!Number.isInteger(round) || round < 0 || round > 2) throw new Error(`bad round: ${round}`);
  const brief = readJson(join(dir, 'code-brief', 'brief.json'));
  const gh = codeClient(raw, 'pr', { issue: brief.issue, branch: brief.branch });
  const pr = await orStop(() => upsertPr({
    gh,
    brief,
    result: readJson(join(dir, `code-r${round}`, 'result.json')),
    run: readJson(join(dir, `code-r${round}`, 'run.json')),
    pushed: readJson(join(dir, `push-r${round}`, 'pushed.json')),
    runUrl: runUrlOf(env),
    round,
  }), (stop) => ({ stop }));
  if (pr.stop) {
    console.error(`factory: pr: ${pr.stop.message}`);
    emit('state', 'stop');
    emit('code', pr.stop.code);
    return;
  }
  const out = join(dir, `pr-r${round}`, 'pr.json');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify({ pr: pr.pr })}\n`);
  emit('state', 'done');
  emit('pr', pr.pr);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main({ raw: rawClient(), dir: process.argv[2], round: Number(process.argv[3]) });
}
