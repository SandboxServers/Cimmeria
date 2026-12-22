// Factory parent rollup (campaign factory-issue-templates, IT-16, design § 4.1-4.4): the runner for wave and campaign parents.
// It reads a parent's children, verdict and reopen times, then ticks its task list, edits its progress comment, and closes or
// reopens it. It writes only when FACTORY_ROLLUP is `1`; otherwise it logs each planned write as `dry run:`. Every read before
// a write fails closed. The `gh` it receives is wrapped in an allowlist, so only the routes below reach GitHub.
import { appendFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { client } from '../lib/github.mjs';
import { identifyForm, loadMap } from './form-check.mjs';
import { approverOk, loadPolicy } from './policy.mjs';
import { pauseVerdict } from './pause.mjs';
import { sendWrite } from './rate-limit.mjs';
import { parseSections, singleRef } from './sections.mjs';
import {
  assertBoxOnlyDiff, childState, closingText, lastReopenedAt, parentState, parseRollupMarker, progressText, ROLLUP_MARKER,
  tickBody, verdictOf,
} from './rollup.mjs';

const ISSUE = /^\/repos\/\{repo\}\/issues\/[1-9][0-9]*$/;
const PARENT = /^\/repos\/\{repo\}\/issues\/[1-9][0-9]*\/parent$/;
const PERMISSION = /^\/repos\/\{repo\}\/collaborators\/[^/]+\/permission$/;
const CHILD_ROUTE = /^\/repos\/\{repo\}\/issues\/[1-9][0-9]*\/(sub_issues|comments|events)$/;
const COMMENTS = /^\/repos\/\{repo\}\/issues\/[1-9][0-9]*\/comments$/;
const COMMENT = /^\/repos\/\{repo\}\/issues\/comments\/[1-9][0-9]*$/;
const SUBJECT = /^[1-9][0-9]{0,9}$/;
const PARENT_FORMS = ['campaign', 'wave'];
const CHILD_LIMIT = 100;
const REOPEN_TEXT = 'Reopened by the factory: this parent is no longer complete. The progress comment shows what is missing.';

/**
 * Wraps `gh` in the allowlist: GET one issue, its native parent or a collaborator's permission; the paged GET of its
 * sub-issues, comments or events; the POST of a comment; the PATCH of a comment or of the issue. Anything else throws.
 */
export function guardGh(gh) {
  return {
    repo: gh?.repo,
    async req(method, path, body) {
      const allowed = (method === 'GET' && (ISSUE.test(path) || PARENT.test(path) || PERMISSION.test(path)))
        || (method === 'POST' && COMMENTS.test(path))
        || (method === 'PATCH' && (COMMENT.test(path) || ISSUE.test(path)));
      if (!allowed) throw new Error('rollup: route refused');
      return gh.req(method, path, body);
    },
    async paged(path) {
      if (!CHILD_ROUTE.test(path)) throw new Error('rollup: route refused');
      return gh.paged(path);
    },
  };
}

/**
 * The rollup run for one event. The subject is the child for `issues` (its parent is rolled up), the wave for
 * `issue_comment`, or `ROLLUP_ISSUE` for `workflow_dispatch`. `exit` is 1 only for a bad dispatch input, otherwise 0.
 * @returns {{ action: string, writes: { method: string, path: string, body: object }[], exit: number }}
 */
export async function runRollup({ env, event, gh, map = loadMap(), say = console.log }) {
  const ctx = {
    api: guardGh(gh),
    raw: gh,
    repo: gh?.repo,
    map,
    say,
    policy: loadPolicy(env),
    botLogin: env.FACTORY_BOT_LOGIN || null,
    live: env.FACTORY_ROLLUP === '1',
    writes: [],
    visited: new Set(),
    assumeOpen: new Set(),
    approvers: new Map(),
  };
  const out = (action, exit = 0) => ({ action, writes: ctx.writes, exit });
  if (!['shadow', 'triage', 'pilot'].includes(env.FACTORY_MODE) || env.FACTORY_PAUSED_SNAPSHOT !== '0' || ctx.policy.paused) return out('off');
  // The progress comment is found by its author, so no bot login means no rollup (FR-30).
  if (ctx.botLogin === null) {
    say('rollup: FACTORY_BOT_LOGIN is not set');
    return out('off');
  }

  const name = event?.name;
  const payload = event?.payload ?? {};
  let child = null;
  let parent = null;
  if (name === 'issues') {
    const number = payload.issue?.number;
    if (!Number.isInteger(number) || number < 1) return out('skip-event');
    child = number;
  } else if (name === 'issue_comment') {
    if (payload.issue?.pull_request) return out('skip-pr');
    parent = payload.issue?.number ?? null;
  } else if (name === 'workflow_dispatch') {
    const n = String(env.ROLLUP_ISSUE ?? '');
    if (!SUBJECT.test(n)) {
      say('rollup: ROLLUP_ISSUE is not an issue number');
      return out('bad-issue', 1);
    }
    parent = Number(n);
  } else {
    return out('skip-event');
  }

  if (child !== null) {
    try {
      parent = await resolveParent(child, ctx);
    } catch (err) {
      say(`rollup: fail closed, ${err.message}`);
      return out('fail-closed');
    }
    if (parent === null) {
      say(`rollup: #${child} has no parent`);
      return out('no-parent');
    }
  }
  try {
    return out(await rollupParent(parent, ctx, 0));
  } catch (err) {
    if (!(err instanceof RollupPaused)) throw err;
    say(`rollup: paused, stopped before: ${err.message}`);
    return out('off');
  }
}

/** The parent of a child: the native link, else its `Part of` field. A mismatch is logged and the native link wins. */
async function resolveParent(number, ctx) {
  const child = await ctx.api.req('GET', `/repos/{repo}/issues/${number}`);
  const native = await nativeParent(number, ctx.api);
  const partOf = partOfRef(child.body, ctx.repo);
  if (native !== null && partOf !== null && native !== partOf) {
    ctx.say(`rollup: #${number} native parent #${native} differs from Part of #${partOf}; the native link wins`);
  }
  return native ?? partOf;
}

/** The native parent number, null when GitHub answers 404 (no parent). Any other failure throws. */
async function nativeParent(number, api) {
  try {
    const parent = await api.req('GET', `/repos/{repo}/issues/${number}/parent`);
    return Number.isInteger(parent?.number) ? parent.number : null;
  } catch (err) {
    if (/ -> 404:/.test(err.message)) return null;
    throw err;
  }
}

/** The number in a `Part of` section that holds exactly one reference to this repo, or null. */
function partOfRef(body, repo) {
  const section = parseSections(body).sections.find((entry) => entry.norm === 'part of');
  return singleRef(section?.value, repo);
}

/**
 * Rolls up one parent (design § 4.2). Reads first: a failed read returns `fail-closed` with no write. Then the writes, in
 * the order the design gives. Returns the action for the log.
 */
async function rollupParent(number, ctx, depth) {
  ctx.visited.add(number);
  let read;
  try {
    read = await readParent(number, ctx);
  } catch (err) {
    ctx.say(`rollup: fail closed on #${number}, ${err.message}`);
    return 'fail-closed';
  }
  if (read === null) {
    ctx.say(`rollup: #${number} is not a campaign or wave`);
    return 'skip-form';
  }
  const { kind, issue, children, states, verdict, progress, tooMany } = read;
  const state = parentState({ kind, children, verdict });
  const factoryClosed = progress !== null && parseRollupMarker(progress.body)?.closedBy === true
    && sameLogin(issue.closed_by?.login, ctx.botLogin);
  const before = ctx.writes.length;
  // The plan line carries only numbers, states and fixed words: it reaches the step summary, so no title or body text.
  const listed = children.map((child) => `#${child.number} ${child.state}${child.own ? '' : ' (other repo)'}`).join(', ') || 'none';
  const reviewed = kind === 'wave' ? ` verdict: ${verdict.verdict};` : '';
  ctx.say(`rollup: #${number} ${kind}, ${issue.state}; children: ${listed};${reviewed} complete: ${state.complete ? 'yes' : 'no'}`);
  // A parent with no sub-issues that the rollup never commented on is left alone.
  if (children.length === 0 && progress === null) return 'unchanged';

  if (issue.state === 'closed' && factoryClosed && !state.complete) {
    await tickParent(number, kind, states, ctx);
    await send(ctx, 'PATCH', `/repos/{repo}/issues/${number}`, { state: 'open' }, `reopen #${number}`);
    await send(ctx, 'POST', `/repos/{repo}/issues/${number}/comments`, { body: REOPEN_TEXT }, `reopen comment on #${number}`);
    await writeProgress(number, progress, progressBody(number, { kind, state, verdict, closedBy: false, closing: false }), ctx);
    ctx.assumeOpen.add(number);
    if (kind === 'wave') await cascade(number, ctx, depth);
    return 'reopened';
  }

  if (issue.state === 'closed') {
    // A parent a human closed, or one the factory closed and that is still complete: a comment at most.
    const closing = factoryClosed && state.complete;
    await writeProgress(number, progress, progressBody(number, { kind, state, verdict, closedBy: factoryClosed, closing }), ctx);
    return ctx.writes.length > before ? 'commented' : 'unchanged';
  }

  await tickParent(number, kind, states, ctx);
  if (state.complete && !tooMany) {
    await writeProgress(number, progress, progressBody(number, { kind, state, verdict, closedBy: true, closing: true }), ctx);
    await send(ctx, 'PATCH', `/repos/{repo}/issues/${number}`, { state: 'closed', state_reason: 'completed' }, `close #${number}`);
    return 'closed';
  }
  await writeProgress(number, progress, progressBody(number, { kind, state, verdict, closedBy: false, closing: false }), ctx);
  return ctx.writes.length > before ? 'updated' : 'unchanged';
}

/** The reads of one parent: its form, children, comments, verdict and progress comment. Null when it is no parent. */
async function readParent(number, ctx) {
  const { api, map, say, repo } = ctx;
  const issue = await api.req('GET', `/repos/{repo}/issues/${number}`);
  if (issue.pull_request) return null;
  const { form: kind } = identifyForm(parseSections(issue.body), issue, map);
  if (!PARENT_FORMS.includes(kind)) return null;

  const kids = await api.paged(`/repos/{repo}/issues/${number}/sub_issues`);
  const tooMany = kids.length > CHILD_LIMIT;
  if (tooMany) say(`rollup: #${number} has more than ${CHILD_LIMIT} children; it is not closed`);
  const comments = await commentsOf(await api.paged(`/repos/{repo}/issues/${number}/comments`), kind, ctx);
  const children = [];
  for (const kid of kids) {
    const state = ctx.assumeOpen.has(kid.number) ? 'open' : await countedState(kid, ctx);
    children.push({ number: kid.number, state, own: inRepo(kid, repo) });
  }

  let verdict = null;
  if (kind === 'wave') {
    verdict = verdictOf(comments, []);
    if (verdict.verdict === 'ship') {
      // A `ship` stands only if no child reopened after it, so every child's events are read (design § 4.3).
      const timed = [];
      for (const child of children) {
        if (!child.own) {
          say(`rollup: #${child.number} belongs to another repo; its reopen time is unknown`);
          timed.push({ number: child.number });
          continue;
        }
        const events = await api.paged(`/repos/{repo}/issues/${child.number}/events`);
        timed.push({ number: child.number, reopened_at: lastReopenedAt(events) });
      }
      verdict = verdictOf(comments, timed);
    }
  }
  const progress = comments.filter((comment) => sameLogin(comment.author, ctx.botLogin)
    && comment.body.startsWith('<!-- cimmeria-factory:rollup ')
    && parseRollupMarker(comment.body)?.parent === number).pop() ?? null;
  return {
    kind,
    issue,
    children,
    states: new Map(children.filter((child) => child.own).map((child) => [child.number, child.state])),
    verdict,
    progress,
    tooMany,
  };
}

/** The comments in the shape verdictOf reads. Only a comment with a `wave-review:` line can carry an approval (per author). */
async function commentsOf(raw, kind, ctx) {
  const approvers = new Map();
  if (kind === 'wave') {
    const authors = new Set(raw.filter((comment) => String(comment.body ?? '').includes('wave-review:')).map((comment) => comment.user?.login));
    for (const login of authors) {
      const approved = await hasWrite(login, ctx);
      if (!approved && login) ctx.say(`rollup: wave-review by ${login} ignored, not an approver`);
      approvers.set(login, approved);
    }
  }
  return raw.map((comment) => ({
    id: comment.id,
    author: comment.user?.login,
    approver: String(comment.body ?? '').includes('wave-review:') && approvers.get(comment.user?.login) === true,
    body: comment.body ?? '',
    created_at: comment.created_at,
    html_url: comment.html_url,
  }));
}

/**
 * Whether `login` passes approverOk, read once per run. approverOk reads any error as "no", which would drop a later `fix` and
 * leave an older `ship` standing, so every failure but a 404 throws and the parent fails closed.
 */
async function hasWrite(login, ctx) {
  if (ctx.approvers.has(login)) return ctx.approvers.get(login);
  let failure = null;
  const probe = {
    async req(...args) {
      try { return await ctx.api.req(...args); } catch (err) { failure = err; throw err; }
    },
  };
  const approved = await approverOk(login, ctx.policy, probe);
  if (failure !== null && !/ -> 404:/.test(failure.message)) throw failure;
  ctx.approvers.set(login, approved);
  return approved;
}

/**
 * A child's state for the rollup. A child closed as completed is `unverified`, not `done`, when its author has no write access
 * and closed it, or when GitHub does not name its author or its closer (D-IT21). The closer is read only for such an author,
 * and never for a child of another repo, whose number is a different issue here.
 */
async function countedState(kid, ctx) {
  const state = childState(kid);
  const author = kid.user?.login;
  if (state !== 'done' || sameLogin(author, ctx.botLogin) || await hasWrite(author, ctx)) return state;
  if (!author || !inRepo(kid, ctx.repo)) return 'unverified';
  const closer = (await ctx.api.req('GET', `/repos/{repo}/issues/${kid.number}`)).closed_by?.login;
  return closer && !sameLogin(closer, author) ? 'done' : 'unverified';
}

/** A child in this repo: its repository_url ends in this repo's path (ignoring case), else the same number is another issue. */
function inRepo(child, repo) {
  return String(child.repository_url ?? '').toLowerCase().endsWith(`/repos/${String(repo).toLowerCase()}`);
}

function sameLogin(a, b) {
  return b !== null && String(a ?? '').toLowerCase() === String(b).toLowerCase();
}

/** Ticks the task-list boxes of the parent's `Waves` or `Packets` section, after a fresh read and the box-only check. */
async function tickParent(number, kind, states, ctx) {
  const fresh = await ctx.api.req('GET', `/repos/{repo}/issues/${number}`);
  const before = String(fresh.body ?? '');
  const after = tickBody(before, states, kind === 'campaign' ? 'Waves' : 'Packets');
  if (after === before) return;
  assertBoxOnlyDiff(before, after);
  await send(ctx, 'PATCH', `/repos/{repo}/issues/${number}`, { body: after }, `tick the boxes of #${number}`, before);
}

/** The progress comment body: the marker, the summary and the closing text when the factory closes the parent. */
function progressBody(number, { kind, state, verdict, closedBy, closing }) {
  const tail = closing ? `\n${closingText({ kind, state, verdict })}` : '';
  return `${ROLLUP_MARKER({ parent: number, closedBy })}\n${progressText({ kind, state, verdict })}${tail}`;
}

/** Edits the progress comment in place, or posts it, and only when its text changes. */
async function writeProgress(number, progress, body, ctx) {
  if (progress !== null && progress.body === body) return;
  if (progress !== null) {
    await send(ctx, 'PATCH', `/repos/{repo}/issues/comments/${progress.id}`, { body }, `progress comment of #${number}`);
  } else {
    await send(ctx, 'POST', `/repos/{repo}/issues/${number}/comments`, { body }, `progress comment of #${number}`);
  }
}

/** A reopened wave cascades once to its campaign: the campaign is rolled up with the wave treated as open. */
async function cascade(number, ctx, depth) {
  let parent;
  try {
    parent = await resolveParent(number, ctx);
  } catch (err) {
    ctx.say(`rollup: cascade from #${number} stopped, ${err.message}`);
    return;
  }
  if (parent === null) return;
  if (depth >= 1 || ctx.visited.has(parent)) {
    ctx.say(`rollup: cascade from #${number} stopped before #${parent} (depth cap or already visited)`);
    return;
  }
  await rollupParent(parent, ctx, depth + 1);
}

/** Thrown by send() when the factory was paused after the run started. */
class RollupPaused extends Error {}

/** One planned write: recorded in the result, then sent when live, else logged as a dry run. */
async function send(ctx, method, path, body, label, before = null) {
  const record = () => {
    ctx.writes.push({ method, path, body });
    ctx.say(`${ctx.live ? 'rollup' : 'dry run'}: ${label}`);
  };
  if (!ctx.live) return record();
  let recorded = false;
  // The pause is read right before each send, also after a rate-limit wait (D-R4-37). The write is recorded once.
  // A body rewrite was built from the read `before`: after a wait, the body must still be that read, or the edit is lost.
  const check = async ({ again }) => {
    if (again && before !== null && String((await ctx.api.req('GET', path)).body ?? '') !== before) {
      throw new Error(`${label}: the body changed while the write waited, not sent`);
    }
    if (await pauseVerdict(ctx.raw)) throw new RollupPaused(label);
  };
  // Recorded once, when the transport is actually called: a check that refuses a later run records nothing.
  const transmit = () => {
    if (!recorded) record();
    recorded = true;
    return ctx.api.req(method, path, body);
  };
  await sendWrite({ check, send: transmit });
}

/** A `say` that logs each line and, inside Actions, also adds it to the step summary. */
export function summarySay(env, log = console.log) {
  return (line) => {
    log(line);
    if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `- ${line}\n`);
  };
}

// CLI: the rollup workflow runs this file with GH_TOKEN set and the event in GITHUB_EVENT_PATH.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const gh = client({ token: process.env.GH_TOKEN });
  const payload = process.env.GITHUB_EVENT_PATH ? JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')) : {};
  const say = summarySay(process.env);
  const { action, exit } = await runRollup({ env: process.env, event: { name: process.env.GITHUB_EVENT_NAME, payload }, gh, say });
  say(`rollup: ${action}`);
  process.exitCode = exit;
}
