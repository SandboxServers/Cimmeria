// Shared helpers for the review-2 probe tests (FR-33.2, FR-41.2, FR-33.3): the fixture, the CLI and flow runners, and the
// route and run session. Moved unchanged from review2-probes.test.mjs; the name without .test keeps it out of the test glob.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync, mkdtempSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { startFakeServer } from './fake-server.mjs';
import { approvalRecord } from '../../cimmeria/approval.mjs';
import { approvalState } from '../../cimmeria/lifecycle.mjs';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { formatClaim } from '../../cimmeria/claim.mjs';
import { seedUnpaused } from './pause-seed.mjs';

export const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
export const FIX = join(ROOT, 'factory/tests/fixtures/cimmeria');
export const BOT = 'cimmeria-factory[bot]';
export const fixture = JSON.parse(readFileSync(join(FIX, 'traces/triage-opted-in.json'), 'utf8'));
export const load = (name) => seedUnpaused(JSON.parse(readFileSync(join(FIX, 'publish', `${name}.json`), 'utf8')), `publish/${name}`);
export const applyStep = (t) => t.runs[0].steps.find((s) => s.step === 'apply');

/** The fixture's state, cloned, with the bot login set as runTrace does. */
export function freshState(mutate) {
  const state = structuredClone(fixture.state);
  state.botLogin = BOT;
  mutate?.(state);
  return state;
}

/**
 * One CLI invocation with explicit env and a fresh GITHUB_OUTPUT (as cli-parity). Returns the parsed output lines.
 * `status` is asserted 0; a refused route still exits 0 and says `rejected=<code>`.
 */
export async function cli(url, dir, args, exitOk = [0], { stub = false, env: extra = {} } = {}) {
  const out = join(dir, `output-${Math.random().toString(36).slice(2)}`);
  writeFileSync(out, '');
  const env = {
    PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, GITHUB_API_URL: url, FACTORY_TEST_ORIGIN: url,
    GH_TOKEN: 'fixture-sentinel-token', FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT, GITHUB_REPOSITORY: 'fixture/cimmeria', GITHUB_OUTPUT: out,
  };
  // stub: spawns (claude, git) are recorded, not run, and fetch stays real so the loopback fake answers (FR-41.2).
  if (stub) Object.assign(env, { FACTORY_STUB_FETCH: '0', FACTORY_STUB_LOG: join(dir, 'stub.jsonl') });
  Object.assign(env, extra);
  const nodeArgs = stub ? ['--import', pathToFileURL(join(ROOT, 'factory/tests/cimmeria/stub/register.mjs')).href] : [];
  const child = spawn(process.execPath, [...nodeArgs, 'factory/cli.mjs', ...args], { cwd: ROOT, env });
  let err = '';
  child.stderr.on('data', (d) => { err += d; });
  child.stdout.resume();
  const status = await new Promise((done) => child.on('close', done));
  assert.ok(exitOk.includes(status), `cli ${args[0]} exited ${status}: ${err}`);
  const lines = readFileSync(out, 'utf8').split('\n').filter(Boolean).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]);
  return { ...Object.fromEntries(lines), stderr: err, exitStatus: status };
}

/**
 * Runs `route` for `event`, then `apply` with `result` when route woke an agent. `pause` sets FACTORY_PAUSED after route
 * and before apply; `replay` runs the same apply again. Returns the fake's totals and each CLI call's own requests.
 */
