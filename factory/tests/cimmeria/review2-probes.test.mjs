// Review-2 probes (FR-33.2, N1): the request budget of one route and one apply, counted by the loopback fake. Each flow
// spawns the CLI as a child process, as cli-parity does, and reads the fake's request log afterwards. Budgets are the
// D-FR29 defaults; a flow over budget is a finding for the request meter, not a reason to loosen the budget.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runTrace } from '../../cimmeria/trace.mjs';
import { approvalRecord, checkApproval } from '../../cimmeria/approval.mjs';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';
import { approvalState } from '../../cimmeria/lifecycle.mjs';
import { liveCheck, preModelCheck } from '../../cimmeria/pipeline.mjs';
import { guard } from '../../cimmeria/guard.mjs';
import { postStarts } from '../../cimmeria/start-gate.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { parseClaim, claimsIn, deriveState } from '../../cimmeria/claim.mjs';
import { ROOT, BOT, fixture, load, applyStep, freshState, flow, session, claimComment, FUTURE, PAST, generationId, fixtureInput } from './review2-helpers.mjs';
import { BUDGET, MEASURED } from './budgets.mjs';

test('N1 fresh triage: route and apply stay within the fresh budget', async () => {
  const f = await flow(freshState());
  console.log(`N1 fresh triage reads=${f.reads} writes=${f.writes}`);
  assert.ok(f.reads + f.writes <= BUDGET.routeApply.fresh, `fresh triage made ${f.reads + f.writes} requests; budget ${BUDGET.routeApply.fresh}`);
  assert.deepEqual({ reads: f.reads, writes: f.writes }, MEASURED.routeApply.fresh);
});

test('N1 conflicting kind: route and apply stay within the conflict budget', async () => {
  // The issue already carries kind:chore; the result says bug, so triage must correct the label (a conflict).
  const f = await flow(freshState((s) => { s.issues['12'].labels = ['factory:opt-in', 'kind:chore']; }));
  console.log(`N1 conflicting kind reads=${f.reads} writes=${f.writes}`);
  assert.ok(f.reads + f.writes <= BUDGET.routeApply.conflict, `conflicting kind made ${f.reads + f.writes} requests (reads ${f.reads}, writes ${f.writes}); budget ${BUDGET.routeApply.conflict}`);
  assert.deepEqual({ reads: f.reads, writes: f.writes }, MEASURED.routeApply.conflict);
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

test('N1 one apply reads the approval at the start and before completion, and the pause variable before every write', async () => {
  const f = await flow(freshState());
  const apply = f.calls[1];
  const issueReads = apply.reads.filter((r) => /\/issues\/12$/.test(r)).length;
  const pauseReads = apply.reads.filter((r) => /\/actions\/variables\/FACTORY_PAUSED$/.test(r)).length;
  console.log(`N1 approval read reads=${apply.reads.length} writes=${apply.writes.length} issue_reads=${issueReads} pause_reads=${pauseReads}`);
  assert.equal(issueReads, 2, 'one apply reads the issue twice: once at the start, once more before the completing PATCH (FR-50)');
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
    s.fake.state.variables.FACTORY_PAUSED = '0';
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
    s.fake.state.variables.FACTORY_PAUSED = '0';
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
  fake.state.variables = { FACTORY_PAUSED: '0' };
  fake.state.rateLimited = true;
  await assert.rejects(preModelCheck(fake, subject, policy), /rate limit/);
});

// FR-33.3 (N3, C20): one execution claim per approval generation. Route posts it, admission refuses a generation that a
// completed or unexpired claim already owns, and a run proceeds to the model only while it owns the claim.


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

test('N3 completed claim gives DUPLICATE_EVENT', async () => {
  const gen = await generationId();
  const f = await flow(freshState((st) => { st.issues['12'].comments.push(claimComment(10, gen, 'completed', FUTURE)); }));
  assert.equal(f.routed.rejected, 'DUPLICATE_EVENT');
  assert.equal(f.writes, 0);
});

test('N3 expired claim without completion is interrupted, not duplicate', async () => {
  const gen = await generationId();
  const input = await fixtureInput();
  const f = await flow(freshState((st) => { st.issues['12'].comments.push(claimComment(10, gen, 'claimed', PAST, input)); }));
  assert.equal(f.routed.rejected, undefined);
  assert.equal(JSON.parse(f.routed.wake).length, 1);
});

test('N3 two deliveries before the first result: one claim owns, one model call', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    const base = s.wake[0];
    const gen = base.subject.generation.id;
    const issue = s.fake.state.issues['12'];
    // Two deliveries of one approval, each holding its own claim: the oldest unexpired id owns the generation.
    issue.comments = issue.comments.filter((c) => !parseClaim(c.body));
    // The claims carry the approval's input hash, which ownership step 5 checks (FR-46).
    const input = base.subject.approval.inputHash;
    issue.comments.push(claimComment(10, gen, 'claimed', FUTURE, input), claimComment(11, gen, 'claimed', FUTURE, input));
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

test('N4 a stopped run does not complete the claim', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    const claimId = s.wake[0].subject.claim.id;
    const gen = s.wake[0].subject.generation.id;
    s.fake.state.rateLimited = true;
    const r = await s.run();
    assert.equal(r.stop, 'deferred: API budget exhausted');
    s.fake.state.rateLimited = false;
    const w0 = s.fake.log.writes.length;
    await s.apply();
    const sent = s.fake.log.writes.slice(w0).map((w) => `${w.method} ${w.path}`);
    assert.ok(!sent.some((x) => x.startsWith('PATCH') && x.endsWith(`/issues/comments/${claimId}`)), `a stop must not PATCH the claim; sent: ${sent.join(', ')}`);
    const comments = s.fake.state.issues['12'].comments;
    assert.equal(parseClaim(comments.find((c) => c.id === claimId).body).state, 'claimed');
    const derived = deriveState(claimsIn(comments, BOT, gen, 'triage'));
    assert.equal(derived.state, 'Running', 'a stopped generation stays Running until the TTL, not Completed');
    assert.equal(derived.owner, claimId);
  } finally { await s.close(); }
});

test('N4 publication order: labels before the completion marker', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    const claimId = s.wake[0].subject.claim.id;
    await s.apply(fixture.result);
    const w = s.fake.log.writes.slice(1);
    assert.match(w[0].path, /\/labels$/, `the first write is the labels POST, got ${w[0].method} ${w[0].path}`);
    assert.equal(w[0].method, 'POST');
    assert.ok(!w.some((x) => x.method === 'POST' && /\/comments$/.test(x.path)), 'no plain comment POST: the comment is the claim PATCH');
    const last = w.at(-1);
    assert.equal(last.method, 'PATCH');
    assert.ok(last.path.endsWith(`/issues/comments/${claimId}`), `the last write is the claim PATCH, got ${last.path}`);
    assert.equal(parseClaim(s.fake.state.issues['12'].comments.find((c) => c.id === claimId).body).state, 'completed');
  } finally { await s.close(); }
});

