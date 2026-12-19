import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  prNumberOf, extractPaths, attribute, candidates, missTag, parseEscapeReply, latestEscapeReply,
  proposalProblem, checkEscape, renderEscapeComment, upsertEscape, testsNamed,
} from '../lib/escape.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const NOW = Date.parse('2026-12-10T00:00:00Z');
const day = (n) => new Date(NOW - n * 86400000).toISOString();

const commit = (pr, files, days, title = `Change ${pr}`) => ({ sha: `sha${pr}`, subject: `${title} (#${pr})`, merged_at: day(days), files });

test('prNumberOf reads squash and merge subjects', () => {
  assert.equal(prNumberOf('Fix the skid drift (#123)'), 123);
  assert.equal(prNumberOf('Merge pull request #77 from owner/branch'), 77);
  assert.equal(prNumberOf('Direct commit with no number'), null);
});

test('attribute picks the PR that touched the most defect paths', () => {
  const commits = [
    commit(10, ['Source/SkidPatrolSkid/A.cpp'], 2),
    commit(11, ['Source/SkidPatrolSkid/A.cpp', 'Source/SkidPatrolSkid/B.cpp'], 3),
  ];
  const out = attribute({ commits, paths: ['Source/SkidPatrolSkid/A.cpp', 'Source/SkidPatrolSkid/B.cpp'], defectIsSource: true, now: NOW });
  assert.equal(out[0].pr, 11);
  assert.equal(out[0].score, 2);
  assert.deepEqual(out[0].paths_hit, ['Source/SkidPatrolSkid/A.cpp', 'Source/SkidPatrolSkid/B.cpp']);
  assert.equal(out[1].pr, 10);
});

test('attribute breaks ties in favour of the most recent PR', () => {
  const commits = [
    commit(20, ['Source/SkidPatrolWeapons/W.cpp'], 1),
    commit(21, ['Source/SkidPatrolWeapons/W.cpp'], 5),
  ];
  const out = attribute({ commits, paths: ['Source/SkidPatrolWeapons/W.cpp'], defectIsSource: true, now: NOW });
  assert.deepEqual(out.map((c) => c.pr), [20, 21]);
});

test('attribute skips a docs-only PR for a Source defect', () => {
  const commits = [
    commit(30, ['docs/factory.md', 'Source/SkidPatrolSkid/A.cpp'], 1),
    commit(31, ['docs/design/README.md', 'Source/SkidPatrolSkid/A.cpp'], 2),
    commit(32, ['docs/notes.md'], 3),
  ];
  const out = attribute({ commits, paths: ['Source/SkidPatrolSkid/A.cpp', 'docs/notes.md'], defectIsSource: true, now: NOW });
  assert.ok(out.some((c) => c.pr === 30));
  assert.ok(!out.some((c) => c.pr === 32), 'docs-only PR is skipped');
  assert.ok(out.some((c) => c.pr === 31), 'a PR touching Source and docs is kept');
});

test('attribute skips the issue own PR and PRs merged in the fix window', () => {
  const commits = [
    commit(40, ['Source/SkidPatrolSkid/A.cpp'], 1),
    commit(41, ['Source/SkidPatrolSkid/A.cpp'], 5),
  ];
  const own = attribute({ commits, paths: ['Source/SkidPatrolSkid/A.cpp'], issuePr: 40, now: NOW });
  assert.deepEqual(own.map((c) => c.pr), [41]);
  const windowed = attribute({ commits, paths: ['Source/SkidPatrolSkid/A.cpp'], fixMergedAt: day(1), now: NOW });
  assert.deepEqual(windowed.map((c) => c.pr), [41]);
});

test('attribute returns [] when nothing touches the paths', () => {
  const commits = [commit(50, ['Source/SkidPatrolAI/X.cpp'], 1)];
  assert.deepEqual(attribute({ commits, paths: ['Source/SkidPatrolSkid/A.cpp'], now: NOW }), []);
  assert.deepEqual(attribute({ commits, paths: [], now: NOW }), []);
});

test('attribute caps results at five', () => {
  const commits = Array.from({ length: 8 }, (_, i) => commit(60 + i, ['Source/SkidPatrolSkid/A.cpp'], i + 1));
  assert.equal(attribute({ commits, paths: ['Source/SkidPatrolSkid/A.cpp'], now: NOW }).length, 5);
});

test('extractPaths finds explicit paths and module names, dropping missing ones', () => {
  const exists = (p) => ['Source/SkidPatrolSkid', 'Source/SkidPatrolSkid/Private/Skid.cpp'].includes(p);
  const got = extractPaths('Boost-drift breaks in SkidPatrolSkid, see Source/SkidPatrolSkid/Private/Skid.cpp and Source/Nope/X.cpp.', exists);
  assert.deepEqual(got, ['Source/SkidPatrolSkid', 'Source/SkidPatrolSkid/Private/Skid.cpp']);
});

