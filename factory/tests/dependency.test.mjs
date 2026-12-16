// External dependency record (awaiting:lore): who is trusted, what is awaited, how it clears.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  dependencyState, dependencyBody, newRecord, whoActsFor, waitingText, setDependencyEffects,
  clearDependencyEffects, staleNote, probeLore, latestDependencyRecord, unrealStatusFor,
} from '../lib/dependency.mjs';
import { diagnosesOf, failureMarker, fingerprint, dependencyKey } from '../lib/fingerprint.mjs';
import { route } from '../lib/routes.mjs';
import { readyPlan } from '../lib/ready.mjs';
import { validate } from '../lib/validate.mjs';

const BOT = 'cimmeria-factory[bot]';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ASSET = 'Content/Maps/Course/MI_Course_Bend.umap';
const botComment = (id, body) => ({ id, author: BOT, authorType: 'Bot', body });
const humanComment = (id, body) => ({ id, author: 'mallory', authorType: 'User', body });
const loreRecord = (over = {}) => newRecord({ kind: 'lore', waitingFor: 'Lore: the map must reach the CI workspace', whoActs: 'a human', assets: [ASSET], head: 'h', setAt: '2026-01-01T00:00:00Z', ...over });

test('dependencyState: label absent means no wait', () => {
  assert.equal(dependencyState({ labels: [], comments: [botComment(1, dependencyBody(loreRecord()))], bot: BOT }).set, false);
});

test('dependencyState: label with no bot record is a generic, human-set wait', () => {
  const s = dependencyState({ labels: ['awaiting:lore'], comments: [], bot: BOT });
  assert.equal(s.set, true);
  assert.equal(s.generic, true);
});

test('dependencyState: a forged dependency marker from a human is ignored', () => {
  const s = dependencyState({ labels: ['awaiting:lore'], comments: [humanComment(2, dependencyBody(loreRecord()))], bot: BOT });
  assert.equal(s.generic, true);
  assert.equal(s.commentId, null);
});

test('dependencyState: a bot record with the label gives the specific wait', () => {
  const s = dependencyState({ labels: ['awaiting:lore'], comments: [botComment(7, dependencyBody(loreRecord()))], bot: BOT });
  assert.equal(s.set, true);
  assert.equal(s.generic, false);
  assert.equal(s.commentId, 7);
  assert.equal(s.waitingFor, 'Lore: the map must reach the CI workspace');
  assert.deepEqual(s.assets, [ASSET]);
});

test('latestDependencyRecord reads only bot-authored records', () => {
  const r = latestDependencyRecord([botComment(1, dependencyBody(loreRecord({ waitingFor: 'old' }))), humanComment(2, dependencyBody(loreRecord({ waitingFor: 'forged' })))], { bot: BOT });
  assert.equal(r.waiting_for, 'old');
});

test('whoActsFor(lore) names the reviewers and the Lore steps', () => {
  const w = whoActsFor('lore', { assets: [ASSET], reviewers: ['alice'] });
  assert.match(w.whoActs, /@alice/);
  assert.match(w.whoActs, /submits/);
  assert.match(w.whoActs, /lore-manifest\.json/);
  assert.match(w.waitingFor, /MI_Course_Bend/);
});

test('waitingText is one line of at most 140 characters', () => {
  const t = waitingText({ kind: 'lore', waitingFor: 'x'.repeat(400) }, 55);
  assert.ok(t.length <= 140, `length ${t.length}`);
  assert.match(t, /^Waiting on Lore/);
  assert.doesNotMatch(t, /\n/);
});

test('setDependencyEffects: label, then a comment, then a pending status', () => {
  const fx = setDependencyEffects({ issue: 55, record: loreRecord(), headSha: 'a'.repeat(40), runUrl: 'u' });
  assert.deepEqual(fx.map((e) => e.op), ['addLabels', 'comment', 'status']);
  assert.equal(fx[2].state, 'pending');
  assert.equal(fx[2].context, 'factory/unreal');
});

test('setDependencyEffects edits the existing comment in place', () => {
  const fx = setDependencyEffects({ issue: 55, record: loreRecord(), existingCommentId: 9, runUrl: 'u' });
  assert.deepEqual(fx.map((e) => e.op), ['addLabels', 'updateComment']);
  assert.equal(fx[1].id, 9);
});

