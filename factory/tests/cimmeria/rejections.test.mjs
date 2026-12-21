// FR-23: every policy code has an end-to-end rejection fixture. Removing the trace's gate `dropped` key fails
// duplicate_effect; removing the BOT_LOOP marker check in policy.mjs fails bot_loop-marker.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { runTrace } from '../../cimmeria/trace.mjs';
import { CODES } from '../../cimmeria/policy.mjs';
import { seedUnpaused } from './pause-seed.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const DIR = join(ROOT, 'factory/tests/fixtures/cimmeria/rejections');
const files = readdirSync(DIR).filter((f) => f.endsWith('.json')).sort();
// Codes that have their own proofs outside this file (FR-36 and FR-40). The four form refusal codes are proven by
// IT-08's admit-forms.test.mjs, where the admission hook refuses an incomplete form.
const ELSEWHERE = ['PROHIBITED_PATH', 'UNSUPPORTED_CAPABILITY', 'PACKET_FORM_INCOMPLETE', 'RESEARCH_FORM_INCOMPLETE',
  'DOCS_FORM_INCOMPLETE', 'CHORE_FORM_INCOMPLETE'];

const load = (file) => seedUnpaused(JSON.parse(readFileSync(join(DIR, file), 'utf8')), `rejections/${file.replace(/\.json$/, '')}`);

/** The rejection codes in trace step order: admission, route, result, gate and apply/replay (not WRITE_FAILED). */
function codesOf(trace) {
  const out = [];
  for (const s of trace.steps) {
    if (s.rejection) out.push(s.rejection.code);
    for (const r of s.rejected ?? []) out.push(r.code);
    if (s.claim?.error) out.push(s.claim.error.code);
    if (s.error && s.error.code !== 'WRITE_FAILED') out.push(s.error.code);
  }
  return out;
}

/** The dropped codes from the gate step (FR-34: a drop is not a rejection). */
const droppedOf = (trace) => (trace.steps.find((s) => s.step === 'gate')?.dropped ?? []).map((d) => d.code);

/** The forwarded ops: the route step's claim writes, then the apply step's writes. */
const opsOf = (trace) => trace.steps.flatMap((s) => [...(s.claim?.writes ?? []), ...(s.writes ?? [])]).map((w) => w.op);

test('rejection fixtures: one per row, 22 in all', () => {
  assert.equal(files.length, 22);
});

// Live reads each row makes: the pause row reads once, the label refusal reads nothing (C18).
const READS = { 'paused-variable': 1, 'unsupported_route-label': 0 };

for (const file of files) {
  const name = file.replace(/\.json$/, '');
  test(`rejection fixture ${name}`, async () => {
    const fixture = load(file);
    const trace = await runTrace(fixture);
    assert.deepEqual(codesOf(trace), fixture.expect.rejections, `${name}: rejections`);
    if (fixture.expect.dropped) assert.deepEqual(droppedOf(trace), fixture.expect.dropped, `${name}: dropped`);
    assert.equal(trace.summary.forwarded, fixture.expect.writes, `${name}: forwarded writes`);
    if (name in READS) assert.equal(trace.summary.reads, READS[name], `${name}: reads`);
  });
}

test('rejection fixtures: gate rows forward the claim comment and its withheld PATCH only', async () => {
  for (const name of ['op_not_allowed', 'label_not_allowed']) {
    let fake;
    const trace = await runTrace(load(`${name}.json`), { onFake: (f) => { fake = f; } });
    assert.deepEqual(opsOf(trace), ['comment', 'updateComment'], name);
    const last = fake.log.writes.at(-1);
    assert.equal(last.method, 'PATCH', name);
    assert.match(last.body.body, /^Factory execution withheld: LABEL_NOT_ALLOWED\./, name);
    assert.match(last.body.body, /state=withheld -->$/, name);
  }
});

test('rejection fixtures: malformed_result stops at the result step and leaves the claim claimed', async () => {
  const trace = await runTrace(load('malformed_result.json'));
  assert.deepEqual(opsOf(trace), ['comment'], 'only the claim comment is forwarded');
  for (const step of ['plan', 'gate', 'apply']) {
    assert.equal(trace.steps.some((s) => s.step === step), false, `no ${step} step`);
  }
  const reconcile = trace.steps.find((s) => s.step === 'reconcile');
  assert.equal(reconcile.state, 'Running');
  assert.deepEqual(reconcile.claims, [{ id: reconcile.claims[0].id, attempt: 1, state: 'claimed' }]);
});

test('rejection fixtures: duplicate_effect drops its effects and the last write is the published PATCH', async () => {
  const fixture = load('duplicate_effect.json');
  let fake;
  const trace = await runTrace(fixture, { onFake: (f) => { fake = f; } });
  assert.deepEqual(droppedOf(trace), ['DUPLICATE_EFFECT']);
  const last = fake.log.writes.at(-1);
  const body = typeof last.body === 'string' ? last.body : last.body.body;
  assert.ok(body.startsWith('Factory execution already published.'), `last write body: ${body.slice(0, 60)}`);
});

test('rejection fixtures: every policy code has a fixture, except those proven elsewhere', async () => {
  const covered = new Set();
  for (const file of files) {
    const { expect } = load(file);
    for (const code of [...expect.rejections, ...(expect.dropped ?? [])]) covered.add(code);
  }
  const missing = CODES.filter((c) => !covered.has(c) && !ELSEWHERE.includes(c));
  assert.deepEqual(missing, [], `codes with no fixture (PROHIBITED_PATH is in paths.test.mjs, UNSUPPORTED_CAPABILITY in capabilities.test.mjs)`);
});
