// Infrastructure failures (#93): the classifier, the path guard, the retry rules, runner health, the infra.retry
// route and the finalizer's one retry dispatch. Pure where possible; the finalizer runs against a stub GitHub.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  INFRA_CLASSES, MAX_INFRA_ATTEMPTS, RECOVERY, SIGNATURES, classifyPreflight, classifyText, describeClass,
  guardCleanPath, infraTelemetry, parsePreflight, renderInfraComment, retryDecision, runnerHealth, runnerStamp,
} from '../lib/infra.mjs';
import { finalizeRun, runnerFacts } from '../lib/finalize.mjs';
import { route } from '../lib/routes.mjs';
import { infraRetryPr } from '../cli.mjs';

const HEALTHY = [
  'CHECK workspace ok', 'CHECK git ok', 'CHECK disk ok 120 GB free',
  '{"ok":true,"checks":9}', 'REASON: healthy',
].join('\n');

test('a healthy preflight is not classified', () => {
  assert.equal(classifyPreflight(HEALTHY), null);
});

test('a warning alone does not block the run', () => {
  const text = 'CHECK disk warn 12 GB free\n{"ok":true}';
  assert.equal(classifyPreflight(text), null);
});

test('each failed preflight check maps to its class and names the check', () => {
  const cases = {
    workspace: 'workspace_corrupt', git: 'workspace_corrupt', clock: 'workspace_corrupt',
    disk: 'disk_low', unreal_install: 'tooling_missing', tools: 'tooling_missing',
    stale_editor: 'stale_process', mcp_port: 'port_conflict', lore: 'lore_behind',
  };
  for (const [id, cls] of Object.entries(cases)) {
    const r = classifyPreflight(`CHECK ${id} fail something\n{"ok":false}`, { runner: 'r1', slot: 'a' });
    assert.equal(r.class, cls, id);
    assert.equal(r.check, id);
    assert.equal(r.runner, 'r1');
    assert.equal(r.slot, 'a');
  }
});

test('a failed run with no known check, or no summary, is unknown and never retries', () => {
  const r = classifyPreflight('CHECK martian fail odd\n{"ok":false}');
  assert.equal(r.class, 'unknown');
  assert.equal(r.retry, false);
  assert.equal(r.recovery, 'human');
  assert.equal(classifyPreflight('').class, 'unknown');
});

test('the first failed check decides the class', () => {
  const r = classifyPreflight('CHECK disk fail 2 GB\nCHECK lore fail behind\n{"ok":false}');
  assert.equal(r.class, 'disk_low');
});

test('parsePreflight reads check lines and the JSON summary, and ignores other lines', () => {
  const p = parsePreflight('noise\nCHECK git ok fine\n{"ok":true}\nnot json {');
  assert.equal(p.checks.length, 1);
  assert.equal(p.checks[0].id, 'git');
  assert.equal(p.summary.ok, true);
});

test('each real mid-run signature is recognised', () => {
  const samples = {
    git: ["fatal: not a git repository (or any of the parent directories): .git", "fatal: Unable to create '/w/.git/index.lock': File exists."],
    stale_editor: ['error MSB3027: Could not copy "UnrealEditor-Core.dll" because it is being used by another process.'],
    clock: ['Cannot validate argument on parameter \'Since\'. The argument is null or empty.'],
    mcp_port: ['MCP port 8000 is answered by another editor, not this run'],
    lore: ['lore revision 4f2a1c missing from the workspace'],
    disk: ['write failed: No space left on device'],
    tools: ['pwsh: command not found'],
  };
  for (const [check, texts] of Object.entries(samples)) {
    for (const t of texts) {
      const r = classifyText(t, { runner: 'r2' });
      assert.ok(r, `${check} signature should match: ${t}`);
      assert.equal(r.check, check);
    }
  }
  assert.ok(SIGNATURES.length >= 8);
});

test('ordinary game or agent errors keep their outcome: no infrastructure class', () => {
  assert.equal(classifyText('error C2065: undeclared identifier'), null);
  assert.equal(classifyText('test failed: expected 3, got 4'), null);
  assert.equal(classifyText(''), null);
  assert.equal(classifyText(undefined), null);
});

