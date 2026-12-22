// Tiny GitHub REST client (Node 22 fetch, no dependencies) and the effect executor.

import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { factoryBotLogin, DOCS_BRANCH } from './config.mjs';
import { blockingOpen, diffIndex, foldSection, inlineComment, normalizeThread, partitionComments, resolvable } from './threads.mjs';
import { setClosingLine } from './closing.mjs';
import { isFactoryBranch } from './effects.mjs';
import { apiOrigin, resolveUrl } from '../cimmeria/origin.mjs';
import { retryRead } from '../cimmeria/outage.mjs';
import { gateFor, graphqlLimited, isRead } from '../cimmeria/rate-limit.mjs';

/** A line for the run log and the job summary. Thread and review trouble is logged here, never fatal. */
export function note(msg) {
  console.error(`[factory] ${msg}`);
  const file = process.env.GITHUB_STEP_SUMMARY;
  if (file) { try { appendFileSync(file, `- ${msg}\n`); } catch { /* no summary file: the console line is enough */ } }
}
import { recordNits } from './nits.mjs';
import { issuesWithMarker, keepOldestFinding } from './playtest-findings.mjs';
import { AMEND_ROLES } from './config.mjs';
import { permissionCandidate } from './contract.mjs';

// Local fallbacks so the CLI works on the workstation: gh's login and the origin remote.
function sh(cmd, args) { try { return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } }
export function repoFromRemote(url) {
  const m = /github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?\/?$/.exec(url || '');
  return m ? m[1] : '';
}
const localRepo = () => repoFromRemote(sh('git', ['remote', 'get-url', 'origin']));

// GitHub's `message` is often generic ("Validation Failed"); the reason sits in `errors` (a duplicate PR says
// "already exists" only there). Keep both, so callers can match on the reason.
function errorText(data, text) {
  const details = (data?.errors ?? []).map((e) => (typeof e === 'string' ? e : e?.message ?? e?.code)).filter(Boolean);
  return [data?.message ?? text, ...details].join('; ');
}
// A client error's status decides alone: its message also names the path, whose digits (PR 2422) can spell a status code.
const hasStatus = (err, code) => (Number.isInteger(err.status) ? err.status === code : new RegExp(`\\b${code}\\b`).test(err.message));

/**
 * The GitHub client (C11, L6). The origin is decided before any token is read: `api` (explicit) or the trusted
 * GITHUB_API_URL. The token comes only from GH_TOKEN or GITHUB_TOKEN; there is no `gh auth token` fallback.
 */
