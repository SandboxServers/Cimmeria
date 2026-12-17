// AR3.5 (FR-49, D-FR33): a deferred stop publishes nothing, and a stop notice has its own effect key, so it never
// hides the result summary. Every case runs route, run and apply through the real CLI over the loopback fake.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { session, freshState, fixture, BOT, cli } from './review2-helpers.mjs';
import { effectKey, effectMarker } from '../../cimmeria/converge.mjs';
import { parseClaim } from '../../cimmeria/claim.mjs';

const REPO = 'fixture/cimmeria';
const marker = (s, op) => effectMarker(effectKey({ repo: REPO, subject: s.wake[0].subject, agent: 'triage', op, ordinal: 0 }));
const comments = (s) => s.fake.state.issues['12'].comments;
const bodies = (s) => comments(s).map((c) => String(c.body));
const completed = (s) => comments(s).filter((c) => parseClaim(c.body)?.state === 'completed');
const twoHoursLater = () => new Date(Date.now() + 2 * 3600 * 1000).toISOString();
const readRun = (s) => JSON.parse(readFileSync(join(s.dir, 'run.json'), 'utf8'));

/**
 * Routes, then runs with the repository variable FACTORY_PAUSED set (the fake's variables, as commands-matrix does) so the
 * run stops deferred. The variable is cleared before the caller applies.
 */
async function pausedStop(s) {
  await s.route();
  s.fake.state.variables = { ...s.fake.state.variables, FACTORY_PAUSED: '1' };
  const ran = await s.run();
  delete s.fake.state.variables.FACTORY_PAUSED;
  return ran;
}

test("AR3.5 a deferred stop's apply writes 0 and records disposition deferred", async () => {
  const s = await session(freshState());
  try {
    const ran = await pausedStop(s);
    assert.match(ran.stop, /^deferred:/);
    const reads = s.fake.log.reads.length;
    const writes = s.fake.log.writes.length;
    const applied = await s.apply();
    assert.equal(s.fake.log.writes.length - writes, 0, 'the apply step writes nothing');
    assert.equal(s.fake.log.reads.length - reads, 0, 'the apply step reads nothing');
    assert.equal(applied.disposition, 'deferred');
    assert.match(readRun(s).stop_reason, /^deferred:/);
  } finally { await s.close(); }
});

test('AR3.5 pause, stop, unpause, apply, TTL, recovery publishes one summary and one completed claim', async () => {
  const s = await session(freshState());
  try {
    await pausedStop(s);
    await s.apply();
    s.env = { FACTORY_NOW: twoHoursLater() };
    await s.route();
    await s.run();
    await s.apply(fixture.result);
    assert.equal(completed(s).length, 1, 'exactly one claim is completed');
    assert.ok(completed(s)[0].body.includes(fixture.result.summary), 'the completed claim carries the result summary');
    assert.equal(bodies(s).some((b) => b.includes('Factory execution already published.')), false);
  } finally { await s.close(); }
});

test('AR3.5 an existing notice marker does not suppress the summary', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    comments(s).push({ id: 9001, user: { login: BOT, type: 'Bot' }, body: `An earlier stop.\n${marker(s, 'notice')}` });
    await s.run();
    await s.apply(fixture.result);
    assert.equal(completed(s).length, 1, 'the completed claim is written');
    assert.ok(completed(s)[0].body.includes(fixture.result.summary), 'the summary is published');
  } finally { await s.close(); }
});

test('AR3.5 a non-deferred stop notice carries the notice key', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    writeFileSync(join(s.dir, 'stop.json'), JSON.stringify({ reason: 'model run failed' }));
    await s.apply();
    const notices = bodies(s).filter((b) => b.includes(marker(s, 'notice')));
    assert.equal(notices.length, 1, 'one comment carries the notice marker');
    assert.equal(bodies(s).filter((b) => b.includes(marker(s, 'comment'))).length, 0, 'no comment marker');
  } finally { await s.close(); }
});

test('AR3.5 a claim-less non-deferred stop in triage writes 0', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    delete s.wake[0].subject.claim;
    writeFileSync(join(s.dir, 'stop.json'), JSON.stringify({ reason: 'model run failed' }));
    const writes = s.fake.log.writes.length;
    const applied = await s.apply();
    assert.equal(s.fake.log.writes.length - writes, 0, 'no claim, no write (FR-47)');
    assert.equal(applied.disposition, 'deferred');
    assert.equal(/said why on the thread/.test(applied.stderr ?? ''), false);
  } finally { await s.close(); }
});

const finalize = (s) => cli(s.url, s.dir, ['finalize', '--wake', JSON.stringify(s.wake[0]), '--out', s.dir], [0, 1], { env: s.env });

test('AR3.5 finalize after a deferred stop writes 0', async () => {
  const s = await session(freshState());
  try {
    await pausedStop(s);
    await s.apply();
    const writes = s.fake.log.writes.length;
    const done = await finalize(s);
    assert.equal(s.fake.log.writes.length - writes, 0, 'no outcome comment and no ledger comment');
    assert.equal(done.disposition, 'deferred');
  } finally { await s.close(); }
});

test('AR3.5 finalize straight after a deferred run, with no apply, reports deferred and writes 0', async () => {
  const s = await session(freshState());
  try {
    await pausedStop(s);
    const writes = s.fake.log.writes.length;
    const done = await finalize(s);
    assert.equal(s.fake.log.writes.length - writes, 0, 'no outcome comment and no ledger comment');
    assert.equal(done.disposition, 'deferred');
  } finally { await s.close(); }
});

test('AR3.5 finalize after a deferred publication writes 0', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    delete s.wake[0].subject.claim;
    writeFileSync(join(s.dir, 'run.json'), '{}');   // the run's record: apply merges its disposition into it
    const applied = await s.apply(fixture.result);
    assert.equal(applied.disposition, 'deferred');
    const writes = s.fake.log.writes.length;
    const done = await finalize(s);
    assert.equal(s.fake.log.writes.length - writes, 0, 'no ledger entry counts a deferred publication');
    assert.equal(done.disposition, 'deferred');
  } finally { await s.close(); }
});

test('AR3.5 finalize outside pilot writes nothing after a stop notice', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    writeFileSync(join(s.dir, 'stop.json'), JSON.stringify({ reason: 'model run failed' }));
    await s.apply();
    assert.equal(bodies(s).filter((b) => b.includes(marker(s, 'notice'))).length, 1, 'apply posted the owned notice');
    const writes = s.fake.log.writes.length;
    const done = await finalize(s);
    assert.equal(s.fake.log.writes.length - writes, 0, 'no second, unowned outcome comment and no ledger comment');
    assert.equal(done.disposition, undefined, 'a non-deferred stop is not reported as deferred');
  } finally { await s.close(); }
});

test('AR3.5 a non-deferred stop notice, then recovery after the TTL, still publishes the summary', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    writeFileSync(join(s.dir, 'stop.json'), JSON.stringify({ reason: 'model run failed' }));
    await s.apply();
    assert.equal(bodies(s).filter((b) => b.includes(marker(s, 'notice'))).length, 1, 'the stop posted its notice');
    s.env = { FACTORY_NOW: twoHoursLater() };
    await s.route();
    await s.run();
    await s.apply(fixture.result);
    assert.equal(completed(s).length, 1, 'exactly one claim is completed');
    assert.ok(completed(s)[0].body.includes(fixture.result.summary), 'the completed claim carries the result summary');
    assert.equal(bodies(s).some((b) => b.includes('Factory execution already published.')), false);
  } finally { await s.close(); }
});