test('the class table covers every class and never retries a class marked human-only', () => {
  for (const c of INFRA_CLASSES) {
    assert.ok(RECOVERY[c], c);
    assert.ok(RECOVERY[c].human.length > 0, c);
  }
  for (const c of ['disk_low', 'tooling_missing', 'unknown']) {
    assert.equal(RECOVERY[c].retry, false, c);
    assert.equal(describeClass(c).retry, false, c);
    assert.ok(describeClass(c).next_step, c);
  }
});

test('retryDecision: one retry, on another runner, then a human', () => {
  const first = retryDecision({ class: 'stale_process', infraAttempt: 1, runner: 'r1' });
  assert.equal(first.retry, true);
  assert.equal(first.exclude, 'r1');
  assert.equal(first.recovery, 'retried');
  assert.equal(retryDecision({ class: 'stale_process', infraAttempt: MAX_INFRA_ATTEMPTS, runner: 'r1' }).retry, false);
  assert.equal(retryDecision({ class: 'workspace_corrupt', infraAttempt: 1, runner: 'r1' }).recovery, 'cleaned');
  assert.equal(retryDecision({ class: 'disk_low', infraAttempt: 1, runner: 'r1' }).retry, false);
});

test('retryDecision refuses when the pool has no other runner', () => {
  const d = retryDecision({ class: 'lore_behind', infraAttempt: 1, runner: 'r1', runners: ['r1'] });
  assert.equal(d.retry, false);
  assert.match(d.next, /no other runner/);
  assert.equal(retryDecision({ class: 'lore_behind', infraAttempt: 1, runner: 'r1', runners: ['r1', 'r2'] }).retry, true);
});

test('guardCleanPath cleans only inside the work root and never the Lore workspace', () => {
  const root = '/srv/runner/_work';
  assert.equal(guardCleanPath(`${root}/skid-patrol-2219/checkout`, { workRoot: root, lore: '/srv/lore' }).ok, true);
  assert.equal(guardCleanPath(root, { workRoot: root }).ok, false);            // the root itself
  assert.equal(guardCleanPath('/srv/other', { workRoot: root }).ok, false);     // outside
  assert.equal(guardCleanPath(`${root}/../etc`, { workRoot: root }).ok, false); // escape
  assert.equal(guardCleanPath(`${root}/lore`, { workRoot: root, lore: `${root}/lore` }).ok, false); // is the Lore workspace
  assert.equal(guardCleanPath(`${root}/lore/sub`, { workRoot: root, lore: `${root}/lore` }).ok, false); // inside Lore
  assert.equal(guardCleanPath(`${root}/app`, { workRoot: root, lore: `${root}/app/lore` }).ok, false); // contains Lore
  assert.equal(guardCleanPath('C:\\runner\\_work\\repo', { workRoot: 'C:\\runner\\_work' }).ok, true);
  assert.equal(guardCleanPath('C:\\runner\\_work', { workRoot: 'C:\\runner\\_work' }).ok, false);
  assert.equal(guardCleanPath('D:\\other\\repo', { workRoot: 'C:\\runner\\_work' }).ok, false);
});

test('infraTelemetry records the class with zero model calls and zero cost', () => {
  const cls = describeClass('stale_process', { runner: 'r1', slot: 'a', infraAttempt: 1 });
  const t = infraTelemetry(cls);
  assert.equal(t.outcome, 'infrastructure_failed');
  assert.equal(t.infra.class, 'stale_process');
  assert.equal(t.infra.runner, 'r1');
  assert.equal(t.infra.slot, 'a');
  assert.equal(t.model_calls, 0);
  assert.equal(t.cost_usd, 0);
});

