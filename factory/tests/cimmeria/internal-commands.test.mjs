// FR-35: tests of the internal commands that can run in R1, and the map from every pilot-only skip to its stand-ins.
// Pilot cannot run in R1; see worknotes/FR-35.md (docs/analysis/factory-replacement). pilot.enabled is false and
// pilot.ops is empty, so there is no in-process pilot test and no policy seam. Lifting the L4 skips is an R4 entry condition.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { admit, loadPolicy } from '../../cimmeria/policy.mjs';
import { routeGate, runEntry } from '../../cimmeria/entry.mjs';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';
import { approvalState } from '../../cimmeria/lifecycle.mjs';
import { approvalRecord } from '../../cimmeria/approval.mjs';
import { formatClaim } from '../../cimmeria/claim.mjs';
import { FUTURE } from './review2-helpers.mjs';
import { setTransportFactory, setSubject, setRouteGate } from '../../commands/shared.mjs';
import { cmdRoute } from '../../commands/route.mjs';
import { cmdApply } from '../../commands/apply.mjs';
import { fixedMarker } from '../../lib/nits.mjs';

const TESTS = fileURLToPath(new URL('..', import.meta.url));
const FACTORY = fileURLToPath(new URL('../..', import.meta.url));
const TRIAGE_ENV = { FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' };
const fixture = () => JSON.parse(readFileSync(join(TESTS, 'fixtures/cimmeria/traces/triage-opted-in.json'), 'utf8'));
const maintainer = { login: 'fixture-maintainer', type: 'User' };

test('outside pilot, admission refuses a merged pull request and a synchronize before any read', async () => {
  const gh = new Proxy({}, { get: () => () => { throw new Error('admission must not read'); } });
  const policy = loadPolicy(TRIAGE_ENV);
  const pr = { number: 7, merged: true, head: { ref: 'factory/nits-x', repo: { fork: false } } };
  for (const action of ['closed', 'synchronize']) {
    const v = await admit({ event: 'pull_request', payload: { action, sender: maintainer, pull_request: pr } }, policy, gh);
    assert.equal(v.rejection?.code, 'UNSUPPORTED_ROUTE', action);
    assert.match(v.rejection.reason, /is not a triage event/, action);
  }
});

test('outside pilot, route does not tick a merged nit sweep', async () => {
  const keys = Object.keys(TRIAGE_ENV).concat('GITHUB_OUTPUT');
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  const dir = mkdtempSync(join(tmpdir(), 'fr35-sweep-'));
  const calls = [];
  try {
    Object.assign(process.env, TRIAGE_ENV, { GITHUB_OUTPUT: join(dir, 'output') });
    writeFileSync(join(dir, 'output'), '');
    const repoName = 'fixture/repo';
    const pull_request = { number: 31, merged: true, state: 'closed', body: `Fixes nits.\n${fixedMarker(['0123456789ab'])}`, user: { login: TRIAGE_ENV.FACTORY_BOT_LOGIN, type: 'Bot' },
      head: { ref: 'factory/nits-x', sha: 'a'.repeat(40), repo: { full_name: repoName, fork: false } }, base: { ref: 'main', sha: 'b'.repeat(40) } };
    writeFileSync(join(dir, 'event.json'), JSON.stringify({ action: 'closed', sender: maintainer, repository: { full_name: repoName }, pull_request }));
    const fake = createFakeGitHub(structuredClone(fixture().state));
    const rec = (name) => (...args) => { calls.push(`${name} ${String(args[0])} ${String(args[1] ?? '')}`.trim()); return Promise.resolve().then(() => fake[name](...args)).catch((e) => { if (/FakeGitHubMiss/.test(String(e))) return []; throw e; }); };
    setRouteGate(routeGate(loadPolicy(process.env), null));
    setTransportFactory(() => ({ repo: fake.repo, req: rec('req'), paged: rec('paged'), upload: rec('upload'), gql: rec('gql') }));
    await cmdRoute({ event: 'pull_request', payload: join(dir, 'event.json') });
    // settleSweep reads the bulk-fix issue (the nits label listing) before it writes; outside pilot nothing may name it.
    assert.deepEqual(calls.filter((c) => /issues\?|labels=|nits/i.test(c)), []);
  } finally {
    for (const k of keys) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
    setTransportFactory(null);
    setRouteGate(null);
    rmSync(dir, { recursive: true, force: true });
  }
});

test('outside pilot, a normal apply records disposition applied and publish ok and leaves the start comment', async () => {
  const f = fixture();
  const state = structuredClone(f.state);
  state.botLogin = TRIAGE_ENV.FACTORY_BOT_LOGIN;
  const fake = createFakeGitHub(state);
  const writes = [];
  const recorder = { repo: fake.repo, paged: fake.paged, upload: fake.upload, gql: fake.gql,
    req: (m, p, b) => { if (!['GET', 'HEAD'].includes(String(m).toUpperCase())) writes.push([m, p, b]); return fake.req(m, p, b); } };
  const dir = mkdtempSync(join(tmpdir(), 'fr35-apply-'));
  const saved = Object.fromEntries(Object.keys(TRIAGE_ENV).map((k) => [k, process.env[k]]));
  const origErr = console.error; const origLog = console.log;
  try {
    const policy = loadPolicy(TRIAGE_ENV);
    const st = await approvalState(fake, 12, policy);
    writeFileSync(join(dir, 'result.json'), JSON.stringify(f.result));
    writeFileSync(join(dir, 'run.json'), JSON.stringify({ agent: 'triage', model: 'haiku', hop: 1, run_id: 77, outcome: 'result', started_at: '2026-12-14T10:00:00Z', usage: {} }));
    // C25 (FR-47): the own live claim the route stamps (FR-33.3) is seeded through the fake, unrecorded.
    const approval = approvalRecord(st.issue, 'triage', policy);
    const marker = formatClaim({ gen: st.generation.id, agent: 'triage', attempt: 1, run: 'local', at: '2026-01-01T00:00:00.000Z', exp: FUTURE, input: approval.inputHash, state: 'claimed' });
    const made = await fake.req('POST', '/repos/{repo}/issues/12/comments', { body: `Factory execution claimed.\n${marker}` });
    const wake = JSON.stringify({ agent: 'triage', hop: 1, round: 0, start: 999, subject: { type: 'issue', number: 12, generation: { id: st.generation.id }, approval, claim: { id: made.id, attempt: 1 } } });
    Object.assign(process.env, TRIAGE_ENV);
    setTransportFactory(() => recorder);
    console.error = () => {}; console.log = () => {};
    await runEntry('apply', cmdApply, { wake, result: join(dir, 'result.json'), agent: 'triage' }, process.env);
    const run = JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8'));
    assert.equal(run.disposition, 'applied');
    assert.equal(run.publish, 'ok');
    assert.equal(run.outcome, 'result');
    assert.ok(writes.length > 0);
    assert.ok(!writes.some(([, p]) => /\/issues\/comments\/999/.test(p)), 'the start comment is left as it is');
    assert.ok(!writes.some(([, , b]) => JSON.stringify(b ?? '').includes('cimmeria-factory:scorecard')));
  } finally {
    console.error = origErr; console.log = origLog;
    setTransportFactory(null); setSubject(null);
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    rmSync(dir, { recursive: true, force: true });
  }
});

test('R1 ships pilot disabled with no pilot ops', () => {
  const data = JSON.parse(readFileSync(join(FACTORY, 'cimmeria/policy.json'), 'utf8'));
  assert.deepEqual(data.pilot, { enabled: false, ops: [] });
});

test('no production file names a test policy seam', () => {
  const hits = [];
  const walk = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (p === join(FACTORY, 'tests') || n === 'node_modules') continue;
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(mjs|json)$/.test(n) && readFileSync(p, 'utf8').includes('setTest' + 'Policy')) hits.push(relative(FACTORY, p).split(sep).join('/'));
    }
  };
  walk(FACTORY);
  assert.deepEqual(hits, []);
});

