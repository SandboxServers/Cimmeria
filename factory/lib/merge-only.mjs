// Merge-only pushes: a push that only merges the base branch into a factory pull request leaves the pull
// request's own change where it was, so the reviews of the previous head still describe what the PR does.
//
// "The PR's own change" is the PR patch: the diff from the merge base to the head, with the hunk headers,
// context lines and "no newline" markers dropped. Only the added and removed lines, the file paths, the
// statuses and the renames count. So main changing lines next to the PR's lines does not change it, but a
// hand-resolved conflict that edits the PR's own lines does. Pure: no I/O. The reads are in merge-only-gh.mjs.
//
// The verdict fails closed. Any fact that cannot be read, any file list that may be truncated, and any file
// without a patch (other than a pure rename) means the reviewers are woken as before.

import { createHash } from 'node:crypto';
import { STATUS } from './config.mjs';

/** The compare API returns at most this many files; a list this long may be cut short, so it proves nothing. */
export const COMPARE_FILE_LIMIT = 300;

/**
 * The description a carried status carries: the head that was actually reviewed, whether a ready ping already went out
 * for the chain of carried heads ("(announced)"), then the original text.
 */
export const CARRIED_PREFIX_RE = /^Carried forward from ([0-9a-f]{7,40})( \(announced\))?: /;
export const carriedFromOf = (description) => String(description ?? '').match(CARRIED_PREFIX_RE)?.[1] ?? null;
export const carriedAnnouncedOf = (description) => Boolean(String(description ?? '').match(CARRIED_PREFIX_RE)?.[2]);
export const reviewText = (description) => String(description ?? '').replace(CARRIED_PREFIX_RE, '');

/**
 * The description of a carried status. `from` is the full SHA of the head that was reviewed (a chained carry keeps
 * the original one). `announced` says a ping already went out for that review's chain of heads, so the next ready
 * check stays quiet. At most 140 characters, the GitHub limit.
 */
export function carriedDescription(from, description, announced = false) {
  return `Carried forward from ${String(from).slice(0, 7)}${announced ? ' (announced)' : ''}: ${reviewText(description)}`.slice(0, 140);
}

/** The lines of a patch that a fingerprint keeps: added and removed lines, in order. */
export const changedLines = (patch) => String(patch).split('\n').filter((l) => l.startsWith('+') || l.startsWith('-'));

const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * The fingerprint of a PR's own change, from the compare API's file list. `{ ok: false, reason }` when it cannot
 * be proven (missing list, possibly truncated, a file without a patch that is not a pure rename).
 *
 * Known gap: the compare API's file list carries no file mode, and a patch holds only the content. A mode change (for
 * example the executable bit) on a file that also has a content patch is therefore not in the fingerprint. A mode-only
 * change has no patch and fails closed above. Accepted for now; a human should weigh it on a factory PR.
 */
export function patchFingerprint(files) {
  if (!Array.isArray(files)) return { ok: false, reason: 'the file list is missing' };
  if (files.length >= COMPARE_FILE_LIMIT) return { ok: false, reason: `the file list may be truncated (${files.length} files)` };
  const entries = [];
  for (const f of files) {
    const path = f?.filename;
    if (typeof path !== 'string' || !path) return { ok: false, reason: 'a file has no name' };
    const status = String(f.status ?? '');
    const hasPatch = typeof f.patch === 'string';
    // A pure rename has no patch because nothing in it changed; any other file without one (binary, mode-only) is unproven.
    if (!hasPatch && !(status === 'renamed' && f.changes === 0)) return { ok: false, reason: `no patch for ${path}` };
    entries.push({ path, from: f.previous_filename ?? null, status, lines: hasPatch ? changedLines(f.patch) : [] });
  }
  entries.sort((a, b) => byText(a.path, b.path) || byText(a.from ?? '', b.from ?? ''));
  return { ok: true, hash: createHash('sha256').update(JSON.stringify(entries)).digest('hex'), files: entries.length };
}

const COMPLETED = new Set(['success', 'failure']);
const completed = (s) => Boolean(s) && COMPLETED.has(s.state);

/**
 * Facts in, decision out. `facts`:
 *   before, after        patchFingerprint results for the previous head and the new head
 *   beforeSha            the previous head (the new head's first parent)
 *   codeReview, originality  the latest status of each on the previous head: { state, description, createdAt } or null
 *   touchesOriginality   the PR changes story or art-brief paths (originality was woken for it)
 *   pinnedSince          true when a contract pin is newer than the code-review status, null when unknown
 *   announced            true when a ready ping already went out for the previous head (its own marker)
 *   blocking             open blocking review threads now, or null when unreadable
 *   error                a read that failed outright, or null
 * A carry is "announced" when the previous head was announced or the carried review already says so.
 * Returns { skip: true, from7, statuses, reason } or { skip: false, reason } (wake the reviewers as today).
 */
export function mergeOnlyVerdict(facts = {}) {
  const wake = (reason) => ({ skip: false, reason });
  if (facts.error) return wake(facts.error);
  for (const [label, fp] of [['previous head', facts.before], ['new head', facts.after]]) {
    if (!fp?.ok) return wake(`could not prove the PR's own change is unchanged (${label}: ${fp?.reason ?? 'not read'})`);
  }
  if (facts.before.hash !== facts.after.hash) return wake("the PR's own change differs from the previous head");
  const review = facts.codeReview;
  if (!review) return wake('no code-review status on the previous head');
  if (!completed(review)) return wake(`code-review on the previous head is ${review.state}`);
  if (facts.touchesOriginality && !completed(facts.originality)) return wake('originality on the previous head is missing or pending');
  if (facts.pinnedSince !== false) return wake(facts.pinnedSince === true ? 'the contract was pinned after the review' : 'the contract pins could not be read');
  if (typeof facts.blocking !== 'number') return wake('the review threads could not be read');
  if (review.state === 'success' && facts.blocking > 0) return wake('a blocking review thread is open on a passing review');

  // A failing review stays failing (its blocking points still stand); a passing one stays passing only with no thread open.
  const announced = facts.announced === true || carriedAnnouncedOf(review.description);
  const carry = (s, context) => ({ context, state: s.state, description: carriedDescription(carriedFromOf(s.description) ?? facts.beforeSha, s.description, announced) });
  const statuses = [carry(review, STATUS.codeReview)];
  if (facts.touchesOriginality) statuses.push(carry(facts.originality, STATUS.originality));
  const from = carriedFromOf(review.description) ?? facts.beforeSha;
  const from7 = String(from).slice(0, 7);
  return { skip: true, from7, statuses, reason: `merge-only push: the PR's own change is unchanged; review carried from ${from7}` };
}

/** The ready markers in comment bodies, by the head SHA each one announced. */
export const PING_RE = /<!--\s*cimmeria-factory:ready sha=([0-9a-f]{40})\s*-->/g;
const markedShas = (comments) => comments.flatMap((b) => [...String(b ?? '').matchAll(PING_RE)].map((m) => m[1]));

/** Was a ready ping posted for this exact head? (The previous head's announcement, read when a merge-only push lands.) */
export const pingedHead = (comments, sha) => Boolean(sha) && markedShas(comments).includes(sha);

/**
 * Did a ping already go out for an earlier head of this PR's carried review? A fallback for a carry made before the
 * "(announced)" marker existed: the review's original head (`from`) was announced.
 */
export function pingedBefore(comments, from, sha) {
  if (!from) return false;
  return markedShas(comments).some((head) => head !== sha && head.startsWith(from));
}