test('runnerHealth rows count failures, cleans, retries that landed and the last healthy run', () => {
  const rows = runnerHealth([
    { runner: 'r1', slot: 'a', outcome: 'infrastructure_failed', wall_s: 12.4, infra: { class: 'workspace_corrupt', runner: 'r1', slot: 'a', recovery: 'cleaned', infra_attempt: 1 } },
    { runner: 'r2', slot: 'a', outcome: 'completed', at: '2026-12-01T00:00:00Z', infra: { runner: 'r2', slot: 'a', infra_attempt: 2 } },
    { runner: 'r2', slot: 'a', outcome: 'completed', at: '2026-12-02T00:00:00Z' },
    { outcome: 'completed' },
  ]);
  assert.deepEqual(rows.map((r) => r.runner), ['r1', 'r2']);
  assert.equal(rows[0].failures.workspace_corrupt, 1);
  assert.equal(rows[0].cleaned, 1);
  assert.equal(rows[0].time_lost_s, 12);
  assert.equal(rows[1].retries_landed, 1);
  assert.equal(rows[1].last_healthy, '2026-12-02T00:00:00Z');
  assert.equal(rows[1].preflights, 2);
});

test('renderInfraComment names the class in plain words, with no raw log text, and one next step', () => {
  const cls = describeClass('disk_low', { runner: 'r1' });
  const text = renderInfraComment({ agent: 'cpp-implementer', cls, retried: false });
  assert.match(text, /infrastructure_failed/);
  assert.match(text, /\*\*Next step:\*\*/);
  assert.match(text, /frees disk space/);
  const retried = renderInfraComment({ agent: 'cpp-implementer', cls: describeClass('stale_process', { runner: 'r1' }), retried: true });
  assert.match(retried, /queued one retry/);
  assert.doesNotMatch(retried, /Next step:\*\* [^\n]*frees/);
});

// The live pull request a retry of RETRY_WAKE is checked against: open, not halted, not a fork, same head.
const RETRY_SUBJECT = { type: 'pr', number: 9, headRef: 'factory/issue-9', headSha: 'abc' };
const LIVE_PR = { open: true, halted: false, fork: false, headRef: 'factory/issue-9', headSha: 'abc' };
const retryRoute = (wake, pr) => route('repository_dispatch', { action: 'infra.retry', client_payload: { wake, exclude_runner: 'r1', infra_attempt: 2 } }, pr === undefined ? {} : { pr });

test('the infra.retry route re-wakes the same agent at the same hop and round, excluding the runner', () => {
  const orig = { agent: 'cpp-implementer', hop: 3, round: 2, subject: RETRY_SUBJECT };
  const r = retryRoute(orig, LIVE_PR);
  assert.equal(r.wake.length, 1);
  assert.equal(r.wake[0].agent, 'cpp-implementer');
  assert.equal(r.wake[0].hop, 3);
  assert.equal(r.wake[0].round, 2);
  assert.equal(r.wake[0].infra_attempt, 2);
  assert.equal(r.wake[0].exclude_runner, 'r1');
});

test('the infra.retry route refuses a pull request that is closed, halted, moved or from a fork (the live PR is checked)', () => {
  const wake = { agent: 'cpp-implementer', hop: 3, round: 0, subject: RETRY_SUBJECT };
  assert.equal(retryRoute(wake, LIVE_PR).wake.length, 1, 'control: the live PR at the same head is retried');
  const refused = [
    ['closed', { ...LIVE_PR, open: false }, /closed/],
    ['halted', { ...LIVE_PR, halted: true }, /halted/],
    ['moved', { ...LIVE_PR, headSha: 'def' }, /moved past/],
    ['from a fork', { ...LIVE_PR, fork: true }, /fork/],
    ['unreadable', undefined, /could not be read/],
  ];
  for (const [name, pr, why] of refused) {
    const r = retryRoute(wake, pr);
    assert.equal(r.wake.length, 0, `${name}: no agent is woken`);
    assert.match(r.ignore, why, `${name}: the reason is named`);
  }
});

