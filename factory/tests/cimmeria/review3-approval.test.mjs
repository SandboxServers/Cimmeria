// AR3.3 (FR-48, D-FR30): an approval's input is fixed by approval-time evidence, not by the live body at admission.
// The CLI cases route a late delivery against a live body that changed (B2); the unit cases call admit on a fake client.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flow, freshState, claimComment, fixture, PAST, BOT, generationId } from './review2-helpers.mjs';
import { inputHash } from '../../cimmeria/approval.mjs';
import { admit, loadPolicy } from '../../cimmeria/policy.mjs';
import { approvalState } from '../../cimmeria/lifecycle.mjs';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';

const POLICY = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
const OPT_IN = POLICY.optInLabel;
const SENDER = { login: 'fixture-maintainer', type: 'User' };
const TITLE = fixture.state.issues['12'].title;
const B1 = fixture.state.issues['12'].body;
const B0 = 'An earlier draft of this report, delivered late, names a different cooldown entirely.';
const B2 = 'After dying and respawning, the cooldown timers reset only after the zone changes.';
const issueOf = (body) => ({ number: 12, title: TITLE, body, labels: [{ name: OPT_IN }] });
const labeled = (body = B1) => ({ action: 'labeled', label: { name: OPT_IN }, sender: SENDER, issue: issueOf(body) });
const liveB2 = (mutate) => freshState((s) => { s.issues['12'].body = B2; mutate?.(s); });
const routeOne = (state, payload) => flow(state, { event: { name: 'issues', payload }, result: null });
const woke = (out) => JSON.parse(out.routed.wake ?? '[]');
const admitWith = (state, payload) => admit({ event: 'issues', payload }, POLICY, createFakeGitHub(state));

test('AR3.3 a late labeled delivery after a live body change wakes nothing', async () => {
  const out = await routeOne(liveB2(), labeled(B1));
  assert.deepEqual(woke(out), []);
  assert.equal(out.writes, 0);
  assert.equal(out.routed.rejected, 'STALE_APPROVAL');
});

test('AR3.3 a late edited delivery after a live body change wakes nothing', async () => {
  const payload = { action: 'edited', changes: { title: { from: 'an older title' } }, sender: SENDER, issue: issueOf(B1) };
  const out = await routeOne(liveB2(), payload);
  assert.deepEqual(woke(out), []);
  assert.equal(out.writes, 0);
  assert.equal(out.routed.rejected, 'UNAUTHORIZED_APPROVAL');
});

test('AR3.3 a reopened delivery without a claim is refused until the opt-in is re-applied', async () => {
  const payload = { action: 'reopened', sender: SENDER, issue: issueOf(B1) };
  const out = await routeOne(liveB2(), payload);
  assert.deepEqual(woke(out), []);
  assert.equal(out.writes, 0);
  assert.equal(out.routed.rejected, 'UNAUTHORIZED_APPROVAL');
  assert.match(out.routed.stderr, /re-apply the opt-in label/);
});

test('AR3.3 an interrupted recovery is refused when the body differs from the earliest claim', async () => {
  const gen = await generationId();
  const state = liveB2((s) => {
    s.issues['12'].comments = [claimComment(101, gen, 'claimed', PAST, inputHash(B1, TITLE)), claimComment(102, gen, 'claimed', PAST, inputHash(B2, TITLE))];
  });
  const out = await routeOne(state, labeled(B1));
  assert.deepEqual(woke(out), []);
  assert.equal(out.writes, 0);
  assert.equal(out.routed.rejected, 'STALE_APPROVAL');
});

test('AR3.3 a late opened delivery after a live body change wakes nothing', async () => {
  const out = await routeOne(liveB2(), { action: 'opened', sender: SENDER, issue: issueOf(B1) });
  assert.deepEqual(woke(out), []);
  assert.equal(out.writes, 0);
  assert.equal(out.routed.rejected, 'STALE_APPROVAL');
});

test("AR3.3 a title-only edit of an interrupted generation recovers with the claim's input", async () => {
  const gen = await generationId();
  const state = freshState((s) => { s.issues['12'].comments = [claimComment(101, gen, 'claimed', PAST, inputHash(B1, TITLE))]; });
  const r = await admitWith(state, { action: 'edited', changes: { title: { from: 'an older title' } }, sender: SENDER, issue: issueOf(B1) });
  assert.equal(r.ok, true);
  assert.ok(r.subject.recover);
});

test("AR3.3 a reordered opened delivery after a claim uses the claim's input", async () => {
  const gen = await generationId();
  const state = freshState((s) => { s.issues['12'].comments = [claimComment(101, gen, 'claimed', PAST, inputHash(B1, TITLE))]; });
  const r = await admitWith(state, { action: 'opened', sender: SENDER, issue: issueOf(B0) });
  assert.equal(r.ok, true);
  assert.ok(r.subject.recover);
});

test('AR3.3 remove and re-add uses the new labeled payload', async () => {
  const ev = (event) => ({ event, label: { name: OPT_IN }, actor: SENDER });
  const gen1 = (await approvalState(createFakeGitHub(freshState((s) => { s.issues['12'].events = [ev('labeled')]; })), 12, POLICY)).generation.id;
  const state = freshState((s) => {
    s.issues['12'].events = [ev('labeled'), { event: 'unlabeled', label: { name: OPT_IN }, actor: SENDER }, ev('labeled')];
    s.issues['12'].comments = [claimComment(101, gen1, 'completed', PAST, inputHash(B0, TITLE))];
  });
  const gen2 = (await approvalState(createFakeGitHub(state), 12, POLICY)).generation.id;
  assert.notEqual(gen2, gen1);
  const r = await admitWith(state, labeled(B1));
  assert.equal(r.ok, true);
});
