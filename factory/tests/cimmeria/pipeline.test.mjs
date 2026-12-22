// FR-31: every write of a publication passes the live check (C10). A pause, a removed opt-in or a new
// generation after the route decision stops the write, a replay and a recovery run check again, and an
// unreadable pause state fails closed. The fixtures are in factory/tests/fixtures/cimmeria/publish.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { runTrace } from '../../cimmeria/trace.mjs';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';
import { approvalState } from '../../cimmeria/lifecycle.mjs';
import { effectKey, effectMarker } from '../../cimmeria/converge.mjs';
import { formatClaim, parseClaim } from '../../cimmeria/claim.mjs';
import { claimComment, FUTURE } from './review2-helpers.mjs';
import { liveCheck, operationCheck, publishEffects } from '../../cimmeria/pipeline.mjs';
import { approvalRecord } from '../../cimmeria/approval.mjs';
import { admit, loadPolicy } from '../../cimmeria/policy.mjs';
import { runEntry } from '../../cimmeria/entry.mjs';
import { cmdApply } from '../../commands/apply.mjs';
import { ghClient, setTransportFactory, setSubject } from '../../commands/shared.mjs';
import { reserve } from '../../cimmeria/outage.mjs';
import { seedUnpaused } from './pause-seed.mjs';

/** stampedSubject: the issue 12 subject as route admits it, with the approval record route stamps (FR-34.2). */
async function stampedSubject(fake, policy) {
  const st = await approvalState(fake, 12, policy);
  return { type: 'issue', number: 12, generation: { id: st.generation.id }, approval: approvalRecord(st.issue, 'triage', policy) };
}

const DIR = fileURLToPath(new URL('../fixtures/cimmeria/publish', import.meta.url));
const load = (name) => seedUnpaused(JSON.parse(readFileSync(join(DIR, `${name}.json`), 'utf8')), `publish/${name}`);
const stepsNamed = (run, name) => run.steps.filter((s) => s.step === name);

test('a pause set after the route refuses every write (PAUSED, forwarded 1: the claim only)', async () => {
  const t = await runTrace(load('publish-paused-after-route'));
  const [apply] = stepsNamed(t.runs[0], 'apply');
  assert.equal(apply.error.code, 'PAUSED');
  assert.match(apply.error.reason, /FACTORY_PAUSED/);
  assert.equal(apply.writes.length, 0);
  assert.equal(t.summary.forwarded, 1, 'only the route claim was forwarded (FR-33.3)');
});

test('an opt-in removed after the route refuses every write (NOT_OPTED_IN, forwarded 1: the claim only)', async () => {
  const t = await runTrace(load('publish-optin-removed'));
  const [apply] = stepsNamed(t.runs[0], 'apply');
  assert.equal(apply.error.code, 'NOT_OPTED_IN');
  assert.equal(apply.writes.length, 0);
  assert.equal(t.summary.forwarded, 1, 'only the route claim was forwarded (FR-33.3)');
});

test('an opt-in removed and added again refuses every write (STALE_APPROVAL, forwarded 1: the claim only)', async () => {
  const t = await runTrace(load('publish-regenerated'));
  const [apply] = stepsNamed(t.runs[0], 'apply');
  assert.equal(apply.error.code, 'STALE_APPROVAL');
  assert.equal(apply.writes.length, 0);
  assert.equal(t.summary.forwarded, 1, 'only the route claim was forwarded (FR-33.3)');
});

test('an unreadable pause variable fails closed (PAUSED, pause state unreadable, forwarded 1: the claim only)', async () => {
  const t = await runTrace(load('publish-pause-unreadable'));
  const [apply] = stepsNamed(t.runs[0], 'apply');
  assert.equal(apply.error.code, 'PAUSED');
  assert.equal(apply.error.reason, 'pause state unreadable');
  assert.equal(t.summary.forwarded, 1, 'only the route claim was forwarded (FR-33.3)');
});

test('a paused factory refuses the zero-write replay too (forwarded 1: the claim only)', async () => {
  const t = await runTrace(load('replay'));
  const [apply] = stepsNamed(t.runs[0], 'apply');
  const [replay] = stepsNamed(t.runs[0], 'replay');
  assert.equal(apply.error.code, 'PAUSED');
  assert.equal(replay.error.code, 'PAUSED');
  assert.equal(replay.writes.length, 0);
  assert.equal(t.summary.forwarded, 1, 'only the route claim was forwarded (FR-33.3)');
});

