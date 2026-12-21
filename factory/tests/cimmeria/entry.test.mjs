// FR-30: one entry pipeline for every command. enforceEntry gates each COMMANDS key by its § C12 class,
// runEntry runs the gate before any command code, and ghClient() puts the guard under every transport.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as cli from '../../cli.mjs';
import { routeGate, runEntry } from '../../cimmeria/entry.mjs';
import { approvalRecord } from '../../cimmeria/approval.mjs';
import { enforceEntry, loadPolicy } from '../../cimmeria/policy.mjs';
import { ghClient, setSubject, setTransportFactory } from '../../commands/shared.mjs';
import POLICY_JSON from '../../cimmeria/policy.json' with { type: 'json' };

const OPT_IN_EVENTS = [{ event: 'labeled', id: 101, label: { name: 'factory:opt-in' }, created_at: '2026-12-01T00:00:00Z', actor: { login: 'fixture-maintainer' } }];
const TRIAGE = { FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' };
// The stub reads: the opt-in label for the issue, and an admin role for the approver's permission lookup (FR-34.2).
// FR-45: paged lists now go through req, so a list path answers with the list the old paged stub returned.
const grantRead = (p) => {
  if (/actions\/variables\/FACTORY_PAUSED/.test(p)) return { value: '0' };
  if (/\/(events|comments)(\?|$)/.test(p)) return OPT_IN_EVENTS;
  return /\/permission$/.test(p) ? { role_name: 'admin' } : { labels: [{ name: 'factory:opt-in' }] };
};
// The approval record route stamps for this stub issue (no body), under the triage policy.
const stampedApproval = () => approvalRecord({}, 'triage', loadPolicy(TRIAGE));
const LOCAL = ['trace', 'scope', 'escape', 'infra'];
const PILOT_ONLY = ['decompose', 'checkpoint', 'checkpoint-pointer', 'bundle', 'dispatch', 'labels', 'scorecard', 'ready', 'reconcile'];
const GATED = ['route', 'run', 'apply', 'finalize', 'finish'];
const DENIED = ['push', 'republish', 'checkpoint-resolve', 'dependency-probe'];

// Runs runEntry with a spy command and a temp GITHUB_OUTPUT file; console.error is captured.
async function runCase(name, env, a = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'fr30-entry-'));
  const out = join(dir, 'output.txt');
  writeFileSync(out, '');
  const savedOut = process.env.GITHUB_OUTPUT;
  const origErr = console.error;
  const err = [];
  const spy = { calls: 0 };
  process.env.GITHUB_OUTPUT = out;
  console.error = (...x) => err.push(x.join(' '));
  try {
    await runEntry(name, () => { spy.calls++; }, a, env);
  } finally {
    console.error = origErr;
    if (savedOut === undefined) delete process.env.GITHUB_OUTPUT; else process.env.GITHUB_OUTPUT = savedOut;
  }
  const lines = readFileSync(out, 'utf8').split('\n').filter(Boolean);
  const outputs = Object.fromEntries(lines.map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
  return { calls: spy.calls, outputs, err: err.join('\n') };
}

test('every COMMANDS key is in exactly one § C12 class, and the classes hold exactly the 22 keys', () => {
  const classes = loadPolicy({}).commands;
  const listed = [...LOCAL, ...GATED, ...PILOT_ONLY, ...DENIED];
  assert.deepEqual(Object.keys(classes).sort(), ['denied', 'local', 'pilot', 'triage']);
  assert.equal(listed.length, 22);
  assert.equal(new Set(listed).size, 22);
  assert.deepEqual([...classes.local].sort(), [...LOCAL].sort());
  assert.deepEqual([...classes.triage].sort(), [...GATED].sort());
  assert.deepEqual([...classes.pilot].sort(), [...PILOT_ONLY].sort());
  assert.deepEqual([...classes.denied].sort(), [...DENIED].sort());
  assert.deepEqual(Object.keys(cli.COMMANDS).sort(), [...listed].sort());
});

test('mode off: the gated commands are refused and never run; local commands run', async () => {
  for (const name of ['route', 'run', 'apply', 'finalize', 'ready']) {
    const r = await runCase(name, {});
    assert.equal(r.outputs.rejected, 'MODE_OFF', name);
    assert.equal(r.calls, 0, `${name} ran in mode off`);
  }
  for (const name of LOCAL) {
    const r = await runCase(name, {});
    assert.equal(r.outputs.rejected, undefined, name);
    assert.equal(r.calls, 1, `${name} did not run in mode off`);
  }
  const dry = await runCase('apply', {}, { 'dry-run': true });
  assert.equal(dry.outputs.rejected, undefined);
  assert.equal(dry.calls, 1);
});

test('paused triage: the same set is refused with PAUSED and the local set still runs', async () => {
  const paused = { ...TRIAGE, FACTORY_PAUSED: '1' };
  for (const name of ['route', 'run', 'apply', 'finalize', 'ready']) {
    const r = await runCase(name, paused);
    assert.equal(r.outputs.rejected, 'PAUSED', name);
    assert.equal(r.calls, 0, `${name} ran while paused`);
  }
  for (const name of LOCAL) assert.equal((await runCase(name, paused)).calls, 1, name);
});

