// Checkpoint restore (#91, part 2b-ii): real git fixtures. A checkpoint is captured from one repository (the agent's
// checkout), then restored into a fresh clone at the default branch, which stands in for the CI checkout. These tests
// cover the restore itself and the #85 fixture: a partial commit, then a map-path amendment, which restores as a
// starting point only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { captureCheckpoint } from '../lib/checkpoint-capture.mjs';
import { pinFromContract } from '../lib/checkpoint.mjs';
import { gitDeps, resolveCheckpoint } from '../lib/checkpoint-resolve.mjs';
import { restoreCheckpoint } from '../lib/checkpoint-restore.mjs';

const ISSUE = { type: 'issue', number: 91 };
const BRANCH = 'factory/issue-91';
const ARTIFACT = 'factory-cpp-implementer-checkpoint';
const BRIEF = { id: 7753557491, sha256: 'b'.repeat(64) };
const PLAN = { id: 7760000001, sha256: 'd'.repeat(64) };
const MAP_PATH_AMENDMENT = { id: 7768747870, sha256: 'c'.repeat(64) };

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const write = (repo, path, text) => {
  const full = join(repo, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
};
const commit = (repo, msg, files = {}) => {
  for (const [p, t] of Object.entries(files)) write(repo, p, t);
  git(repo, 'add', '-A');
  git(repo, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', msg);
  return git(repo, 'rev-parse', 'HEAD');
};

/** The agent's checkout: main at a base commit (origin/main), and factory/issue-91 checked out. */
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'skid-restore-'));
  const repo = join(root, 'repo');
  mkdirSync(repo);
  git(repo, 'init', '-q', '-b', 'main');
  const base = commit(repo, 'base', { 'README.md': 'base\n', 'factory/x.mjs': 'export const x = 1;\n' });
  git(repo, 'update-ref', 'refs/remotes/origin/main', base);
  git(repo, 'switch', '-q', '-c', BRANCH);
  return { root, repo, base, out: join(root, 'out', 'checkpoint'), cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

/** A fresh clone checked out at the default branch: where the restore happens. */
function freshCheckout(f) {
  const fresh = join(f.root, 'fresh');
  execFileSync('git', ['clone', '-q', '-b', 'main', f.repo, fresh], { stdio: 'ignore' });
  return fresh;
}

const pins = (amendments = []) => ({ brief: BRIEF, plan: PLAN, amendments });
const capture = (f, extra = {}) => captureCheckpoint({
  repo: f.repo, out: f.out, agent: 'cpp-implementer', runId: '123', hop: 1, round: 0, subject: ISSUE, branch: BRANCH,
  pins: pins(), ...extra,
});
const manifestOf = (dir) => JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));

/** Current view for the resolver: the live pins, spec:approved, and who added each amendment. */
function current({ amendments = [], addedByTriagePlus = {} } = {}) {
  const pin = pinFromContract(pins(amendments));
  return {
    subjectOpen: true,
    specApproved: true,
    prHead: null,
    contract: { briefSha: pin.brief, planSha: pin.plan, amend: pin.amend, addedByTriagePlus },
  };
}

/** Resolve the captured checkpoint the way the trusted side does, then restore it into `repo`. */
function resolveAndRestore(f, repo, cur) {
  const m = manifestOf(f.out);
  const pointer = { runId: '123', artifact: ARTIFACT, integrity: m.integrity, expired: false };
  const r = resolveCheckpoint({
    pointers: [pointer], load: () => f.out, subject: ISSUE, defaultTip: f.base, current: cur, deps: gitDeps(repo),
  });
  if (!r.chosen) return { resolved: r, restored: null };
  return { resolved: r, restored: restoreCheckpoint({ chosen: r.chosen, subject: ISSUE, repo, deps: gitDeps(repo) }) };
}