test('candidates over a fixture git repo: squash history, no-candidate case, unresolved paths', () => {
  const dir = mkdtempSync(join(tmpdir(), 'escape-'));
  const git = (...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8' });
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 't@example.invalid');
  git('config', 'user.name', 'fixture');
  mkdirSync(join(dir, 'Source/SkidPatrolSkid'), { recursive: true });
  mkdirSync(join(dir, 'docs'), { recursive: true });
  const commitFile = (rel, body, subject) => {
    writeFileSync(join(dir, rel), body);
    git('add', '-A');
    git('commit', '-q', '-m', subject);
  };
  commitFile('Source/SkidPatrolSkid/Skid.cpp', 'a', 'Add skid (#101)');
  commitFile('docs/notes.md', 'a', 'Notes (#102)');
  commitFile('Source/SkidPatrolSkid/Skid.cpp', 'b', 'Tune drift (#103)');

  const r = candidates({ repoDir: dir, ref: 'main', paths: ['Source/SkidPatrolSkid/Skid.cpp', 'missing/file.cpp'], defectIsSource: true });
  assert.deepEqual(r.searched, ['Source/SkidPatrolSkid/Skid.cpp']);
  assert.equal(r.candidates[0].pr, 103);
  assert.deepEqual(r.candidates.map((c) => c.pr), [103, 101]);

  const none = candidates({ repoDir: dir, ref: 'main', paths: ['missing/file.cpp'], defectIsSource: true });
  assert.deepEqual(none, { candidates: [], searched: [] });
});

test('missTag: reviewer miss, coder miss, both, unreadable ledger gives unknown', () => {
  assert.equal(missTag({ criterionCovers: false, testExercises: true, blocking: true, reviewRaised: false }), 'reviewer');
  assert.equal(missTag({ criterionCovers: true, testExercises: false, blocking: false, reviewRaised: null }), 'unknown');
  assert.equal(missTag({ criterionCovers: true, testExercises: false, blocking: false, reviewRaised: true }), 'coder');
  assert.equal(missTag({ noTestForChange: true, blocking: true, reviewRaised: false }), 'both');
  assert.equal(missTag({ criterionCovers: null, testExercises: null, blocking: true, reviewRaised: false }), 'unknown');
  assert.equal(missTag({ criterionCovers: false, testExercises: false, blocking: false, reviewRaised: true }), 'unknown', 'never default to coder');
});

test('parseEscapeReply accepts accept, edit with wording and discard; rejects bare edit', () => {
  assert.deepEqual(parseEscapeReply('/escape accept'), { outcome: 'accepted', text: '' });
  assert.deepEqual(parseEscapeReply('/escape edit Test X drifts'), { outcome: 'edited', text: 'Test X drifts' });
  assert.deepEqual(parseEscapeReply('/escape discard'), { outcome: 'discarded', text: '' });
  assert.equal(parseEscapeReply('/escape edit'), null);
  assert.equal(parseEscapeReply('thanks /escape accept'), null);
});

test('latestEscapeReply: only write-access humans count, bots ignored, latest valid wins', () => {
  const comments = [
    { id: 1, body: '/escape discard', login: 'alice', type: 'User', permission: 'write', created_at: day(3) },
    { id: 2, body: '/escape accept', login: 'mallory', type: 'User', permission: 'read', created_at: day(2) },
    { id: 3, body: '/escape accept', login: 'factory[bot]', type: 'Bot', permission: 'admin', created_at: day(2) },
    { id: 4, body: '/escape edit', login: 'bob', type: 'User', permission: 'maintain', created_at: day(1) },
    { id: 5, body: '/escape edit Better wording', login: 'bob', type: 'User', permission: 'maintain', created_at: day(0) },
  ];
  const best = latestEscapeReply(comments, { botLogin: 'factory[bot]' });
  assert.equal(best.id, 5);
  assert.equal(best.outcome, 'edited');
  assert.equal(best.text, 'Better wording');
  assert.equal(latestEscapeReply([comments[1], comments[2]]), null);
});

test('proposalProblem and checkEscape degrade a bad PR or a two-test proposal to no candidate', () => {
  const cands = [{ pr: 7, paths_hit: ['Source/SkidPatrolSkid'] }];
  const good = 'SkidPatrol.SkidPatrolSkid.Drift.Reset: set speed to 0 then reset; old code kept drift.';
  assert.equal(checkEscape({ pr: 7, confidence: 'high', proposal: good, miss: 'coder', miss_reason: 'x' }, cands).pr, 7);
  assert.equal(checkEscape({ pr: 8, confidence: 'high', proposal: good, miss: 'coder' }, cands).pr, null);
  const two = `${good} Also SkidPatrol.SkidPatrolSkid.Drift.Other must pass.`;
  assert.match(proposalProblem(two), /more than one test/);
  const degraded = checkEscape({ pr: 7, confidence: 'high', proposal: two, miss: 'coder' }, cands);
  assert.equal(degraded.pr, null);
  assert.equal(degraded.degraded, true);
  assert.deepEqual(testsNamed('tests/escape.test.mjs and SkidPatrol.Skid.A.B').sort(), ['SkidPatrol.Skid.A.B', 'tests/escape.test.mjs']);
});

