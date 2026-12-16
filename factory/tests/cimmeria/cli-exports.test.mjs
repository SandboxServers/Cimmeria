// The CLI split (L3) must keep every export of the donor cli.mjs, and the GitHub client must
// stay swappable through one seam.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import * as cli from '../../cli.mjs';
import { ghClient, setTransportFactory } from '../../commands/shared.mjs';

const DONOR_EXPORTS = [
  'COMMANDS', 'SPEC_READERS', 'amendmentsFor', 'applyAudit', 'applyVerify', 'closeDocsDuplicates',
  'closeHooks', 'cmdApply', 'cmdReady', 'cmdRun', 'compactWindow', 'dispatchAudit', 'dispatchPrNumber',
  'docsFacts', 'docsPushRefusal', 'extractStructured', 'finishRun', 'infraRetryPr', 'openDocsPrNumber',
  'pushBundle', 'recordPackage', 'resumeImplementer', 'reviewScope', 'roundRecordEffects', 'routeComment',
  'runArgs', 'runReviewMode', 'staleReason', 'storeRoundRecord', 'telemetry',
];

test('cli.mjs still exports the 30 donor names', () => {
  assert.equal(DONOR_EXPORTS.length, 30);
  for (const name of DONOR_EXPORTS) assert.ok(name in cli, `cli.mjs lost export ${name}`);
});

test('setTransportFactory is the seam under the guard: mode off refuses before the factory runs', () => {
  const saved = process.env.FACTORY_MODE;
  let calls = 0;
  delete process.env.FACTORY_MODE;
  try {
    setTransportFactory(() => { calls++; return { fake: true }; });
    assert.throws(() => ghClient(), (e) => e.code === 'MODE_OFF');
    assert.equal(calls, 0);
  } finally {
    setTransportFactory(null);
    if (saved !== undefined) process.env.FACTORY_MODE = saved;
  }
});

test('every command module imports the seam symbols it calls', () => {
  const dir = new URL('../../', import.meta.url);
  for (const file of ['cli.mjs', ...['route', 'run', 'apply', 'record', 'branch', 'misc', 'republish', 'infra-escape'].map((m) => `commands/${m}.mjs`)]) {
    const src = readFileSync(new URL(file, dir), 'utf8');
    if (!/\bghClient\(/.test(src)) continue;
    assert.match(src, /^import \{[^}]*\bghClient\b[^}]*\} from '(\.\/commands|\.)\/shared\.mjs';$/m, `${file} calls ghClient() without importing it`);
  }
});

// The donor's COMMANDS keys minus the 4 capture-* commands the factory drops, plus the Cimmeria trace command (FR-22).
const COMMAND_KEYS = [
  'escape', 'route', 'decompose', 'republish', 'run', 'apply', 'checkpoint', 'checkpoint-resolve', 'checkpoint-pointer',
  'bundle', 'push', 'dispatch', 'labels', 'scope', 'scorecard', 'finalize', 'finish', 'ready', 'dependency-probe',
  'reconcile', 'infra', 'trace',
];

test('COMMANDS has exactly the donor keys minus the capture-* commands', () => {
  assert.deepEqual(Object.keys(cli.COMMANDS).sort(), [...COMMAND_KEYS].sort());
  assert.ok(!Object.keys(cli.COMMANDS).some((k) => k.startsWith('capture-')));
});

test('an unknown subcommand exits non-zero', () => {
  const r = spawnSync(process.execPath, ['--import', './factory/tests/setup.mjs', 'factory/cli.mjs', 'nosuch'], { encoding: 'utf8' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /usage: factory\/cli\.mjs/);
});

test('--commands lists the subcommand names, one per line', () => {
  const out = execFileSync(process.execPath, ['--import', './factory/tests/setup.mjs', 'factory/cli.mjs', '--commands'], { encoding: 'utf8' });
  assert.deepEqual(out.trim().split('\n').sort(), [...COMMAND_KEYS].sort());
});