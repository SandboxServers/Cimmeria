// Route context builders: the live reads a routing decision needs (docs facts, PR and issue state, dependency context).
import { diagnosesOf } from '../lib/fingerprint.mjs';
import { dependencyState, latestDependencyRecord } from '../lib/dependency.mjs';
import { classifySender, amendNotice, amendMarker } from '../lib/routes.mjs';
import { parseMarkers } from '../lib/hop.mjs';
import { findNitsIssue, readNits, fixedIds, settleNits } from '../lib/nits.mjs';
import { cleanupOnClose } from '../lib/evidence-gh.mjs';
import { prFiles, prFileShas, execute, issueContext, linkedIssueNumber, note, resolveAmendPermissions, openDocsPrs } from '../lib/github.mjs';
import { findAmendments, latestPinRecord, supersedesOf } from '../lib/contract.mjs';
import { LABELS, autofixOn, factoryBotLogin, DOCS_WATERMARK, DOCS_BRANCH, DOCS_FIRST_RUN_DAYS } from '../lib/config.mjs';
import { parseWatermark } from '../lib/docs.mjs';
import { finalizeOnClose } from '../lib/scorecard-gh.mjs';
import { sanitize } from '../lib/outcome.mjs';
import { summary } from './shared.mjs';

// The PR a dispatch wakes an agent on. build-doctor needs the file list too (it picks hosted or Windows from it),
// so build.failed counts as well as review.changes.
export function dispatchPrNumber(event, payload) {
  if (event === 'repository_dispatch' && payload.action === 'factory.reconcile') {
    const s = payload.client_payload?.subject;
    return s?.type === 'pr' && Number.isInteger(s.number) ? s.number : undefined;
  }
  const pr = payload.client_payload?.pr;
  return event === 'repository_dispatch' && ['review.changes', 'review.rerun', 'review.audit', 'build.failed', 'verify.requested', 'dependency.cleared', 'unreal.reported'].includes(payload.action) && Number.isInteger(pr) ? pr : undefined;
}

/**
 * The pull request an infra.retry re-runs: the subject of the wake it carries. routes.mjs checks that PR against the
 * live pull request (livePrRefusal), so the route job reads it live too. Undefined when the wake is not about a PR.
 */
export function infraRetryPr(p) {
  const s = p?.wake?.subject;
  const n = Number(s?.number);
  return s?.type === 'pr' && Number.isInteger(n) && n > 0 ? n : undefined;
}

/**
 * What a closed issue or pull request sets off, in the route job: its final scorecard, and (for a pull request)
 * the loss of its evidence images. No agent is woken, and neither hook can fail the route.
 */
export async function closeHooks(gh, event, payload) {
  if (!gh) return;
  await finalizeOnClose(gh, event, payload);
  await cleanupOnClose(gh, event, payload).catch((e) => console.error(`evidence cleanup: ${e.message}`));
}

const DAY_MS = 24 * 60 * 60 * 1000;
const notFound = (e) => / -> 404:/.test(e.message);

/** Does routing need the docs batch's facts: a schedule, a dispatch that is not a republish, or a pull request merged to the default branch. */
export function needsDocsFacts(event, payload) {
  if (event === 'schedule') return true;
  if (event === 'workflow_dispatch') return !payload?.inputs?.republish_run;
  if (event === 'pull_request') {
    const pr = payload.pull_request;
    return payload.action === 'closed' && pr?.merged === true && pr?.base?.ref === (payload.repository?.default_branch ?? 'main');
  }
  return false;
}

/** A small text file's content at a ref (the watermark, the milestone), or null when the file is not there at that ref. */
async function fileAt(gh, path, ref) {
  try {
    const f = await gh.req('GET', `/repos/{repo}/contents/${path}?ref=${ref}`);
    if (f?.encoding !== 'base64' || typeof f.content !== 'string') throw new Error(`${path} at ${ref.slice(0, 12)} has no readable content`);
    return Buffer.from(f.content, 'base64').toString('utf8');
  } catch (e) {
    if (notFound(e)) return null;
    throw e;
  }
}

/** The milestone id recorded at a ref, or null. */
async function milestoneAt(gh, ref) {
  const text = await fileAt(gh, 'factory/milestone.json', ref);
  if (text == null) return null;
  const id = JSON.parse(text).id;
  return typeof id === 'string' && id ? id : null;
}

/**
 * The number of the open pull request from factory/docs, null when there is none, undefined when it cannot be read.
 * Every docs lookup goes through openDocsPrs, so the batch and its checks read the same thing.
 */
