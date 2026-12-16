// FR-22: the policy is wired into the CLI and the offline trace reproduces its goldens. Removing the
// filterWake call or the enforceEntry call fails the entry cases; changing a gate changes a golden.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { runTrace, traceText } from '../../cimmeria/trace.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { wakeFilter } from '../../cimmeria/entry.mjs';
import { ghClient, setClientFactory } from '../../commands/shared.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const DIR = join(ROOT, 'factory/tests/fixtures/cimmeria/traces');
const fixtures = readdirSync(DIR).filter((f) => !f.endsWith('.trace.json'));

function cli(args, env = {}) {
  const e = { ...process.env, ...env };
  delete e.GITHUB_OUTPUT;
  const r = spawnSync(process.execPath, ['--import', './factory/tests/setup.mjs', 'factory/cli.mjs', ...args], { cwd: ROOT, encoding: 'utf8', env: e });
  return { status: r.status, out: r.stdout, err: r.stderr };
}

test('there are goldens for both modes', () => {
  assert.deepEqual(fixtures.sort(), ['shadow-opted-in.json', 'triage-opted-in.json']);
});

for (const f of fixtures) {
  test(`${f} reproduces its golden byte for byte`, async () => {
    const fixture = JSON.parse(readFileSync(join(DIR, f), 'utf8'));
    const golden = readFileSync(join(DIR, f.replace('.json', '.trace.json')), 'utf8');
    assert.equal(traceText(await runTrace(fixture)), golden);
    assert.ok(!golden.includes('\r'), 'goldens are LF');
  });
}

test('triage sends its writes and shadow sends none', async () => {
  const sent = async (f) => (await runTrace(JSON.parse(readFileSync(join(DIR, f), 'utf8')))).steps.find((s) => s.step === 'apply').writes.map((w) => w.sent);
  const triage = await sent('triage-opted-in.json');
  const shadow = await sent('shadow-opted-in.json');
  assert.ok(triage.length >= 2 && triage.every(Boolean));
  assert.equal(shadow.length, triage.length);
  assert.ok(shadow.every((s) => s === false));
});

test('a trace stops at the first rejection that leaves nothing to do', async () => {
  const fixture = JSON.parse(readFileSync(join(DIR, 'triage-opted-in.json'), 'utf8'));
  fixture.state.issues['12'].labels = [];
  fixture.event.payload.issue.labels = [];
  const t = await runTrace(fixture);
  assert.deepEqual(t.steps.map((s) => s.step), ['admit']);
  assert.equal(t.steps[0].rejection.code, 'NOT_OPTED_IN');
  assert.equal(t.summary.rejections, 1);
});

test('a malformed result is MALFORMED_RESULT and nothing is planned', async () => {
  const fixture = JSON.parse(readFileSync(join(DIR, 'triage-opted-in.json'), 'utf8'));
  fixture.result = { kind: 'not-a-kind' };
  const t = await runTrace(fixture);
  assert.deepEqual(t.steps.map((s) => s.step), ['admit', 'route', 'result']);
  assert.equal(t.steps[2].rejection.code, 'MALFORMED_RESULT');
});

test('a denied command is rejected at entry', async () => {
  const fixture = JSON.parse(readFileSync(join(DIR, 'triage-opted-in.json'), 'utf8'));
  fixture.command = 'push';
  const t = await runTrace(fixture);
  assert.deepEqual(t.steps.map((s) => [s.step, s.rejection.code]), [['entry', 'UNSUPPORTED_COMMAND']]);
});

test('route with FACTORY_MODE unset prints wake=[] and reads no event file', () => {
  const r = cli(['route', '--event', 'issues', '--payload', 'does-not-exist.json']);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^wake=\[\]$/m);
  assert.match(r.out, /^count=0$/m);
});

for (const command of ['push', 'republish']) {
  test(`${command} is rejected with UNSUPPORTED_COMMAND and exits 0`, () => {
    const r = cli([command]);
    assert.equal(r.status, 0, r.err);
    assert.match(r.out, /^rejected=UNSUPPORTED_COMMAND$/m);
    assert.match(r.err, /factory rejected UNSUPPORTED_COMMAND/);
  });
}

test('ghClient in mode off throws MODE_OFF before client() reads a token', () => {
  const saved = { m: process.env.FACTORY_MODE, t: process.env.GH_TOKEN };
  setClientFactory(null);
  try {
    delete process.env.FACTORY_MODE;
    // client() would say "GH_TOKEN is not set" here; MODE_OFF proves it was never reached.
    assert.throws(() => ghClient(), (e) => e.code === 'MODE_OFF' && !/GH_TOKEN/.test(e.message));
    process.env.FACTORY_MODE = 'triage';
    assert.throws(() => ghClient(), /GH_TOKEN is not set/);
  } finally {
    if (saved.m === undefined) delete process.env.FACTORY_MODE; else process.env.FACTORY_MODE = saved.m;
    if (saved.t === undefined) delete process.env.GH_TOKEN; else process.env.GH_TOKEN = saved.t;
  }
});

test('setClientFactory still overrides the policy', () => {
  const fake = { repo: 'x/y' };
  setClientFactory(() => fake);
  try { assert.equal(ghClient(), fake); } finally { setClientFactory(null); }
});
test('the entry filter drops wakes the mode does not enable, with their count and lanes', () => {
  const triage = { agent: 'triage', lane: 'hosted' };
  const spec = { agent: 'spec-writer', lane: 'hosted' };
  const pb = { agent: 'perf-sentinel', lane: 'windows' };
  const f = wakeFilter(loadPolicy({ FACTORY_MODE: 'triage' }));
  const origErr = console.error;
  console.error = () => {};
  try {
    assert.deepEqual(f('wake', [triage, spec, pb]), [triage]);
  } finally { console.error = origErr; }
  assert.equal(f('count', '3'), '1');
  assert.deepEqual(f('hosted', [triage, spec]), [triage]);
  assert.deepEqual(f('windows', [pb]), []);
  assert.equal(f('decompose', ''), '');
});