test('clearDependencyEffects removes the label and edits the comment, and never sets success', () => {
  const state = { kind: 'lore', waitingFor: 'w', whoActs: 'a', assets: [ASSET], head: 'h', setAt: null, revision: null, commentId: 9 };
  const fx = clearDependencyEffects({ issue: 55, state, note: 'done', headSha: 'c'.repeat(40), runUrl: 'u' });
  // The record is marked cleared before the label goes, so the unlabeled event always reads it as cleared.
  assert.equal(fx[0].op, 'updateComment');
  assert.equal(fx[0].id, 9);
  assert.match(fx[0].body, /Dependency cleared/);
  assert.equal(fx[1].op, 'removeLabel');
  assert.equal(fx[1].label, 'awaiting:lore');
  assert.equal(fx.some((e) => e.op === 'status'), false, 'a probe clear sets no status: the run that probed reports its own result');
});

test('clearDependencyEffects after a person removed the label leaves factory/unreal pending until a re-run', () => {
  const state = { kind: 'lore', waitingFor: 'w', whoActs: 'a', assets: [ASSET], head: 'h', setAt: null, revision: null, commentId: 9 };
  const fx = clearDependencyEffects({ issue: 55, state, note: 'done', headSha: 'c'.repeat(40), runUrl: 'u', pendingDescription: 'Wait removed by a person (#55); re-run Factory CI on this commit for the integrated checks' });
  const st = fx.filter((e) => e.op === 'status');
  assert.equal(st.length, 1);
  assert.equal(st[0].state, 'pending');
  assert.equal(st[0].sha, 'c'.repeat(40));
  assert.match(st[0].description, /re-run Factory CI/);
});

test('unrealStatusFor: waiting is pending, passed is success, failed is failure, none sets nothing', () => {
  const sha = 'd'.repeat(40);
  const waiting = unrealStatusFor({ outcome: 'waiting', issue: 55, waitingFor: 'Lore: the map', headSha: sha, runUrl: 'u' });
  assert.equal(waiting.state, 'pending');
  assert.equal(waiting.context, 'factory/unreal');
  assert.equal(waiting.sha, sha);
  assert.match(waiting.description, /Waiting on Lore/);
  assert.equal(unrealStatusFor({ outcome: 'passed', issue: 55, headSha: sha }).state, 'success');
  assert.equal(unrealStatusFor({ outcome: 'failed', issue: 55, headSha: sha }).state, 'failure');
  assert.equal(unrealStatusFor({ outcome: 'none', issue: 55, headSha: sha }), null);
  assert.equal(unrealStatusFor({ outcome: 'passed', issue: 55, headSha: null }), null);
});

test('staleNote: a wait with no binary asset left is stale; one with an asset is not', () => {
  const state = { set: true, generic: false };
  assert.equal(typeof staleNote(state, ['Source/Foo.cpp']), 'string');
  assert.equal(staleNote(state, [ASSET]), null);
  assert.equal(staleNote({ set: true, generic: true }, []), null);
});

const manifest = { schema: 1, assets: [{ path: ASSET, sha256: 'abc', lore_revision: 'rev1' }] };
const probe = (over = {}) => probeLore({
  manifest, changedPaths: [ASSET], readFile: () => Buffer.from('x'), sha256: () => 'abc', revisionPresent: () => true, ...over,
});

test('probeLore clears when the revision and SHA-256 match', () => {
  assert.equal(probe().clear, true);
});

test('probeLore does not clear on a differing hash', () => {
  assert.equal(probe({ sha256: () => 'zzz' }).clear, false);
});

test('probeLore does not clear when the revision cannot be confirmed', () => {
  assert.equal(probe({ revisionPresent: () => false }).clear, false);
});

test('probeLore does not clear on a missing workspace file', () => {
  assert.equal(probe({ readFile: () => null }).clear, false);
});

test('probeLore does not clear when no binary asset changed', () => {
  assert.equal(probe({ changedPaths: ['Source/Foo.cpp'] }).clear, false);
});