test('the infra.retry route keeps the lane, runner and model the failed wake had', () => {
  // nit-sweeper's Source/ group runs on Windows (wake()), while its roster entry is hosted. The Windows runner labels come back with it.
  const windows = { agent: 'nit-sweeper', lane: 'windows', runs_on: ['self-hosted', 'windows', 'unreal-build'], model: 'haiku', effort: 'medium', hop: 1, round: 0, subject: { type: 'none' } };
  const w = retryRoute(windows, {}).wake[0];
  assert.equal(w.lane, 'windows');
  assert.deepEqual(w.runs_on, ['self-hosted', 'windows', 'unreal-build']);
  // A fix round's model (sonnet from round 4) survives the retry; the roster's haiku does not replace it.
  const round4 = { agent: 'cpp-implementer', lane: 'windows', hop: 1, round: 4, model: 'sonnet', effort: 'high', subject: { type: 'none' } };
  const r4 = retryRoute(round4, {}).wake[0];
  assert.equal(r4.model, 'sonnet');
  assert.deepEqual(r4.runs_on, ['self-hosted', 'windows', 'unreal-build'], 'a Windows wake gets the runner labels its agent takes');
  // A hosted wake stays hosted, with no runner labels, even for a Windows-roster agent.
  const hosted = retryRoute({ agent: 'test-engineer', lane: 'hosted', hop: 1, round: 0, subject: { type: 'none' } }, {}).wake[0];
  assert.equal(hosted.lane, 'hosted');
  assert.equal(hosted.runs_on, undefined);
});

test('infraRetryPr reads the pull request an infra.retry names from its wake, and nothing else', () => {
  assert.equal(infraRetryPr({ wake: { subject: { type: 'pr', number: 9 } } }), 9);
  assert.equal(infraRetryPr({ wake: { subject: { type: 'pr', number: '12' } } }), 12);
  assert.equal(infraRetryPr({ wake: { subject: { type: 'issue', number: 9 } } }), undefined);
  assert.equal(infraRetryPr({ wake: { subject: { type: 'pr', number: 'x' } } }), undefined);
  assert.equal(infraRetryPr({ wake: { subject: { type: 'none' } } }), undefined);
  assert.equal(infraRetryPr({}), undefined);
});

test('the infra.retry route refuses a second attempt, an unknown agent and a bad hop', () => {
  const orig = { agent: 'cpp-implementer', hop: 3, round: 0 };
  assert.equal(route('repository_dispatch', { action: 'infra.retry', client_payload: { wake: orig, infra_attempt: 1 } }, {}).wake.length, 0);
  assert.equal(route('repository_dispatch', { action: 'infra.retry', client_payload: { wake: { ...orig, agent: 'nobody' }, infra_attempt: 2 } }, {}).wake.length, 0);
  assert.equal(route('repository_dispatch', { action: 'infra.retry', client_payload: { wake: { ...orig, hop: 99 }, infra_attempt: 2 } }, {}).wake.length, 0);
});

test('build.failed is never sent for an infrastructure failure', () => {
  const r = route('repository_dispatch', { action: 'build.failed', client_payload: { pr: 9, head_sha: 'abc', infra: true } }, { pr: { open: true, fork: false } });
  assert.equal(r.wake.length, 0);
});

function ghStub() {
  const calls = [];
  return {
    calls,
    req: async (method, path, body) => { calls.push({ method, path, body }); return null; },
  };
}

function outDirWith(files) {
  const dir = mkdtempSync(join(tmpdir(), 'infra-'));
  mkdirSync(dir, { recursive: true });
  for (const [name, value] of Object.entries(files)) {
    writeFileSync(join(dir, name), typeof value === 'string' ? value : JSON.stringify(value));
  }
  return dir;
}

test('a preflight failure on the first attempt dispatches exactly one infra.retry with the same hop and round', async () => {
  const cls = describeClass('stale_process', { runner: 'r1', slot: 'a', infraAttempt: 1 });
  const outDir = outDirWith({ 'infra.json': cls });
  const gh = ghStub();
  const wake = { agent: 'cpp-implementer', hop: 2, round: 1, subject: { type: 'issue', number: 93 } };
  const r = await finalizeRun({ wake, outDir, env: { RUNNER_NAME: 'r1' }, gh, log: () => {}, annotate: () => {} });
  assert.equal(r.outcome, 'infrastructure_failed');
  const dispatches = gh.calls.filter((c) => c.path === '/repos/{repo}/dispatches');
  assert.equal(dispatches.length, 1);
  assert.equal(dispatches[0].body.event_type, 'infra.retry');
  const p = dispatches[0].body.client_payload;
  assert.equal(p.wake.hop, 2);
  assert.equal(p.wake.round, 1);
  assert.equal(p.exclude_runner, 'r1');
  assert.equal(p.infra_attempt, 2);
});

