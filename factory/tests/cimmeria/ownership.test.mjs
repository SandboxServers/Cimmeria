// FR-46 (C24, D-FR31): ownershipVerdict, one test per step in order, plus the owning claim. Pure: the comments are given.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ownershipVerdict } from '../../cimmeria/ownership.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { claimComment, BOT, FUTURE, PAST } from './review2-helpers.mjs';

const NOW = '2026-06-01T00:00:00.000Z';
const AT = Date.parse(NOW);
const GEN = 3;
const INPUT = '0123456789abcdef';
const triage = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
const subject = (over = {}) => ({
  type: 'issue', number: 12, generation: { id: GEN }, approval: { inputHash: INPUT }, claim: { id: 5, attempt: 1 }, ...over,
});

test('ownershipVerdict returns null for the owning claim', () => {
  const comments = [claimComment(5, GEN, 'claimed', FUTURE)];
  assert.equal(ownershipVerdict(comments, subject(), triage, 'triage', AT), null);
});

test('ownershipVerdict step 1: a claim id that is not a positive integer is no execution claim', () => {
  const comments = [claimComment(5, GEN, 'claimed', FUTURE)];
  assert.deepEqual(ownershipVerdict(comments, subject({ claim: undefined }), triage, 'triage', AT), { reason: 'deferred: no execution claim' });
  assert.deepEqual(ownershipVerdict(comments, subject({ claim: { id: 0 } }), triage, 'triage', AT), { reason: 'deferred: no execution claim' });
});

test('ownershipVerdict step 2: no claim by the bot with that id is claim not found', () => {
  const comments = [claimComment(6, GEN, 'claimed', FUTURE)];
  assert.deepEqual(ownershipVerdict(comments, subject(), triage, 'triage', AT), { reason: 'deferred: claim 5 not found' });
});

test('ownershipVerdict step 3: a completed claim in the generation names it and refuses', () => {
  const comments = [claimComment(4, GEN, 'completed', PAST), claimComment(5, GEN, 'claimed', FUTURE)];
  assert.deepEqual(ownershipVerdict(comments, subject(), triage, 'triage', AT), {
    reason: `deferred: generation ${GEN} already completed`, completed: true, by: 4,
  });
});

test('ownershipVerdict step 4: an own claim that is not claimed or recovering names its state', () => {
  const comments = [claimComment(5, GEN, 'withheld', FUTURE)];
  assert.deepEqual(ownershipVerdict(comments, subject(), triage, 'triage', AT), { reason: 'deferred: claim 5 is withheld' });
});

test('ownershipVerdict step 5: an input or attempt that differs from this run does not match', () => {
  const comments = [claimComment(5, GEN, 'claimed', FUTURE, 'fedcba9876543210')];
  assert.deepEqual(ownershipVerdict(comments, subject(), triage, 'triage', AT), { reason: 'deferred: claim 5 does not match this run' });
  const retried = [claimComment(5, GEN, 'claimed', FUTURE)];
  assert.deepEqual(ownershipVerdict(retried, subject({ claim: { id: 5, attempt: 2 } }), triage, 'triage', AT), { reason: 'deferred: claim 5 does not match this run' });
});

test('ownershipVerdict step 6: an own claim at or past its expiry is expired', () => {
  const comments = [claimComment(5, GEN, 'claimed', PAST)];
  assert.deepEqual(ownershipVerdict(comments, subject(), triage, 'triage', AT), { reason: 'deferred: claim 5 expired' });
});

test('ownershipVerdict step 7: a claim that lost the generation to an older live claim is lost, and a claimed one is superseded', () => {
  const comments = [claimComment(2, GEN, 'claimed', FUTURE), claimComment(5, GEN, 'claimed', FUTURE)];
  assert.deepEqual(ownershipVerdict(comments, subject(), triage, 'triage', AT), { reason: 'deferred: claim 5 lost to 2', supersede: true });
});

test('ownershipVerdict step 7: a recovering claim that lost is not superseded', () => {
  const comments = [claimComment(2, GEN, 'claimed', FUTURE), claimComment(5, GEN, 'recovering', FUTURE)];
  assert.deepEqual(ownershipVerdict(comments, subject(), triage, 'triage', AT), { reason: 'deferred: claim 5 lost to 2', supersede: false });
});

test('ownershipVerdict applies only to an issue in triage: shadow, off and a pull request get null', () => {
  const comments = [claimComment(5, GEN, 'withheld', FUTURE)];
  const shadow = loadPolicy({ FACTORY_MODE: 'shadow', FACTORY_BOT_LOGIN: BOT });
  assert.equal(ownershipVerdict(comments, subject(), shadow, 'triage', AT), null);
  assert.equal(ownershipVerdict(comments, subject({ type: 'pr' }), triage, 'triage', AT), null);
});

test('ownershipVerdict step 3: a completed claim of another agent counts, a completed marker by a non-bot does not', () => {
  const other = claimComment(4, GEN, 'completed', PAST);
  other.body = other.body.replace('agent=triage', 'agent=spec-writer');
  assert.equal(ownershipVerdict([other, claimComment(5, GEN, 'claimed', FUTURE)], subject(), triage, 'triage', AT).completed, true);
  const forged = { ...claimComment(4, GEN, 'completed', PAST), user: { login: 'someone-else', type: 'User' } };
  assert.equal(ownershipVerdict([forged, claimComment(5, GEN, 'claimed', FUTURE)], subject(), triage, 'triage', AT), null);
});

test('ownershipVerdict step 6: a claim expiring exactly now is expired', () => {
  assert.deepEqual(ownershipVerdict([claimComment(5, GEN, 'claimed', NOW)], subject(), triage, 'triage', AT), { reason: 'deferred: claim 5 expired' });
});