// ---- T6: coverage map. Paths are relative to factory/tests/; r4 is what R4 adds (not asserted). ----
const L4 = (f, n) => ({ f, n });
const SC = 'scorecard-recording.test.mjs';
const CP = 'checkpoint-pointer.test.mjs';
const SG = 'scorecard-gh.test.mjs';
const PL = 'cimmeria/pipeline.test.mjs';
const IC = 'cimmeria/internal-commands.test.mjs';
const CM = 'cimmeria/commands-matrix.test.mjs';
const REC = L4(SG, 'recordRun creates one quiet card, then updates it; a re-delivered run counts once');
const POINTER_STANDIN = L4(CP, 'a pointer is refused, with no request at all, when the capture refused or the manifest does not match this run');
const MATRIX = L4(CM, 'mode ${mode}: every command gets its typed rejection, or runs locally with no forbidden spawn');
const T1 = L4(IC, 'outside pilot, admission refuses a merged pull request and a synchronize before any read');
const T2 = L4(IC, 'outside pilot, route does not tick a merged nit sweep');
const T3 = L4(IC, 'outside pilot, a normal apply records disposition applied and publish ok and leaves the start comment');
const MAP = [
  { id: 'M1', skipped: [L4(SC, 'a stale head drops the result: disposition dropped with its reason, outcome stale, only the start comment is updated')],
    standIns: [L4('factory-3.test.mjs', 'results for a pull request that moved or closed are not applied'), L4(PL, 'cmdApply in triage sends exactly the writes trace sends'), REC],
    r4: 'cmdApply in pilot on a moved PR: one start-comment PATCH, dropped/stale, one card' },
  { id: 'M2', skipped: [L4(SC, 'a normal apply records disposition applied and publish ok')], standIns: [T3, REC],
    r4: 'pilot apply edits the start comment and records one card' },
  { id: 'M3', skipped: [L4(SC, 'a publish that fails part-way records the failed ops, writes the scorecard, and rethrows the original error')],
    standIns: [L4(PL, 'a partial failure records the ops that reached GitHub, not the planned ones converge dropped'), REC],
    r4: 'pilot partial failure writes the card before the rethrow' },
  { id: 'M4', skipped: [L4(CP, 'checkpoint-pointer posts the pointer through the API, with only reads and one comment write')],
    standIns: [L4(CP, 'postPointer posts one bot pointer for a kept checkpoint and writes nothing else'), MATRIX],
    r4: 'cmdCheckpointPointer in pilot posts one pointer' },
  { id: 'M5', skipped: [L4(CP, 'checkpoint-pointer with no manifest says so and writes nothing')], standIns: [POINTER_STANDIN, MATRIX],
    r4: 'pilot with no manifest writes nothing' },
  { id: 'M6', skipped: [], standIns: [L4('factory-nits.test.mjs', 'settleNits ticks only the keys a merged sweep fixed'), T1, T2],
    r4: 'route in pilot ticks a merged sweep' },
  { id: 'M7', skipped: [], standIns: [L4('merge-only.test.mjs', 'route: a merge-only synchronize wakes no one, carries the review to the new head and names the carried-from SHA'), T1],
    r4: 'route in pilot writes the carried statuses; triage writes none' },
];