test('a partial commit with uncommitted work restores the commits and applies the patch unstaged', () => {
  const f = fixture();
  try {
    const tip = commit(f.repo, 'Add the rule', { 'factory/rule.mjs': 'export const rule = 1;\n' });
    write(f.repo, 'factory/x.mjs', 'export const x = 2;\n'); // tracked, uncommitted
    write(f.repo, 'factory/new.mjs', 'export const n = 3;\n'); // untracked
    const cap = capture(f, { ended: { outcome: 'failure', exit: 1 } });
    assert.equal(cap.written, true, cap.reason);
    assert.ok(existsSync(join(f.out, 'uncommitted.patch')));

    const fresh = freshCheckout(f);
    mkdirSync(join(fresh, 'out'), { recursive: true });
    writeFileSync(join(fresh, 'out', 'keep.txt'), 'the run files stay\n');

    const { resolved, restored } = resolveAndRestore(f, fresh, current());
    assert.ok(resolved.chosen, JSON.stringify(resolved.skipped));
    assert.equal(resolved.chosen.action, 'resume');
    assert.equal(restored.ok, true, restored.reason);
    assert.equal(restored.saved_commits, 1);
    assert.equal(restored.patch, true);
    assert.equal(restored.resumed.action, 'resume');
    assert.equal(restored.resumed.run, '123');

    assert.equal(git(fresh, 'symbolic-ref', '--short', 'HEAD'), BRANCH);
    assert.equal(git(fresh, 'rev-parse', 'HEAD'), tip);
    assert.equal(readFileSync(join(fresh, 'factory', 'x.mjs'), 'utf8'), 'export const x = 2;\n');
    assert.equal(readFileSync(join(fresh, 'factory', 'new.mjs'), 'utf8'), 'export const n = 3;\n');
    assert.equal(git(fresh, 'diff', '--cached', '--name-only'), '', 'the patch is applied unstaged');
    const status = git(fresh, 'status', '--porcelain');
    assert.match(status, /factory\/x\.mjs/);
    assert.match(status, /factory\/new\.mjs/);
    assert.equal(readFileSync(join(fresh, 'out', 'keep.txt'), 'utf8'), 'the run files stay\n', 'out/ is never cleaned');
    assert.equal(git(fresh, 'for-each-ref', 'refs/factory-checkpoint/'), '', 'the scratch ref is dropped');
  } finally {
    f.cleanup();
  }
});

test('#85 fixture: a partial commit, then a map-path amendment, restores as a starting point only', () => {
  const f = fixture();
  try {
    const tip = commit(f.repo, 'Partial: map paths', { 'factory/map.mjs': 'export const map = [];\n' });
    write(f.repo, 'factory/map.mjs', 'export const map = ["a"];\n');
    const cap = capture(f, { ended: { outcome: 'failure', exit: 1 } });
    assert.equal(cap.written, true, cap.reason);

    // The map-path amendment is added after the checkpoint, by triage or higher.
    const cur = current({
      amendments: [MAP_PATH_AMENDMENT],
      addedByTriagePlus: { [MAP_PATH_AMENDMENT.id]: true },
    });
    const fresh = freshCheckout(f);
    const { resolved, restored } = resolveAndRestore(f, fresh, cur);
    assert.ok(resolved.chosen, JSON.stringify(resolved.skipped));
    assert.equal(resolved.chosen.action, 'restore-start');
    assert.equal(restored.ok, true, restored.reason);
    assert.equal(restored.resumed.action, 'restore-start');
    assert.ok(restored.resumed.changed.length === 1 && String(restored.resumed.changed[0]).includes(String(MAP_PATH_AMENDMENT.id)));
    assert.equal(restored.saved_commits, 1);
    assert.equal(git(fresh, 'rev-parse', 'HEAD'), tip, 'the partial commit is back on the branch');
    assert.equal(readFileSync(join(fresh, 'factory', 'map.mjs'), 'utf8'), 'export const map = ["a"];\n');
    assert.equal(git(fresh, 'diff', '--cached', '--name-only'), '');
  } finally {
    f.cleanup();
  }
});

