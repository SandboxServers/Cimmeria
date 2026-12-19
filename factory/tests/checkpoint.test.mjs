// Checkpoint capture rules and the contract restore decision (brief §4, amendment 7757627654).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  shouldPreserve, refusePath, normalisePath, scanSecrets, canonical, sealManifest, verifyManifest,
  pointerComment, restoreDecision, changedAmendmentIds, mechanicalSummary, CHECKPOINT_MARKER,
  LIMITS, RETENTION_DAYS, KEEP_POINTERS,
} from '../lib/checkpoint.mjs';

test('only implementers with commits ahead or a dirty tree keep a checkpoint', () => {
  assert.equal(shouldPreserve('cpp-implementer', { commitsAhead: 2 }), true);
  assert.equal(shouldPreserve('story-writer', { dirty: true }), true);
  assert.equal(shouldPreserve('cpp-implementer', {}), false, 'nothing to keep');
  assert.equal(shouldPreserve('triage', { commitsAhead: 3 }), false, 'not an implementer');
});

test('shouldPreserve: every implementer, committed-only, dirty-only and both; never when clean', () => {
  for (const agent of ['cpp-implementer', 'content-builder', 'story-writer']) {
    assert.equal(shouldPreserve(agent, { commitsAhead: 1, dirty: false }), true, `${agent} committed-only`);
    assert.equal(shouldPreserve(agent, { commitsAhead: 0, dirty: true }), true, `${agent} dirty-only`);
    assert.equal(shouldPreserve(agent, { commitsAhead: 2, dirty: true }), true, `${agent} both`);
    assert.equal(shouldPreserve(agent, { commitsAhead: 0, dirty: false }), false, `${agent} clean`);
  }
  assert.equal(shouldPreserve('cpp-implementer'), false, 'no context means no changes');
  assert.equal(shouldPreserve('cpp-implementer', { dirty: 'yes' }), false, 'dirty must be exactly true');
});

test('refusals: workflows, binaries, story data outside story-writer, escapes', () => {
  assert.match(refusePath('.github/workflows/factory.yml'), /workflow/);
  assert.match(refusePath('Content/Maps/Harbor.umap'), /editor/);
  assert.match(refusePath('Content/Characters/Rhea.UASSET'), /editor/);
  assert.match(refusePath('Content/Data/Story/missions.csv', 'cpp-implementer'), /story-writer/);
  assert.equal(refusePath('Content/Data/Story/missions.csv', 'story-writer'), null);
  assert.match(refusePath('../outside.txt'), /leaves/);
  assert.match(refusePath('/etc/passwd'), /leaves/);
  assert.match(refusePath('C:/x.txt'), /leaves/);
  assert.equal(refusePath('Source/SkidPatrolCore/Public/Foo.h'), null);
});

test('path refusals hold for case, ./ prefixes, backslashes and Windows name quirks', () => {
  assert.match(refusePath('.GitHub/Workflows/x.yml'), /workflow/);
  assert.match(refusePath('./.github/workflows/x.yml'), /workflow/);
  assert.match(refusePath('.github\\workflows\\x.yml'), /workflow/);
  assert.match(refusePath('.\\.GITHUB\\WORKFLOWS\\x.yml'), /workflow/);
  assert.match(refusePath('.github./workflows/x.yml'), /workflow/, 'Windows drops a trailing dot');
  assert.match(refusePath('.github/workflows//x.yml'), /workflow/, 'double slash collapses');
  assert.match(refusePath('content/data/story/a.csv', 'cpp-implementer'), /story-writer/);
  assert.match(refusePath('CONTENT\\DATA\\STORY\\a.csv', 'cpp-implementer'), /story-writer/);
  assert.match(refusePath('content/maps/harbor.UMAP'), /editor/);
  assert.match(refusePath('Content/Maps/Harbor.umap. '), /editor/, 'trailing dot and space');
  assert.match(refusePath('Content/Maps/Harbor.umap:stream'), /editor/, 'alternate data stream');
  assert.match(refusePath('./../outside.txt'), /leaves/);
  assert.match(refusePath('.../x'), /leaves/);
  assert.match(refusePath('./C:/x.txt'), /leaves/);
  assert.match(refusePath(''), /leaves/);
});

test('runner setup (#60) is refused for every agent', () => {
  assert.match(refusePath('scripts/setup/register-runner.ps1', 'cpp-implementer'), /runner setup/);
  assert.match(refusePath('Scripts\\Setup\\register-runner.ps1', 'story-writer'), /runner setup/);
  assert.equal(refusePath('scripts/unreal/build.ps1'), null);
});

