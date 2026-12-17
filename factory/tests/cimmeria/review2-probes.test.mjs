// Review-2 probes (FR-33.2, N1): the request budget of one route and one apply, counted by the loopback fake. Each flow
// spawns the CLI as a child process, as cli-parity does, and reads the fake's request log afterwards. Budgets are the
// D-FR29 defaults; a flow over budget is a finding for the request meter, not a reason to loosen the budget.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync, mkdtempSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { startFakeServer } from './fake-server.mjs';
import { runTrace } from '../../cimmeria/trace.mjs';
import { approvalRecord, checkApproval } from '../../cimmeria/approval.mjs';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';
import { approvalState } from '../../cimmeria/lifecycle.mjs';
import { liveCheck, preModelCheck } from '../../cimmeria/pipeline.mjs';
import { guard } from '../../cimmeria/guard.mjs';
import { postStarts } from '../../cimmeria/start-gate.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { formatClaim, parseClaim } from '../../cimmeria/claim.mjs';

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
async function cli(url, dir, args, exitOk = [0], { stub = false } = {}) {
  const out = join(dir, `output-${Math.random().toString(36).slice(2)}`);
  writeFileSync(out, '');
  const env = {
    PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, GITHUB_API_URL: url, FACTORY_TEST_ORIGIN: url,
    GH_TOKEN: 'fixture-sentinel-token', FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT, GITHUB_REPOSITORY: 'fixture/cimmeria', GITHUB_OUTPUT: out,
  };
  // stub: spawns (claude, git) are recorded, not run, and fetch stays real so the loopback fake answers (FR-41.2).
  if (stub) Object.assign(env, { FACTORY_STUB_FETCH: '0', FACTORY_STUB_LOG: join(dir, 'stub.jsonl') });
  const nodeArgs = stub ? ['--import', pathToFileURL(join(ROOT, 'factory/tests/cimmeria/stub/register.mjs')).href] : [];
  const child = spawn(process.execPath, [...nodeArgs, 'factory/cli.mjs', ...args], { cwd: ROOT, env });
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
  assert.equal(t.summary.forwarded, 1, 'only the route claim is forwarded, no plan effect (FR-33.3)');
});

test('N5 closed after routing: STALE_APPROVAL at publication', async () => {
  const t = await runTrace(load('closed-after-route'));
  const apply = applyStep(t);
  console.log(`N5 closed after route forwarded=${t.summary.forwarded} apply_writes=${apply.writes.length}`);
  assert.equal(apply.error.code, 'STALE_APPROVAL');
  assert.match(apply.error.reason, /issue is closed/);
  assert.equal(apply.writes.length, 0, 'a closed issue publishes nothing');
  assert.equal(t.summary.forwarded, 1, 'only the route claim is forwarded, no plan effect (FR-33.3)');
});

