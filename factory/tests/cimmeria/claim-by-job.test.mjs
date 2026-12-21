// D-FW47: in triage the admission job posts no claim when FACTORY_CLAIM_BY_JOB is `1`, and the claim job (unset) posts it.
// Removing the admission gate in entry.mjs makes the first case post the claim, so its write list is not empty.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { runEntry } from '../../cimmeria/entry.mjs';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';
import { setTransportFactory, setRouteGate, setSubject } from '../../commands/shared.mjs';
import { cmdRoute } from '../../commands/route.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const DIR = join(ROOT, 'factory/tests/fixtures/cimmeria/traces');

// In-process runEntry: the fake sits under the guard (FR-30), and process.env carries the triage policy that
// ghClient() reads, so an empty write log proves the route gate and the guard stopped the write.
async function routeCase(mutate, extraEnv = {}) {
  const base = JSON.parse(readFileSync(join(DIR, 'triage-opted-in.json'), 'utf8'));
  const state = structuredClone(base.state);
  const payload = structuredClone(base.event.payload);
  mutate(payload, state);
  const dir = mkdtempSync(join(tmpdir(), 'fr22-claim-'));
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
    await runEntry('route', cmdRoute, { event: 'issues', payload: payloadFile }, { FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]', ...extraEnv });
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

test('admission with FACTORY_CLAIM_BY_JOB=1 wakes triage and posts no claim', async () => {
  const r = await routeCase(() => {}, { FACTORY_CLAIM_BY_JOB: '1' });
  assert.equal(r.out.count, '1');
  const wake = JSON.parse(r.out.wake);
  assert.equal(wake.length, 1);
  assert.equal(wake[0].agent, 'triage');
  assert.deepEqual(r.fake.log.writes, []);
});

test('the claim job (FACTORY_CLAIM_BY_JOB unset) posts the claim', async () => {
  const r = await routeCase(() => {});
  assert.equal(r.out.count, '1');
  assert.equal(r.fake.log.writes.length, 1);
  assert.match(r.fake.log.writes[0].body.body, /cimmeria-factory:claim/);
});