test('a PR whose head moved since the checkpoint is not restored', () => {
  const f = fixture();
  try {
    commit(f.repo, 'Partial', { 'factory/p.mjs': 'export {};\n' });
    const prSubject = { type: 'pr', number: 5, headRef: BRANCH };
    const cap = captureCheckpoint({
      repo: f.repo, out: f.out, agent: 'cpp-implementer', runId: '123', hop: 1, round: 0, subject: prSubject,
      branch: BRANCH, pins: pins(), ended: { outcome: 'failure', exit: 1 },
    });
    assert.equal(cap.written, true, cap.reason);
    const m = manifestOf(f.out);
    const fresh = freshCheckout(f);
    // The PR head moved: the checkout is one commit past the base the checkpoint started from.
    git(fresh, 'switch', '-q', '-c', BRANCH, 'origin/main');
    commit(fresh, 'Someone pushed', { 'factory/other.mjs': 'export {};\n' });
    const headBefore = git(fresh, 'rev-parse', 'HEAD');
    const chosen = { pointer: { runId: '123', artifact: ARTIFACT, integrity: m.integrity }, dir: f.out, manifest: m, action: 'resume', changed: [], drift: [] };
    const r = restoreCheckpoint({ chosen, subject: prSubject, repo: fresh, deps: gitDeps(fresh) });
    assert.equal(r.ok, false);
    assert.equal(r.step, 'base');
    assert.match(r.reason, /PR head moved/);
    assert.equal(git(fresh, 'rev-parse', 'HEAD'), headBefore, 'nothing changed');
  } finally {
    f.cleanup();
  }
});

test('a dirty working tree is never restored over', () => {
  const f = fixture();
  try {
    commit(f.repo, 'Partial', { 'factory/p.mjs': 'export {};\n' });
    capture(f, { ended: { outcome: 'failure', exit: 1 } });
    const m = manifestOf(f.out);
    const fresh = freshCheckout(f);
    write(fresh, 'factory/local-edit.mjs', 'export {};\n');
    const chosen = { pointer: { runId: '123', artifact: ARTIFACT, integrity: m.integrity }, dir: f.out, manifest: m, action: 'resume', changed: [], drift: [] };
    const r = restoreCheckpoint({ chosen, subject: ISSUE, repo: fresh, deps: gitDeps(fresh) });
    assert.equal(r.ok, false);
    assert.equal(r.step, 'checkout');
    assert.equal(git(fresh, 'symbolic-ref', '--short', 'HEAD'), 'main');
    assert.equal(readFileSync(join(fresh, 'factory', 'local-edit.mjs'), 'utf8'), 'export {};\n');
  } finally {
    f.cleanup();
  }
});

test('a bundle that no longer matches its manifest is refused before anything is written', () => {
  const f = fixture();
  try {
    commit(f.repo, 'Partial', { 'factory/p.mjs': 'export {};\n' });
    capture(f, { ended: { outcome: 'failure', exit: 1 } });
    const m = manifestOf(f.out);
    const copy = join(f.root, 'tampered');
    cpSync(f.out, copy, { recursive: true });
    writeFileSync(join(copy, 'branch.bundle'), 'not a bundle');
    const fresh = freshCheckout(f);
    const chosen = { pointer: { runId: '123', artifact: ARTIFACT, integrity: m.integrity }, dir: copy, manifest: m, action: 'resume', changed: [], drift: [] };
    const r = restoreCheckpoint({ chosen, subject: ISSUE, repo: fresh, deps: gitDeps(fresh) });
    assert.equal(r.ok, false);
    assert.equal(r.step, 'integrity');
    assert.equal(git(fresh, 'symbolic-ref', '--short', 'HEAD'), 'main');
  } finally {
    f.cleanup();
  }
});

