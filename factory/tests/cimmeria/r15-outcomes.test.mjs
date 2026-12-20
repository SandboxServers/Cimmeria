// R1.5 expected outcomes (R15-4, R15-8): each case re-runs its fixture through runTrace and compares the trace bytes with
// the committed `<case>.expected.json`. A changed gate or changed code moves the trace, so the comparison fails; the
// rejection code and the request counts are asserted separately so a failure names the case. Expected outcomes are in
// docs/analysis/factory-wiring/worknotes/r15-expected.md.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { runTrace, traceText } from '../../cimmeria/trace.mjs';

const FIXTURES = fileURLToPath(new URL('../fixtures/', import.meta.url));
// R15-8: route plus apply at most 22 requests; the full flow (those plus the live reads) at most 32.
const ROUTE_APPLY_MAX = 22;
const FULL_FLOW_MAX = 32;

/** The cases: `fixture` is relative to fixtures/; `rejections` are the step codes in order (empty: none); `wakes` the kept wakes. */
const CASES = [
  { name: 'shadow-opted-in', fixture: 'cimmeria/traces/shadow-opted-in.json', rejections: [], wakes: 1 },
  { name: 'not-opted-in', fixture: 'cimmeria/r15/not-opted-in.json', rejections: ['NOT_OPTED_IN'], wakes: 0 },
  { name: 'paused-1', fixture: 'cimmeria/rejections/paused-variable.json', rejections: ['PAUSED'], wakes: 0 },
  { name: 'paused-missing', fixture: 'cimmeria/r15/paused-missing.json', rejections: ['PAUSED'], wakes: 0 },
  { name: 'unauthorized-approval', fixture: 'cimmeria/r15/unauthorized-approval.json', rejections: ['UNAUTHORIZED_APPROVAL'], wakes: 0 },
  { name: 'bot-loop', fixture: 'cimmeria/rejections/bot_loop-sender.json', rejections: ['BOT_LOOP'], wakes: 0 },
];

const load = (rel) => JSON.parse(readFileSync(join(FIXTURES, rel), 'utf8'));
const committed = (name) => readFileSync(join(FIXTURES, 'cimmeria', 'r15', `${name}.expected.json`), 'utf8');
const codesOf = (trace) => trace.steps.filter((s) => s.rejection).map((s) => s.rejection.code);

for (const c of CASES) {
  test(`r15 outcome ${c.name}`, async () => {
    const trace = await runTrace(load(c.fixture));
    assert.equal(traceText(trace), committed(c.name), `${c.name}: trace differs from the committed expected outcome`);
    assert.deepEqual(codesOf(trace), c.rejections, `${c.name}: rejection code`);
    assert.equal(trace.summary.wakes, c.wakes, `${c.name}: wakes`);
    assert.ok(trace.summary.attempted <= ROUTE_APPLY_MAX, `${c.name}: route plus apply requests ${trace.summary.attempted}`);
    assert.ok(trace.summary.attempted + trace.summary.reads <= FULL_FLOW_MAX, `${c.name}: full flow requests`);
  });
}

test('r15 outcome shadow-opted-in holds for the fake model result', async () => {
  const fakeModel = fileURLToPath(new URL('../../cimmeria/fake-model.mjs', import.meta.url));
  const r = spawnSync(process.execPath, [fakeModel], { input: 'prompt', encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const fake = JSON.parse(r.stdout).find((e) => e.type === 'result').structured_output;
  const trace = await runTrace({ ...load('cimmeria/traces/shadow-opted-in.json'), result: fake });
  assert.deepEqual(codesOf(trace), []);
  assert.deepEqual(trace.summary, JSON.parse(committed('shadow-opted-in')).summary);
});
