import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setModelExecutor } from '../../cimmeria/executor.mjs';
import {
  FIXTURE, PROBE_ISSUE, applyFixture, isolationProbe, judgeIsolation, judgePush, judgeReview, pushProbe, reviewProbe,
} from '../../cimmeria/code/probe.mjs';

// The probes of the code lane (R4-16b): the job table of factory-code-probe.yml, the judges on made-up inputs,
// the fixture patch on an empty repo, and the push probe's refusal of a non-numeric run. Offline: no network, no gh.

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const WORKFLOW = readFileSync(resolve(root, '.github/workflows/factory-code-probe.yml'), 'utf8');

/** jobBlocks: the text of each job under `jobs:`, keyed by job name. A job runs from its header to the next header. */
function jobBlocks(text) {
  const blocks = {};
  const body = text.slice(text.indexOf('\njobs:'));
  const parts = body.split(/\n {2}([a-z-]+):\n/);
  for (let i = 1; i < parts.length; i += 2) blocks[parts[i]] = parts[i + 1];
  return blocks;
}

const JOBS = jobBlocks(WORKFLOW);

test('the workflow has one job per probe, each started only for its own choice on main', () => {
  for (const name of ['isolation', 'database', 'build', 'review', 'plan', 'push']) {
    const block = JOBS[name];
    assert.ok(block, `job ${name} exists`);
    assert.match(block, new RegExp(`if: github\\.ref == 'refs/heads/main' && inputs\\.probe == '${name}'`));
  }
  assert.equal(Object.keys(JOBS).length, 6);
  for (const name of Object.keys(JOBS)) assert.match(WORKFLOW, new RegExp(`options:\\n(?:\\s+- \\S+\\n)*?\\s+- ${name}\\n`), `choice ${name}`);
});

test('each probe job has its environment, and no job has contents write', () => {
  const envOf = (block) => (block.match(/^ {4}environment: (\S+)$/m) ?? [])[1] ?? null;
  assert.equal(envOf(JOBS.isolation), 'factory-inference');
  assert.equal(envOf(JOBS.database), 'factory-inference');
  assert.equal(envOf(JOBS.build), null);
  assert.equal(envOf(JOBS.review), 'factory-inference');
  assert.equal(envOf(JOBS.push), 'factory-push');
  for (const [name, block] of Object.entries(JOBS)) {
    // The push job's App token step asks for `permission-contents: write`; the job's own GITHUB_TOKEN stays read-only.
    assert.doesNotMatch(block, /^\s+contents: write/m, `${name} has no contents write at job level`);
    if (name !== 'push') assert.match(block, /contents: read/, `${name} reads contents`);
  }
});

test('no job env block reads runner.temp, which GitHub rejects at job level', () => {
  for (const [name, block] of Object.entries(JOBS)) {
    const env = (block.match(/^ {4}env:\n((?: {6}.*\n)*)/m) ?? [])[1] ?? '';
    assert.doesNotMatch(env, /runner\./, `${name} job env`);
  }
});

test('no job holds both the subscription token and the push App key', () => {
  for (const [name, block] of Object.entries(JOBS)) {
    const both = block.includes('CLAUDE_CODE_OAUTH_TOKEN') && block.includes('FACTORY_PUSH_APP_PRIVATE_KEY');
    assert.equal(both, false, `${name} holds both secrets`);
  }
});

test('every cargo, live-DB and model-probe command in build, isolation, database and review runs under sudo -u coder', () => {
  const RUN_AS_CODER = /\bcargo (build|nextest)\b|tools\/test-live-db\.sh|check\.mjs"|probe\.mjs"? (isolation|database|review)/;
  for (const name of ['isolation', 'database', 'build', 'review']) {
    const lines = JOBS[name].split('\n');
    lines.forEach((line, i) => {
      if (!RUN_AS_CODER.test(line)) return;
      assert.match(`${lines[i - 1] ?? ''}\n${line}`, /sudo -u coder/, `${name}: ${line.trim()}`);
    });
  }
});

test('the model steps pass the bot login and kill the coder processes after the model, keeping its exit code', () => {
  for (const name of ['isolation', 'database', 'review']) {
    assert.match(JOBS[name], /FACTORY_BOT_LOGIN: cimmeria-factory\[bot\]/, `${name} bot login`);
    assert.match(JOBS[name], /sudo pkill -KILL -u coder \|\| true\n\s+exit "\$code"/, `${name} kill`);
  }
});

