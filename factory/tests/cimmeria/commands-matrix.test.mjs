// FR-42: every COMMANDS key in every mode, run through the real CLI with the subprocess and fetch stubs.
// Each run gets a temp working directory, GITHUB_OUTPUT and stub log. Nothing reaches the network or runs gh,
// claude or pwsh; git is allowed (the stub returns no output for it).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as cli from '../../cli.mjs';
import POLICY_JSON from '../../cimmeria/policy.json' with { type: 'json' };

const FACTORY = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const CLI = join(FACTORY, 'cli.mjs');
const REGISTER = pathToFileURL(join(FACTORY, 'tests', 'cimmeria', 'stub', 'register.mjs')).href;
const SENTINEL = 'fixture-sentinel-token';
const KEYS = Object.keys(cli.COMMANDS);
const CLASS_OF = Object.fromEntries(Object.entries(POLICY_JSON.commands).flatMap(([cls, names]) => names.map((n) => [n, cls])));
const MODES = {
  off: {},
  'off (explicit)': { FACTORY_MODE: 'off' },
  'paused triage': { FACTORY_MODE: 'triage', FACTORY_PAUSED: '1' },
  triage: { FACTORY_MODE: 'triage' },
};

// The expected rejection of a non-local command in a mode. Denied commands are UNSUPPORTED_COMMAND in every mode (§ C12).
function expectedCode(name, mode) {
  const cls = CLASS_OF[name];
  if (cls === 'denied') return 'UNSUPPORTED_COMMAND';
  if (cls === 'local') return null;
  if (mode.startsWith('off')) return 'MODE_OFF';
  if (mode === 'paused triage') return 'PAUSED';
  return cls === 'pilot' ? 'UNSUPPORTED_COMMAND' : null;
}

// Runs one command with the stubs. Returns the exit status, stderr, GITHUB_OUTPUT outputs and the parsed stub log.
function runCommand(name, modeEnv) {
  const dir = mkdtempSync(join(tmpdir(), 'fr42-matrix-'));
  const out = join(dir, 'output.txt');
  const log = join(dir, 'stub.jsonl');
  writeFileSync(out, '');
  const base = { ...process.env };
  for (const k of ['FACTORY_MODE', 'FACTORY_PAUSED', 'GITHUB_API_URL', 'FACTORY_TEST_ORIGIN', 'GITHUB_TOKEN', 'GH_TOKEN', 'CLAUDE_BIN', 'NODE_TEST_CONTEXT']) delete base[k];
  const env = {
    ...base, ...modeEnv, GH_TOKEN: SENTINEL, FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]', CI: '1', GITHUB_REPOSITORY: 'fixture/cimmeria',
    GITHUB_OUTPUT: out, FACTORY_STUB_LOG: log,
  };
  // setup.mjs is not preloaded: it deletes FACTORY_MODE, FACTORY_PAUSED and GH_TOKEN, which the modes need.
  const r = spawnSync(process.execPath, ['--import', REGISTER, CLI, name], { cwd: dir, env, encoding: 'utf8' });
  const outputs = Object.fromEntries(readFileSync(out, 'utf8').split('\n').filter(Boolean).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
  const lines = existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
  return { status: r.status, stderr: r.stderr, outputs, lines };
}

const isClaude = (line) => line.kind === 'spawn' && basename(line.cmd).replace(/\.exe$/i, '') === 'claude';
const isForbiddenSpawn = (line) => line.kind === 'spawn' && ['gh', 'claude', 'pwsh'].includes(basename(line.cmd).replace(/\.exe$/i, ''));

test('the class table in policy.json lists exactly the 22 COMMANDS keys', () => {
  assert.equal(KEYS.length, 22);
  assert.equal(Object.values(POLICY_JSON.commands).flat().length, 22, 'no key in two classes');
  assert.deepEqual(POLICY_JSON.commands.denied, ['push', 'republish', 'checkpoint-resolve', 'dependency-probe']);
  assert.deepEqual(POLICY_JSON.commands.local, ['trace', 'scope', 'escape', 'infra']);
  assert.deepEqual(Object.keys(CLASS_OF).sort(), [...KEYS].sort());
});

for (const [mode, modeEnv] of Object.entries(MODES)) {
  test(`mode ${mode}: every command gets its typed rejection, or runs locally with no forbidden spawn`, () => {
    for (const name of KEYS) {
      const r = runCommand(name, modeEnv);
      const code = expectedCode(name, mode);
      if (code) {
        assert.equal(r.status, 0, `${name} exit`);
        assert.equal(r.outputs.rejected, code, `${name} rejected`);
        assert.match(r.stderr, new RegExp(`factory rejected ${code}: `), `${name} stderr`);
        assert.deepEqual(r.lines, [], `${name} stub log`);
      } else if (CLASS_OF[name] === 'local') {
        assert.equal(r.lines.filter(isForbiddenSpawn).length, 0, `${name} spawn`);
        assert.equal(r.lines.filter((l) => l.kind === 'fetch').length, 0, `${name} fetch`);
      }
      // No command reaches a claude spawn in this matrix; run.mjs's use of agentEnv is proved in agent-env.test.mjs.
      assert.equal(r.lines.filter(isClaude).filter((l) => l.sentinel).length, 0, `${name} claude sentinel`);
    }
  });
}
