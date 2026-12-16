// Incremental review, part 2b (#122): a code-reviewer's needs_full_review request is one hop. It dispatches
// review.rerun while the next hop fits MAX_HOPS; the rerun wakes code-reviewer on the same head and round, as a full
// review. Refused at the cap, the head fails for a person. Pure logic only: no GitHub call is made.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planEffects } from '../lib/effects.mjs';
import { route } from '../lib/routes.mjs';
import { reviewRoundPlan } from '../lib/review-wiring.mjs';
import { dispatchPrNumber } from '../cli.mjs';
import { startBody } from '../lib/progress.mjs';
import { reviewerEscalation, escalationAllowed } from '../lib/review-round.mjs';
import { MAX_HOPS } from '../lib/config.mjs';

delete process.env.GITHUB_STEP_SUMMARY;

const review = (over = {}) => ({ verdict: 'pass', summary_markdown: 's', contract: [], comments: [], thread_resolutions: [], ...over });
const subject = { type: 'pr', number: 9, headRef: 'factory/issue-122', headSha: 'sha9', autofix: true };
const ctxWith = (hop, extra = {}) => ({ hop, round: 1, subject, threads: [], review: { mode: 'incremental', changed: ['src/a.mjs'] }, ...extra });
const ASK = 'The change touches the dispatch wiring; the incremental package does not show the caller.';
const asks = (over = {}) => review({ needs_full_review: ASK, ...over });

test('reviewerEscalation reads the request only in an incremental round', () => {
  assert.deepEqual(reviewerEscalation(asks(), 'incremental'), { trigger: 'reviewer-request', detail: ASK });
  assert.equal(reviewerEscalation(asks(), 'full'), null);
  assert.equal(reviewerEscalation(review(), 'incremental'), null);
  assert.equal(reviewerEscalation(asks({ needs_full_review: '   ' }), 'incremental'), null);
  assert.equal(reviewerEscalation(asks({ needs_full_review: 'x'.repeat(500) }), 'incremental').detail.length, 300);
});

test('an escalation within the hop cap dispatches review.rerun on the same head and round', () => {
  const fx = planEffects('code-reviewer', asks(), ctxWith(2));
  const d = fx.find((f) => f.op === 'dispatch');
  assert.equal(d.type, 'review.rerun');
  assert.equal(d.payload.pr, 9);
  assert.equal(d.payload.head_sha, 'sha9');
  assert.equal(d.payload.head_ref, 'factory/issue-122');
  assert.equal(d.payload.hop, 2);
  assert.equal(d.payload.round, 1);
  assert.equal(d.payload.reviewer, 'code-reviewer');
  assert.equal(d.payload.reason, ASK);
});

test('a requested escalation is pending, not a pass: no dismissal, no fix round', () => {
  const fx = planEffects('code-reviewer', asks(), ctxWith(2));
  assert.equal(fx.find((f) => f.op === 'status').state, 'pending');
  assert.equal(fx.find((f) => f.op === 'status').description, 'Full review requested by the reviewer');
  assert.equal(fx.find((f) => f.op === 'dismissReviews'), undefined);
  assert.equal(fx.find((f) => f.op === 'dispatch' && f.type === 'review.changes'), undefined);
  assert.equal(fx.find((f) => f.op === 'review').event, 'COMMENT');
  assert.match(fx.find((f) => f.op === 'review').body, /a full review of this head runs now/);
});

test('a requested escalation keeps blocking findings open and names no fix step', () => {
  const blocking = asks({ verdict: 'block', comments: [{ path: 'src/a.mjs', line: 4, severity: 'blocking', body: 'Missing check.', blocking_reason: 'correctness-bug', evidence: 'repro', lenses: ['bugs'] }] });
  const fx = planEffects('code-reviewer', blocking, ctxWith(2));
  assert.equal(fx.find((f) => f.op === 'review').event, 'REQUEST_CHANGES');
  assert.equal(fx.find((f) => f.op === 'status').state, 'pending');
  assert.equal(fx.find((f) => f.op === 'dispatch' && f.type === 'review.changes'), undefined);
  assert.equal(fx.find((f) => f.op === 'dispatch' && f.type === 'review.rerun')?.payload.hop, 2);
});

test('at the hop cap the request is refused: failure for a person, no rerun', () => {
  assert.equal(escalationAllowed(MAX_HOPS - 1), true);
  assert.equal(escalationAllowed(MAX_HOPS), false);
  const fx = planEffects('code-reviewer', asks(), ctxWith(MAX_HOPS));
  assert.equal(fx.find((f) => f.op === 'dispatch' && f.type === 'review.rerun'), undefined);
  const st = fx.find((f) => f.op === 'status');
  assert.equal(st.state, 'failure');
  assert.equal(st.description, 'Full review needed; no hop left');
  assert.match(fx.find((f) => f.op === 'review').body, /no hop left/);
  assert.equal(fx.find((f) => f.op === 'dispatch' && f.type === 'review.changes'), undefined);
});

