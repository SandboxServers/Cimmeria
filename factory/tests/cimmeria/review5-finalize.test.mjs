// AR5.5 (FR-57, C33, D-FR46): finalize writes the stop report to run.json and the `success` step output. `outcome` and
// `disposition` keep their meaning (D-FR38), so a deferred publication reads `completed` and `success` false. Every case
// runs route, run and apply through the real CLI over the loopback fake, as review3-stop.test.mjs does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { session, freshState, fixture, cli } from './review2-helpers.mjs';

const readRun = (s) => JSON.parse(readFileSync(join(s.dir, 'run.json'), 'utf8'));
const finalize = (s) => cli(s.url, s.dir, ['finalize', '--wake', JSON.stringify(s.wake[0]), '--out', s.dir], [0, 1], { env: s.env });

/** Routes, then runs with the repository variable FACTORY_PAUSED set so the run stops deferred (as review3-stop.test.mjs). */
async function pausedStop(s) {
  await s.route();
  s.fake.state.variables = { ...s.fake.state.variables, FACTORY_PAUSED: '1' };
  const ran = await s.run();
  delete s.fake.state.variables.FACTORY_PAUSED;
  return ran;
}

/** A publication interrupted between writes: the mutation lands after the addLabels write (as review3-terminal.test.mjs). */
async function interruptedApply(mutate) {
  const s = await session(freshState());
  await s.route();
  s.fake.state.afterWrite = [{ op: 'addLabels', nth: 1, mutate }];
  writeFileSync(join(s.dir, 'run.json'), '{}');   // the run's record: apply merges its outcome into it
  await s.apply(fixture.result);
  return s;
}

test('AR5.5 finalize after a completed publication reports success', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    writeFileSync(join(s.dir, 'run.json'), '{}');
    await s.apply(fixture.result);
    const writes = s.fake.log.writes.length;
    const done = await finalize(s);
    assert.equal(s.fake.log.writes.length - writes, 0, 'finalize writes nothing outside pilot');
    assert.equal(done.success, 'true');
    assert.equal(done.outcome, 'completed');
    assert.equal(readRun(s).stop_report.success, true);
    assert.equal(readRun(s).stop_report.resume, 'none');
    assert.ok(readRun(s).stop_report.evidence.includes('result.json'));
    assert.ok(done.stderr.includes('finalize: success=true resume=none where=finalize'));
  } finally { await s.close(); }
});

test('AR5.5 finalize after a deferred publication reports failure while the outcome reads completed', async () => {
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
    assert.equal(done.outcome, 'completed', 'D-FR38: the outcome is unchanged');
    assert.equal(done.disposition, 'deferred');
    assert.equal(done.success, 'false');
    assert.equal(readRun(s).stop_report.success, false);
    assert.equal(readRun(s).stop_report.where, 'publication');
  } finally { await s.close(); }
});

test('AR5.5 finalize after a completion refusal reports reapprove', async () => {
  const s = await interruptedApply({ op: 'state', issue: 12, value: 'closed' });
  try {
    const done = await finalize(s);
    assert.equal(done.success, 'false');
    assert.equal(readRun(s).stop_report.where, 'completion');
    assert.equal(readRun(s).stop_report.resume, 'reapprove');
  } finally { await s.close(); }
});

test('AR5.5 finalize after a paused run reports unpause and a model call', async () => {
  const s = await session(freshState());
  try {
    await pausedStop(s);
    const done = await finalize(s);
    assert.equal(done.success, 'false');
    assert.equal(readRun(s).stop_report.resume, 'unpause');
    assert.equal(readRun(s).stop_report.modelCall, true);
    assert.equal(readRun(s).stop_report.where, 'pre-model');
    assert.ok(readRun(s).stop_report.evidence.includes('stop.json'));
  } finally { await s.close(); }
});

test('FR-57 finalize survives a stop report that cannot be built', async () => {
  const s = await session(freshState());
  try {
    await s.route();
    writeFileSync(join(s.dir, 'run.json'), JSON.stringify({ disposition: 'deferred', deferred_reason: 'PAUSED' }));
    writeFileSync(join(s.dir, 'stop.json'), JSON.stringify({ reason: 5 }));
    const done = await finalize(s);
    assert.equal(done.success, 'false');
    assert.match(done.stderr, /finalize: stop report not written/);
    assert.equal(readRun(s).stop_report, undefined);
  } finally { await s.close(); }
});