test('normalisePath collapses, strips and reports escapes', () => {
  assert.deepEqual(normalisePath('./a//b\\c/'), { path: 'a/b/c', escapes: false });
  assert.equal(normalisePath('a/../b').escapes, true);
  assert.equal(normalisePath('/abs').escapes, true);
});

test('secret scan finds known token shapes and passes clean text', () => {
  assert.deepEqual(scanSecrets('token ghp_' + 'a'.repeat(36)), ['github token']);
  assert.deepEqual(scanSecrets('-----BEGIN RSA PRIVATE KEY-----'), ['private key block']);
  assert.deepEqual(scanSecrets('AKIA' + 'ABCDEFGHIJKLMNOP'), ['aws access key']);
  assert.deepEqual(scanSecrets('plain code and a comment'), []);
});

test('secret scan: slack and fine-grained tokens; short lookalikes pass', () => {
  assert.deepEqual(scanSecrets('xoxb-1234567890-abcdef'), ['slack token']);
  assert.deepEqual(scanSecrets('github_pat_' + 'A1_'.repeat(25)), ['github fine-grained token']);
  assert.deepEqual(scanSecrets('ghp_short'), []);
  assert.deepEqual(scanSecrets(null), []);
});

test('integrity: stable across key order, and any edit breaks it', () => {
  const a = sealManifest({ run: 'r1', pin: { brief: 'b:1', plan: 'none' }, base: 'abc' });
  const b = sealManifest({ base: 'abc', pin: { plan: 'none', brief: 'b:1' }, run: 'r1' });
  assert.equal(a.integrity, b.integrity);
  assert.equal(canonical({ z: 1, a: [2, { y: 1, x: 0 }] }), '{"a":[2,{"x":0,"y":1}],"z":1}');
  assert.equal(verifyManifest(a), true);
  assert.equal(verifyManifest({ ...a, base: 'def' }), false, 'tampered base');
  assert.equal(verifyManifest({ ...a, integrity: undefined }), false, 'unsealed');
});

test('pointer comment carries a marker that parses back to run, artifact and integrity', () => {
  const integrity = 'f'.repeat(64);
  const body = pointerComment({ runId: '123', artifact: 'factory-cpp-implementer-checkpoint', integrity, expires: '2027-01-15' });
  const m = body.match(CHECKPOINT_MARKER);
  assert.ok(m, 'marker present');
  assert.deepEqual([m[1], m[2], m[3]], ['123', 'factory-cpp-implementer-checkpoint', integrity]);
  assert.match(body, /confers no publication authority/);
});

test('limits and retention match the brief', () => {
  assert.equal(RETENTION_DAYS, 30);
  assert.equal(KEEP_POINTERS, 5);
  assert.equal(LIMITS.bundleCommits, 200);
  assert.equal(LIMITS.patchBytes, 512 * 1024);
});

test('mechanical summary says the agent gave no result and names the outcome', () => {
  const s = mechanicalSummary('cpp-implementer', 'budget_exhausted');
  assert.match(s, /gave no structured result/);
  assert.match(s, /budget_exhausted/);
});

// #85 fixture: a run committed part of the work, then a map-path amendment arrived.
function fixture(overrides = {}) {
  const manifest = sealManifest({
    run: '100',
    pin: { brief: 'aaa', plan: 'bbb', amend: ['7000:ccc'] },
    base: 'base1',
    commits: ['c1'],
  });
  return {
    manifest,
    current: {
      specApproved: true,
      briefSha: 'aaa',
      planSha: 'bbb',
      amend: ['7000:ccc'],
      bundleOk: true,
      addedByTriagePlus: {},
      ...overrides,
    },
  };
}

test('outcome 1: identical pin resumes after validation', () => {
  const { manifest, current } = fixture();
  assert.deepEqual(restoreDecision({ manifest, current }).action, 'resume');
});

test('outcome 2: map-path amendment added by triage+ restores as a starting point only', () => {
  const { manifest, current } = fixture({
    amend: ['7000:ccc', '7757:ddd'],
    addedByTriagePlus: { 7757: true },
  });
  const d = restoreDecision({ manifest, current });
  assert.equal(d.action, 'restore-start');
  assert.deepEqual(d.changed, ['7757']);
});

