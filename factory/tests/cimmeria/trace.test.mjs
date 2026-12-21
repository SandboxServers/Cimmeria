// FR-22: the policy is wired into the CLI and the offline trace reproduces its goldens. Removing the route
// gate or the enforceEntry call fails the entry cases; changing a gate changes a golden.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { runTrace, traceText } from '../../cimmeria/trace.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { routeGate, runEntry } from '../../cimmeria/entry.mjs';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';
import { ghClient, setTransportFactory, setRouteGate, setSubject } from '../../commands/shared.mjs';
import { cmdRoute } from '../../commands/route.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const DIR = join(ROOT, 'factory/tests/fixtures/cimmeria/traces');
const fixtures = readdirSync(DIR).filter((f) => !f.endsWith('.trace.json'));

function cli(args, env = {}) {
  const e = { ...process.env, ...env };
  delete e.GITHUB_OUTPUT;
  const r = spawnSync(process.execPath, ['--import', './factory/tests/setup.mjs', 'factory/cli.mjs', ...args], { cwd: ROOT, encoding: 'utf8', env: e });
  return { status: r.status, out: r.stdout, err: r.stderr };
}

test('there are goldens for both modes and the bug form', () => {
  assert.deepEqual(fixtures.sort(), ['shadow-opted-in.json', 'triage-bug-form.json', 'triage-opted-in.json']);
});

