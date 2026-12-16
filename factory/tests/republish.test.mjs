// `republish` refusals. Every refusal here happens before the command makes a GitHub call, so the tests need no token.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const CLI = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'factory', 'cli.mjs');

function run(args, { out, actor = 'octocat', env = {} } = {}) {
  return spawnSync(process.execPath, ['--import', pathToFileURL(join(dirname(CLI), 'tests', 'setup.mjs')).href, CLI, 'republish', ...args], {
    encoding: 'utf8',
    env: { ...process.env, GITHUB_ACTOR: actor, GH_TOKEN: '', GITHUB_TOKEN: '', ...env },
    cwd: out ? dirname(out) : undefined,
  });
}

function outDir(files) {
  const dir = join(mkdtempSync(join(tmpdir(), 'republish-')), 'out');
  mkdirSync(dir, { recursive: true });
  for (const [name, value] of Object.entries(files)) {
    writeFileSync(join(dir, name), typeof value === 'string' ? value : JSON.stringify(value));
  }
  return dir;
}

const wake = { agent: 'cpp-implementer', hop: 2, round: 0, event: 'issues', start: 11, subject: { type: 'issue', number: 88 } };

test('refuses a run id that is not numeric, before anything else', { skip: 'L4: republish is a denied command (UNSUPPORTED_COMMAND)' }, () => {
  const r = run(['--run', 'abc', '--out', outDir({ 'wake.json': wake })]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /republish refused: validation_failed: --run must be the numeric id/);
});