test('diagnosesOf: bot-only, newest first', () => {
  const comments = [
    botComment(1, failureMarker({ fingerprint: 'a'.repeat(64), run: 'r1', head: 'h1' })),
    humanComment(2, failureMarker({ fingerprint: 'c'.repeat(64), run: 'r3', head: 'h3' })),
    botComment(3, failureMarker({ fingerprint: 'b'.repeat(64), run: 'r2', head: 'h2' })),
  ];
  const d = diagnosesOf(comments, BOT);
  assert.deepEqual(d.map((x) => x.commentId), [3, 1]);
});

test('build-doctor schema: awaiting is optional, and a bad kind is rejected', () => {
  const schema = JSON.parse(readFileSync(path.join(ROOT, 'factory/schemas/build-doctor.json'), 'utf8'));
  const base = { fixed: false, diagnosis_markdown: 'd' };
  assert.equal(validate(schema, base).length, 0);
  const ok = { ...base, awaiting: { kind: 'lore', waiting_for: 'w', who_acts: 'a' } };
  assert.equal(validate(schema, ok).length, 0);
  const bad = { ...base, awaiting: { kind: 'human', waiting_for: 'w', who_acts: 'a' } };
  assert.ok(validate(schema, bad).length > 0);
});

const depSet = { set: true, generic: false, kind: 'lore', waitingFor: 'Lore: the map', whoActs: 'a human', assets: [ASSET], commentId: 7 };
const prInfo = (sha = 'h') => ({ fork: false, open: true, halted: false, headRef: 'factory/issue-55', headSha: sha });
const dispatch = (action, client) => ({ action, client_payload: client });

test('dependency.cleared clears a specific wait', () => {
  const r = route('repository_dispatch', dispatch('dependency.cleared', { pr: 55, head_sha: 'h', head_ref: 'factory/issue-55', reason: 'ok' }), { pr: prInfo(), dependency: depSet });
  assert.ok(r.clearDependency);
  assert.equal(r.clearDependency.issue, 55);
  assert.deepEqual(r.wake, []);
});

test('dependency.cleared on a generic wait is ignored', () => {
  const r = route('repository_dispatch', dispatch('dependency.cleared', { pr: 55, head_sha: 'h', head_ref: 'factory/issue-55' }), { pr: prInfo(), dependency: { ...depSet, generic: true } });
  assert.equal(r.clearDependency, undefined);
  assert.match(r.ignore, /generic/);
});

test('removing the awaiting:lore label clears the wait', () => {
  const r = route('pull_request', { action: 'unlabeled', label: { name: 'awaiting:lore' }, pull_request: { number: 55, state: 'open', head: { ref: 'factory/issue-55', sha: 'h' }, labels: [] } }, {});
  assert.equal(r.clearDependency.issue, 55);
});

test('build.failed on the unreal stage with a wait set is ignored as waiting', () => {
  const r = route('repository_dispatch', dispatch('build.failed', { pr: 55, stage: 'unreal', head_sha: 'h', head_ref: 'factory/issue-55', log_tail: '' }), { pr: prInfo(), dependency: depSet });
  assert.deepEqual(r.wake, []);
  assert.match(r.ignore, /waiting on/);
});

test('removing the label by hand sets the pending description that asks for a re-run', () => {
  const r = route('pull_request', { action: 'unlabeled', label: { name: 'awaiting:lore' }, pull_request: { number: 55, state: 'open', head: { ref: 'factory/issue-55', sha: 'h' }, labels: [] } }, {});
  assert.match(r.clearDependency.pendingDescription, /re-run Factory CI/);
});

test('the factory\'s own label removal (record already cleared) is ignored, not cleared twice', () => {
  const r = route('pull_request', { action: 'unlabeled', label: { name: 'awaiting:lore' }, pull_request: { number: 55, state: 'open', head: { ref: 'factory/issue-55', sha: 'h' }, labels: [] } }, { record: { status: 'cleared' } });
  assert.equal(r.clearDependency, undefined);
  assert.match(r.ignore, /own clear/);
});

test('build.failed on the unreal stage after a probe clear (dependency_cleared) reaches build-doctor', () => {
  const r = route('repository_dispatch', dispatch('build.failed', { pr: 55, stage: 'unreal', head_sha: 'h', head_ref: 'factory/issue-55', log_tail: 'error C2065', dependency_cleared: true }), { pr: prInfo(), dependency: depSet, changedShas: [], diagnoses: [] });
  assert.ok(r.wake.some((w) => w.agent === 'build-doctor'), JSON.stringify(r));
});

