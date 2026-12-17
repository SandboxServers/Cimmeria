// Review-2 probes (FR-33.2, N1): the request budget of one route and one apply, counted by the loopback fake. Each flow
// spawns the CLI as a child process, as cli-parity does, and reads the fake's request log afterwards. Budgets are the
// D-FR29 defaults; a flow over budget is a finding for the request meter, not a reason to loosen the budget.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startFakeServer } from './fake-server.mjs';
import { runTrace } from '../../cimmeria/trace.mjs';
import { approvalRecord, checkApproval } from '../../cimmeria/approval.mjs';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';
import { approvalState } from '../../cimmeria/lifecycle.mjs';
import { liveCheck } from '../../cimmeria/pipeline.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const FIX = join(ROOT, 'factory/tests/fixtures/cimmeria');
const BOT = 'cimmeria-factory[bot]';
const fixture = JSON.parse(readFileSync(join(FIX, 'traces/triage-opted-in.json'), 'utf8'));
const load = (name) => JSON.parse(readFileSync(join(FIX, 'publish', `${name}.json`), 'utf8'));
const applyStep = (t) => t.runs[0].steps.find((s) => s.step === 'apply');

/** The fixture's state, cloned, with the bot login set as runTrace does. */
function freshState(mutate) {
  const state = structuredClone(fixture.state);
  state.botLogin = BOT;
  mutate?.(state);
  return state;
}

/**
 * One CLI invocation with explicit env and a fresh GITHUB_OUTPUT (as cli-parity). Returns the parsed output lines.
 * `status` is asserted 0; a refused route still exits 0 and says `rejected=<code>`.
 */
async function cli(url, dir, args, exitOk = [0]) {
  const out = join(dir, `output-${Math.random().toString(36).slice(2)}`);
  writeFileSync(out, '');
  const env = {
    PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, GITHUB_API_URL: url, FACTORY_TEST_ORIGIN: url,
    GH_TOKEN: 'fixture-sentinel-token', FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT, GITHUB_REPOSITORY: 'fixture/cimmeria', GITHUB_OUTPUT: out,
  };
  const child = spawn(process.execPath, ['factory/cli.mjs', ...args], { cwd: ROOT, env });
  let err = '';
  child.stderr.on('data', (d) => { err += d; });
  child.stdout.resume();
  const status = await new Promise((done) => child.on('close', done));
  assert.ok(exitOk.includes(status), `cli ${args[0]} exited ${status}: ${err}`);
  const lines = readFileSync(out, 'utf8').split('\n').filter(Boolean).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]);
  return { ...Object.fromEntries(lines), stderr: err };
}

/**
 * Runs `route` for `event`, then `apply` with `result` when route woke an agent. `pause` sets FACTORY_PAUSED after route
 * and before apply; `replay` runs the same apply again. Returns the fake's totals and each CLI call's own requests.
 */