export function client(opts = {}) {
  const origin = apiOrigin(opts.api === undefined ? process.env : { ...process.env, GITHUB_API_URL: opts.api });
  const token = opts.token ?? (process.env.GH_TOKEN || process.env.GITHUB_TOKEN || '');
  const repo = opts.repo ?? (process.env.GITHUB_REPOSITORY || localRepo());
  if (!token) throw new Error('GH_TOKEN is not set');
  if (!repo) throw new Error('GITHUB_REPOSITORY is not set');
  const limits = gateFor(token);
  const req = (method, path, body) => retryRead(method, () => limits.run(method, path, body, () => send(method, path, body)));
  async function send(method, path, body) {
    const url = resolveUrl(origin, repo, path);
    const res = await fetch(url, {
      method,
      redirect: 'manual',
      headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'cimmeria-factory' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if ((res.status >= 300 && res.status < 400) || res.type === 'opaqueredirect') throw new Error('redirect refused');
    const seen = limits.seen(res.headers);
    if (res.status === 204) return null;
    const text = await res.text();
    let data = null;
    let detail = text;
    try { data = text ? JSON.parse(text) : null; } catch (e) { if (res.ok) throw e; detail = 'no JSON in the error body'; }
    // A GraphQL limit can come with HTTP 200, so it is given the 429 a REST limit has.
    const status = res.ok && path === '/graphql' && graphqlLimited(data) ? 429 : res.status;
    if (res.ok && status === res.status) return data;
    const message = errorText(data, res.ok ? 'GraphQL rate limit' : detail);
    throw limits.refused(Object.assign(new Error(`${method} ${path} -> ${status}: ${message}`), { status }), { status, message, limits: seen, read: isRead(method, path, body) });
  }
  async function paged(path) {
    const out = [];
    for (let page = 1; page < 50; page++) {
      const sep = path.includes('?') ? '&' : '?';
      const batch = await req('GET', `${path}${sep}per_page=100&page=${page}`);
      out.push(...batch);
      if (batch.length < 100) return out;
    }
    throw new Error(`GET ${path}: more than 4900 items; refusing a truncated read`);
  }
  /** Raw upload to a release's upload_url: disabled (C11); it throws before any fetch. */
  async function upload(uploadUrl, name, bytes, contentType) {
    throw new Error('upload is disabled');
  }
  /** GraphQL: the REST host's /graphql endpoint. Errors in the body are thrown, not returned. */
  async function gql(query, variables = {}) {
    const out = await req('POST', '/graphql', { query, variables });
    if (out?.errors?.length) throw new Error(`graphql: ${out.errors.map((e) => e.message).join('; ')}`);
    return out?.data ?? {};
  }
  return { repo, req, paged, upload, gql };
}

export const THREADS_QUERY = `query($owner:String!,$name:String!,$number:Int!,$after:String){
  repository(owner:$owner,name:$name){ pullRequest(number:$number){
    reviewThreads(first:100, after:$after){
      pageInfo{ hasNextPage endCursor }
      nodes{ id isResolved isOutdated path line originalLine startLine originalStartLine
        comments(first:50){ nodes{ databaseId author{ login } authorAssociation body createdAt commit{ oid } } } }
  } } }
}`;

/** Every review thread on a PR, normalised (see threads.mjs). Throws when GitHub cannot be read. */
export async function readThreads(gh, pr, bot = factoryBotLogin()) {
  const [owner, name] = gh.repo.split('/');
  const out = [];
  let after = null;
  for (let page = 0; page < 50; page++) {
    const data = await gh.gql(THREADS_QUERY, { owner, name, number: pr, after });
    const conn = data.repository?.pullRequest?.reviewThreads;
    if (!conn) throw new Error(`no review threads for PR #${pr}`);
    out.push(...conn.nodes.map((n) => normalizeThread(n, bot)));
    if (!conn.pageInfo?.hasNextPage) return out;
    after = conn.pageInfo.endCursor;
  }
  throw new Error(`PR #${pr}: more than 50 pages of review threads; refusing a truncated read`);
}

/** Chronological texts of an issue or PR thread: body, then comments, then review bodies. */
export async function threadTexts(gh, number) {
  const issue = await gh.req('GET', `/repos/{repo}/issues/${number}`);
  const comments = await gh.paged(`/repos/{repo}/issues/${number}/comments`);
  let items = comments.map((c) => ({ at: c.created_at, body: c.body }));
  if (issue.pull_request) {
    const reviews = await gh.paged(`/repos/{repo}/pulls/${number}/reviews`);
    items = items.concat(reviews.map((r) => ({ at: r.submitted_at, body: r.body })));
  }
  items.sort((a, b) => String(a.at).localeCompare(String(b.at)));
  return [issue.body ?? '', ...items.map((i) => i.body ?? '')];
}

/**
 * An issue as the agent should see it: title, labels, body and comments, fetched by the factory so the
 * agent need not run commands to read its own subject. With `related`, the other recent issues too
 * (for duplicate checks).
 */
export async function issueContext(gh, number, { related = false } = {}) {
  const issue = await gh.req('GET', `/repos/{repo}/issues/${number}`);
  const comments = await gh.paged(`/repos/{repo}/issues/${number}/comments`);
  const ctx = {
    number,
    title: issue.title,
    author: issue.user?.login,
    association: issue.author_association,
    labels: (issue.labels ?? []).map((l) => (typeof l === 'string' ? l : l.name)),
    body: issue.body ?? '',
    // The scorecard ledger is bookkeeping for retros, not part of the conversation agents should read.
    comments: comments.filter((c) => !String(c.body ?? '').includes('<!-- cimmeria-factory:scorecard ')).map((c) => ({ id: c.id, author: c.user?.login, authorType: c.user?.type, association: c.author_association, body: c.body ?? '', createdAt: c.created_at })),
  };
  if (related) {
    const recent = await gh.req('GET', '/repos/{repo}/issues?state=all&per_page=100&sort=created&direction=desc');
    ctx.related = recent.filter((i) => i.number !== number && !i.pull_request).map((i) => ({ number: i.number, title: i.title, state: i.state }));
  }
  return ctx;
}

/**
 * A login's live repository permission, checked against AMEND_ROLES. The permission is the `role_name`, else the
 * legacy `permission` field. A thrown error or an empty answer is no (fail closed, permission 'unknown').
 * The association a comment shows is never consulted here: only this answer grants authority.
 * @returns {Promise<{ allowed: boolean, permission: string, role: string|null }>}
 */
export async function amendPermission(gh, login) {
  try {
    const p = await gh.req('GET', `/repos/{repo}/collaborators/${encodeURIComponent(login)}/permission`);
    const role = p?.role_name || null;
    const permission = role || p?.permission || 'unknown';
    return { allowed: AMEND_ROLES.includes(permission), permission, role };
  } catch {
    return { allowed: false, permission: 'unknown', role: null };
  }
}

/** Whether a login may amend (or withdraw) on the live permission alone. Fail closed. */
export async function canAmendLive(gh, login) {
  return (await amendPermission(gh, login)).allowed;
}

/**
 * The live permission of each distinct author of a `/amend` or `/withdraw` that passes the bot and outsider
 * pre-filter: one lookup per author, none for a bot or a clear outsider.
 * @returns {Promise<Map<string, { allowed: boolean, permission: string, role: string|null }>>}
 */
export async function resolveAmendPermissions(gh, comments) {
  const out = new Map();
  for (const c of comments ?? []) {
    if (!permissionCandidate(c) || out.has(c.author)) continue;
    out.set(c.author, await amendPermission(gh, c.author));
  }
  return out;
}

/**
 * The issue a pull request implements: a closing keyword in its body, else the factory's own `Refs #n` line (a part
 * of the issue, #118), else a factory/issue-<n> branch. `Refs` must start its line, so prose such as "see #12" never links.
 */
export function linkedIssueNumber(body, headRef) {
  const text = String(body ?? '');
  const m = text.match(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+#(\d+)\b/i);
  if (m) return Number(m[1]);
  const refs = text.match(/^[ \t]*Refs #(\d+)\b/im);
  if (refs) return Number(refs[1]);
  const b = String(headRef ?? '').match(/^factory\/issue-(\d+)$/);
  return b ? Number(b[1]) : undefined;
}

/** Changed paths with their blob SHAs: the fingerprint moves only when a file that matters changes content. */
export async function prFileShas(gh, number) {
  return (await gh.paged(`/repos/{repo}/pulls/${number}/files`)).map((f) => ({ path: f.filename, sha: f.sha }));
}

export async function prFiles(gh, number) {
  return (await gh.paged(`/repos/{repo}/pulls/${number}/files`)).map((f) => f.filename);
}

/**
 * Post a review. Comments on lines in the diff go inline (each thread then anchors to its line); the rest are
 * folded into the body. When GitHub refuses the review with a 422, the fallbacks run in this order, and each
 * keeps as much of the anchoring as GitHub will take:
 *   1. the review as asked, anchored comments inline;
 *   2. a blocking review (REQUEST_CHANGES) on a pull request the same account opened is refused by GitHub, so
 *      the same inline anchors go again as a COMMENT, with the verdict as a body prefix (the status check holds it);
 *   3. only if that is refused too, every comment is folded into the body;
 *   4. only if the folded review is refused as REQUEST_CHANGES, it is posted as a COMMENT.
 */
async function postReview(gh, e) {
  let index = null;
  try { index = diffIndex(await gh.paged(`/repos/{repo}/pulls/${e.pr}/files`)); }
  catch (err) { note(`review on PR #${e.pr}: could not read the diff, folding every comment (${err.message})`); }
  const { inline, folded } = index ? partitionComments(e.comments, index) : { inline: [], folded: e.comments };
  const anchors = inline.map(inlineComment);
  const body = e.body + foldSection(folded);
  const verdictPrefix = '**Changes requested.**\n\n';
  const send = (event, text, comments) => gh.req('POST', `/repos/{repo}/pulls/${e.pr}/reviews`, { commit_id: e.commitId, event, body: text, comments });
  const refused = (err) => { if (!hasStatus(err, 422)) throw err; };

  // 1. As asked.
  try { await send(e.event, body, anchors); return; }
  catch (err) {
    refused(err);
    if (!anchors.length) {
      // Nothing anchored, so this was already the folded review: only the verdict can be refused.
      if (e.event === 'COMMENT') throw err;
      note(`review on PR #${e.pr}: GitHub refused the ${e.event} review, posting it as a COMMENT (${err.message})`);
      await send('COMMENT', verdictPrefix + body, []);
      return;
    }
    note(`review on PR #${e.pr}: GitHub refused the review with ${anchors.length} inline comment(s) (${err.message})`);
  }
  // 2. Keep the anchors: a REQUEST_CHANGES that GitHub refuses on this pull request goes again as a COMMENT,
  // with the verdict as a body prefix (the status check still holds it).
  if (e.event !== 'COMMENT') {
    try { await send('COMMENT', verdictPrefix + body, anchors); return; }
    catch (err) { refused(err); note(`review on PR #${e.pr}: refused again as a COMMENT with its inline comments (${err.message})`); }
  }
  // 3. Last resort: every comment folded into the body, as the review asked.
  const all = e.body + foldSection(e.comments);
  note(`review on PR #${e.pr}: folding all ${e.comments.length} comment(s) into the body`);
  try { await send(e.event, all, []); return; }
  catch (err) { refused(err); if (e.event === 'COMMENT') throw err; }
  // 4. The verdict cannot be carried on this pull request: post the folded review as a plain comment.
  await send('COMMENT', verdictPrefix + all, []);
}

/**
 * The open pull requests from factory/docs. Every docs decision reads them through this one query shape (route facts,
 * the push guard, apply, republish and the duplicate check), so they all see the same answer. Throws when GitHub
 * cannot be read or GITHUB_REPOSITORY is unset; callers turn that into "unknown", which never writes.
 */
export async function openDocsPrs(gh) {
  const owner = (process.env.GITHUB_REPOSITORY ?? '').split('/')[0];
  if (!owner) throw new Error('GITHUB_REPOSITORY is not set');
  return gh.req('GET', `/repos/{repo}/pulls?state=open&head=${owner}:${DOCS_BRANCH}`);
}

/** Execute planned effects in order. Returns a log of what happened. */
export async function execute(gh, effects, { dryRun = false, onEffect = null } = {}) {
  const log = [];
  // Thread state, read live: a hold or a resolve must see what GitHub says now, not what the plan saw.
  // null when GitHub cannot be read: each caller then refuses the thread work (or holds the status) rather than guess.
  const threadCache = new Map();
  const threadsOf = async (pr) => {
    if (!threadCache.has(pr)) {
      try { threadCache.set(pr, await readThreads(gh, pr)); }
      catch (err) { note(`could not read the review threads of PR #${pr}: ${err.message}`); threadCache.set(pr, null); }
    }
    return threadCache.get(pr);
  };
  for (const e of effects) {
    if (dryRun) { log.push({ ...e, dryRun: true }); continue; }
    switch (e.op) {
      case 'comment':
        e.result = await gh.req('POST', `/repos/{repo}/issues/${e.issue}/comments`, { body: e.body }); break;
      case 'updateComment':
        await gh.req('PATCH', `/repos/{repo}/issues/comments/${e.id}`, { body: e.body }); break;
      case 'deleteComment':
        // Removes a step's own start comment once its result lives in another comment. A failure is logged: the
        // result is already posted, and a leftover start comment is only untidy.
        try { await gh.req('DELETE', `/repos/{repo}/issues/comments/${e.id}`); }
        catch (err) { note(`could not delete comment ${e.id}: ${err.message}`); }
        break;
      case 'addLabels':
        if (e.labels.length) await gh.req('POST', `/repos/{repo}/issues/${e.issue}/labels`, { labels: e.labels }); break;
      case 'removeLabel':
        try { await gh.req('DELETE', `/repos/{repo}/issues/${e.issue}/labels/${encodeURIComponent(e.label)}`); } catch (err) { if (!hasStatus(err, 404)) throw err; }
        break;
      case 'close':
        await gh.req('PATCH', `/repos/{repo}/issues/${e.issue}`, { state: 'closed', state_reason: e.reason }); break;
      case 'createIssue': {
        // A deduped issue (a playtest finding) is searched for before the POST: a replay finds the issue it filed.
        // A failed search throws, as a failed POST does, so the job never files a second copy it could not see.
        if (e.dedupe) {
          const [first] = await issuesWithMarker(gh, e.dedupe);
          if (first) { e.result = first; e.skipped = 'duplicate'; break; }
        }
        e.result = await gh.req('POST', `/repos/{repo}/issues`, { title: e.title, body: e.body, labels: e.labels });
        // Two writers can both search before either POSTs. After our POST, keep the oldest and close the rest.
        if (e.dedupe) e.result = await keepOldestFinding(gh, e.result, e.dedupe, note);
        break;
      }
      case 'createPr': {
        try {
          e.result = await gh.req('POST', `/repos/{repo}/pulls`, { head: e.head, base: e.base, title: e.title, body: e.body });
        } catch (err) {
          // A second run (new tests for the same PR) pushes to the branch of a PR that is already open.
          if (!hasStatus(err, 422) || !/already exists/i.test(err.message)) throw err;
          if (e.head === DOCS_BRANCH) {
            // The docs batch's pull request is the one open on factory/docs: it is adopted, and this run's body is not
            // posted into another batch's pull request. Its commits already replaced the branch before this point.
            const [docs] = await openDocsPrs(gh);
            if (!docs) throw err;
            e.result = docs;
            note(`docs-keeper: pull request #${docs.number} from ${DOCS_BRANCH} is open; this run's body was not added to it`);
            break;
          }
          const owner = gh.repo.split('/')[0];
          const [open] = await gh.req('GET', `/repos/{repo}/pulls?state=open&head=${encodeURIComponent(`${owner}:${e.head}`)}&base=${encodeURIComponent(e.base)}`);
          if (!open) throw err;
          e.result = open;
          await gh.req('POST', `/repos/{repo}/issues/${open.number}/comments`, { body: e.body });
          if (e.issue) await gh.req('POST', `/repos/{repo}/issues/${e.issue}/comments`, { body: `Pull request #${open.number} updated.` });
          break;
        }
        if (e.issue) await gh.req('POST', `/repos/{repo}/issues/${e.issue}/comments`, { body: `Pull request #${e.result.number} opened.` });
        break;
      }
      case 'updatePrBody': {
        // A fix run that states closes: the live body is read again here, so an edit made since planning is kept. Only
        // the factory's closing line moves. A pull request not on a factory/ branch is a human's: it is logged and skipped.
        const pr = await gh.req('GET', `/repos/{repo}/pulls/${e.pr}`);
        if (!isFactoryBranch(pr.head?.ref ?? '')) { note(`PR #${e.pr} is not on a factory/ branch: its body was not edited`); e.skipped = 'not a factory branch'; break; }
        const current = pr.body ?? '';
        const next = setClosingLine(current, e.issue, e.closes);
        if (next === current) { e.skipped = 'body already says it'; break; }
        await gh.req('PATCH', `/repos/{repo}/pulls/${e.pr}`, { body: next });
        note(`PR #${e.pr} body now says ${e.closes === false ? 'Refs' : 'Closes'} #${e.issue}`);
        break;
      }
      case 'closePr': {
        // Closes a duplicate docs pull request the factory opened. Only factory/docs is closed here, whatever the plan
        // said: the head and the author are read live before anything is written.
        if (e.head !== DOCS_BRANCH) throw new Error(`closePr refuses head "${e.head}": only ${DOCS_BRANCH} is closed here`);
        const pr = await gh.req('GET', `/repos/{repo}/pulls/${e.pr}`);
        if (pr.head?.ref !== DOCS_BRANCH) throw new Error(`closePr: #${e.pr} is not from ${DOCS_BRANCH}; left open`);
        if (pr.user?.login !== factoryBotLogin()) throw new Error(`closePr: #${e.pr} was not opened by the factory; left open`);
        if (pr.state !== 'open') { e.skipped = 'not open'; break; }
        if (e.body) await gh.req('POST', `/repos/{repo}/issues/${e.pr}/comments`, { body: e.body });
        await gh.req('PATCH', `/repos/{repo}/pulls/${e.pr}`, { state: 'closed' });
        note(`closed duplicate docs pull request #${e.pr}; #${e.keep} stays open`);
        break;
      }
      case 'recordNits':
        e.result = await recordNits(gh, e.items); break;
      case 'review':
        await postReview(gh, e);
        break;
      case 'note':
        note(e.message); break;
      case 'replyThread': {
        // A reply lands only in a factory thread that is still open on this PR. Anything else is logged and skipped.
        const list = await threadsOf(e.pr);
        if (!list) { e.skipped = 'unreadable'; break; }
        const t = list.find((x) => x.id === e.threadId);
        if (!t) { note(`reply skipped: thread ${e.threadId} is not on PR #${e.pr}`); e.skipped = 'not-in-pr'; break; }
        if (!t.factory || t.resolved || t.firstCommentId == null) { note(`reply skipped: thread on PR #${e.pr} is not an open factory thread`); e.skipped = 'not-open-factory'; break; }
        try { await gh.req('POST', `/repos/{repo}/pulls/${e.pr}/comments/${t.firstCommentId}/replies`, { body: e.body }); }
        catch (err) { note(`reply to a thread on PR #${e.pr} failed: ${err.message}`); e.skipped = 'failed'; }
        break;
      }
      case 'resolveThread': {
        // The reviewer that opened the thread closes it, and only after its evidence is in the thread.
        const list = await threadsOf(e.pr);
        if (!list) { e.skipped = 'unreadable'; break; }
        const t = list.find((x) => x.id === e.threadId);
        if (!t || !resolvable(t, e.agent)) { note(`resolve skipped on PR #${e.pr}: ${e.agent} does not own an open factory thread ${e.threadId}`); e.skipped = 'not-owner'; break; }
        try {
          if (t.firstCommentId != null) await gh.req('POST', `/repos/{repo}/pulls/${e.pr}/comments/${t.firstCommentId}/replies`, { body: e.evidence });
          await gh.gql('mutation($id:ID!){ resolveReviewThread(input:{threadId:$id}){ thread{ id isResolved } } }', { id: e.threadId });
          threadCache.delete(e.pr);
        } catch (err) { note(`resolve failed on PR #${e.pr}: ${err.message}`); e.skipped = 'failed'; }
        break;
      }
      case 'dismissReviews': {
        // A passing re-review must clear this agent's earlier "changes requested", which a plain COMMENT never does.
        // A thread still blocking the PR keeps the request in place: the hold is re-checked on live threads.
        if (e.holdOnThreads) {
          const open = await threadsOf(e.pr);
          if (open === null || blockingOpen(open).length) { note(`dismissal held on PR #${e.pr}: ${open === null ? 'the review threads could not be read' : 'a blocking review thread is open'}`); e.skipped = 'held'; break; }
        }
        const reviews = await gh.paged(`/repos/{repo}/pulls/${e.pr}/reviews`);
        for (const rv of reviews) {
          if (rv.state !== 'CHANGES_REQUESTED' || rv.user?.login !== e.by || !(rv.body ?? '').includes(`agent=${e.agent}`)) continue;
          try { await gh.req('PUT', `/repos/{repo}/pulls/${e.pr}/reviews/${rv.id}/dismissals`, { message: e.message }); }
          catch (err) { if (!hasStatus(err, 422)) throw err; }   // already dismissed or not dismissable: the status still carries the verdict
        }
        break;
      }
      case 'requestReviewers':
        try { await gh.req('POST', `/repos/{repo}/pulls/${e.pr}/requested_reviewers`, { reviewers: e.reviewers }); }
        catch (err) { if (!hasStatus(err, 422)) throw err; } // e.g. already reviewed or not a collaborator: the mention still notifies
        break;
      case 'status': {
        // A success is held while a blocking factory thread is open, whatever the plan thought: threads are
        // re-read here, after any resolves this run made.
        if (e.holdOnThreads && e.state === 'success') {
          const threads = await threadsOf(e.pr);
          if (threads === null) { e.state = 'failure'; e.description = 'Could not read the review threads.'; note(`status ${e.context} held on PR #${e.pr}: threads unreadable`); }
          else {
            const open = blockingOpen(threads);
            if (open.length) { e.state = 'failure'; e.description = `Blocking review thread open (${open.length}).`; note(`status ${e.context} held on PR #${e.pr}: ${open.length} blocking thread(s) open`); }
          }
        }
        await gh.req('POST', `/repos/{repo}/statuses/${e.sha}`, { state: e.state, context: e.context, description: e.description.slice(0, 140), target_url: e.targetUrl });
        break;
      }
      case 'draftRelease':
        e.result = await gh.req('POST', `/repos/{repo}/releases`, { tag_name: e.tag, name: e.name, body: e.body, draft: true }); break;
      case 'dispatch':
        await gh.req('POST', `/repos/{repo}/dispatches`, { event_type: e.type, client_payload: e.payload }); break;
      default:
        throw new Error(`unknown effect ${e.op}`);
    }
    log.push(e);
    // Called once the write has landed, so a caller that fails later knows exactly which writes reached GitHub.
    if (onEffect) onEffect(e);
  }
  return log;
}