test('triage: a pilot-only command is UNSUPPORTED_COMMAND, and route is allowed by the gate', async () => {
  const ready = await runCase('ready', TRIAGE);
  assert.equal(ready.outputs.rejected, 'UNSUPPORTED_COMMAND');
  assert.equal(ready.calls, 0);
  assert.deepEqual(enforceEntry('route', loadPolicy(TRIAGE)), { proceed: true });
  assert.deepEqual(enforceEntry('run', loadPolicy(TRIAGE)), { proceed: true });
});

test('pilot-class commands proceed only in pilot; triage-class commands proceed in shadow', () => {
  const pilot = loadPolicy({ FACTORY_MODE: 'pilot', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' }, { ...POLICY_JSON, pilot: { enabled: true, ops: [] } });
  assert.equal(pilot.mode, 'pilot');
  for (const name of [...PILOT_ONLY, ...GATED]) assert.deepEqual(enforceEntry(name, pilot), { proceed: true }, name);
  const shadow = loadPolicy({ FACTORY_MODE: 'shadow', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' });
  for (const name of PILOT_ONLY) assert.equal(enforceEntry(name, shadow).rejection.code, 'UNSUPPORTED_COMMAND', name);
  for (const name of GATED) assert.deepEqual(enforceEntry(name, shadow), { proceed: true }, name);
});

test('denied commands are UNSUPPORTED_COMMAND in every mode, local or not', () => {
  for (const mode of ['off', 'shadow', 'triage', 'pilot']) {
    for (const name of DENIED) {
      assert.equal(enforceEntry(name, loadPolicy({ FACTORY_MODE: mode, FACTORY_BOT_LOGIN: 'x' })).rejection.code, 'UNSUPPORTED_COMMAND', `${mode} ${name}`);
    }
  }
});

test('FACTORY_MODE=triage without FACTORY_BOT_LOGIN behaves as off and stderr names the missing login', async () => {
  const r = await runCase('run', { FACTORY_MODE: 'triage' });
  assert.equal(r.outputs.rejected, 'MODE_OFF');
  assert.equal(r.calls, 0);
  assert.match(r.err, /factory rejected MODE_OFF: .*FACTORY_BOT_LOGIN is not set/);
  assert.equal((await runCase('trace', { FACTORY_MODE: 'triage' })).calls, 1);
});

test('ghClient with a transport factory in triage is guarded: a write to another issue is refused and logs nothing', async () => {
  const saved = { m: process.env.FACTORY_MODE, b: process.env.FACTORY_BOT_LOGIN };
  const sent = [];
  const raw = { repo: 'fixture-owner/fixture-repo', req: async (m, p) => { sent.push([m, p]); return {}; } };
  Object.assign(process.env, { FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' });
  setTransportFactory(() => raw);
  setSubject({ number: 2, generation: null });
  try {
    const gh = ghClient();
    assert.notEqual(gh, raw, 'the factory result must come back under the guard');
    await assert.rejects(gh.req('POST', '/repos/fixture-owner/fixture-repo/issues/9/comments', { body: 'x' }), { code: 'OP_NOT_ALLOWED' });
    assert.deepEqual(sent, []);
  } finally {
    setTransportFactory(null);
    setSubject(null);
    if (saved.m === undefined) delete process.env.FACTORY_MODE; else process.env.FACTORY_MODE = saved.m;
    if (saved.b === undefined) delete process.env.FACTORY_BOT_LOGIN; else process.env.FACTORY_BOT_LOGIN = saved.b;
  }
});

test('a triage-class command binds the guard to its wake\'s subject', async () => {
  const saved = { m: process.env.FACTORY_MODE, b: process.env.FACTORY_BOT_LOGIN, o: process.env.GITHUB_OUTPUT };
  const origErr = console.error;
  const dir = mkdtempSync(join(tmpdir(), 'fr30-wake-'));
  const out = join(dir, 'output.txt');
  writeFileSync(out, '');
  const sent = [];
  // The live check (FR-31) reads the opt-in label and the event log before a write: reads answer, writes are recorded.
  const raw = {
    repo: 'fixture-owner/fixture-repo',
    req: async (m, p) => { if (m === 'GET') return grantRead(p); sent.push([m, p]); return {}; },
    paged: async () => OPT_IN_EVENTS,
  };
  let ran = false;
  Object.assign(process.env, TRIAGE, { GITHUB_OUTPUT: out });
  console.error = () => {};
  setTransportFactory(() => raw);
  const cmd = async () => {
    ran = true;
    const gh = ghClient();
    await gh.req('POST', '/repos/fixture-owner/fixture-repo/issues/91/comments', { body: 'x' });
    await assert.rejects(gh.req('POST', '/repos/fixture-owner/fixture-repo/issues/92/comments', { body: 'x' }));
  };
  try {
    const wake = JSON.stringify({ agent: 'triage', subject: { type: 'issue', number: 91, generation: { id: 101 }, approval: stampedApproval() } });
    await runEntry('finalize', cmd, { wake }, TRIAGE);
    assert.equal(ran, true);
    assert.deepEqual(sent, [['POST', '/repos/fixture-owner/fixture-repo/issues/91/comments']]);
  } finally {
    console.error = origErr;
    setTransportFactory(null);
    setSubject(null);
    for (const [k, v] of [['FACTORY_MODE', saved.m], ['FACTORY_BOT_LOGIN', saved.b], ['GITHUB_OUTPUT', saved.o]]) {
      if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
  }
});

test('the route gate stamps the admitted generation on wakes for the admitted issue', () => {
  const policy = loadPolicy(TRIAGE);
  const out = routeGate(policy, { type: 'issue', number: 7, generation: { id: 42 } })({
    wake: [{ agent: 'triage', subject: { type: 'issue', number: 7 } }, { agent: 'triage', subject: { type: 'issue', number: 8 } }],
  });
  assert.equal(out.wake[0].subject.generation.id, 42);
  assert.equal(out.wake[1].subject.generation, undefined);
});

test('a triage client re-checks the live state before every write', async () => {
  const saved = { m: process.env.FACTORY_MODE, b: process.env.FACTORY_BOT_LOGIN };
  const sent = [];
  let paused = false;
  const raw = {
    repo: 'fixture-owner/fixture-repo',
    req: async (m, p) => {
      if (m === 'GET') {
        if (/actions\/variables\/FACTORY_PAUSED/.test(p)) return { value: paused ? '1' : '0' };
        if (/actions\/variables/.test(p)) throw new Error(`GET ${p} -> 404: Not Found`);
        return grantRead(p);
      }
      sent.push([m, p]);
      return {};
    },
    paged: async () => OPT_IN_EVENTS,
  };
  Object.assign(process.env, TRIAGE);
  setTransportFactory(() => raw);
  setSubject({ type: 'issue', number: 91, generation: { id: 101 }, approval: stampedApproval() });
  try {
    const gh = ghClient();
    await gh.req('POST', '/repos/fixture-owner/fixture-repo/issues/91/comments', { body: 'x' });
    paused = true;
    await assert.rejects(gh.req('POST', '/repos/fixture-owner/fixture-repo/issues/91/comments', { body: 'y' }), { code: 'PAUSED' });
    assert.equal(sent.length, 1);
  } finally {
    setTransportFactory(null);
    setSubject(null);
    if (saved.m === undefined) delete process.env.FACTORY_MODE; else process.env.FACTORY_MODE = saved.m;
    if (saved.b === undefined) delete process.env.FACTORY_BOT_LOGIN; else process.env.FACTORY_BOT_LOGIN = saved.b;
  }
});

test('ghClient in mode off throws MODE_OFF and the transport factory is never called', () => {
  const saved = process.env.FACTORY_MODE;
  let calls = 0;
  delete process.env.FACTORY_MODE;
  setTransportFactory(() => { calls++; return { repo: 'x/y' }; });
  try {
    assert.throws(() => ghClient(), (e) => e.code === 'MODE_OFF');
    assert.equal(calls, 0);
  } finally {
    setTransportFactory(null);
    if (saved === undefined) delete process.env.FACTORY_MODE; else process.env.FACTORY_MODE = saved;
  }
});

// D-FW41: `run` takes the stage's model and effort from the repo variable, then the wake, then the default.
test('run takes the triage effort from FACTORY_EFFORT_TRIAGE and the model from the default', async () => {
  const a = { wake: JSON.stringify({ agent: 'triage' }) };
  try {
    await runCase('run', { ...TRIAGE, FACTORY_EFFORT_TRIAGE: 'max' }, a);
    assert.equal(a.model, 'haiku');
    assert.equal(a.effort, 'max');
  } finally {
    setSubject(null);
  }
});

test('run keeps a CLI effort over the stage default', async () => {
  const a = { wake: JSON.stringify({ agent: 'triage' }), effort: 'low' };
  try {
    await runCase('run', TRIAGE, a);
    assert.equal(a.effort, 'low');
  } finally {
    setSubject(null);
  }
});

test('run: the repo variable beats the wake model', async () => {
  const a = { wake: JSON.stringify({ agent: 'triage', model: 'sonnet' }) };
  try {
    await runCase('run', { ...TRIAGE, FACTORY_MODEL_TRIAGE: 'opus' }, a);
    assert.equal(a.model, 'opus');
  } finally {
    setSubject(null);
  }
});

test('a command other than run leaves the model unset', async () => {
  const a = { wake: JSON.stringify({ agent: 'triage' }) };
  try {
    await runCase('finalize', { ...TRIAGE, FACTORY_MODEL_TRIAGE: 'opus' }, a);
    assert.equal(a.model, undefined);
  } finally {
    setSubject(null);
  }
});