test('N4 pause before labels, unpause, redelivery: the issue is not stranded', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    const claimId = s.wake[0].subject.claim.id;
    s.fake.state.variables = { FACTORY_PAUSED: '1' };
    const w0 = s.fake.log.writes.length;
    await s.apply(fixture.result);
    assert.equal(s.fake.log.writes.length, w0, 'a paused apply writes nothing');
    assert.ok(existsSync(join(s.dir, 'result.json')), 'the result is kept for the next apply');
    s.fake.state.variables = { FACTORY_PAUSED: '0' };
    await s.apply(fixture.result);
    const later = s.fake.log.writes.slice(w0);
    assert.equal(later[0].method, 'POST');
    assert.match(later[0].path, /\/labels$/, 'addLabels goes first after the unpause');
    assert.equal(later.at(-1).method, 'PATCH');
    assert.ok(later.at(-1).path.endsWith(`/issues/comments/${claimId}`), 'the claim PATCH goes last');
    assert.equal(parseClaim(s.fake.state.issues['12'].comments.find((c) => c.id === claimId).body).state, 'completed');
    const again = await s.route();
    assert.equal(again.rejected, 'DUPLICATE_EVENT', 'the completed claim makes a redelivery a duplicate');
    assert.deepEqual(s.wake, []);
  } finally { await s.close(); }
});

// FR-33.5 N4: an interrupted publication is recovered from the preserved result. Each fixture interrupts the first
// event (FACTORY_PAUSED after one write), then a `recover` event unpauses and sends only what is still missing.
const recoveredTrace = (name, opts) => runTrace(load(`interrupt-${name}`), opts);
const sentOps = (run) => run.steps.find((s) => s.step === 'apply').writes.filter((w) => w.sent).map((w) => w.op);
function assertRecovery(out, ops) {
  assert.equal(out.runs[0].steps.at(-1).state, 'Interrupted', 'the generation reads Interrupted before the recovery');
  assert.equal(out.runs[1].steps.at(-1).state, 'Completed', 'and Completed after it');
  assert.equal(out.runs[1].steps.find((s) => s.step === 'admit').subject.recover.attempt, 2);
  assert.deepEqual(sentOps(out.runs[1]), ops);
}

test('N4 interrupted after the model result: recovery publishes the preserved result, 0 model calls', async () => {
  const out = await recoveredTrace('after-result');
  assertRecovery(out, ['removeLabel', 'addLabels', 'updateComment']);
});

test('N4 interrupted after the first label removal: recovery finishes the rest', async () => {
  assertRecovery(await recoveredTrace('after-first-remove'), ['addLabels', 'updateComment']);
});

