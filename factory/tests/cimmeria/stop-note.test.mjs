// The stop note (D-FW68): a failed publication leaves a visible stop on the run's own claim comment, and the claim
// keeps its state and lease. Each test restores the waiter, the env and the fake's failure plan in `finally`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';
import { approvalState } from '../../cimmeria/lifecycle.mjs';
import { formatClaim, parseClaim } from '../../cimmeria/claim.mjs';
import { leaveStopNote } from '../../cimmeria/stop-note.mjs';
import { setWaiter } from '../../cimmeria/outage.mjs';
import { approvalRecord } from '../../cimmeria/approval.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { runEntry } from '../../cimmeria/entry.mjs';
import { cmdApply } from '../../commands/apply.mjs';
import { setTransportFactory, setSubject } from '../../commands/shared.mjs';
import { FUTURE } from './review2-helpers.mjs';

const TRIAGE_ENV = { FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' };
const TRACES = fileURLToPath(new URL('../fixtures/cimmeria/traces', import.meta.url));
const fixture = () => JSON.parse(readFileSync(join(TRACES, 'triage-opted-in.json'), 'utf8'));
const COMMENTS = '/repos/{repo}/issues/12/comments';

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

/** withWaits: records the waits the note asks for (not the gap of at most 1 s between two writes, D-R4-36), in place of sleeping, and restores the no-op waiter after `fn`. */
async function withWaits(fn) {
  const waits = [];
  setWaiter(async (s) => { if (s > 1) waits.push(s); });
  try {
    await fn();
  } finally {
    setWaiter(async () => {});
  }
  return waits;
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
async function seedClaim(fake, gen, approval, state = 'claimed') {
  const marker = formatClaim({ gen: gen.id, agent: 'triage', attempt: 1, run: 'local', at: '2026-01-01T00:00:00.000Z', exp: FUTURE, input: approval.inputHash, state });
  const made = await fake.req('POST', COMMENTS, { body: `Factory execution claimed.\n${marker}` });
  return { id: made.id, attempt: 1 };
}

/** claimFor: the own claim seeded for issue 12 and the body it was written with. */
async function claimFor(fake) {
  const policy = loadPolicy(TRIAGE_ENV);
  const st = await approvalState(fake, 12, policy);
  const claim = await seedClaim(fake, st.generation, approvalRecord(st.issue, 'triage', policy));
  return { claim, before: await bodyOf(fake, claim.id) };
}

const bodyOf = async (fake, id) => (await fake.paged(COMMENTS)).find((c) => c.id === id).body;

async function runApply({ recorder, fake, result, claim, errs, dir = mkdtempSync(join(tmpdir(), 'r3f-03-apply-')) }) {
  const policy = loadPolicy(TRIAGE_ENV);
  const st = await approvalState(fake, 12, policy);
  const gen = st.generation;
  if (result) writeFileSync(join(dir, 'result.json'), JSON.stringify(result));
  writeFileSync(join(dir, 'run.json'), JSON.stringify({ agent: 'triage', model: 'haiku', hop: 1, run_id: 77, outcome: 'result', started_at: '2026-12-14T10:00:00Z', usage: {} }));
  const approval = approvalRecord(st.issue, 'triage', policy);
  const wake = JSON.stringify({ agent: 'triage', hop: 1, round: 0, start: 999, subject: { type: 'issue', number: 12, generation: { id: gen.id }, approval, claim } });
  return withTriageEnv(recorder, () => runEntry('apply', cmdApply, { wake, result: join(dir, 'result.json'), agent: 'triage' }, process.env), errs);
}

test('addLabels fails twice: the run rejects, the last write is a note on the own claim, and the claim keeps its state, at and exp', async () => {
  const { f, fake, recorder, writes } = recorderOver();
  fake.state.failWrites = [{ op: 'addLabels', nth: 1 }, { op: 'addLabels', nth: 2 }];
  const { claim, before } = await claimFor(fake);
  const waits = await withWaits(async () => {
    await assert.rejects(runApply({ recorder, fake, result: f.result, claim }));
  });
  const last = writes.at(-1);
  assert.equal(last[0], 'PATCH');
  assert.ok(last[1].endsWith(`/comments/${claim.id}`));
  assert.match(last[2].body, /GitHub was unavailable/);
  assert.match(last[2].body, /factory:opt-in/);
  const [b, a] = [parseClaim(before), parseClaim(await bodyOf(fake, claim.id))];
  assert.deepEqual({ state: a.state, at: a.at, exp: a.exp }, { state: b.state, at: b.at, exp: b.exp });
  assert.deepEqual(waits, []);
});

test('a comments read that fails once: the run rejects, nothing else is published, and the note is written', async () => {
  const { f, fake, recorder, writes } = recorderOver();
  const realReq = recorder.req;
  let failed = false;
  recorder.req = (m, p, b) => {
    if (!failed && String(m).toUpperCase() === 'GET' && p.includes('/comments')) {
      failed = true;
      throw new Error(`GET ${p} -> 503: y`);
    }
    return realReq(m, p, b);
  };
  const { claim } = await claimFor(fake);
  await withWaits(async () => {
    await assert.rejects(runApply({ recorder, fake, result: f.result, claim }));
  });
  assert.equal(writes.length, 1);
  assert.equal(writes[0][0], 'PATCH');
  assert.match(writes[0][2].body, /GitHub was unavailable/);
});

test('a comments read that always fails: the run rejects, the note waits 60 and 120 s, and nothing is written', async () => {
  const { f, fake, recorder, writes } = recorderOver();
  const realReq = recorder.req;
  recorder.req = (m, p, b) => {
    if (String(m).toUpperCase() === 'GET' && p.includes('/comments')) throw new Error(`GET ${p} -> 503: y`);
    return realReq(m, p, b);
  };
  const { claim } = await claimFor(fake);
  const waits = await withWaits(async () => {
    await assert.rejects(runApply({ recorder, fake, result: f.result, claim }), /-> 503/);
  });
  assert.deepEqual(waits, [60, 120]);
  assert.equal(writes.length, 0);
});

test('an approval read that fails once: the run rejects and the note is still written, from a fresh approval read', async () => {
  const { f, fake, recorder, writes } = recorderOver();
  const realReq = recorder.req;
  let failed = false;
  recorder.req = (m, p, b) => {
    if (!failed && String(m).toUpperCase() === 'GET' && p === '/repos/{repo}/issues/12') {
      failed = true;
      throw new Error(`GET ${p} -> 503: y`);
    }
    return realReq(m, p, b);
  };
  const { claim } = await claimFor(fake);
  await withWaits(async () => {
    await assert.rejects(runApply({ recorder, fake, result: f.result, claim }));
  });
  const note = writes.filter((w) => w[0] === 'PATCH');
  assert.equal(note.length, 1);
  assert.match(note[0][2].body, /GitHub was unavailable/);
});

test('a paused factory writes no note', async () => {
  const { f, fake, recorder, writes } = recorderOver({ FACTORY_PAUSED: '1' });
  const { claim } = await claimFor(fake);
  await assert.rejects(runApply({ recorder, fake, result: f.result, claim }), (e) => e.rejection?.code === 'PAUSED');
  assert.equal(writes.length, 0);
});

test('an opt-in label removed after admission writes no note', async () => {
  const { f, fake, recorder, writes } = recorderOver();
  const policy = loadPolicy(TRIAGE_ENV);
  fake.state.afterWrite = [{ op: 'addLabels', nth: 1, mutate: { op: 'unlabel', issue: 12, name: policy.optInLabel } }];
  const { claim } = await claimFor(fake);
  await assert.rejects(runApply({ recorder, fake, result: f.result, claim }), (e) => e.rejection?.code === 'NOT_OPTED_IN');
  assert.equal(writes.some((w) => /Factory run stopped/.test(String(w[2]?.body))), false);
});

test('an own claim that already reads completed gets no note: leaveStopNote returns false and writes nothing', async () => {
  const { fake, recorder, writes } = recorderOver();
  const policy = loadPolicy(TRIAGE_ENV);
  const st = await approvalState(fake, 12, policy);
  const claim = await seedClaim(fake, st.generation, approvalRecord(st.issue, 'triage', policy), 'completed');
  const subject = { type: 'issue', number: 12, generation: { id: st.generation.id }, claim };
  let written;
  const waits = await withWaits(async () => {
    written = await leaveStopNote(recorder, new Error('GET x -> 503: y'), { subject, policy, agent: 'triage' });
  });
  assert.equal(written, false);
  assert.equal(writes.length, 0);
  assert.deepEqual(waits, []);
});

test('the note PATCH fails once with a 502 after it applied: it is sent again, and the comment ends with one claim marker', async () => {
  const { f, fake, recorder, writes } = recorderOver();
  fake.state.failWrites = [{ op: 'addLabels', nth: 1 }, { op: 'addLabels', nth: 2 }];
  fake.state.ambiguousWrites = [{ op: 'updateComment', nth: 1 }];
  const { claim } = await claimFor(fake);
  await withWaits(async () => {
    await assert.rejects(runApply({ recorder, fake, result: f.result, claim }));
  });
  const patches = writes.filter((w) => w[0] === 'PATCH');
  assert.equal(patches.length, 2);
  assert.equal(patches[0][2].body, patches[1][2].body);
  const body = await bodyOf(fake, claim.id);
  assert.equal(body, patches[1][2].body);
  assert.equal(body.match(/<!-- cimmeria-factory:claim /g).length, 1);
});

test('after the note, the same claim still completes on the next run: the note did not end it', async () => {
  const { f, fake, recorder } = recorderOver();
  fake.state.failWrites = [{ op: 'addLabels', nth: 1 }, { op: 'addLabels', nth: 2 }];
  const { claim } = await claimFor(fake);
  await withWaits(async () => {
    await assert.rejects(runApply({ recorder, fake, result: f.result, claim }));
  });
  assert.match(await bodyOf(fake, claim.id), /Factory run stopped/);
  fake.state.failWrites = [];
  await runApply({ recorder, fake, result: f.result, claim });
  assert.equal(parseClaim(await bodyOf(fake, claim.id)).state, 'completed');
});

test('a policy refusal gets no note over a live claim, and a plain error is worded as unexpected', async () => {
  const { fake, recorder, writes } = recorderOver();
  const policy = loadPolicy(TRIAGE_ENV);
  const st = await approvalState(fake, 12, policy);
  const claim = await seedClaim(fake, st.generation, approvalRecord(st.issue, 'triage', policy));
  const subject = { type: 'issue', number: 12, generation: { id: st.generation.id }, claim };
  const options = { subject, policy, agent: 'triage' };
  const refusal = Object.assign(new Error('refused'), { rejection: { code: 'DUPLICATE_EVENT', reason: 'execution claim expired before completion' } });
  assert.equal(await leaveStopNote(recorder, refusal, options), false);
  assert.equal(writes.length, 0);
  assert.equal(await leaveStopNote(recorder, new Error('boom'), options), true);
  assert.match(writes[0][2].body, /because of an unexpected error/);
});
