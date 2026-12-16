// FR-31: every write of a publication passes the live check (C10). A pause, a removed opt-in or a new
// generation after the route decision stops the write, a replay and a recovery run check again, and an
// unreadable pause state fails closed. The fixtures are in factory/tests/fixtures/cimmeria/publish.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runTrace } from '../../cimmeria/trace.mjs';

const DIR = fileURLToPath(new URL('../fixtures/cimmeria/publish', import.meta.url));
const load = (name) => JSON.parse(readFileSync(join(DIR, `${name}.json`), 'utf8'));
const stepsNamed = (run, name) => run.steps.filter((s) => s.step === name);

test('a pause set after the route refuses every write (PAUSED, forwarded 0)', async () => {
  const t = await runTrace(load('publish-paused-after-route'));
  const [apply] = stepsNamed(t.runs[0], 'apply');
  assert.equal(apply.error.code, 'PAUSED');
  assert.match(apply.error.reason, /FACTORY_PAUSED/);
  assert.equal(apply.writes.length, 0);
  assert.equal(t.summary.forwarded, 0);
});

test('an opt-in removed after the route refuses every write (NOT_OPTED_IN, forwarded 0)', async () => {
  const t = await runTrace(load('publish-optin-removed'));
  const [apply] = stepsNamed(t.runs[0], 'apply');
  assert.equal(apply.error.code, 'NOT_OPTED_IN');
  assert.equal(apply.writes.length, 0);
  assert.equal(t.summary.forwarded, 0);
});

test('an opt-in removed and added again refuses every write (STALE_APPROVAL, forwarded 0)', async () => {
  const t = await runTrace(load('publish-regenerated'));
  const [apply] = stepsNamed(t.runs[0], 'apply');
  assert.equal(apply.error.code, 'STALE_APPROVAL');
  assert.equal(apply.writes.length, 0);
  assert.equal(t.summary.forwarded, 0);
});

test('an unreadable pause variable fails closed (PAUSED, pause state unreadable, forwarded 0)', async () => {
  const t = await runTrace(load('publish-pause-unreadable'));
  const [apply] = stepsNamed(t.runs[0], 'apply');
  assert.equal(apply.error.code, 'PAUSED');
  assert.equal(apply.error.reason, 'pause state unreadable');
  assert.equal(t.summary.forwarded, 0);
});

test('a paused factory refuses the zero-write replay too (forwarded 0)', async () => {
  const t = await runTrace(load('replay'));
  const [apply] = stepsNamed(t.runs[0], 'apply');
  const [replay] = stepsNamed(t.runs[0], 'replay');
  assert.equal(apply.error.code, 'PAUSED');
  assert.equal(replay.error.code, 'PAUSED');
  assert.equal(replay.writes.length, 0);
  assert.equal(t.summary.forwarded, 0);
});

test('a failed write is recorded, and the replay re-plans and sends its writes past the live check', async () => {
  const t = await runTrace(load('failwrite-recovery'));
  const [failed] = stepsNamed(t.runs[0], 'apply');
  assert.equal(failed.error.code, 'WRITE_FAILED');
  assert.match(failed.error.reason, /502: fixture failure/);
  const [recovery] = stepsNamed(t.runs[0], 'replay');
  assert.equal(recovery.error, undefined);
  assert.ok(recovery.writes.length > 0);
  assert.ok(recovery.writes.every((w) => w.sent === true));
  assert.ok(recovery.writes.some((w) => w.op === 'addLabels'));
});