test('N4 interrupted after the label addition: recovery publishes the marker only', async () => {
  assertRecovery(await recoveredTrace('after-add'), ['updateComment']);
});

test('N4 interrupted after the marker: recovery writes nothing', async () => {
  const out = await recoveredTrace('after-marker');
  assert.equal(out.runs[0].steps.at(-1).state, 'Completed');
  assert.equal(out.runs[1].steps.find((s) => s.step === 'admit').rejection.code, 'DUPLICATE_EVENT');
  assert.equal(out.runs[1].summary.forwarded, 0);
});

test('N4 ambiguous then paused: recovery sends the rest once', async () => {
  const out = await recoveredTrace('ambiguous');
  assertRecovery(out, ['addLabels', 'updateComment']);
  const sent = out.runs.flatMap((r) => r.steps.filter((s) => s.step === 'apply').flatMap((s) => s.writes.filter((w) => w.sent).map((w) => `${w.method} ${w.path}`)));
  assert.equal(new Set(sent).size, sent.length, 'every sent write is distinct');
});

test('N4 ambiguous write response: state is read before any retry', async () => {
  const fx = load('converge-conflict');
  fx.state.ambiguousWrites = [{ op: 'removeLabel', nth: 1 }];
  const apply = applyStep(await runTrace(fx));
  assert.equal(apply.error, undefined);
  assert.deepEqual(apply.writes.filter((w) => w.sent).map((w) => w.op), ['removeLabel', 'addLabels', 'updateComment']);
});

test('N4 recovery posts a new recovering claim and never edits the expired one', async () => {
  let fake;
  const out = await recoveredTrace('after-add', { onFake: (f) => { fake = f; } });
  const claims = out.runs[1].steps.find((s) => s.step === 'reconcile').claims;
  assert.deepEqual(claims, [{ id: 1000, attempt: 1, state: 'claimed' }, { id: 1001, attempt: 2, state: 'completed' }]);
  assert.equal(fake.log.writes.filter((w) => w.method === 'PATCH' && w.path.endsWith('/issues/comments/1000')).length, 0);
});

test('N4 recovery after the body changed since the interrupted claim is STALE_APPROVAL (D-FR28)', async () => {
  const gen = await generationId();
  const s = await session(freshState((st) => { st.issues['12'].comments.push(claimComment(10, gen, 'claimed', PAST)); }), { FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
  try {
    const routed = await s.route();
    assert.equal(routed.rejected, 'STALE_APPROVAL');
    assert.deepEqual(s.wake, []);
  } finally { await s.close(); }
});

/** A session whose fixture issue carries an interrupted (expired, unfinished) claim with the live input hash. */
async function interruptedSession() {
  const gen = await generationId();
  const input = await fixtureInput();
  return session(freshState((st) => { st.issues['12'].comments.push(claimComment(10, gen, 'claimed', PAST, input)); }), { FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
}

test('N4 recovery with a preserved result: 0 model calls and the preserved result is the output', async () => {
  const s = await interruptedSession();
  try {
    await s.route();
    assert.ok(s.wake[0].subject.recover, 'the wake is a recovery');
    const mine = claimsIn(s.fake.state.issues['12'].comments, BOT, s.wake[0].subject.generation.id, 'triage');
    assert.deepEqual(mine.map((c) => [c.id, c.state, c.attempt]), [[10, 'claimed', 1], [mine[1].id, 'recovering', 2]], 'route posts a recovering claim at attempt 2');
    const kept = join(s.dir, 'kept.json');
    writeFileSync(kept, JSON.stringify(fixture.result));
    const run = await s.run(['--result', kept]);
    assert.equal(run.models, 0);
    assert.equal(run.stop, null);
    assert.deepEqual(JSON.parse(readFileSync(join(s.dir, 'result.json'), 'utf8')), fixture.result);
  } finally { await s.close(); }
});

test('N4 recovery without a preserved result spawns the model once', async () => {
  const s = await interruptedSession();
  try {
    await s.route();
    assert.ok(s.wake[0].subject.recover, 'the wake is a recovery');
    const run = await s.run();
    assert.equal(run.models, 1, 'no preserved result: exactly one model call');
  } finally { await s.close(); }
});

test('N4 recovery with a missing result file spawns the model once', async () => {
  const s = await interruptedSession();
  try {
    await s.route();
    const run = await s.run(['--result', join(s.dir, 'absent.json')]);
    assert.equal(run.models, 1, 'a missing preserved result is no result: exactly one model call');
  } finally { await s.close(); }
});

test('N4 a result file on a fresh (non-recovery) wake is ignored: one model call', async () => {
  const s = await session(freshState(), { FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
  try {
    await s.route();
    assert.equal(s.wake[0].subject.recover, undefined);
    const kept = join(s.dir, 'kept.json');
    writeFileSync(kept, JSON.stringify(fixture.result));
    assert.equal((await s.run(['--result', kept])).models, 1);
  } finally { await s.close(); }
});