test('N5 approver lost the role: UNAUTHORIZED_APPROVAL at publication', async () => {
  const t = await runTrace(load('approver-demoted'));
  const apply = applyStep(t);
  console.log(`N5 approver demoted forwarded=${t.summary.forwarded} apply_writes=${apply.writes.length}`);
  assert.equal(apply.error.code, 'UNAUTHORIZED_APPROVAL');
  assert.equal(apply.writes.length, 0, 'a demoted approver publishes nothing');
  assert.equal(t.summary.forwarded, 1, 'only the route claim is forwarded, no plan effect (FR-33.3)');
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

// FR-41.2 (N2): the pause is read at admission, again immediately before the model, and before every write. A paused model
// stub must never be called: the `claude` line in the stub log is the model call.

const isClaudeLine = (l) => l.kind === 'spawn' && /(^|[\\/])claude(\.exe)?$/i.test(l.cmd);

/**
 * A route and run session over one loopback fake. `route()` wakes the first agent; `run()` spawns the real `run` command with
 * the spawn stub and returns its outputs, stop.json reason and the model-call lines of the stub log.
 */
async function session(state) {
  const server = await startFakeServer(state);
  const dir = mkdtempSync(join(tmpdir(), 'review2-pause-'));
  const s = { fake: server.fake, dir };
  s.route = async () => {
    writeFileSync(join(dir, 'event.json'), JSON.stringify(fixture.event.payload));
    const routed = await cli(server.url, dir, ['route', '--event', fixture.event.name, '--payload', join(dir, 'event.json')]);
    s.wake = JSON.parse(routed.wake ?? '[]');
    return routed;
  };
  s.run = async () => {
    const out = await cli(server.url, dir, ['run', '--wake', JSON.stringify(s.wake[0]), '--out', join(dir, 'result.json'), '--transcript-dir', join(dir, 't')], [0, 1], { stub: true });
    const stopFile = join(dir, 'stop.json');
    const log = existsSync(join(dir, 'stub.jsonl')) ? readFileSync(join(dir, 'stub.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
    return { out, stop: existsSync(stopFile) ? JSON.parse(readFileSync(stopFile, 'utf8')).reason : null, models: log.filter(isClaudeLine).length };
  };
  s.apply = (result) => {
    writeFileSync(join(dir, 'result.json'), JSON.stringify(result));
    return cli(server.url, dir, ['apply', '--wake', JSON.stringify(s.wake[0]), '--result', join(dir, 'result.json')], [0, 1]);
  };
  s.close = async () => { await server.close(); rmSync(dir, { recursive: true, force: true }); };
  return s;
}

test('N2 paused variable at route: 0 wakes', async () => {
  const f = await flow(freshState((s) => { s.variables = { FACTORY_PAUSED: '1' }; }));
  console.log(`N2 paused at route reads=${f.reads} writes=${f.writes}`);
  assert.equal(f.routed.rejected, 'PAUSED');
  assert.deepEqual(JSON.parse(f.routed.wake ?? '[]'), []);
  assert.equal(f.writes, 0);
});

test('N2 pause after route: run stops before the model (0 model calls)', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    assert.equal(s.wake.length, 1, 'route wakes triage');
    s.fake.state.variables = { FACTORY_PAUSED: '1' };
    const r = await s.run();
    assert.equal(r.models, 0, 'a paused factory must not reach the model');
    assert.match(r.stop ?? '', /^deferred: PAUSED/);
    assert.equal(r.out.rejected, 'PAUSED');
  } finally { await s.close(); }
});

test('N2 pause at publication: 0 writes, result preserved', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    s.fake.state.variables = { FACTORY_PAUSED: '1' };
    const w0 = s.fake.log.writes.length;
    await s.apply(fixture.result);
    assert.equal(s.fake.log.writes.length, w0, 'a paused publication writes nothing');
    assert.ok(existsSync(join(s.dir, 'result.json')), 'the result is preserved');
    delete s.fake.state.variables.FACTORY_PAUSED;
    await s.apply(fixture.result);
    assert.ok(s.fake.log.writes.length > w0, 'unpaused, the same result publishes');
  } finally { await s.close(); }
});

test('N2 pilot start comment refused: no wake', async () => {
  const policy = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
  const fake = createFakeGitHub(freshState());
  const st = await approvalState(fake, 12, policy);
  const subject = { type: 'issue', number: 12, generation: { id: st.generation.id }, approval: approvalRecord(st.issue, 'triage', policy) };
  const g = guard(fake, policy, { subject, live: liveCheck(fake, subject, policy) });
  const post = async () => (await g.req('POST', '/repos/{repo}/issues/12/comments', { body: 'start' })).id;
  // Paused after admission: the real guard and live check refuse the write, and postStarts hands the rejection back.
  fake.state.variables = { FACTORY_PAUSED: '1' };
  const w = {};
  const rej = await postStarts([w], async (x) => { x.start = await post(); return x.start; });
  assert.equal(rej?.code, 'PAUSED');
  assert.equal(w.start, undefined);
  // A failure that is not a rejection stays non-fatal.
  const w2 = {};
  assert.equal(await postStarts([w2], async () => { throw new Error('POST x -> 502: Bad Gateway'); }), null);
  assert.equal(w2.start, undefined);
});

test('N2 unpause and redelivery wakes once', async () => {
  const s = await session(freshState((st) => { st.variables = { FACTORY_PAUSED: '1' }; }));
  try {
    const paused = await s.route();
    assert.deepEqual(s.wake, []);
    assert.equal(paused.rejected, 'PAUSED');
    delete s.fake.state.variables.FACTORY_PAUSED;
    await s.route();
    assert.equal(s.wake.length, 1, 'the same delivery wakes exactly once after the unpause');
  } finally { await s.close(); }
});

test('N1 rate-limited run makes 0 model calls', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    s.fake.state.rateLimited = true;
    const r = await s.run();
    console.log(`N1 rate-limited run models=${r.models} stop=${r.stop}`);
    assert.equal(r.models, 0);
    assert.equal(r.stop, 'deferred: API budget exhausted');
    assert.equal(r.out.rejected, undefined, 'a budget stop is not a rejection');
  } finally { await s.close(); }
});

test('N5 run refuses a closed, edited or demoted approval before the model', async () => {
  const cases = {
    closed: (st) => { st.issues['12'].state = 'closed'; },
    edited: (st) => { st.issues['12'].body = `${st.issues['12'].body} (edited)`; },
    demoted: (st) => { st.permissions['fixture-maintainer'] = 'read'; },
  };
  for (const [name, change] of Object.entries(cases)) {
    const s = await session(freshState());
    try {
      await s.route();
      change(s.fake.state);
      const r = await s.run();
      assert.equal(r.models, 0, `${name}: no model call`);
      assert.match(r.stop ?? '', /^deferred: (STALE_APPROVAL|UNAUTHORIZED_APPROVAL)/, `${name}: deferred stop from checkApproval`);
    } finally { await s.close(); }
  }
});