/** The lines of file `f` (under factory/tests) that contain the quoted test name `n`. */
function linesNaming(f, n) {
  const text = readFileSync(join(TESTS, f), 'utf8').split('\n');
  return text.filter((l) => /\btest\(/.test(l) && (l.includes(`'${n}'`) || l.includes(`"${n}"`) || l.includes(`\`${n}\``) || l.includes(`'${n.replace(/'/g, "\\'")}'`)));
}

test('every pilot-only skip and F-41a map to passing stand-ins and an R4 test', () => {
  const bad = [];
  for (const row of MAP) {
    if (typeof row.r4 !== 'string' || !row.r4) bad.push(`${row.id}: no r4 entry`);
    if (!row.standIns.length) bad.push(`${row.id}: no stand-in`);
    for (const { f, n } of row.skipped) {
      const l = linesNaming(f, n);
      if (l.length !== 1) bad.push(`${row.id}: skipped "${n}" occurs ${l.length} times in ${f}`);
      else if (!l[0].includes("skip: 'L4:")) bad.push(`${row.id}: "${n}" is not skipped under L4`);
    }
    for (const { f, n } of row.standIns) {
      const l = linesNaming(f, n);
      if (l.length !== 1) bad.push(`${row.id}: stand-in "${n}" occurs ${l.length} times in ${f}`);
      else if (/skip:|todo/.test(l[0])) bad.push(`${row.id}: stand-in "${n}" is skipped or todo`);
    }
  }
  assert.deepEqual(bad, []);
});