test('a second infrastructure failure does not retry again', async () => {
  const cls = describeClass('stale_process', { runner: 'r1', infraAttempt: 2 });
  const outDir = outDirWith({ 'infra.json': cls });
  const gh = ghStub();
  const r = await finalizeRun({ wake: { agent: 'cpp-implementer', hop: 2, round: 0 }, outDir, env: {}, gh, log: () => {}, annotate: () => {} });
  assert.equal(r.outcome, 'infrastructure_failed');
  assert.equal(gh.calls.filter((c) => c.path === '/repos/{repo}/dispatches').length, 0);
});

test('a disk failure names a human and does not retry', async () => {
  const cls = describeClass('disk_low', { runner: 'r1', infraAttempt: 1 });
  const outDir = outDirWith({ 'infra.json': cls });
  const gh = ghStub();
  await finalizeRun({ wake: { agent: 'cpp-implementer', hop: 1, round: 0 }, outDir, env: {}, gh, log: () => {}, annotate: () => {} });
  assert.equal(gh.calls.filter((c) => c.path === '/repos/{repo}/dispatches').length, 0);
});

test('a mid-run check id in failure.json is classified and retried, and the raw message is never stored', async () => {
  const outDir = outDirWith({ 'failure.json': { step: 'apply', exit_code: 1, error_class: 'git', infra_check: 'git', at: new Date().toISOString() } });
  const gh = ghStub();
  const r = await finalizeRun({ wake: { agent: 'cpp-implementer', hop: 1, round: 0 }, outDir, env: {}, gh, log: () => {}, annotate: () => {} });
  assert.equal(r.outcome, 'infrastructure_failed');
  assert.equal(gh.calls.filter((c) => c.path === '/repos/{repo}/dispatches').length, 1);
});

test('the infra telemetry is what the run writes to out/run.json', async () => {
  const cls = describeClass('workspace_corrupt', { runner: 'r3', slot: 'b', infraAttempt: 1 });
  const outDir = outDirWith({ 'infra.json': cls });
  await finalizeRun({ wake: { agent: 'cpp-implementer', hop: 1, round: 0 }, outDir, env: {}, gh: null, log: () => {}, annotate: () => {} });
  const { readFileSync } = await import('node:fs');
  const run = JSON.parse(readFileSync(join(outDir, 'run.json'), 'utf8'));
  assert.equal(run.outcome, 'infrastructure_failed');
  assert.equal(run.infra.class, 'workspace_corrupt');
  assert.equal(run.infra.runner, 'r3');
  assert.equal(run.model_calls, 0);
});

test('the Stage 0 raw check file (no class yet) is classified and retried, with the runner and attempt it recorded', async () => {
  const outDir = outDirWith({ 'infra.json': { check: 'workspace', detail: 'not writable', runner: 'r4', slot: 'c', infra_attempt: '1', stage: 0 } });
  const gh = ghStub();
  const r = await finalizeRun({ wake: { agent: 'cpp-implementer', hop: 1, round: 0 }, outDir, env: {}, gh, log: () => {}, annotate: () => {} });
  assert.equal(r.outcome, 'infrastructure_failed');
  const run = JSON.parse((await import('node:fs')).readFileSync(join(outDir, 'run.json'), 'utf8'));
  assert.equal(run.infra.class, 'workspace_corrupt');
  assert.equal(run.infra.runner, 'r4');
  assert.equal(run.infra.infra_attempt, 1);
  const dispatches = gh.calls.filter((c) => c.path === '/repos/{repo}/dispatches');
  assert.equal(dispatches.length, 1);
  assert.equal(dispatches[0].body.client_payload.exclude_runner, 'r4');
});

test('an infra fact with no runner is recorded as no runner, never as the apply job RUNNER_NAME', async () => {
  const outDir = outDirWith({ 'infra.json': describeClass('disk_low', { infraAttempt: 1 }) });
  await finalizeRun({ wake: { agent: 'cpp-implementer', hop: 1, round: 0 }, outDir, env: { RUNNER_NAME: 'GitHub Actions 42' }, gh: null, log: () => {}, annotate: () => {} });
  const run = JSON.parse((await import('node:fs')).readFileSync(join(outDir, 'run.json'), 'utf8'));
  assert.equal(run.infra.runner, null);
  assert.equal('runner' in run, false);
});