test('preModelCheck: at most 4 reads, 0 writes, and the verdicts', async () => {
  const policy = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
  const fake = createFakeGitHub(freshState());
  const st = await approvalState(fake, 12, policy);
  const subject = { type: 'issue', number: 12, generation: { id: st.generation.id }, approval: approvalRecord(st.issue, 'triage', policy) };
  const r0 = fake.log.reads.length;
  assert.equal(await preModelCheck(fake, subject, policy), null);
  assert.ok(fake.log.reads.length - r0 <= 4, `read ${fake.log.reads.length - r0}`);
  assert.equal(fake.log.writes.length, 0);
  fake.state.variables = { FACTORY_PAUSED: '1' };
  assert.equal((await preModelCheck(fake, subject, policy)).code, 'PAUSED');
  fake.state.variables = {};
  fake.state.rateLimited = true;
  await assert.rejects(preModelCheck(fake, subject, policy), /rate limit/);
});

// FR-33.3 (N3, C20): one execution claim per approval generation. Route posts it, admission refuses a generation that a
// completed or unexpired claim already owns, and a run proceeds to the model only while it owns the claim.

const claimComment = (id, gen, state, exp) => ({
  id, user: { login: BOT, type: 'Bot' },
  body: formatClaim({ gen, agent: 'triage', attempt: 1, run: 'local', at: '2026-01-01T00:00:00.000Z', exp, input: '0123456789abcdef', state }),
});
const FUTURE = '2999-01-01T00:00:00.000Z';
const PAST = '2020-01-01T00:00:00.000Z';
/** The approval generation id of the fixture issue, read as admission reads it. */
async function generationId() {
  const policy = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
  return (await approvalState(createFakeGitHub(freshState()), 12, policy)).generation.id;
}

test('N3 route posts one claim for the generation and stamps it on the wake', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    const claims = s.fake.state.issues['12'].comments.filter((c) => parseClaim(c.body));
    assert.equal(claims.length, 1, 'exactly one claim comment');
    const f = parseClaim(claims[0].body);
    assert.equal(f.state, 'claimed');
    assert.equal(f.agent, 'triage');
    assert.deepEqual(s.wake[0].subject.claim, { id: claims[0].id, attempt: 1 });
    assert.equal(String(s.wake[0].subject.generation.id), f.gen);
  } finally { await s.close(); }
});

test('N3 a completed claim for the generation is DUPLICATE_EVENT with 0 writes', async () => {
  const gen = await generationId();
  const f = await flow(freshState((st) => { st.issues['12'].comments.push(claimComment(10, gen, 'completed', FUTURE)); }));
  assert.equal(f.routed.rejected, 'DUPLICATE_EVENT');
  assert.equal(f.writes, 0);
});

test('N3 an expired claim does not block admission: the generation is a recovery', async () => {
  const gen = await generationId();
  const f = await flow(freshState((st) => { st.issues['12'].comments.push(claimComment(10, gen, 'claimed', PAST)); }));
  assert.equal(f.routed.rejected, undefined);
  assert.equal(JSON.parse(f.routed.wake).length, 1);
});

test('N3 two deliveries: one claude line, and the losing claim is superseded', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    const base = s.wake[0];
    const gen = base.subject.generation.id;
    const issue = s.fake.state.issues['12'];
    // Two deliveries of one approval, each holding its own claim: the oldest unexpired id owns the generation.
    issue.comments = issue.comments.filter((c) => !parseClaim(c.body));
    issue.comments.push(claimComment(10, gen, 'claimed', FUTURE), claimComment(11, gen, 'claimed', FUTURE));
    s.wake = [{ ...base, subject: { ...base.subject, claim: { id: 10, attempt: 1 } } }];
    const owner = await s.run();
    s.wake = [{ ...base, subject: { ...base.subject, claim: { id: 11, attempt: 1 } } }];
    const loser = await s.run();
    assert.equal(owner.models, 1, 'the owner reaches the model');
    assert.equal(loser.models, 1, 'the stub log is shared: the loser added no claude line');
    assert.equal(loser.stop, 'deferred: claim 11 lost to 10');
    assert.equal(parseClaim(issue.comments.find((c) => c.id === 11).body).state, 'superseded');
    assert.equal(parseClaim(issue.comments.find((c) => c.id === 10).body).state, 'claimed', 'the owner claim is untouched');
  } finally { await s.close(); }
});