test('refuses to run for a bot actor', { skip: 'L4: republish is a denied command (UNSUPPORTED_COMMAND)' }, () => {
  const r = run(['--run', '123', '--out', outDir({ 'wake.json': wake })], { actor: 'factory[bot]' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /republish refused: permission_denied: republish is for a person/);
});

test('refuses a run whose outcome is not one a republish can fix', { skip: 'L4: republish is a denied command (UNSUPPORTED_COMMAND)' }, () => {
  for (const outcome of ['completed', 'blocked', 'validation_failed', 'agent_failed']) {
    const dir = outDir({ 'wake.json': wake, 'run.json': { outcome, run_id: 123 } });
    const r = run(['--run', '123', '--out', dir]);
    assert.equal(r.status, 1, outcome);
    assert.match(r.stderr, new RegExp(`republish refused: ${outcome}: only a run whose publish failed`), outcome);
  }
});

test('refuses a run artifact that belongs to another run', { skip: 'L4: republish is a denied command (UNSUPPORTED_COMMAND)' }, () => {
  const dir = outDir({ 'wake.json': wake, 'run.json': { outcome: 'publication_failed', run_id: 999 } });
  const r = run(['--run', '123', '--out', dir]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /republish refused: validation_failed: the artifact is for run 999, not 123/);
});

test('refuses an --agent that is not the run agent', { skip: 'L4: republish is a denied command (UNSUPPORTED_COMMAND)' }, () => {
  const r = run(['--run', '123', '--agent', 'story-writer', '--out', outDir({ 'wake.json': wake })]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /republish refused: validation_failed: --agent story-writer is not this run's agent/);
});

test('refuses a run that kept no result or bundle', { skip: 'L4: republish is a denied command (UNSUPPORTED_COMMAND)' }, () => {
  const r = run(['--run', '123', '--out', outDir({ 'wake.json': wake, 'run.json': { outcome: 'publication_failed', run_id: 123 } })]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /republish refused: validation_failed: the run kept no result.json or branch.bundle/);
});

test('refuses a run with no wake record', { skip: 'L4: republish is a denied command (UNSUPPORTED_COMMAND)' }, () => {
  const r = run(['--run', '123', '--out', outDir({})]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /republish refused: validation_failed: no wake.json/);
});

test('a dispatch that names a run wakes no agent: the republish job does the work', async () => {
  const { route } = await import('../lib/routes.mjs');
  const r = route('workflow_dispatch', { inputs: { republish_run: '123', agent: 'cpp-implementer' } }, {});
  assert.deepEqual(r.wake, []);
  assert.match(r.ignore, /republish job/);
});

// --- The republish claim: a marker written on the start comment before anything is published.

test('republishState reads the claim: none, in_progress inside the window, stale after it, done once republished', async () => {
  const { republishState, republishingMarker, republishedMarker, REPUBLISH_STALE_MS } = await import('../lib/republish.mjs');
  const at = '2026-01-01T12:00:00.000Z';
  const now = (min) => Date.parse(at) + min * 60 * 1000;
  const claim = republishingMarker(123, { by: 'octocat', at, job: '9' });
  assert.equal(REPUBLISH_STALE_MS, 30 * 60 * 1000);
  assert.equal(republishState('Start text', 123, now(0)), 'none');
  assert.equal(republishState(`Start text\n\n${claim}`, 123, now(5)), 'in_progress');
  assert.equal(republishState(`Start text\n\n${claim}`, 123, now(31)), 'stale');
  assert.equal(republishState(`Start text\n\n${claim}`, 123, new Date(now(5))), 'in_progress', 'a Date is accepted too');
  assert.equal(republishState(`${claim}\n${republishedMarker(123)}`, 123, now(1)), 'done', 'a finished republish wins over its claim');
  assert.equal(republishState(`Start text\n\n${claim}`, 456, now(5)), 'none', 'another run\'s claim is not this run\'s');
});

test('republishState never trusts a claim whose time is missing or malformed', async () => {
  const { republishState } = await import('../lib/republish.mjs');
  const now = Date.parse('2026-01-01T12:00:00.000Z');
  assert.equal(republishState('<!-- cimmeria-factory:republishing run=123 by=octocat job=9 -->', 123, now), 'stale');
  assert.equal(republishState('<!-- cimmeria-factory:republishing run=123 by=octocat at=soon job=9 -->', 123, now), 'stale');
  assert.equal(republishState('<!-- cimmeria-factory:republishing run=123 by=octocat at=2026-01-01T12:00:00.000Z job=9 -->', 123, now - 60_000), 'stale', 'a claim from the future is not fresh');
});

test('claimedBody replaces an earlier claim for the same run and keeps the rest of the body', async () => {
  const { claimedBody, parseRepublishing } = await import('../lib/republish.mjs');
  const old = '<!-- cimmeria-factory:republishing run=123 by=a at=2026-01-01T00:00:00.000Z job=1 -->';
  const body = claimedBody(`Start text\n\n${old}`, 123, { by: 'b', at: '2026-01-02T00:00:00.000Z', job: '2' });
  assert.equal(body.match(/republishing run=123/g).length, 1, 'one claim for the run');
  assert.ok(body.startsWith('Start text'), 'the start text is kept');
  assert.deepEqual(parseRepublishing(body, 123), { by: 'b', at: '2026-01-02T00:00:00.000Z', job: '2' });
  const other = claimedBody('<!-- cimmeria-factory:republishing run=7 by=c at=2026-01-01T00:00:00.000Z job=3 -->', 123, { by: 'b', at: '2026-01-02T00:00:00.000Z', job: '2' });
  assert.ok(other.includes('run=7 '), 'another run\'s claim is left alone');
});

test('resumeRefusal allows effects that can be checked for landing, and refuses ones that cannot', async () => {
  const { resumeRefusal } = await import('../lib/republish.mjs');
  assert.equal(resumeRefusal([{ op: 'comment' }, { op: 'createPr' }, { op: 'addLabels' }]), null);
  assert.equal(resumeRefusal([{ op: 'createIssue', dedupe: 'x' }]), null);
  assert.equal(resumeRefusal([{ op: 'review' }])?.outcome, 'blocked');
  assert.equal(resumeRefusal([{ op: 'replyThread' }])?.outcome, 'blocked');
  assert.equal(resumeRefusal([{ op: 'createIssue' }])?.outcome, 'blocked');
});
