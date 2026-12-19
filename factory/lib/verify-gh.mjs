// verify's GitHub side: decide whether a PR's commit is green enough to capture, and read the approved
// contract its acceptance criteria come from. Apply (and the route job) call these; nothing here writes
// except the pending status and the verify.requested dispatch that go with it.

import { STATUS, LABELS, CI_WORKFLOW_NAME, VERIFY_ENABLED, autofixOn } from './config.mjs';
import { isFactoryBranch } from './effects.mjs';
import { parseMarkers } from './hop.mjs';
import { latestRun } from './ready.mjs';
import { issueContext, linkedIssueNumber } from './github.mjs';
import { resolveContract, latestPin } from './contract.mjs';
import { verifyGreen, isFollowUpBranch, parseCriteria, findEvidenceComment } from './verify.mjs';

/**
 * The approved contract behind a PR: its linked issue's pinned brief, and the criteria verify covers.
 * Pure of writes. `pinned` is false when the issue has no pin (and so no criteria are checked).
 * @returns {Promise<{ pinned: boolean, criteria: string[], issue: number|null }>}
 */
export async function specForPr(gh, prNumber) {
  const pr = await gh.req('GET', `/repos/{repo}/pulls/${prNumber}`);
  const issue = linkedIssueNumber(pr.body, pr.head?.ref) ?? null;
  if (!issue) return { pinned: false, criteria: [], issue: null };
  const context = await issueContext(gh, issue);
  const r = resolveContract(context, { pin: latestPin(context) ?? undefined });
  if (!r.ok || !r.pinned) return { pinned: false, criteria: [], issue };
  return { pinned: true, criteria: parseCriteria(r.brief?.body ?? ''), issue };
}

/** The PR's evidence comment (the one verify edits in place), or null. */
export async function evidenceCommentOf(gh, number) {
  return findEvidenceComment(await gh.paged(`/repos/{repo}/issues/${number}/comments`), number);
}

/**
 * Has everything else passed on this PR's head? If so, and verify has not already started on it, set the
 * pending status and send verify.requested for this commit. Never throws into apply's path: the caller
 * logs the reason it returned.
 * @returns {Promise<{ requested: boolean, reason: string }>}
 */
export async function requestVerifyIfGreen(gh, number, { hop, round = 0, execute, runUrl, enabled = VERIFY_ENABLED }) {
  // Gated off until the game-side capture hook exists (config.mjs): nothing is read, set or sent.
  if (!enabled) return { requested: false, reason: 'verify is off until the game-side capture hook exists' };
  const pr = await gh.req('GET', `/repos/{repo}/pulls/${number}`);
  if (pr.state !== 'open') return { requested: false, reason: 'pull request is not open' };
  if (pr.draft) return { requested: false, reason: 'draft pull request' };
  const labels = (pr.labels ?? []).map((l) => l.name);
  if (labels.includes(LABELS.halted)) return { requested: false, reason: 'pull request is halted' };
  if (pr.head?.repo?.full_name !== pr.base?.repo?.full_name) return { requested: false, reason: 'pull request is from a fork' };
  const ref = pr.head.ref;
  if (!isFactoryBranch(ref) && !autofixOn({ labels, author: pr.user?.login })) return { requested: false, reason: 'not a factory branch' };
  const sha = pr.head.sha;
  const combined = await gh.req('GET', `/repos/{repo}/commits/${sha}/status`);
  const statuses = combined.statuses ?? [];
  // Latest state per context (the API lists newest first), so a finished verify is not asked again.
  if (statuses.some((s) => s.context === STATUS.verify)) return { requested: false, reason: 'verify already set on this commit' };
  const files = (await gh.paged(`/repos/{repo}/pulls/${number}/files`)).map((f) => f.filename);
  const comments = (await gh.paged(`/repos/{repo}/issues/${number}/comments`)).map((c) => c.body ?? '');
  const runs = await gh.req('GET', `/repos/{repo}/actions/runs?head_sha=${sha}&per_page=50`);
  const ci = latestRun(runs?.workflow_runs ?? [], CI_WORKFLOW_NAME);
  // test-engineer's comment carries its hop marker. Follow-up PRs (factory/pr-<n>-*) get no tests of their own.
  const hasTests = isFollowUpBranch(ref) || comments.some((b) => parseMarkers(b).some((m) => m.agent === 'test-engineer'));
  const g = verifyGreen({ statuses, files, ci, hasTests });
  if (!g.green) return { requested: false, reason: `waiting on ${g.waiting.join(', ')}` };
  await execute(gh, [
    { op: 'status', sha, context: STATUS.verify, state: 'pending', description: 'Waiting for the capture to start', targetUrl: runUrl },
    { op: 'dispatch', type: 'verify.requested', payload: { pr: number, head_ref: ref, head_sha: sha, hop, round } },
  ]);
  return { requested: true, reason: 'green; verify requested' };
}
