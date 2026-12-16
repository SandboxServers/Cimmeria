// Reads for a merge-only push (see merge-only.mjs). Every read fails closed: a read that errors leaves its fact
// unproven, and mergeOnlyVerdict then wakes the reviewers as they were woken before this check existed.

import { STATUS, ORIGINALITY_PATHS } from './config.mjs';
import { readThreads, linkedIssueNumber } from './github.mjs';
import { blockingOpen } from './threads.mjs';
import { patchFingerprint, carriedFromOf, pingedHead } from './merge-only.mjs';

const PIN_PREFIX = '<!-- cimmeria-factory:contract ';

/** The PR's own change between two commits: the compare API's files from the base to the head (three dots). */
async function fingerprintBetween(gh, base, head) {
  try {
    const cmp = await gh.req('GET', `/repos/{repo}/compare/${base}...${head}`);
    return patchFingerprint(cmp?.files);
  } catch (err) {
    return { ok: false, reason: `the compare of ${String(base).slice(0, 7)}...${String(head).slice(0, 7)} failed (${err.message})` };
  }
}

/** The newest status per context, by creation time (the commit's status list is newest first, but do not rely on it). */
export function latestStatuses(list) {
  const latest = new Map();
  for (const s of list ?? []) {
    const cur = latest.get(s.context);
    if (!cur || String(s.created_at ?? '') > String(cur.created_at ?? '')) latest.set(s.context, s);
  }
  return latest;
}

const asFact = (s) => (s ? { state: s.state, description: s.description ?? '', createdAt: s.created_at ?? null } : null);

/**
 * Gather the facts mergeOnlyVerdict decides on. `before` is the previous head, `after` the new head, `baseSha` the PR's
 * base branch head. `pr` is the pull_request payload. `touchesOriginality` is read from the PR's files.
 */
export async function gatherMergeOnly(gh, { number, pr, before, after, baseSha, touchesOriginality = false }) {
  const facts = { before: null, after: null, beforeSha: before ?? null, codeReview: null, originality: null, touchesOriginality, announced: null, pinnedSince: null, blocking: null, error: null };
  if (!before || !after || !baseSha) {
    facts.error = 'the previous head, the new head or the base is not in the event';
    return facts;
  }
  facts.before = await fingerprintBetween(gh, baseSha, before);
  facts.after = await fingerprintBetween(gh, baseSha, after);

  // The review that is carried: the latest code-review and originality status on the previous head.
  try {
    const latest = latestStatuses(await gh.paged(`/repos/{repo}/commits/${before}/statuses`));
    facts.codeReview = asFact(latest.get(STATUS.codeReview));
    facts.originality = asFact(latest.get(STATUS.originality));
  } catch (err) {
    facts.error = `the statuses on the previous head could not be read (${err.message})`;
    return facts;
  }

  // The PR's comments. A ready ping for the previous head marks it announced, so the carry stays quiet (see readyPlan).
  // Unreadable comments fail closed: the reviewers are woken as before.
  let comments;
  try {
    comments = await gh.paged(`/repos/{repo}/issues/${number}/comments`);
  } catch (err) {
    facts.error = `the comments on the pull request could not be read (${err.message})`;
    return facts;
  }
  facts.announced = pingedHead(comments.map((c) => c.body ?? ''), before);

  // A contract pin newer than the review it would carry. The pins are posted on the linked issue when it is approved
  // (cli.mjs posts them to the issue, not the PR), so they are read from there. A review that was itself carried is
  // dated from the head it reviewed, so a pin between that review and the carry still counts.
  // Unreadable pins fail closed: pinnedSince is null and the reviewers are woken.
  try {
    const issue = linkedIssueNumber(pr?.body, pr?.head?.ref);
    if (!issue) facts.pinnedSince = false;
    else {
      const issueComments = await gh.paged(`/repos/{repo}/issues/${issue}/comments`);
      let reviewedAt = facts.codeReview?.createdAt ?? null;
      const origin = carriedFromOf(facts.codeReview?.description);
      if (origin) reviewedAt = latestStatuses(await gh.paged(`/repos/{repo}/commits/${origin}/statuses`)).get(STATUS.codeReview)?.created_at ?? null;
      const pins = issueComments.filter((c) => String(c.body ?? '').includes(PIN_PREFIX));
      facts.pinnedSince = reviewedAt === null ? null : pins.some((c) => String(c.created_at ?? '') > String(reviewedAt));
    }
  } catch {
    facts.pinnedSince = null;
  }

  // Blocking review threads open now. Unreadable threads leave the count unknown.
  try {
    const threads = await readThreads(gh, number);
    facts.blocking = Array.isArray(threads) ? blockingOpen(threads).length : null;
  } catch {
    facts.blocking = null;
  }
  return facts;
}

export const ORIGINALITY_TOUCHED = (files) => (files ?? []).some((f) => ORIGINALITY_PATHS.some((re) => re.test(f)));