export async function openDocsPrNumber(gh) {
  try {
    const [open] = await openDocsPrs(gh);
    return open?.number ?? null;
  } catch (e) {
    console.error(`docs pull request not read: ${sanitize(e.message)}`);
    return undefined;
  }
}

/**
 * Why the docs batch must not push, or null. A push replaces factory/docs, which is the branch of the open docs
 * pull request, so it is refused while one is open, and whenever the open pull request cannot be read.
 */
export async function docsPushRefusal(gh) {
  const n = await openDocsPrNumber(gh);
  if (n === undefined) return `the open ${DOCS_BRANCH} pull request could not be read; not pushing`;
  if (n !== null) return `pull request #${n} from ${DOCS_BRANCH} is open, so its branch is not replaced; no new docs pull request`;
  return null;
}

/** A dry run's `--open-docs-pr`: a number, `none` for no open docs pull request, or undefined (the plan then refuses). */
export function dryOpenDocsPr(v) {
  if (v === 'none') return null;
  const n = Number(v);
  return typeof v === 'string' && Number.isInteger(n) && n > 0 ? n : undefined;
}

/**
 * The facts the docs batch decides on (`ctx.docs`, see docsDecision in routes.mjs), read from GitHub and never written:
 * the main SHA; the watermark, and whether main contains it; the code and docs pull requests merged to main since it;
 * the milestone at each end; any open factory/docs pull request. With no reachable watermark the window is the first
 * run's 14 days, and the milestone at the watermark is unknown. A read that fails returns `{ unreadable }`, which wakes nothing.
 */
export async function docsFacts(gh, now = new Date()) {
  try {
    const head = (await gh.req('GET', '/repos/{repo}/commits/main')).sha;
    const watermarkText = await fileAt(gh, DOCS_WATERMARK, 'main');
    const sha = parseWatermark(watermarkText);
    let reachable = false;
    let wmDate = null;
    let watermarkSetAt = null;
    let milestoneAtWatermark;
    if (sha) {
      const cmp = await gh.req('GET', `/repos/{repo}/compare/${sha}...${head}`).catch((e) => { if (notFound(e)) return null; throw e; });
      reachable = cmp != null && (cmp.status === 'ahead' || cmp.status === 'identical');
      const last = await gh.req('GET', `/repos/{repo}/commits?sha=main&path=${DOCS_WATERMARK}&per_page=1`);
      watermarkSetAt = last[0]?.commit?.committer?.date ?? null;
      if (reachable) {
        wmDate = (await gh.req('GET', `/repos/{repo}/commits/${sha}`)).commit?.committer?.date ?? null;
        if (!wmDate) throw new Error('the watermark commit has no date');
        milestoneAtWatermark = await milestoneAt(gh, sha);
      }
    }
    // Pull requests come newest-updated first: once one was last updated before the window opens, the rest were too.
    const cutoff = reachable ? Date.parse(wmDate) : now.getTime() - DOCS_FIRST_RUN_DAYS * DAY_MS;
    const mergedPrs = [];
    for (let page = 1; page <= 10; page++) {
      const batch = await gh.req('GET', `/repos/{repo}/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=100&page=${page}`);
      let pastWindow = false;
      for (const p of batch) {
        if (Date.parse(p.updated_at) < cutoff) { pastWindow = true; break; }
        const t = Date.parse(p.merged_at);
        if (Number.isFinite(t) && t > cutoff) mergedPrs.push({ number: p.number, mergedAt: p.merged_at, mergeCommitSha: p.merge_commit_sha, files: await prFiles(gh, p.number) });
      }
      if (pastWindow || batch.length < 100) break;
    }
    return {
      head,
      watermarkText,
      reachable,
      watermarkSetAt,
      milestoneAtWatermark,
      milestoneAtHead: await milestoneAt(gh, 'main'),
      mergedPrs,
      openDocsPr: await openDocsPrNumber(gh),
      now,
    };
  } catch (e) {
    return { unreadable: e.message };
  }
}


/** A pull request's body as GitHub has it now, and the issue it links to (#118). Unreadable means undefined: the closing line is left alone. */
export async function readLivePr(gh, number) {
  try {
    const pr = await gh.req('GET', `/repos/{repo}/pulls/${number}`);
    const issue = linkedIssueNumber(pr.body, pr.head?.ref);
    return Number.isInteger(issue) ? { body: pr.body ?? '', issue } : undefined;
  } catch (err) {
    note(`could not read PR #${number} to check its closing line: ${err.message}`);
    return undefined;
  }
}