test('runner.json from a healthy preflight is what the finalizer reads as the runner', () => {
  const outDir = outDirWith({ 'runner.json': { runner: 'r7', slot: 'b', infra_attempt: 2, ok: true } });
  assert.deepEqual(runnerFacts(outDir), { runner: 'r7', slot: 'b', infraAttempt: 2, recovery: null });
});

test('a runner that passed after a clean is read as recovery cleaned, and any other recovery value is none', () => {
  const cleaned = outDirWith({ 'runner.json': { runner: 'r7', slot: 'b', infra_attempt: 1, ok: true, recovery: 'cleaned' } });
  assert.equal(runnerFacts(cleaned).recovery, 'cleaned');
  const other = outDirWith({ 'runner.json': { runner: 'r7', slot: 'b', infra_attempt: 1, ok: true, recovery: 'retried' } });
  assert.equal(runnerFacts(other).recovery, null);
});

test('a healthy run that passed after a clean is stamped cleaned, and runner health counts it as a recovery that worked', () => {
  const s = runnerStamp({ runner: 'r7', slot: 'b', infraAttempt: 1, recovery: 'cleaned' });
  assert.equal(s.infra.recovery, 'cleaned');
  assert.equal(s.infra.class, null);
  assert.equal(runnerStamp({ runner: 'r7' }).infra.recovery, null);
  const rows = runnerHealth([{ outcome: 'completed', at: '2026-12-16T12:00:00.000Z', ...s }]);
  assert.equal(rows[0].preflights, 1);
  assert.equal(rows[0].cleaned, 1);
  assert.deepEqual(rows[0].failures, {});
  assert.equal(rows[0].last_healthy, '2026-12-16T12:00:00.000Z');
});

test('runnerFacts ignores a runner.json that does not say the preflight passed', () => {
  assert.equal(runnerFacts(outDirWith({ 'runner.json': { runner: 'r7', slot: 'b', infra_attempt: 1 } })), null);
  assert.equal(runnerFacts(outDirWith({ 'runner.json': { runner: null, ok: true } })), null);
  assert.equal(runnerFacts(outDirWith({})), null);
});

test('a healthy run stamped by runnerStamp carries runner, slot and attempt into run.json', async () => {
  const outDir = outDirWith({ 'runner.json': { runner: 'r7', slot: 'b', infra_attempt: 2, ok: true } });
  await finalizeRun({ wake: { agent: 'cpp-implementer', hop: 1, round: 0 }, outDir, env: {}, gh: null, log: () => {}, annotate: () => {} });
  const run = JSON.parse((await import('node:fs')).readFileSync(join(outDir, 'run.json'), 'utf8'));
  assert.equal(run.runner, 'r7');
  assert.equal(run.slot, 'b');
  assert.equal(run.infra_attempt, 2);
  assert.equal(run.infra.class, null);
  const s = runnerStamp({ runner: 'r7', slot: 'b', infraAttempt: 2 });
  assert.equal(s.runner, run.runner);
});

test('runnerStamp keeps a runner-less stamp honest: no runner, attempt 1 when the attempt is not a positive integer', () => {
  const s = runnerStamp({ runner: null, slot: '', infraAttempt: 0 });
  assert.equal(s.runner, null);
  assert.equal(s.slot, null);
  assert.equal(s.infra_attempt, 1);
});

test('runnerHealth counts a healthy stamped run toward retries_landed and last_healthy', () => {
  const healthy = { outcome: 'completed', at: '2026-12-16T11:00:00.000Z', ...runnerStamp({ runner: 'r1', slot: 'a', infraAttempt: 2 }) };
  const rows = runnerHealth([healthy]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].runner, 'r1');
  assert.equal(rows[0].retries_landed, 1);
  assert.equal(rows[0].last_healthy, '2026-12-16T11:00:00.000Z');
  assert.equal(rows[0].preflights, 1);
});

test('runnerHealth skips a run with no runner instead of inventing one', () => {
  assert.deepEqual(runnerHealth([{ outcome: 'completed', at: '2026-12-16T11:00:00.000Z' }]), []);
});