test('at the cap with a blocking verdict the fix step is still named', () => {
  const blocking = asks({ verdict: 'block', comments: [{ path: 'src/a.mjs', line: 4, severity: 'blocking', body: 'Missing check.', blocking_reason: 'correctness-bug', evidence: 'repro', lenses: ['bugs'] }] });
  const fx = planEffects('code-reviewer', blocking, ctxWith(MAX_HOPS));
  assert.equal(fx.find((f) => f.op === 'status').state, 'failure');
  assert.equal(fx.find((f) => f.op === 'dispatch' && f.type === 'review.changes')?.payload.hop, MAX_HOPS);
});

test('a full round ignores the request: the verdict stands as before', () => {
  const fx = planEffects('code-reviewer', asks(), ctxWith(2, { review: { mode: 'full', changed: [] } }));
  assert.equal(fx.find((f) => f.op === 'dispatch' && f.type === 'review.rerun'), undefined);
  assert.equal(fx.find((f) => f.op === 'status').state, 'success');
  assert.ok(fx.find((f) => f.op === 'dismissReviews'));
});

test('route: review.rerun wakes code-reviewer on the live head as a full review, at the dispatched hop', () => {
  const live = { fork: false, open: true, halted: false, headRef: 'factory/issue-122', headSha: 'sha9' };
  const p = { pr: 9, head_ref: 'factory/issue-122', head_sha: 'sha9', hop: 2, round: 1, reviewer: 'code-reviewer', reason: ASK };
  const r = route('repository_dispatch', { action: 'review.rerun', sender: 'bot', client_payload: p }, { pr: live });
  assert.equal(r.wake.length, 1);
  assert.equal(r.wake[0].agent, 'code-reviewer');
  assert.equal(r.wake[0].data.full_review, true);
  assert.equal(r.wake[0].data.reason, ASK);
  assert.deepEqual(r.wake[0].subject, { type: 'pr', number: 9, headRef: 'factory/issue-122', headSha: 'sha9' });
});

test('route: a rerun for a head that has moved on is ignored', () => {
  const live = { fork: false, open: true, halted: false, headRef: 'factory/issue-122', headSha: 'newer' };
  const p = { pr: 9, head_ref: 'factory/issue-122', head_sha: 'sha9', hop: 2, round: 1 };
  const r = route('repository_dispatch', { action: 'review.rerun', sender: 'bot', client_payload: p }, { pr: live });
  assert.deepEqual(r.wake, []);
  assert.match(r.ignore, /stale/);
});

test('route: a rerun from a fork or a closed PR is ignored', () => {
  const p = { pr: 9, head_ref: 'factory/issue-122', head_sha: 'sha9', hop: 2, round: 1 };
  assert.deepEqual(route('repository_dispatch', { action: 'review.rerun', sender: 'bot', client_payload: p }, { pr: { fork: true, open: true, halted: false, headRef: 'factory/issue-122', headSha: 'sha9' } }).wake, []);
  assert.deepEqual(route('repository_dispatch', { action: 'review.rerun', sender: 'bot', client_payload: p }, { pr: { fork: false, open: false, halted: false, headRef: 'factory/issue-122', headSha: 'sha9' } }).wake, []);
});

test('route: a rerun without a pull request is ignored', () => {
  const r = route('repository_dispatch', { action: 'review.rerun', sender: 'bot', client_payload: {} }, {});
  assert.deepEqual(r.wake, []);
  assert.match(r.ignore, /without a pull request/);
});

test('dispatchPrNumber names the PR a review.rerun dispatch is about', () => {
  assert.equal(dispatchPrNumber('repository_dispatch', { action: 'review.rerun', client_payload: { pr: 7 } }), 7);
});

test('reviewRoundPlan with a requested full review is full, with the reason as its trigger, and makes no GitHub call', async () => {
  const gh = { req: async () => { throw new Error('no GitHub call expected'); }, paged: async () => { throw new Error('no GitHub call expected'); }, gql: async () => { throw new Error('no GitHub call expected'); } };
  const requested = { trigger: 'reviewer-request', detail: ASK };
  const plan = await reviewRoundPlan({ gh, pr: 9, head: 'sha9', enabled: true, requested });
  assert.equal(plan.incremental, undefined);
  assert.equal(plan.review.review_mode, 'full');
  assert.deepEqual(plan.review.review_triggers, [requested]);
});

test('the start comment says why a requested full review runs, and does not notify through @-mentions', () => {
  const body = startBody({ agent: 'code-reviewer', hop: 2, data: { full_review: true, reason: 'ask @octocat to look' } }, null);
  assert.match(body, /Full review requested by the reviewer: ask @​octo/);
  assert.doesNotMatch(startBody({ agent: 'code-reviewer', hop: 1, data: {} }, null), /Full review requested/);
});