// Live reads for a PR's external dependency and its earlier diagnoses. Only factory-signed comments count.
export async function prDependencyContext(gh, number) {
  const issue = await gh.req('GET', `/repos/{repo}/issues/${number}`);
  const bot = factoryBotLogin();
  const comments = (await gh.paged(`/repos/{repo}/issues/${number}/comments`)).map((c) => ({ id: c.id, author: c.user?.login, authorType: c.user?.type, body: c.body ?? '' }));
  const diagnoses = diagnosesOf(comments, bot);
  // The newest bot record is read even when the label is gone: a person who removed the label still needs it cleared.
  const record = latestDependencyRecord(comments, { bot });
  return { dependency: dependencyState({ labels: issue.labels ?? [], comments, bot }), record, diagnoses, changedShas: await prFileShas(gh, number) };
}

// One "Same failure" comment per fingerprint, edited in place with the count of repeats.
export async function sameFailureComment(gh, issue, sf) {
  const bot = factoryBotLogin();
  const tag = `<!-- cimmeria-factory:same-failure fp=${sf.fingerprint} -->`;
  const existing = (await gh.paged(`/repos/{repo}/issues/${issue}/comments`)).find((c) => c.user?.login === bot && (c.body ?? '').includes(tag));
  const seen = existing ? Number((existing.body.match(/seen (\d+) times/) ?? [0, 1])[1]) + 1 : 2;
  const link = `https://github.com/${process.env.GITHUB_REPOSITORY ?? ''}/issues/${issue}#issuecomment-${sf.diagnosis.commentId}`;
  const body = `Same failure as [the earlier diagnosis](${link}) (seen ${seen} times, latest at ${String(sf.head ?? '').slice(0, 12)}). No build doctor run: nothing that matters has changed.\n\n${tag}`;
  summary(`Same failure as diagnosis ${sf.diagnosis.commentId} on #${issue}; no build doctor run.`);
  await execute(gh, [existing ? { op: 'updateComment', id: existing.id, body } : { op: 'comment', issue, body }]);
}

/** The open items of the bulk-fix issue, for the nit-sweeper's routing; undefined when there is no issue yet. */
export async function openNits(gh) {
  const issue = await findNitsIssue(gh);
  if (!issue) return undefined;
  return { number: issue.number, open: readNits(issue.body).items.filter((i) => !i.checked) };
}

/** The number of the bulk-fix issue, or undefined. A read that fails must not fail the review that asked. */
export async function nitsNumber(gh) {
  try { return (await findNitsIssue(gh))?.number; } catch (e) { console.error(`bulk-fix issue not read: ${e.message}`); return undefined; }
}

/**
 * A merged nit-sweeper pull request ticks the items it fixed on the bulk-fix issue. The branch must be
 * this repository's own, since a fork's pull request body is not ours to trust.
 */
export async function settleSweep(gh, event, payload) {
  const pr = payload.pull_request;
  if (event !== 'pull_request' || payload.action !== 'closed' || !pr?.merged || !/^factory\/nits-/.test(pr.head?.ref ?? '')) return;
  if (pr.head?.repo?.full_name !== payload.repository?.full_name) return;
  const keys = fixedIds(pr.body);
  if (!keys.length) return;
  try {
    const r = await settleNits(gh, keys, pr.number);
    summary(r ? `ticked ${keys.length} item(s) on the bulk-fix issue #${r.number}` : 'no bulk-fix issue to tick');
  } catch (e) { console.error(`nits not ticked: ${e.message}`); }
}

/**
 * The amendments on an issue, each checked against its author's live permission (fail closed). The one
 * place that decides who may amend, used at approval, on a new comment and before spec runs.
 */
export async function amendmentsFor(gh, ctx) {
  const perms = await resolveAmendPermissions(gh, ctx.comments);
  return findAmendments(ctx, { canAmend: (c) => perms.get(c.author) ?? { allowed: false, permission: 'unknown' }, bot: factoryBotLogin() });
}

/** The association the REST list shows for a comment (what the App token saw), or 'none' when it is not listed. */
export const restAssociation = (ctx, id) => (ctx?.comments ?? []).find((c) => c.id === id)?.association ?? 'none';

/** Whether the factory already left this kind of notice for this comment (each is posted once). */
export const noticePosted = (ctx, bot, kind, id) => (ctx?.comments ?? []).some((c) => c.author === bot && String(c.body ?? '').includes(amendMarker(kind, id)));

/**
 * A new `/amend` on an issue. Posts at most one notice: that it is not pinned (the factory keeps working from
 * the pin), or why it was ignored. It wakes no agent and adds no label.
 */