test('a truncated checkpoint or a refused decision is never restored', () => {
  const f = fixture();
  try {
    commit(f.repo, 'Partial', { 'factory/p.mjs': 'export {};\n' });
    capture(f, { ended: { outcome: 'failure', exit: 1 } });
    const m = manifestOf(f.out);
    const fresh = freshCheckout(f);
    const pointer = { runId: '123', artifact: ARTIFACT, integrity: m.integrity };
    const truncated = restoreCheckpoint({
      chosen: { pointer, dir: f.out, manifest: { ...m, truncated: true }, action: 'resume', changed: [], drift: [] },
      subject: ISSUE, repo: fresh, deps: gitDeps(fresh),
    });
    assert.equal(truncated.ok, false);
    assert.equal(truncated.step, 'truncated');
    const refused = restoreCheckpoint({
      chosen: { pointer, dir: f.out, manifest: m, action: 'refuse', changed: [], drift: [] },
      subject: ISSUE, repo: fresh, deps: gitDeps(fresh),
    });
    assert.equal(refused.ok, false);
    assert.equal(refused.step, 'contract');
    assert.equal(git(fresh, 'symbolic-ref', '--short', 'HEAD'), 'main');
  } finally {
    f.cleanup();
  }
});

test('restore hands the checkpointed run\'s own account over as prior, and keeps it out of the restore facts', () => {
  const f = fixture();
  try {
    commit(f.repo, 'Add the rule', { 'factory/rule.mjs': 'export const rule = 1;\n' });
    write(f.repo, 'factory/x.mjs', 'export const x = 2;\n');
    const cap = capture(f, {
      result: {
        status: 'blocked',
        body_markdown: 'Rule added; map paths still open.',
        remaining_criteria: ['Map paths render'],
        tests_run: ['node --test tests/rule.test.mjs'],
        open_decisions: ['Lane rule: strict or loose?'],
      },
    });
    assert.equal(cap.written, true, cap.reason);

    const fresh = freshCheckout(f);
    const { resolved, restored } = resolveAndRestore(f, fresh, current());
    assert.ok(resolved.chosen, JSON.stringify(resolved.skipped));
    assert.equal(restored.ok, true, restored.reason);

    assert.deepEqual(restored.prior, {
      status: 'blocked',
      progress_summary: 'Rule added; map paths still open.',
      agent_gave_result: true,
      remaining_criteria: ['Map paths render'],
      tests_run: ['node --test tests/rule.test.mjs'],
      open_decisions: ['Lane rule: strict or loose?'],
    });
    const facts = Object.keys(restored.resumed);
    for (const k of ['prior', 'progress_summary', 'agent_gave_result', 'remaining_criteria', 'tests_run', 'open_decisions']) {
      assert.ok(!facts.includes(k), `${k} must not be a restore fact (run.json records resumed_from)`);
    }
  } finally {
    f.cleanup();
  }
});

test('a checkpoint with no structured result says so in prior: its summary is mechanical, not progress', () => {
  const f = fixture();
  try {
    commit(f.repo, 'Partial work', { 'factory/p.mjs': 'export const p = 1;\n' });
    write(f.repo, 'factory/p.mjs', 'export const p = 2;\n');
    const cap = capture(f, { ended: { outcome: 'failure', exit: 1 } });
    assert.equal(cap.written, true, cap.reason);

    const fresh = freshCheckout(f);
    const { resolved, restored } = resolveAndRestore(f, fresh, current());
    assert.ok(resolved.chosen, JSON.stringify(resolved.skipped));
    assert.equal(restored.ok, true, restored.reason);
    assert.equal(restored.prior.agent_gave_result, false);
    assert.equal(restored.prior.status, 'agent_failed');
    assert.deepEqual(restored.prior.remaining_criteria, []);
    assert.deepEqual(restored.prior.tests_run, []);
    assert.match(restored.prior.progress_summary, /No acceptance criteria were checked/);
  } finally {
    f.cleanup();
  }
});