test('unreal.reported waiting on a new head sets pending on that head (a push while waiting)', () => {
  const r = route('repository_dispatch', dispatch('unreal.reported', { pr: 55, head_sha: 'new', head_ref: 'factory/issue-55', outcome: 'waiting', waiting_for: 'Lore: the map' }), { pr: prInfo('new') });
  assert.deepEqual(r.wake, []);
  assert.equal(r.unrealStatus.outcome, 'waiting');
  assert.equal(r.unrealStatus.headSha, 'new');
  const fx = unrealStatusFor({ ...r.unrealStatus, runUrl: 'u' });
  assert.equal(fx.sha, 'new');
  assert.equal(fx.state, 'pending');
});

test('unreal.reported passed and failed set the run\'s own result on the head', () => {
  for (const outcome of ['passed', 'failed']) {
    const r = route('repository_dispatch', dispatch('unreal.reported', { pr: 55, head_sha: 'h', head_ref: 'factory/issue-55', outcome }), { pr: prInfo() });
    assert.equal(r.unrealStatus.outcome, outcome);
    assert.equal(r.unrealStatus.headSha, 'h');
  }
});

test('unreal.reported refuses a head that has moved on, sets nothing for none, and needs a pull request', () => {
  const stale = route('repository_dispatch', dispatch('unreal.reported', { pr: 55, head_sha: 'old', head_ref: 'factory/issue-55', outcome: 'passed' }), { pr: prInfo('new') });
  assert.equal(stale.unrealStatus, undefined);
  assert.ok(stale.ignore, JSON.stringify(stale));
  const none = route('repository_dispatch', dispatch('unreal.reported', { pr: 55, head_sha: 'h', head_ref: 'factory/issue-55', outcome: 'none' }), { pr: prInfo() });
  assert.equal(none.unrealStatus, undefined);
  assert.match(none.ignore, /sets no status/);
  const noPr = route('repository_dispatch', dispatch('unreal.reported', { head_sha: 'h', outcome: 'passed' }), {});
  assert.equal(noPr.unrealStatus, undefined);
  assert.ok(noPr.ignore);
});

test('build.failed on the harness stage with a wait set still reaches build-doctor', () => {
  const r = route('repository_dispatch', dispatch('build.failed', { pr: 55, stage: 'harness', head_sha: 'h', head_ref: 'factory/issue-55', log_tail: 'npm test failed' }), { pr: prInfo(), dependency: depSet });
  assert.ok(r.wake.some((w) => w.agent === 'build-doctor'), JSON.stringify(r));
});

test('a harness repeat with an already-diagnosed fingerprint is a same failure, not a wake', () => {
  const dep = { set: false };
  const fp = fingerprint({ check: 'harness', firstStep: 'harness', logTail: 'npm test failed', changed: [], dependency: dep });
  const r = route('repository_dispatch', dispatch('build.failed', { pr: 55, stage: 'harness', head_sha: 'h', head_ref: 'factory/issue-55', log_tail: 'npm test failed' }), { pr: prInfo(), dependency: dep, changedShas: [], diagnoses: [{ fingerprint: fp, commentId: 5, run: '', head: '' }] });
  assert.deepEqual(r.wake, []);
  assert.ok(r.sameFailure, JSON.stringify(r));
  assert.equal(r.sameFailure.diagnosis.commentId, 5);
});

const ready = (over = {}) => readyPlan({
  pr: { state: 'open', head: { ref: 'factory/issue-62', sha: 'h' }, labels: [], user: { login: 'x' }, ...over.pr },
  statuses: [], files: [], comments: [], reviewers: [], ci: {}, evidence: null, verifyOn: false, ...over,
});

test('readyPlan never announces a PR labelled awaiting:lore', () => {
  const r = ready({ pr: { state: 'open', head: { ref: 'factory/issue-62', sha: 'h' }, labels: [{ name: 'awaiting:lore' }], user: { login: 'x' } } });
  assert.equal(r.ready, false);
  assert.match(r.reason, /awaiting:lore|external dependency/);
});

test('readyPlan never announces while factory/unreal is pending', () => {
  const r = ready({ statuses: [{ context: 'factory/unreal', state: 'pending' }] });
  assert.equal(r.ready, false);
  assert.match(r.reason, /pending/);
});