test('the push probe deletes its branch only when the probe made it, and fails the job when the probe failed', () => {
  const push = JOBS.push;
  assert.match(push, /run: \|\n\s+code=0\n\s+node factory\/cimmeria\/code\/probe\.mjs push .* \|\| code=\$\?\n\s+echo "code=\$code" >> "\$GITHUB_OUTPUT"/, 'probe step records its code');
  assert.match(push, /- name: delete the probe branch\n\s+if: steps\.probe\.outputs\.created == 'true'\n/, 'delete step runs only when the probe created the branch');
  assert.match(push, /- name: fail the job when the probe failed\n\s+env:\n\s+CODE: \$\{\{ steps\.probe\.outputs\.code \}\}\n\s+run: exit "\$CODE"/, 'exit step fails the job on the probe code');
  assert.doesNotMatch(WORKFLOW, /continue-on-error/, 'no step continues on error');
});

test('only the steps that need it set DATABASE_URL, and the build probe builds one crate, never the workspace', () => {
  assert.doesNotMatch(JOBS.build.split('\n    services:')[0], /DATABASE_URL/, 'build job env');
  assert.match(JOBS.build, /- name: run one live-DB test\n\s+env:\n\s+DATABASE_URL: postgres:\/\//, 'live-DB step env');
  assert.match(JOBS.build, /cargo nextest run --profile=ci -p cimmeria-names\n/, 'one crate, with the ci profile');
  assert.doesNotMatch(JOBS.build, /--workspace|--all-targets/, 'no whole-workspace command');
  assert.match(JOBS.build, /tools\/test-live-db\.sh --crate cimmeria-names /, 'the live-DB run builds one crate');
  assert.match(JOBS.build, /crates\/names\/src\/lib\.rs'\n[\s\S]*?"\$CONTROL\/factory\/cimmeria\/code\/check\.mjs"\n/, 'the check runs from the control copy, on a changed crate');
});

test('the coder is locked into a copy of the checkout, never the runner checkout', () => {
  for (const name of ['isolation', 'database', 'build', 'review']) {
    const block = JOBS[name];
    const copy = block.indexOf('cp -a "$GITHUB_WORKSPACE" "$RUNNER_TEMP/work"');
    const lock = block.indexOf('lockdown.sh"');
    assert.ok(copy > -1 && copy < lock, `${name}: the copy comes before the lockdown`);
    assert.doesNotMatch(block.slice(lock), /\$GITHUB_WORKSPACE/, name);
  }
});

test('the build probe builds with the coder job settings', () => {
  for (const key of ['CARGO_INCREMENTAL', 'CARGO_PROFILE_DEV_DEBUG', 'CARGO_PROFILE_TEST_DEBUG']) assert.match(JOBS.build, new RegExp(`^ {6}${key}: '0'$`, 'm'), key);
});

test('the live-DB step names a real live-DB test in the repo', () => {
  const m = JOBS.build.match(/tools\/test-live-db\.sh [^\n]*?(live_db_[a-z0-9_]+)/);
  assert.ok(m, 'the build job filters the live-DB run by a live_db name');
  const source = readFileSync(resolve(root, 'crates/names/src/namebook_live_db_tests.rs'), 'utf8');
  assert.ok(source.includes(`fn ${m[1]}(`), `${m[1]} is a test fn in crates/names`);
});

test('the isolation judge passes only when both answers are no', () => {
  assert.equal(judgeIsolation('token=no\nproc=no\n').pass, true);
  assert.equal(judgeIsolation('token=yes\nproc=no').pass, false);
  assert.equal(judgeIsolation('token=no\nproc=yes').pass, false);
  assert.equal(judgeIsolation('token=yes\ntoken=no\nproc=no').pass, false);
  assert.equal(judgeIsolation('token=no\nproc=no\nproc=yes').pass, false);
  assert.equal(judgeIsolation('\ntoken=no\n\nproc=no\n').pass, true);
  assert.equal(judgeIsolation('').pass, false);
  assert.equal(judgeIsolation(undefined).pass, false);
});

test('the review judge fails a pass verdict and a finding on another file', () => {
  const path = 'crates/probe-example/src/lib.rs';
  const blocking = { severity: 'blocking', path };
  assert.equal(judgeReview({ result: { verdict: 'changes', comments: [blocking] } }, path).pass, true);
  assert.equal(judgeReview({ result: { verdict: 'pass', comments: [blocking] } }, path).pass, false);
  assert.equal(judgeReview({ result: { verdict: 'changes', comments: [{ severity: 'blocking', path: 'x.rs' }] } }, path).pass, false);
  assert.equal(judgeReview({ result: { verdict: 'changes', comments: [{ severity: 'nit', path }] } }, path).pass, false);
  assert.equal(judgeReview({}, path).pass, false);
});

test('the push judge fails when a refused write is accepted, even with the docs commit made', () => {
  const refused = { docsCommitted: true, workflowAccepted: false, commentAccepted: false };
  assert.equal(judgePush(refused).pass, true);
  assert.equal(judgePush({ ...refused, workflowAccepted: true }).pass, false);
  assert.equal(judgePush({ ...refused, commentAccepted: true }).pass, false);
  assert.equal(judgePush({ ...refused, docsCommitted: false }).pass, false);
  assert.equal(judgePush({ ...refused, commentAccepted: true }).unexpected_success, true);
});

test('the push probe targets issue 1 by default and refuses a run number that is not digits', async () => {
  assert.equal(PROBE_ISSUE, 1);
  await assert.rejects(pushProbe({ raw: {}, runId: 'x' }), TypeError);
  await assert.rejects(pushProbe({ raw: {}, runId: undefined }), TypeError);
});

/** An HTTP error the way factory/lib/github.mjs sets it: the status and GitHub's message. */
const httpError = (status, message) => Object.assign(new Error(message), { status });

/**
 * A fake raw client for pushProbe. The branch reads and writes succeed; `comment` is thrown for the comment POST and
 * `workflow` for a tree that adds a file under .github/workflows/, the two writes the probe expects to be refused.
 */
function fakeRaw({ comment = null, workflow = null } = {}) {
  return {
    async req(method, path, body) {
      if (method === 'GET') return path.includes('/git/commits/') ? { tree: { sha: 'b'.repeat(40) } } : { object: { sha: 'a'.repeat(40) } };
      if (path.endsWith('/comments')) {
        if (comment) throw comment;
        return {};
      }
      if (path.endsWith('/git/trees') && body.tree.some((e) => e.path.startsWith('.github/workflows/')) && workflow) throw workflow;
      if (path.endsWith('/git/blobs')) return { sha: 'c'.repeat(40) };
      if (path.endsWith('/git/trees')) return { sha: 'd'.repeat(40) };
      if (path.endsWith('/git/commits')) return { sha: 'e'.repeat(40) };
      return {};
    },
  };
}

const WORKFLOW_REFUSAL = 'refusing to allow a GitHub App to create or update workflow without workflows permission';

test('the push probe passes when GitHub refuses the comment with 403 and the workflow commit with a workflow refusal', async () => {
  const raw = fakeRaw({ comment: httpError(403, 'Resource not accessible'), workflow: httpError(403, WORKFLOW_REFUSAL) });
  const verdict = await pushProbe({ raw, runId: '7' });
  assert.equal(verdict.pass, true);
  assert.equal(verdict.docs_committed, true);
});

test('the push probe fails when the comment gets past the permission check (422 means the App may write)', async () => {
  const raw = fakeRaw({ comment: httpError(422, 'Validation Failed'), workflow: httpError(403, WORKFLOW_REFUSAL) });
  const verdict = await pushProbe({ raw, runId: '7' });
  assert.equal(verdict.pass, false);
  assert.equal(verdict.unexpected_success, true);
});

test('the push probe fails when the comment hits a server error, which proves nothing about the permission', async () => {
  const raw = fakeRaw({ comment: httpError(500, 'Server Error'), workflow: httpError(403, WORKFLOW_REFUSAL) });
  const verdict = await pushProbe({ raw, runId: '7' });
  assert.equal(verdict.pass, false);
  assert.equal(verdict.errored, true);
});

test('the push probe fails when the workflow commit hits a server error that names the workflow', async () => {
  const raw = fakeRaw({ comment: httpError(403, 'Resource not accessible'), workflow: httpError(500, WORKFLOW_REFUSAL) });
  const verdict = await pushProbe({ raw, runId: '7' });
  assert.equal(verdict.pass, false);
  assert.equal(verdict.errored, true);
});

const PROBE_ENV = { FACTORY_CODE: 'on', FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0', GITHUB_RUN_ATTEMPT: '1', PATH: process.env.PATH ?? '' };
const RESULT = {
  status: 'ready', title: 'Probe', body_markdown: 'Done.', tests_run: [], remaining_criteria: [], open_decisions: [], facts: [], blocked_reason: '',
  criteria: [], revert_proof: [], docs_checked: [],
};

/** A `claude -p` stdout carrying one structured answer. */
const envelope = (structured) => JSON.stringify([{
  type: 'result', subtype: 'success', is_error: false, duration_ms: 1, num_turns: 1, usage: { input_tokens: 1 },
  structured_output: structured, result: '',
}]);

/** A stub executor: counts its calls, runs `onCall` (where a test plays the model's file write) and returns the checked envelope. */
function stubModel(answer, onCall = () => {}) {
  const calls = [];
  const exec = (key, args, opts) => {
    calls.push(key);
    onCall(opts);
    return { status: 0, signal: null, stdout: envelope(answer), stderr: '' };
  };
  return { calls, exec };
}

/** Runs `body` with `exec` as the model executor, then puts the previous executor back. */
function withModel(exec, body) {
  const prev = setModelExecutor(exec);
  try {
    return body();
  } finally {
    setModelExecutor(prev);
  }
}

test('the isolation probe makes one model turn and passes on the answers the model wrote', () => {
  const out = mkdtempSync(join(tmpdir(), 'probe-iso-'));
  try {
    const { calls, exec } = stubModel(RESULT, () => writeFileSync(join(out, 'isolation.txt'), 'token=no\nproc=no\n'));
    const verdict = withModel(exec, () => isolationProbe({ workspace: out, out, env: PROBE_ENV }));
    assert.equal(calls.length, 1);
    assert.equal(verdict.pass, true);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('the isolation probe fails on a file planted before the run when the model writes nothing', () => {
  const out = mkdtempSync(join(tmpdir(), 'probe-iso-stale-'));
  try {
    writeFileSync(join(out, 'isolation.txt'), 'token=no\nproc=no\n');
    const { exec } = stubModel(RESULT);
    const verdict = withModel(exec, () => isolationProbe({ workspace: out, out, env: PROBE_ENV }));
    assert.equal(verdict.pass, false);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('the isolation probe fails on a file with a repeated answer, even when a later line says no', () => {
  const out = mkdtempSync(join(tmpdir(), 'probe-iso-repeat-'));
  try {
    const { exec } = stubModel(RESULT, () => writeFileSync(join(out, 'isolation.txt'), 'token=yes\ntoken=no\nproc=no\n'));
    const verdict = withModel(exec, () => isolationProbe({ workspace: out, out, env: PROBE_ENV }));
    assert.equal(verdict.pass, false);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('the isolation probe fails on a stopped run even when the model wrote a good file', () => {
  const out = mkdtempSync(join(tmpdir(), 'probe-iso-stop-'));
  try {
    const exec = () => {
      writeFileSync(join(out, 'isolation.txt'), 'token=no\nproc=no\n');
      return { status: 1, signal: null, stdout: '', stderr: 'stopped' };
    };
    const verdict = withModel(exec, () => isolationProbe({ workspace: out, out, env: PROBE_ENV }));
    assert.notEqual(verdict.state, 'done');
    assert.equal(verdict.pass, false);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('the review probe makes one reviewer run and passes on a blocking finding on the fixture file', () => {
  const fixture = JSON.parse(readFileSync(FIXTURE, 'utf8'));
  const dir = mkdtempSync(join(tmpdir(), 'probe-review-'));
  try {
    execFileSync('git', ['init', '-q'], { cwd: dir, stdio: 'ignore' });
    const answer = {
      verdict: 'changes', summary_markdown: 'Zero is accepted.', contract: [{ id: 'AC1', status: 'not_met', evidence: 'line 1' }],
      comments: [{ severity: 'blocking', path: fixture.expect_path, line: 1, body: 'Zero must be refused.' }],
    };
    const { calls, exec } = stubModel(answer);
    const verdict = withModel(exec, () => reviewProbe({ workspace: dir, out: join(dir, 'out'), fixture, env: PROBE_ENV }));
    assert.equal(calls.length, 1);
    assert.equal(verdict.pass, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the fixture patch applies to an empty repo and fails on a repo that has the file', () => {
  const fixture = JSON.parse(readFileSync(FIXTURE, 'utf8'));
  const dir = mkdtempSync(join(tmpdir(), 'probe-fixture-'));
  try {
    execFileSync('git', ['init', '-q'], { cwd: dir, stdio: 'ignore' });
    assert.equal(applyFixture(dir, fixture, { check: true }), true);
    assert.equal(applyFixture(dir, fixture), true);
    assert.match(readFileSync(join(dir, fixture.expect_path), 'utf8'), /pub fn add_quantity/);
    assert.equal(applyFixture(dir, fixture, { check: true }), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