test('a failed write re-plans once in the same run: the apply sends what is still missing, the replay has nothing left', async () => {
  const t = await runTrace(load('failwrite-recovery'));
  // FR-33.5: the 502 on addLabels is not a rejection, so converge runs again from the live issue and the apply succeeds.
  const [apply] = stepsNamed(t.runs[0], 'apply');
  assert.equal(apply.error, undefined);
  assert.ok(apply.writes.some((w) => w.op === 'addLabels' && w.sent === true));
  const [replay] = stepsNamed(t.runs[0], 'replay');
  assert.equal(replay.error, undefined);
  assert.deepEqual(replay.writes.filter((w) => w.sent).map((w) => w.op), []);
});

test('a recovery run after a pause is refused PAUSED: the live check runs again on the replayed writes', async () => {
  const f = load('failwrite-recovery');
  // The second event opens a new approval generation (so admit passes) and pauses the factory before its apply.
  // The pause is a `mutate` (after admission): admission now reads the variable too (FR-41.2), so a `before` pause would refuse at admit.
  f.events.push({
    ...structuredClone(f.events[0]),
    before: [
      { op: 'unlabel', issue: 12, name: 'factory:opt-in', actor: 'fixture-maintainer' },
      { op: 'label', issue: 12, name: 'factory:opt-in', actor: 'fixture-maintainer' },
      { op: 'unlabel', issue: 12, name: 'kind:bug', actor: 'fixture-maintainer' },
    ],
    mutate: [{ op: 'variable', name: 'FACTORY_PAUSED', value: '1' }],
  });
  const t = await runTrace(f);
  const [, second] = t.runs;
  assert.equal(stepsNamed(second, 'admit')[0].ok, true);
  const [applied] = stepsNamed(second, 'apply');
  const [replayed] = stepsNamed(second, 'replay');
  // FR-33: the comment is converged away; addLabels is still needed, so the live check refuses it while paused.
  assert.equal(applied.error.code, 'PAUSED');
  assert.equal(applied.writes.length, 0);
  assert.equal(replayed.error.code, 'PAUSED');
  assert.equal(replayed.writes.length, 0);
});

// C25 (FR-47): a triage publication for an issue must be its own live claim, so every publishEffects fixture here has one:
// LIVE's claim is the comment liveGh() reads back. A refused plan then PATCHes that claim to withheld (FR-33.4), the only send.
const LIVE = { type: 'issue', number: 12, generation: { id: 1 }, approval: { inputHash: 'abc' }, claim: { id: 1000, attempt: 1 } };
const liveGh = () => ({ repo: 'fixture/cimmeria', req: async () => ({ labels: [], state: 'open' }), paged: async () => [claimComment(1000, 1, 'claimed', FUTURE, 'abc')] });

test('publishEffects reports each gate refusal through onReject and withholds the whole plan (atomic gate, FR-34)', async () => {
  const policy = loadPolicy(TRIAGE_ENV);
  const refused = [];
  const sent = [];
  const effects = [
    { op: 'comment', issue: 12, body: 'triage result' },
    { op: 'addLabels', issue: 12, labels: ['release:evil'] },
  ];
  // The issue read converge makes (FR-33) is the only GET; an empty issue means nothing is converged.
  const gh = liveGh();
  const out = await publishEffects(gh, effects, { subject: LIVE, policy, agent: 'triage', onReject: (r) => refused.push(r) }, async (g, kept) => { sent.push(...kept); return kept; });
  assert.deepEqual(refused.map((r) => r.code), ['LABEL_NOT_ALLOWED']);
  // FR-34: the gate is atomic, so one refusal withholds the comment too: no publication is sent, only the claim PATCH.
  assert.deepEqual(out.kept, []);
  assert.equal(out.withheld, true);
  assert.deepEqual(sent.map((s) => s.op), ['updateComment']);
});

test('FR-34 N2: publishEffects passes the result kind to the gate (story is refused, nothing sent)', async () => {
  const policy = loadPolicy(TRIAGE_ENV);
  const sent = [];
  const gh = liveGh();
  const out = await publishEffects(gh, [{ op: 'comment', issue: 12, body: 'hi' }], { subject: LIVE, policy, agent: 'triage', kind: 'story' }, async (g, kept) => { sent.push(...kept); return kept; });
  assert.deepEqual(out.rejected.map((r) => r.rejection.code), ['UNSUPPORTED_KIND']);
  assert.equal(out.withheld, true);
  assert.deepEqual(sent.map((s) => s.op), ['updateComment']);
});