async function flow(state, { event = fixture.event, result = fixture.result, pause = false, replay = false } = {}) {
  const server = await startFakeServer(state);
  const { fake } = server;
  const dir = mkdtempSync(join(tmpdir(), 'review2-probes-'));
  const calls = [];
  // apply exits 1 when the publication refuses (PAUSED, STALE_APPROVAL): a refusal is a result here, not a failure.
  const call = async (args, exitOk) => {
    const r0 = fake.log.reads.length;
    const w0 = fake.log.writes.length;
    const out = await cli(server.url, dir, args, exitOk);
    calls.push({ reads: fake.log.reads.slice(r0), writes: fake.log.writes.slice(w0), stderr: out.stderr });
    return out;
  };
  try {
    writeFileSync(join(dir, 'event.json'), JSON.stringify(event.payload));
    const routed = await call(['route', '--event', event.name, '--payload', join(dir, 'event.json')]);
    const wake = JSON.parse(routed.wake ?? '[]');
    if (pause) fake.state.variables = { ...fake.state.variables, FACTORY_PAUSED: '1' };
    if (wake.length && result) {
      writeFileSync(join(dir, 'result.json'), JSON.stringify(result));
      const applyArgs = ['apply', '--wake', JSON.stringify(wake[0]), '--result', join(dir, 'result.json')];
      await call(applyArgs, [0, 1]);
      if (replay) await call(applyArgs, [0, 1]);
    }
    return { routed, calls, reads: fake.log.reads.length, writes: fake.log.writes.length };
  } finally {
    await server.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

test('N1 fresh triage: route and apply stay within 15 requests', async () => {
  const f = await flow(freshState());
  console.log(`N1 fresh triage reads=${f.reads} writes=${f.writes}`);
  assert.ok(f.reads + f.writes <= 15, `fresh triage made ${f.reads + f.writes} requests (reads ${f.reads}, writes ${f.writes}); budget 15`);
});

test('N1 conflicting kind: route and apply stay within 20 requests', async () => {
  // The issue already carries kind:chore; the result says bug, so triage must correct the label (a conflict).
  const f = await flow(freshState((s) => { s.issues['12'].labels = ['factory:opt-in', 'kind:chore']; }));
  console.log(`N1 conflicting kind reads=${f.reads} writes=${f.writes}`);
  assert.ok(f.reads + f.writes <= 20, `conflicting kind made ${f.reads + f.writes} requests (reads ${f.reads}, writes ${f.writes}); budget 20`);
});

test('N1 completed replay forwards 0 writes', async () => {
  const f = await flow(freshState(), { replay: true });
  const replayWrites = f.calls.at(-1).writes.length;
  console.log(`N1 completed replay reads=${f.reads} writes=${f.writes} replay_writes=${replayWrites}`);
  assert.equal(replayWrites, 0, 'the same apply, replayed after it completed, must forward no writes');
});

test('N1 unrelated label is rejected from the payload with 0 requests', async () => {
  const event = { name: 'issues', payload: { ...fixture.event.payload, action: 'labeled', label: { name: 'area:x' } } };
  const f = await flow(freshState(), { event });
  console.log(`N1 unrelated label reads=${f.reads} writes=${f.writes}`);
  assert.equal(f.routed.rejected, 'UNSUPPORTED_ROUTE', 'a labeled event for a label other than the opt-in is UNSUPPORTED_ROUTE');
  assert.equal(f.reads + f.writes, 0, 'the rejection comes from the payload, before any request');
});

test('N1 paused publication forwards 0 writes', async () => {
  const f = await flow(freshState(), { pause: true });
  const applyWrites = f.calls.slice(1).reduce((n, c) => n + c.writes.length, 0);
  console.log(`N1 paused publication reads=${f.reads} writes=${f.writes} apply_writes=${applyWrites}`);
  const sent = f.calls.slice(1).flatMap((c) => c.writes.map((w) => `${w.method} ${w.path}`));
  assert.equal(applyWrites, 0, `a paused variable must stop every publication write; sent: ${sent.join(', ')}`);
});

test('N1 one apply reads the approval once and the pause variable before every write', async () => {
  const f = await flow(freshState());
  const apply = f.calls[1];
  const issueReads = apply.reads.filter((r) => /\/issues\/12$/.test(r)).length;
  const pauseReads = apply.reads.filter((r) => /\/actions\/variables\/FACTORY_PAUSED$/.test(r)).length;
  console.log(`N1 approval read reads=${apply.reads.length} writes=${apply.writes.length} issue_reads=${issueReads} pause_reads=${pauseReads}`);
  assert.equal(issueReads, 1, 'one apply reads the issue once: approval state is one live check per operation');
  assert.ok(pauseReads >= apply.writes.length, `each of ${apply.writes.length} writes needs a pause read before it; got ${pauseReads}`);
  assert.match(apply.stderr, new RegExp(`::notice::factory api command=apply reads=${apply.reads.length} writes=${apply.writes.length}\\b`), 'the exit notice reports the same counts the fake logged');
});

// FR-34.2 (N5): an approval holds only for the issue, input, approver, policy and scope it covered.

test('N5 closed issue: no wake and no publication', async () => {
  const f = await flow(freshState((s) => { s.issues['12'].state = 'closed'; }));
  console.log(`N5 closed issue reads=${f.reads} writes=${f.writes}`);
  assert.equal(f.routed.rejected, 'STALE_APPROVAL', 'a closed issue is refused at admission');
  assert.deepEqual(JSON.parse(f.routed.wake ?? '[]'), [], 'a closed issue wakes no agent');
  assert.equal(f.writes, 0, 'a closed issue writes nothing');
});

test('N5 body changed after routing: STALE_APPROVAL at publication', async () => {
  const t = await runTrace(load('body-edited-after-route'));
  const apply = applyStep(t);
  console.log(`N5 body changed forwarded=${t.summary.forwarded} apply_writes=${apply.writes.length}`);
  assert.equal(apply.error.code, 'STALE_APPROVAL');
  assert.match(apply.error.reason, /issue changed since approval/);
  assert.equal(apply.writes.length, 0, 'an edited body publishes nothing');
  assert.equal(t.summary.forwarded, 0);
});

test('N5 closed after routing: STALE_APPROVAL at publication', async () => {
  const t = await runTrace(load('closed-after-route'));
  const apply = applyStep(t);
  console.log(`N5 closed after route forwarded=${t.summary.forwarded} apply_writes=${apply.writes.length}`);
  assert.equal(apply.error.code, 'STALE_APPROVAL');
  assert.match(apply.error.reason, /issue is closed/);
  assert.equal(apply.writes.length, 0, 'a closed issue publishes nothing');
  assert.equal(t.summary.forwarded, 0);
});

test('N5 approver lost the role: UNAUTHORIZED_APPROVAL at publication', async () => {
  const t = await runTrace(load('approver-demoted'));
  const apply = applyStep(t);
  console.log(`N5 approver demoted forwarded=${t.summary.forwarded} apply_writes=${apply.writes.length}`);
  assert.equal(apply.error.code, 'UNAUTHORIZED_APPROVAL');
  assert.equal(apply.writes.length, 0, 'a demoted approver publishes nothing');
  assert.equal(t.summary.forwarded, 0);
});

test('N5 policy changed after approval: STALE_APPROVAL', () => {
  // A policy whose bytes differ from the ones the approval stamped: the record's version no longer matches policyVersion().
  const policy = JSON.parse(readFileSync(join(ROOT, 'factory/cimmeria/policy.json'), 'utf8'));
  const record = approvalRecord({ body: 'Combat ability cooldown does not reset.' }, 'triage', policy);
  const issue = { state: 'open', body: 'Combat ability cooldown does not reset.' };
  const r = checkApproval({ ...record, policyVersion: '0'.repeat(16) }, { issue, generation: 1, current: 1, policy, approverHolds: true });
  assert.deepEqual(r, { code: 'STALE_APPROVAL', reason: 'policy changed since approval' });
});

test('N5 policy changed after approval: the live check refuses the write', async () => {
  const policy = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
  const fake = createFakeGitHub(freshState());
  const st = await approvalState(fake, 12, policy);
  const approval = { ...approvalRecord(st.issue, 'triage', policy), policyVersion: '0'.repeat(16) };
  const subject = { type: 'issue', number: 12, generation: { id: st.generation.id }, approval };
  assert.deepEqual(await liveCheck(fake, subject, policy)({ op: 'comment' }), { code: 'STALE_APPROVAL', reason: 'policy changed since approval' });
});

test('N5 write outside the approved scope is refused', () => {
  const policy = JSON.parse(readFileSync(join(ROOT, 'factory/cimmeria/policy.json'), 'utf8'));
  const issue = { state: 'open', body: 'Combat ability cooldown does not reset.' };
  const record = approvalRecord(issue, 'triage', policy);
  const ctx = { issue, generation: 1, current: 1, policy, approverHolds: true };
  const close = checkApproval(record, ctx, { op: 'close', method: 'PATCH', path: '/repos/{repo}/issues/12', body: { state: 'closed' } });
  const label = checkApproval(record, ctx, { op: 'addLabels', method: 'POST', path: '/repos/{repo}/issues/12/labels', body: { labels: ['kind:content'] } });
  assert.equal(close.code, 'OP_NOT_ALLOWED');
  assert.equal(label.code, 'LABEL_NOT_ALLOWED');
});
