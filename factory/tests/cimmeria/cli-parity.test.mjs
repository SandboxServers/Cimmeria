// FR-41: the CLI equals the trace. For each fixture event, the writes `route` then `apply` make against a loopback
// fake equal, in order, the writes runTrace's fake logs for the same event, as [method, path, body]. The CLI runs
// as a child process with an explicit env, so no real token or host can reach it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync, readdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runTrace, applyBefore } from '../../cimmeria/trace.mjs';
import { startFakeServer } from './fake-server.mjs';
import { seedUnpaused } from './pause-seed.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const FIX = join(ROOT, 'factory/tests/fixtures/cimmeria');
const BOT = 'cimmeria-factory[bot]';
// The claim comment carries its time (C20) and its run id: both sides read the same fixed clock and the run id is
// pinned to 'local' (the child gets no GITHUB_RUN_ID), so the claim bodies can be equal (FR-33.3) even under GitHub Actions.
const NOW = '2026-06-01T10:00:00.000Z';
process.env.FACTORY_NOW = NOW;
delete process.env.GITHUB_RUN_ID;
const load = (rel) => seedUnpaused(JSON.parse(readFileSync(join(FIX, rel), 'utf8')), rel.replace(/\.json$/, ''));
// The one parity fixture whose events all refuse, so it forwards nothing; every other one must compare real writes.
const ZERO_WRITES = new Set(['lifecycle/edit-reopen.json']);
const fixtures = ['traces/triage-opted-in.json', ...readdirSync(join(FIX, 'lifecycle')).sort().map((f) => `lifecycle/${f}`)];

/**
 * One CLI invocation: explicit env (never the parent's), the sentinel token and a fresh GITHUB_OUTPUT. The child is
 * async because the loopback server lives in this process; no setup.mjs preload, which would disable the network.
 */
async function cli(url, dir, args) {
  const out = join(dir, `output-${Math.random().toString(36).slice(2)}`);
  writeFileSync(out, '');
  // GITHUB_REPOSITORY must equal the trace fake's repo (fake-github.mjs default): FR-33 hashes the repo into the effect key.
  const env = {
    PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, GITHUB_API_URL: url, FACTORY_TEST_ORIGIN: url,
    GH_TOKEN: 'fixture-sentinel-token', FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT, GITHUB_REPOSITORY: 'fixture/cimmeria', GITHUB_OUTPUT: out, FACTORY_NOW: NOW,
  };
  const child = spawn(process.execPath, ['factory/cli.mjs', ...args], { cwd: ROOT, env });
  let err = '';
  child.stderr.on('data', (d) => { err += d; });
  child.stdout.resume();
  const status = await new Promise((done) => child.on('close', done));
  assert.equal(status, 0, `cli ${args[0]} exited ${status}: ${err}`);
  const lines = readFileSync(out, 'utf8').split('\n').filter(Boolean).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]);
  return Object.fromEntries(lines);
}

const shape = (writes) => writes.map((w) => [w.method, w.path, w.body]);

for (const rel of fixtures) {
  test(`cli-parity: ${rel} writes equal the trace, per event`, async () => {
    const fixture = load(rel);
    const events = fixture.events ?? [{ ...fixture.event, result: fixture.result }];
    for (const e of events) assert.ok(!e.mutate && !e.replayApply && !fixture.command, 'cli-parity replays only before; extend the replay first');
    let traceFake;
    const trace = await runTrace(fixture, { onFake: (f) => { traceFake = f; } });
    const runs = fixture.events ? trace.runs : [{ event: events[0].name, steps: trace.steps, summary: trace.summary }];

    const state = structuredClone(fixture.state);
    state.botLogin = BOT;   // as runTrace does: without it the duplicate check misses the bot's own comments
    const server = await startFakeServer(state);
    const dir = mkdtempSync(join(tmpdir(), 'cli-parity-'));
    let offset = 0;
    let total = 0;
    try {
      for (const [i, ev] of events.entries()) {
        for (const m of ev.before ?? []) applyBefore(server.fake.state, server.fake, m);
        const start = server.fake.log.writes.length;
        writeFileSync(join(dir, 'event.json'), JSON.stringify(ev.payload));
        const routed = await cli(server.url, dir, ['route', '--event', ev.name, '--payload', join(dir, 'event.json')]);
        const wake = JSON.parse(routed.wake ?? '[]');
        const run = runs[i];
        assert.ok(!run.steps.some((s) => s.rejection?.reason === 'pause variable missing'), `${rel} ${ev.name}: the fixture loaded without the pause seed`);
        const traceWake = run.steps.find((s) => s.step === 'route')?.wake.map((w) => w.agent) ?? [];
        assert.deepEqual(wake.map((w) => w.agent), traceWake, `${ev.name}: wake agents`);
        const admit = run.steps.find((s) => s.step === 'admit');
        if (admit?.ok === false) assert.equal(routed.rejected, admit.rejection.code, `${ev.name}: admit rejection`);
        if (wake.length && ev.result != null) {
          writeFileSync(join(dir, 'result.json'), JSON.stringify(ev.result));
          await cli(server.url, dir, ['apply', '--wake', JSON.stringify(wake[0]), '--result', join(dir, 'result.json')]);
        }
        const cliWrites = server.fake.log.writes.slice(start);
        const expected = traceFake.log.writes.slice(offset, offset + run.summary.forwarded);
        offset += run.summary.forwarded;
        total += cliWrites.length;
        assert.deepEqual(shape(cliWrites), shape(expected), `${rel} ${ev.name}: writes`);
        assert.equal(cliWrites.length, run.summary.forwarded, `${ev.name}: forwarded`);
      }
      if (!ZERO_WRITES.has(rel)) assert.ok(total > 0, `${rel}: a parity pass that compares nothing proves nothing`);
      console.log(`cli-parity ${rel}: ${total} writes, trace forwarded ${trace.summary.forwarded}`);
    } finally {
      await server.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

/** Admission is before every route read and write: the loopback fake sees nothing and the CLI says why. */
async function admissionRefuses(event, payload) {
  const server = await startFakeServer(structuredClone(load('traces/triage-opted-in.json').state));
  const dir = mkdtempSync(join(tmpdir(), 'cli-admit-'));
  try {
    writeFileSync(join(dir, 'event.json'), JSON.stringify(payload));
    const routed = await cli(server.url, dir, ['route', '--event', event, '--payload', join(dir, 'event.json')]);
    assert.equal(routed.rejected, 'UNSUPPORTED_ROUTE');
    assert.equal(routed.wake, '[]');
    assert.deepEqual([server.fake.log.reads.length, server.fake.log.writes.length], [0, 0]);
  } finally {
    await server.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

const maintainer = { login: 'fixture-maintainer', type: 'User' };
test('admission refuses issue_comment before any route read', () => admissionRefuses('issue_comment', {
  action: 'created', sender: maintainer, comment: { id: 55, body: 'a plain comment', user: maintainer }, issue: { number: 12, labels: [{ name: 'factory:opt-in' }] },
}));
test('admission refuses workflow_run before any route read', () => admissionRefuses('workflow_run', { action: 'completed', sender: maintainer, workflow_run: { id: 1, pull_requests: [] } }));