// FR-33.4 N2: a refused plan PATCHes the own claim to withheld; a completed PATCH here would strand the issue.
test('FR-33.4 N2: a refused plan PATCHes the own claim to withheld, not completed', async () => {
  const policy = loadPolicy(TRIAGE_ENV);
  const sent = [];
  const gh = liveGh();
  const subject = LIVE;
  const out = await publishEffects(gh, [{ op: 'comment', issue: 12, body: 'hi' }], { subject, policy, agent: 'triage', kind: 'story' }, async (g, kept) => { sent.push(...kept); return kept; });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].op, 'updateComment');
  assert.equal(sent[0].id, 1000);
  assert.equal(parseClaim(sent[0].body).state, 'withheld');
  assert.ok(sent[0].body.includes('UNSUPPORTED_KIND'));
  assert.equal(out.withheld, true);
});

test('FR-34 N3: a dropped duplicate reports its code and a string reason', async () => {
  const policy = loadPolicy(TRIAGE_ENV);
  const gh = liveGh();
  const c = { op: 'comment', issue: 12, body: 'same' };
  // claim: false: no completing PATCH, so the completion check (FR-50) is not reached; this test is about the dropped duplicate.
  const out = await publishEffects(gh, [c, { ...c }], { subject: LIVE, policy, agent: 'triage', claim: false }, async (g, kept) => kept);
  assert.equal(out.dropped.length, 1);
  assert.equal(out.dropped[0].code, 'DUPLICATE_EFFECT');
  assert.equal(typeof out.dropped[0].reason, 'string');
  assert.deepEqual(out.rejected, []);
  assert.equal(out.withheld, false);
});
// ---------- cmdApply through the CLI path (FR-31) ----------

