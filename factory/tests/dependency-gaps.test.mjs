// Remaining acceptance criteria for #62: label sync, content-builder record, reviewer prompt, changed fingerprint.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LABEL_SPECS } from '../lib/labels.mjs';
import { LABELS } from '../lib/config.mjs';
import { planEffects } from '../lib/effects.mjs';
import { buildPrompt } from '../lib/prompts.mjs';
import { route } from '../lib/routes.mjs';
import { fingerprint } from '../lib/fingerprint.mjs';

const ASSET = 'Content/Maps/Course/MI_Course_Bend.umap';
const prInfo = { fork: false, open: true, halted: false, headRef: 'factory/issue-55', headSha: 'h' };
const failed = (log) => ({ action: 'build.failed', client_payload: { pr: 55, stage: 'harness', head_sha: 'h', head_ref: 'factory/issue-55', log_tail: log } });

test('awaiting:lore is a synced label', () => {
  assert.equal(LABELS.awaitingLore, 'awaiting:lore');
  assert.ok(LABEL_SPECS.some((l) => l.name === 'awaiting:lore' && l.description));
});

test('content-builder with lore_assets creates a PR carrying a lore dependency naming the assets', () => {
  const fx = planEffects('content-builder', { status: 'ready', branch: 'factory/issue-5', title: 'T', body_markdown: 'B', lore_assets: [ASSET] }, { hop: 3, subject: { type: 'issue', number: 5 } });
  const pr = fx.find((e) => e.op === 'createPr');
  assert.ok(pr.dependency, 'createPr carries a dependency');
  assert.equal(pr.dependency.kind, 'lore');
  assert.ok(JSON.stringify(pr.dependency).includes(ASSET));
});

test('content-builder without lore_assets creates a PR with no dependency', () => {
  const fx = planEffects('content-builder', { status: 'ready', branch: 'factory/issue-5', title: 'T', body_markdown: 'B', lore_assets: [] }, { hop: 3, subject: { type: 'issue', number: 5 } });
  assert.equal(fx.find((e) => e.op === 'createPr').dependency, undefined);
});

test('build-doctor without awaiting adds no dependency label', () => {
  const fx = planEffects('build-doctor', { fixed: false, diagnosis_markdown: 'd' }, { hop: 2, subject: { type: 'pr', number: 55, headSha: 'h' }, data: {} });
  assert.ok(!fx.some((e) => e.op === 'addLabels' && e.labels.includes('awaiting:lore')));
});

test('reviewer prompts carry the known wait; others and the no-wait case do not', () => {
  const base = { subject: { type: 'pr', number: 55 }, hop: 2, event: 'pull_request.opened', nonce: 'n' };
  const dep = { set: true, waitingFor: 'Lore: the map' };
  for (const a of ['code-reviewer', 'test-engineer']) {
    assert.match(buildPrompt(a, { ...base, dependency: dep }), /waiting on Lore: the map; do not report that as a defect/);
    assert.doesNotMatch(buildPrompt(a, base), /Known state/);
  }
  assert.doesNotMatch(buildPrompt('build-doctor', { ...base, data: {}, dependency: dep }), /Known state/);
});

test('a changed fingerprint wakes the doctor even when an older diagnosis exists', () => {
  const dep = { set: false };
  const log = (err) => `LogAutomationController: Error: ${err}\nLogAutomationController: Display: Test Completed. Result={Fail} Name={CourseMap} Path={SkidPatrol.Game.Possession.CourseMap}`;
  const old = fingerprint({ check: 'harness', firstStep: 'harness', logTail: log('PlayerStart missing'), changed: [], dependency: dep });
  const ctx = { pr: prInfo, dependency: dep, changedShas: [], diagnoses: [{ fingerprint: old, commentId: 5, run: '', head: '' }] };
  const same = route('repository_dispatch', failed(log('PlayerStart missing')), ctx);
  assert.ok(same.sameFailure && same.wake.length === 0, JSON.stringify(same));
  const r = route('repository_dispatch', failed(log('NavMesh missing')), ctx);
  assert.ok(r.wake.some((w) => w.agent === 'build-doctor'), JSON.stringify(r));
  assert.equal(r.sameFailure, undefined);
});