export async function flow(state, { event = fixture.event, result = fixture.result, pause = false, replay = false } = {}) {
  const server = await startFakeServer(state);
  const { fake } = server;
  const dir = mkdtempSync(join(tmpdir(), 'review2-probes-'));
  const calls = [];
  // apply exits 1 when the publication refuses (PAUSED, STALE_APPROVAL): a refusal is a result here, not a failure.
  const call = async (args, exitOk) => {
    const r0 = fake.log.reads.length;
    const w0 = fake.log.writes.length;
    const out = await cli(server.url, dir, args, exitOk);
    calls.push({ reads: fake.log.reads.slice(r0), writes: fake.log.writes.slice(w0), stderr: out.stderr });
    return out;
  };
  try {
    writeFileSync(join(dir, 'event.json'), JSON.stringify(event.payload));
    const routed = await call(['route', '--event', event.name, '--payload', join(dir, 'event.json')]);
    const wake = JSON.parse(routed.wake ?? '[]');
    if (pause) fake.state.variables = { ...fake.state.variables, FACTORY_PAUSED: '1' };
    if (wake.length && result) {
      writeFileSync(join(dir, 'result.json'), JSON.stringify(result));
      const applyArgs = ['apply', '--wake', JSON.stringify(wake[0]), '--result', join(dir, 'result.json')];
      await call(applyArgs, [0, 1]);
      if (replay) await call(applyArgs, [0, 1]);
    }
    return { routed, calls, reads: fake.log.reads.length, writes: fake.log.writes.length };
  } finally {
    await server.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

export const isClaudeLine = (l) => l.kind === 'spawn' && /(^|[\\/])claude(\.exe)?$/i.test(l.cmd);

/**
 * A route and run session over one loopback fake. `route()` wakes the first agent; `run()` spawns the real `run` command with
 * the spawn stub and returns its outputs, stop.json reason and the model-call lines of the stub log.
 */
export async function session(state, env = {}) {
  const server = await startFakeServer(state);
  const dir = mkdtempSync(join(tmpdir(), 'review2-pause-'));
  const s = { fake: server.fake, dir, env, url: server.url };
  s.route = async () => {
    writeFileSync(join(dir, 'event.json'), JSON.stringify(fixture.event.payload));
    const routed = await cli(server.url, dir, ['route', '--event', fixture.event.name, '--payload', join(dir, 'event.json')], [0], { env: s.env });
    s.wake = JSON.parse(routed.wake ?? '[]');
    return routed;
  };
  s.run = async (extra = []) => {
    const out = await cli(server.url, dir, ['run', '--wake', JSON.stringify(s.wake[0]), '--out', join(dir, 'result.json'), '--transcript-dir', join(dir, 't'), ...extra], [0, 1], { stub: true, env: s.env });
    const stopFile = join(dir, 'stop.json');
    const log = existsSync(join(dir, 'stub.jsonl')) ? readFileSync(join(dir, 'stub.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
    return { out, stop: existsSync(stopFile) ? JSON.parse(readFileSync(stopFile, 'utf8')).reason : null, models: log.filter(isClaudeLine).length };
  };
  s.apply = (result) => {
    if (result !== undefined) writeFileSync(join(dir, 'result.json'), JSON.stringify(result));
    return cli(server.url, dir, ['apply', '--wake', JSON.stringify(s.wake[0]), '--result', join(dir, 'result.json')], [0, 1], { env: s.env });
  };
  s.close = async () => { await server.close(); rmSync(dir, { recursive: true, force: true }); };
  return s;
}

export const claimComment = (id, gen, state, exp, input = '0123456789abcdef') => ({
  id, user: { login: BOT, type: 'Bot' },
  body: formatClaim({ gen, agent: 'triage', attempt: 1, run: 'local', at: '2026-01-01T00:00:00.000Z', exp, input, state }),
});
export const FUTURE = '2999-01-01T00:00:00.000Z';
export const PAST = '2020-01-01T00:00:00.000Z';
/** The approval generation id of the fixture issue, read as admission reads it. */
export async function generationId() {
  const policy = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
  return (await approvalState(createFakeGitHub(freshState()), 12, policy)).generation.id;
}
/** The input hash of the fixture issue's approval, as a claim records it (FR-33.5 D-FR28). */
export async function fixtureInput() {
  const policy = loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: BOT });
  return approvalRecord((await approvalState(createFakeGitHub(freshState()), 12, policy)).issue, 'triage', policy).inputHash;
}