const TRIAGE_ENV = { FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' };
const TRACES = fileURLToPath(new URL('../fixtures/cimmeria/traces', import.meta.url));
const fixture = () => JSON.parse(readFileSync(join(TRACES, 'triage-opted-in.json'), 'utf8'));

/** A recorder over a fresh fake of the triage fixture: logs [method, path, body] for every write the CLI path makes. */
function recorderOver(variables) {
  const f = fixture();
  const state = structuredClone(f.state);
  state.botLogin = TRIAGE_ENV.FACTORY_BOT_LOGIN;
  if (variables) state.variables = variables;
  const fake = createFakeGitHub(state);
  const writes = [];
  const recorder = {
    repo: fake.repo,
    paged: fake.paged,
    upload: fake.upload,
    gql: fake.gql,
    req: (m, p, b) => {
      if (!['GET', 'HEAD'].includes(String(m).toUpperCase())) writes.push([m, p, b]);
      return fake.req(m, p, b);
    },
  };
  return { f, fake, recorder, writes };
}

async function withTriageEnv(recorder, fn, errs) {
  const saved = Object.fromEntries(Object.keys(TRIAGE_ENV).map((k) => [k, process.env[k]]));
  const origErr = console.error; const origLog = console.log;
  Object.assign(process.env, TRIAGE_ENV);
  setTransportFactory(() => recorder);
  console.error = errs ? (m) => errs.push(String(m)) : () => {}; console.log = () => {};
  try { return await fn(); } finally {
    console.error = origErr; console.log = origLog;
    setTransportFactory(null);
    setSubject(null);
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
}

/** seedClaim: posts the own claim the route stamps (FR-33.3, C25) through the fake, unrecorded, and returns its ref. */
async function seedClaim(fake, gen, approval) {
  const marker = formatClaim({ gen: gen.id, agent: 'triage', attempt: 1, run: 'local', at: '2026-01-01T00:00:00.000Z', exp: FUTURE, input: approval.inputHash, state: 'claimed' });
  const made = await fake.req('POST', '/repos/{repo}/issues/12/comments', { body: `Factory execution claimed.\n${marker}` });
  return { id: made.id, attempt: 1 };
}

// claim: the own claim on the wake; by default the test seeds it (FR-33.3). An explicit null wakes a claim-less run.
async function runApply({ recorder, fake, result, stop, errs, claim = undefined, form = undefined, dir = mkdtempSync(join(tmpdir(), 'fr31-apply-')) }) {
  const policy = loadPolicy(TRIAGE_ENV);
  const st = await approvalState(fake, 12, policy);
  const gen = st.generation;
  if (result) writeFileSync(join(dir, 'result.json'), JSON.stringify(result));
  if (stop) writeFileSync(join(dir, 'stop.json'), JSON.stringify(stop));
  writeFileSync(join(dir, 'run.json'), JSON.stringify({ agent: 'triage', model: 'haiku', hop: 1, run_id: 77, outcome: 'result', started_at: '2026-12-14T10:00:00Z', usage: {} }));
  const approval = approvalRecord(st.issue, 'triage', policy);
  const own = claim === undefined ? await seedClaim(fake, gen, approval) : claim;
  const wake = JSON.stringify({ agent: 'triage', hop: 1, round: 0, start: 999, subject: { type: 'issue', number: 12, generation: { id: gen.id }, approval, ...(own ? { claim: own } : {}), ...(form ? { form } : {}) } });
  return withTriageEnv(recorder, () => runEntry('apply', cmdApply, { wake, result: join(dir, 'result.json'), agent: 'triage' }, process.env), errs);
}

test('cmdApply in triage sends exactly the writes trace sends', async () => {
  const { f, fake, recorder, writes } = recorderOver();
  const t = await runTrace(f);
  const expected = stepsNamed({ steps: t.steps }, 'apply')[0].writes.filter((w) => w.sent).map((w) => [w.method, w.path]);
  assert.ok(expected.length > 0);
  // The route's claim (FR-33.3) is seeded through the fake, unrecorded: apply then completes it with a PATCH (FR-33.4).
  await runApply({ recorder, fake, result: f.result });
  assert.deepEqual(writes.map(([m, p]) => [m, p]), expected);
  assert.ok(!writes.some(([, p]) => /\/issues\/comments\/999/.test(p)), 'the start comment is left as it is');
  assert.ok(!writes.some(([, , b]) => JSON.stringify(b ?? '').includes('cimmeria-factory:scorecard')));
});

test('cmdApply in triage holds label changes while FACTORY_TRIAGE_LABELS is unset, and the claim still completes (D-FW49)', async () => {
  const { f, fake, recorder, writes } = recorderOver();
  const saved = process.env.FACTORY_TRIAGE_LABELS;
  process.env.FACTORY_TRIAGE_LABELS = '';
  try {
    await runApply({ recorder, fake, result: f.result });
  } finally {
    if (saved === undefined) delete process.env.FACTORY_TRIAGE_LABELS; else process.env.FACTORY_TRIAGE_LABELS = saved;
  }
  assert.ok(!writes.some(([, p]) => p.endsWith('/labels') || p.includes('/labels/')), JSON.stringify(writes.map(([m, p]) => [m, p])));
  const patch = writes.find(([m, p]) => m === 'PATCH' && p.includes('/issues/comments/'));
  assert.ok(patch, 'the own claim is completed');
  const done = parseClaim(patch[2].body);
  const st = await approvalState(fake, 12, loadPolicy(TRIAGE_ENV));
  assert.equal(done.state, 'completed');
  assert.equal(done.agent, 'triage');
  assert.equal(done.gen, String(st.generation.id));
  assert.equal(done.input, approvalRecord(st.issue, 'triage', loadPolicy(TRIAGE_ENV)).inputHash);
});

test('cmdApply keys a comment by its agent, so another agent on the same subject is not taken for a published one', async () => {
  const { f, fake, recorder, writes } = recorderOver();
  const gen = (await approvalState(fake, 12, loadPolicy(TRIAGE_ENV))).generation;
  await runApply({ recorder, fake, result: f.result });
  // The triage comment is the own claim's completing PATCH (C20), so the key sits in that PATCH's text.
  const patch = writes.find(([m, p]) => m === 'PATCH' && /\/issues\/comments\//.test(p));
  const marker = effectMarker(effectKey({ repo: fake.repo, subject: { type: 'issue', number: 12, generation: { id: gen.id } }, agent: 'triage', op: 'comment', ordinal: 0 }));
  assert.ok(JSON.stringify(patch[2]).includes(marker), 'the triage comment carries the triage effect key');
});

test('a partial failure records the ops that reached GitHub, not the planned ones converge dropped', async () => {
  const { f, fake, recorder } = recorderOver();
  // FR-33.5: one failed write is re-planned once; the second failure of addLabels is the one that throws.
  fake.state.failWrites = [{ op: 'addLabels', nth: 1 }, { op: 'addLabels', nth: 2 }];
  const dir = mkdtempSync(join(tmpdir(), 'fr33-partial-'));
  await assert.rejects(runApply({ recorder, fake, result: f.result, dir }));
  const run = JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8'));
  // Labels run first (FR-33.4): the addLabels write is the one that failed.
  // FR-50: both attempts of addLabels are recorded (the first sent write fails, then the re-plan's). The completing PATCH is
  // never attempted, so it is not in the failed list.
  assert.deepEqual(run.publish.failed, ['addLabels', 'addLabels']);
});

test('cmdApply in triage refuses every write when paused', async () => {
  const { f, fake, recorder, writes } = recorderOver({ FACTORY_PAUSED: '1' });
  await assert.rejects(runApply({ recorder, fake, result: f.result }), (e) => e.rejection?.code === 'PAUSED');
  assert.equal(writes.length, 0);
});

test('a stopped triage run posts its stop comment and no scorecard', async () => {
  const { fake, recorder, writes } = recorderOver();
  await runApply({ recorder, fake, stop: { reason: 'budget exhausted' } });
  // FR-34: outside pilot a stop posts its reason only; blocker is not addable (D-FR25).
  assert.equal(writes.length, 1);
  assert.equal(writes[0][0], 'POST');
  assert.match(writes[0][1], /\/issues\/12\/comments$/);
  assert.ok(!writes.some(([, p]) => /\/labels/.test(p)));
  assert.ok(!JSON.stringify(writes[0][2]).includes('cimmeria-factory:scorecard'));
});

test('FR-34 D2: the CLI path passes the triage result kind to the gate (story writes nothing)', async () => {
  const { f, fake, recorder, writes } = recorderOver();
  const errs = [];
  await runApply({ recorder, fake, result: { ...f.result, kind: 'story' }, errs }).catch(() => {});   // the refusal is thrown after it is logged
  // FR-33.4: the refusal PATCHes the own claim to withheld; no publication write is sent.
  assert.deepEqual(writes.map(([m]) => m), ['PATCH']);
  assert.match(JSON.stringify(writes[0][2]), /withheld/);
  assert.ok(errs.some((l) => /^factory rejected UNSUPPORTED_KIND/.test(l)), errs.join('\n'));
});
test('a subject without an approval generation is refused STALE_APPROVAL', async () => {
  // No opt-in event at all: the live generation is null too, so only the explicit check stops the fail-open match.
  const { fake } = recorderOver();
  fake.state.issues[12].events = [];
  const policy = loadPolicy(TRIAGE_ENV);
  const approval = approvalRecord((await approvalState(fake, 12, policy)).issue, 'triage', policy);
  const verdict = await liveCheck(fake, { type: 'issue', number: 12, approval }, policy)({ op: 'comment' });
  assert.equal(verdict.code, 'STALE_APPROVAL');
  assert.match(verdict.reason, /no approval generation on the subject/);
});

// FR-33.2 ruling (D1): the payload label rule is a triage and shadow budget rule; pilot label routing (needs-spec,
// needs-plan, spec-approved) keeps the base behaviour until R4.
test('FR-33.2: a needs-spec label event is refused from the payload in triage, and reaches the live checks in pilot', async () => {
  const data = JSON.parse(readFileSync(new URL('../../cimmeria/policy.json', import.meta.url), 'utf8'));
  const event = { event: 'issues', payload: { action: 'labeled', label: { name: 'needs-spec' }, sender: { login: 'maintainer', type: 'User' }, issue: { number: 12, labels: [] } } };
  const triage = await admit(event, loadPolicy(TRIAGE_ENV, data), null);
  assert.equal(triage.rejection?.code, 'UNSUPPORTED_ROUTE');
  assert.match(triage.rejection.reason, /is not the opt-in label/);
  const pilotPolicy = loadPolicy({ ...TRIAGE_ENV, FACTORY_MODE: 'pilot' }, { ...data, pilot: { ...data.pilot, enabled: true } });
  assert.equal(pilotPolicy.mode, 'pilot');
  const pilot = await admit(event, pilotPolicy, null);
  assert.equal(pilot.rejection?.code, 'NOT_OPTED_IN', 'pilot passes the label rule and stops at the opt-in check');
});

// FR-33.2 (C18): the live check reads the approval once per operation (FR-50 adds the completion read);
// the pause variable is read before every write.
test('FR-33.2: one operation reads the approval once, and a pause set between two writes refuses the second', async () => {
  const { fake } = recorderOver();
  const policy = loadPolicy(TRIAGE_ENV);
  const subject = await stampedSubject(fake, policy);
  const key = {};
  const issueReads = () => fake.log.reads.filter((r) => /\/issues\/12$/.test(r)).length;
  const before = issueReads();
  assert.equal(await operationCheck(key, fake, subject, policy)({ op: 'comment' }), null);
  assert.equal(await operationCheck(key, fake, subject, policy)({ op: 'comment' }), null);
  assert.equal(issueReads() - before, 1, 'the second write reuses the approval read');
  fake.state.variables = { FACTORY_PAUSED: '1' };
  assert.equal((await operationCheck(key, fake, subject, policy)({ op: 'comment' })).code, 'PAUSED');
});

// FR-33.4 D5: the own-claim exemption is the one predicate (ownClaimWrite); a query that ends with the own id is not it.
test('FR-33.4 D5: a PATCH of comment 55 whose query names the own claim 9 gets no own-claim exemption', async () => {
  const { fake } = recorderOver();
  const policy = loadPolicy(TRIAGE_ENV);
  const subject = { ...(await stampedSubject(fake, policy)), claim: { id: 9 } };
  const check = operationCheck({}, fake, subject, policy);
  const spoof = { op: 'updateComment', path: '/repos/o/r/issues/comments/55?a=/issues/comments/9' };
  assert.notEqual(await check(spoof), null, 'the query path is refused, not exempted');
  assert.equal(await operationCheck({}, fake, subject, policy)({ op: 'updateComment', path: '/repos/o/r/issues/comments/9' }), null, 'the own claim is exempt');
});

test('FR-33.2: a second operation reads the approval again, so the first one\'s memo is never served to it', async () => {
  const { fake } = recorderOver();
  const policy = loadPolicy(TRIAGE_ENV);
  const subject = await stampedSubject(fake, policy);
  const first = {};
  const second = {};
  assert.equal(await operationCheck(first, fake, subject, policy)({ op: 'comment' }), null);
  fake.state.issues[12].labels = [];
  assert.equal(await operationCheck(first, fake, subject, policy)({ op: 'comment' }), null, 'same operation: memoised');
  assert.equal((await operationCheck(second, fake, subject, policy)({ op: 'comment' })).code, 'NOT_OPTED_IN');
});

test('ghClient: an opt-in label removed while a write waits for a rate limit stops the second send (D-R4-37)', async () => {
  const { fake, recorder, writes } = recorderOver({ FACTORY_PAUSED: '0' });
  const subject = await stampedSubject(fake, loadPolicy(TRIAGE_ENV));
  const inner = recorder.req;
  const hold = async () => { fake.state.issues[12].labels = []; return true; };
  recorder.req = async (m, p, b) => {
    const answer = await inner(m, p, b);
    if (m !== 'POST') return answer;
    throw Object.assign(new Error(`${m} ${p} -> 403: secondary rate limit`), { status: 403, rateLimit: { seconds: 5, hold } });
  };
  await withTriageEnv(recorder, async () => {
    setSubject(subject);
    await assert.rejects(ghClient().req('POST', '/repos/{repo}/issues/12/comments', { body: 'x' }), { code: 'NOT_OPTED_IN' });
  });
  assert.equal(writes.length, 1);
});

test('ghClient: a wait on any read makes the next write read the approval again (D-R4-37)', async () => {
  const { fake, recorder, writes } = recorderOver({ FACTORY_PAUSED: '0' });
  const subject = await stampedSubject(fake, loadPolicy(TRIAGE_ENV));
  await withTriageEnv(recorder, async () => {
    setSubject(subject);
    const gh = ghClient();
    await gh.req('POST', '/repos/{repo}/issues/12/comments', { body: 'one' });
    fake.state.issues[12].labels = [];
    reserve(1);
    await assert.rejects(gh.req('POST', '/repos/{repo}/issues/12/comments', { body: 'two' }), { code: 'NOT_OPTED_IN' });
  });
  assert.equal(writes.length, 1);
});

test('cmdApply applies the form overlay: a bug form gap adds needs-spec', async () => {
  const { f, fake, recorder, writes } = recorderOver();
  const form = { form: 'bug', mode: 'soft', kind: 'bug', gaps: [{ key: 'repro', why: 'absent' }] };
  await runApply({ recorder, fake, result: { ...f.result, needs_spec: false }, form });
  const add = writes.find(([, p]) => p.endsWith('/issues/12/labels'));
  assert.ok(add?.[2].labels.includes('needs-spec'), JSON.stringify(writes.map(([m, p, b]) => [m, p, b?.labels])));
});