test('renderEscapeComment: PR, one proposal and marker; no-candidate names paths and proposes nothing', () => {
  const check = { pr: 7, confidence: 'high', proposal: 'SkidPatrol.SkidPatrolSkid.Drift.Reset: fails on old code.', miss: 'coder', miss_reason: 'Brief covered it' };
  const body = renderEscapeComment({ issue: 9, check, candidate: { pr: 7, title: 'Tune drift', merged_at: day(2), paths_hit: ['Source/SkidPatrolSkid'] } });
  assert.match(body, /^## Escape check \(proposal\)/);
  assert.match(body, /#7/);
  assert.match(body, /\/escape accept/);
  assert.match(body, /<!-- cimmeria-factory:escape \{"issue":9,"pr":7,"miss":"coder"/);

  const none = renderEscapeComment({ issue: 9, check: checkEscape(null, []), searched: ['Source/SkidPatrolSkid'] });
  assert.match(none, /No merged PR clearly owns this; the touched paths have no recent history/);
  assert.match(none, /Source\/SkidPatrolSkid/);
  assert.doesNotMatch(none, /Proposed test/);
  assert.match(none, /"outcome":"none"/);
  assert.match(none, /"miss":"unknown"/);
});

test('upsertEscape keeps one entry per issue, latest wins', () => {
  let l = upsertEscape({ v: 1 }, { issue: 9, pr: 7, miss: 'coder', outcome: 'pending' });
  l = upsertEscape(l, { issue: 9, pr: 7, miss: 'coder', outcome: 'accepted' });
  assert.deepEqual(l.escapes, [{ issue: 9, pr: 7, miss: 'coder', outcome: 'accepted' }]);
});

test('attribute ignores PRs older than the 60-day lookback', () => {
  const commits = [commit(2, ['Source/A.cpp'], 5), commit(1, ['Source/A.cpp'], 70)]; // git log is newest first
  const r = attribute({ commits, paths: ['Source/A.cpp'], defectIsSource: true, now: NOW });
  assert.deepEqual(r.map((c) => c.pr), [2]);
});

test('attribute looks back at most 40 merged PRs', () => {
  const commits = Array.from({ length: 41 }, (_, i) => commit(i + 1, i === 40 ? ['Source/Old.cpp'] : ['Source/Other.cpp'], 1));
  assert.deepEqual(attribute({ commits, paths: ['Source/Old.cpp'], defectIsSource: true, now: NOW }), []);
});

test('candidates reads merge-commit subjects and refuses paths that escape the repo', () => {
  const dir = mkdtempSync(join(tmpdir(), 'escape-merge-'));
  const git = (...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8' });
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 't@example.invalid');
  git('config', 'user.name', 'fixture');
  git('config', 'commit.gpgsign', 'false');
  mkdirSync(join(dir, 'Source'), { recursive: true });
  writeFileSync(join(dir, 'Source/Base.cpp'), 'a');
  git('add', '-A'); git('commit', '-q', '-m', 'base');
  git('checkout', '-q', '-b', 'topic');
  writeFileSync(join(dir, 'Source/Base.cpp'), 'b');
  git('add', '-A'); git('commit', '-q', '-m', 'topic work');
  git('checkout', '-q', 'main');
  git('merge', '-q', '--no-ff', 'topic', '-m', 'Merge pull request #77 from x/topic');
  const r = candidates({ repoDir: dir, ref: 'main', paths: ['Source/Base.cpp', '../etc/passwd'], defectIsSource: true });
  assert.deepEqual(r.searched, ['Source/Base.cpp']);
  assert.deepEqual(r.candidates.map((c) => c.pr), [77]);
});

test('cli: escape candidates prints [] candidates for unresolved paths and rejects a missing subcommand', () => {
  const run = (...args) => execFileSync('node', [join(ROOT, 'factory/cli.mjs'), ...args], { cwd: ROOT, encoding: 'utf8' });
  const out = JSON.parse(run('escape', 'candidates', '--paths', 'no/such/path.cpp'));
  assert.deepEqual(out, { candidates: [], searched: [] });
  assert.throws(() => execFileSync('node', [join(ROOT, 'factory/cli.mjs'), 'escape'], { cwd: ROOT, stdio: 'pipe' }));
});