export async function routeComment(gh, payload, decision) {
  const amend = decision.amend;
  const number = payload.issue?.number;
  if (!amend) { summary(`No agent woken: ${decision.ignore}`); return; }
  const who = `comment ${amend.commentId} by ${amend.author}`;
  // Both views of the association, so a reader can see whether they differ (the cause of a dropped owner `/amend`).
  const payloadAssoc = amend.association ?? 'none';
  if (amend.kind === 'ignored') { summary(`Amendment ${who} ignored: ${amend.reason} (payload association: ${payloadAssoc}).`); return; }
  if (!gh || !Number.isInteger(number)) { summary(`Amendment ${who} not checked: no GitHub access (payload association: ${payloadAssoc}).`); return; }
  const bot = factoryBotLogin();
  const ctx = await issueContext(gh, number);
  const found = await amendmentsFor(gh, ctx);
  const accepted = found.amendments.some((x) => x.id === amend.commentId);
  const ign = found.ignored.find((x) => x.id === amend.commentId);
  const seen = `REST-list association: ${restAssociation(ctx, amend.commentId)}; payload association: ${payloadAssoc}`;
  if (!accepted && !ign) { summary(`Amendment ${who} is not on the issue; nothing to say (${seen}).`); return; }
  const pin = latestPinRecord(ctx, { bot });
  // The new comment's own supersedes lines: the stale notice says they take effect only on re-approval.
  const own = (ctx.comments ?? []).find((c) => c.id === amend.commentId);
  const supersedes = own ? supersedesOf(own.body).filter((s) => s.target != null) : [];
  const note = amendNotice({
    issue: number, commentId: amend.commentId, pin: pin?.pin ?? null, pinCommentId: pin?.id, pinAt: pin?.at,
    allowed: accepted, reason: ign?.reason, association: ign?.association ?? restAssociation(ctx, amend.commentId),
    alreadyPosted: noticePosted(ctx, bot, accepted ? 'stale' : 'ignored', amend.commentId), supersedes,
  });
  if (note) await execute(gh, [note]);
  const outcome = note ? 'notice posted' : `nothing to post (${accepted ? 'accepted' : ign.reason})`;
  summary(`Amendment ${who} checked (${seen}): ${accepted ? 'accepted' : `ignored: ${ign.reason}`}; ${outcome}.`);
}

/**
 * The live state a reconcile repair on an issue is checked against: open, halted, approved, who last set
 * spec:approved (a human or a bot), and whether an open pull request already closes it. Undefined when it
 * cannot be read, which refuses the repair.
 */
export async function issueInfo(gh, number) {
  try {
    const i = await gh.req('GET', `/repos/{repo}/issues/${number}`);
    if (i.pull_request) return { pull: true };
    const labels = (i.labels ?? []).map((l) => l.name);
    const events = await gh.paged(`/repos/{repo}/issues/${number}/events`);
    const approval = events.filter((e) => e.event === 'labeled' && e.label?.name === LABELS.specApproved).pop();
    const prs = await gh.paged('/repos/{repo}/pulls?state=open');
    return {
      open: i.state === 'open',
      halted: labels.includes(LABELS.halted),
      approved: labels.includes(LABELS.specApproved),
      approvedBy: approval ? (classifySender(approval.actor) === 'human' ? 'human' : (approval.actor?.login ?? null)) : null,
      openPr: prs.some((p) => linkedIssueNumber(p.body, p.head?.ref) === number),
    };
  } catch (e) { console.error(`could not read issue #${number}: ${e.message}`); return undefined; }
}

/** Who opened a PR (the first hop marker in its body names the agent), and its state. */
export async function prInfo(gh, number) {
  try {
    const p = await gh.req('GET', `/repos/{repo}/pulls/${number}`);
    return {
      agent: parseMarkers(p.body ?? '')[0]?.agent ?? null,
      open: p.state === 'open',
      halted: (p.labels ?? []).some((l) => l.name === LABELS.halted),
      autofix: autofixOn({ labels: (p.labels ?? []).map((l) => l.name), author: p.user?.login }),
      noAutofix: (p.labels ?? []).some((l) => l.name === LABELS.noAutofix),
      headRef: p.head?.ref,
      headSha: p.head?.sha,
      // Hop markers in a PR body can be forged; the head repository cannot.
      fork: !p.head?.repo?.full_name || p.head.repo.full_name !== p.base?.repo?.full_name,
    };
  } catch (e) { console.error(`could not read pull request #${number}: ${e.message}`); return undefined; }
}