test('the bug-form fixture is admitted with its bug form, so the overlay sees a form gap', async () => {
  const t = await runTrace(JSON.parse(readFileSync(join(DIR, 'triage-bug-form.json'), 'utf8')));
  const subject = t.steps.find((s) => s.step === 'admit').subject;
  assert.equal(subject.form.form, 'bug');
  assert.ok(subject.form.gaps.some((g) => g.key !== 'template'));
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
  // The route claim write counts with the apply writes (FR-33.3).
  const sent = async (f) => { const t = await runTrace(JSON.parse(readFileSync(join(DIR, f), 'utf8'))); return [...t.steps.find((s) => s.step === 'route').claim.writes, ...t.steps.find((s) => s.step === 'apply').writes].map((w) => w.sent); };
  const triage = await sent('triage-opted-in.json');
  const shadow = await sent('shadow-opted-in.json');
  const expected = JSON.parse(readFileSync(join(DIR, 'triage-opted-in.json'), 'utf8')).expect.writes;
  assert.equal(expected, 3);
  assert.equal(triage.length, expected);
  assert.ok(triage.every(Boolean));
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

test('route with FACTORY_MODE unset is rejected MODE_OFF and reads no event file', () => {
  const r = cli(['route', '--event', 'issues', '--payload', 'does-not-exist.json']);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^rejected=MODE_OFF$/m);
  assert.doesNotMatch(r.out, /^wake=/m);
  assert.doesNotMatch(r.err, /ENOENT/);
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
  // setup.mjs sets FACTORY_BOT_LOGIN for every test process, so clear it here and restore it after.
  const saved = { m: process.env.FACTORY_MODE, t: process.env.GH_TOKEN, b: process.env.FACTORY_BOT_LOGIN };
  setTransportFactory(null);
  try {
    delete process.env.FACTORY_MODE;
    delete process.env.FACTORY_BOT_LOGIN;
    // client() would say "GH_TOKEN is not set" here; MODE_OFF proves it was never reached.
    assert.throws(() => ghClient(), (e) => e.code === 'MODE_OFF' && !/GH_TOKEN/.test(e.message));
    process.env.FACTORY_MODE = 'triage';
    assert.throws(() => ghClient(), (e) => e.code === 'MODE_OFF' && /FACTORY_BOT_LOGIN is not set/.test(e.message));
    process.env.FACTORY_BOT_LOGIN = 'cimmeria-factory[bot]';
    assert.throws(() => ghClient(), /GH_TOKEN is not set/);
  } finally {
    if (saved.m === undefined) delete process.env.FACTORY_MODE; else process.env.FACTORY_MODE = saved.m;
    if (saved.t === undefined) delete process.env.GH_TOKEN; else process.env.GH_TOKEN = saved.t;
    if (saved.b === undefined) delete process.env.FACTORY_BOT_LOGIN; else process.env.FACTORY_BOT_LOGIN = saved.b;
  }
});

test('setTransportFactory result is wrapped by the guard, never returned bare', () => {
  const fake = { repo: 'x/y' };
  const saved = { m: process.env.FACTORY_MODE, b: process.env.FACTORY_BOT_LOGIN };
  Object.assign(process.env, { FACTORY_MODE: 'shadow', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' });
  setTransportFactory(() => fake);
  try {
    const gh = ghClient();
    assert.notEqual(gh, fake);
    assert.equal(gh.repo, 'x/y');
  } finally {
    setTransportFactory(null);
    if (saved.m === undefined) delete process.env.FACTORY_MODE; else process.env.FACTORY_MODE = saved.m;
    if (saved.b === undefined) delete process.env.FACTORY_BOT_LOGIN; else process.env.FACTORY_BOT_LOGIN = saved.b;
  }
});

test('the route gate filters wakes, drops decompose outside pilot, and returns null when nothing is left', () => {
  const triage = { agent: 'triage', lane: 'hosted' };
  const spec = { agent: 'spec-writer', lane: 'hosted' };
  const pb = { agent: 'perf-sentinel', lane: 'windows' };
  const gate = (mode) => routeGate(loadPolicy({ FACTORY_MODE: mode, FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' }));
  const origErr = console.error;
  console.error = () => {};
  try {
    assert.deepEqual(gate('triage')({ wake: [triage, spec, pb], decompose: null }).wake, [triage]);
    assert.equal(gate('triage')({ wake: [spec], decompose: null }), null);
    assert.equal(gate('triage')({ wake: [], decompose: null, notice: 'x' }), null);
    assert.deepEqual(gate('shadow')({ wake: [spec, pb], decompose: null }).wake, [spec]);
    const side = { wake: [], decompose: null, notice: 'x' };
    assert.deepEqual(gate('shadow')(side), side);
    for (const m of ['triage', 'shadow']) assert.equal(gate(m)({ wake: [], decompose: { issue: 12, count: 2 } }), null);
  } finally { console.error = origErr; }
});

// In-process runEntry: the fake sits under the guard (FR-30), and process.env carries the triage policy that
// ghClient() reads, so an empty write log proves the route gate and the guard stopped the write.
async function routeCase(mutate) {
  const base = JSON.parse(readFileSync(join(DIR, 'triage-opted-in.json'), 'utf8'));
  const state = structuredClone(base.state);
  const payload = structuredClone(base.event.payload);
  mutate(payload, state);
  const dir = mkdtempSync(join(tmpdir(), 'fr22-route-'));
  const payloadFile = join(dir, 'payload.json');
  const outFile = join(dir, 'output.txt');
  writeFileSync(payloadFile, JSON.stringify(payload));
  writeFileSync(outFile, '');
  const fake = createFakeGitHub(state);
  const savedOut = process.env.GITHUB_OUTPUT;
  const origErr = console.error;
  const err = [];
  console.error = (...x) => err.push(x.join(' '));
  process.env.GITHUB_OUTPUT = outFile;
  const savedMode = { m: process.env.FACTORY_MODE, b: process.env.FACTORY_BOT_LOGIN };
  Object.assign(process.env, { FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' });
  setTransportFactory(() => fake);
  try {
    await runEntry('route', cmdRoute, { event: 'issues', payload: payloadFile }, { FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' });
  } finally {
    setTransportFactory(null);
    if (savedMode.m === undefined) delete process.env.FACTORY_MODE; else process.env.FACTORY_MODE = savedMode.m;
    if (savedMode.b === undefined) delete process.env.FACTORY_BOT_LOGIN; else process.env.FACTORY_BOT_LOGIN = savedMode.b;
    setRouteGate(null);
    setSubject(null);
    console.error = origErr;
    if (savedOut === undefined) delete process.env.GITHUB_OUTPUT; else process.env.GITHUB_OUTPUT = savedOut;
  }
  const out = Object.fromEntries(readFileSync(outFile, 'utf8').split('\n').filter(Boolean).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
  return { out, fake, err: err.join('\n') };
}

test('triage route writes nothing for a wake it filters', async () => {
  const r = await routeCase((p) => { p.action = 'labeled'; p.label = { name: 'needs-spec' }; });
  assert.equal(r.out.wake, '[]');
  assert.equal(r.out.count, '0');
  assert.deepEqual(r.fake.log.writes, []);
  assert.match(r.err, /label needs-spec is not the opt-in label/);
});

// The start comment is pilot-only (FR-31 Errata row 6, FR-41): outside pilot the wake carries no `start` and route writes nothing.
test('triage route wakes triage and posts no start comment', async () => {
  const r = await routeCase(() => {});
  const wake = JSON.parse(r.out.wake);
  assert.equal(wake.length, 1);
  assert.equal(wake[0].agent, 'triage');
  assert.equal(r.out.count, '1');
  assert.equal(wake[0].start, undefined);
  assert.equal(r.fake.log.writes.length, 1, 'only the claim comment (FR-33.3)');
  assert.match(r.fake.log.writes[0].body.body, /cimmeria-factory:claim/);
});

test('route admits the opt-in labeled event as an opened issue and wakes triage once (C9 wiring)', async () => {
  const r = await routeCase((p) => { p.action = 'labeled'; p.label = { name: 'factory:opt-in' }; });
  assert.deepEqual(JSON.parse(r.out.wake).map((w) => w.agent), ['triage']);
  assert.equal(r.out.count, '1');
});

test('route on an issue without the opt-in label is NOT_OPTED_IN and writes nothing', async () => {
  const r = await routeCase((p, s) => { p.issue.labels = []; s.issues['12'].labels = []; });
  assert.equal(r.out.rejected, 'NOT_OPTED_IN');
  assert.equal(r.out.wake, '[]');
  assert.deepEqual(r.fake.log.writes, []);
});

// The triage fixture as two events on one fake state. The second is a re-added opt-in (a new approval
// generation, C9), so it is admitted and re-runs publication (C7a); a plain re-delivery of the first
// generation is DUPLICATE_EVENT at admit and never reaches the replay step.
const readd = [
  { op: 'unlabel', issue: 12, name: 'factory:opt-in', actor: 'fixture-maintainer' },
  { op: 'label', issue: 12, name: 'factory:opt-in', actor: 'fixture-maintainer' },
];
const twoEvents = () => {
  const { event, result, ...rest } = JSON.parse(readFileSync(join(DIR, 'triage-opted-in.json'), 'utf8'));
  return { ...rest, events: [
    { name: event.name, payload: event.payload, result },
    { name: event.name, payload: event.payload, result, before: readd, replayApply: true },
  ] };
};

test('C7a: a two-event fixture gives two runs over one fake state', async () => {
  const out = await runTrace(twoEvents());
  assert.equal(out.runs.length, 2);
  assert.equal(out.runs[1].event, 'issues');
  assert.equal(out.summary.attempted, out.runs[0].summary.attempted + out.runs[1].summary.attempted);
  assert.ok(out.runs[1].summary.writes < out.runs[0].summary.writes);
});

test('C7a: replayApply adds a replay step after the apply step', async () => {
  const out = await runTrace(twoEvents());
  assert.equal(out.runs[0].steps.some((s) => s.step === 'replay'), false);
  assert.equal(out.runs[1].steps.at(-1).step, 'replay');
});

test('C7a: the summary counts attempted, forwarded and effective writes', async () => {
  const out = await runTrace(JSON.parse(readFileSync(join(DIR, 'triage-opted-in.json'), 'utf8')));
  assert.deepEqual([out.summary.attempted, out.summary.forwarded, out.summary.effective], [3, 3, 3]);
});

test('the bug-form trace publishes needs-spec although the result asked for no spec', async () => {
  let fake;
  await runTrace(JSON.parse(readFileSync(join(DIR, 'triage-bug-form.json'), 'utf8')), { onFake: (f) => { fake = f; } });
  const add = fake.log.writes.find((w) => w.path.endsWith('/issues/12/labels'));
  assert.ok(add?.body.labels.includes('needs-spec'), JSON.stringify(add?.body));
});