test('outcome 2: an amendment from someone below triage is refused', () => {
  const { manifest, current } = fixture({
    amend: ['7000:ccc', '7757:ddd'],
    addedByTriagePlus: { 7757: false },
  });
  const d = restoreDecision({ manifest, current });
  assert.equal(d.action, 'refuse');
  assert.match(d.reason, /not added by triage/);
});

test('outcome 2: a changed amendment with no permission entry is refused', () => {
  const { manifest, current } = fixture({ amend: ['7000:ccc', '7757:ddd'], addedByTriagePlus: {} });
  assert.equal(restoreDecision({ manifest, current }).action, 'refuse');
});

test('outcome 2: a withdrawn amendment restores as a starting point; a plan edit refuses', () => {
  const { manifest, current } = fixture({ amend: [], addedByTriagePlus: { 7000: true } });
  assert.equal(restoreDecision({ manifest, current }).action, 'restore-start');
  assert.equal(restoreDecision(fixture({ planSha: 'other' })).action, 'refuse');
});

test('outcome 2: an edited amendment (same id, new sha) counts as changed', () => {
  const { manifest, current } = fixture({ amend: ['7000:zzz'], addedByTriagePlus: { 7000: true } });
  const d = restoreDecision({ manifest, current });
  assert.equal(d.action, 'restore-start');
  assert.deepEqual(d.changed, ['7000']);
});

test('the changed set is computed from the two lists; caller-supplied fields cannot hide a change', () => {
  const { manifest, current } = fixture({ amend: ['7000:ccc', '9:x'], addedByTriagePlus: {} });
  // An old caller field that claims nothing changed must not make the difference disappear.
  const d = restoreDecision({ manifest, current: { ...current, changedAmendments: [], changedByTriagePlus: true } });
  assert.equal(d.action, 'refuse');
  assert.match(d.reason, /9/);
  assert.deepEqual(changedAmendmentIds(['7000:ccc', '9:x'], ['7000:ccc']), ['9']);
});

test('outcome 3: edited brief, missing approval, failing integrity or bundle all refuse', () => {
  const edited = fixture({ briefSha: 'zzz' });
  assert.equal(restoreDecision(edited).action, 'refuse');
  assert.match(restoreDecision(edited).reason, /brief or plan/);

  const unapproved = fixture({ specApproved: false });
  assert.equal(restoreDecision(unapproved).action, 'refuse');

  const { manifest, current } = fixture();
  assert.equal(restoreDecision({ manifest: { ...manifest, base: 'tampered' }, current }).action, 'refuse');
  assert.equal(restoreDecision({ manifest, current: { ...current, bundleOk: false } }).action, 'refuse');
});

test('a sealed manifest with no pin never resumes, even against a current with no pin', () => {
  const manifest = sealManifest({});
  const d = restoreDecision({ manifest, current: { specApproved: true, bundleOk: true } });
  assert.equal(d.action, 'refuse');
  assert.match(d.reason, /pin is missing/);
});

test('a missing pin on either side refuses, including a plan pin that is absent', () => {
  const noPlanInManifest = sealManifest({ pin: { brief: 'a' } });
  assert.equal(restoreDecision({ manifest: noPlanInManifest, current: { specApproved: true, bundleOk: true, briefSha: 'a' } }).action, 'refuse');
  const noBriefCurrent = sealManifest({ pin: { brief: 'a', plan: 'b' } });
  assert.equal(restoreDecision({ manifest: noBriefCurrent, current: { specApproved: true, bundleOk: true, planSha: 'b' } }).action, 'refuse');
  const bothPresent = sealManifest({ pin: { brief: 'a', plan: 'b' } });
  assert.equal(restoreDecision({ manifest: bothPresent, current: { specApproved: true, bundleOk: true, briefSha: 'a', planSha: 'b' } }).action, 'resume');
});

test('amendment order does not make the pin look changed', () => {
  const manifest = sealManifest({ pin: { brief: 'a', plan: 'b', amend: ['2:y', '1:x'] } });
  const current = { specApproved: true, briefSha: 'a', planSha: 'b', amend: ['1:x', '2:y'], bundleOk: true };
  assert.equal(restoreDecision({ manifest, current }).action, 'resume');
});

test('refusals: missing current state and no current approval both refuse', () => {
  const { manifest } = fixture();
  assert.equal(restoreDecision({ manifest, current: null }).action, 'refuse');
  assert.equal(restoreDecision({ manifest: null, current: {} }).action, 'refuse');
});
