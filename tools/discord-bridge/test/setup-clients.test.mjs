import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  SERVER_NAME,
  nodeVersion,
  readClaudeEntry,
  registerClaude,
} from '../setup-clients.mjs';

const LAUNCH = { command: 'node', args: ['mcp.mjs'] };
const PREVIOUS = { type: 'stdio', command: 'old-node', args: ['old-mcp.mjs'], env: {} };

/**
 * A fake client CLI: every call is recorded. The first `mcp add` fails when `failAdd` is true;
 * every other call succeeds.
 */
function fakeRun(failAdd) {
  const calls = [];
  let adds = 0;
  const run = (_executable, args) => {
    calls.push(args);
    const failed = failAdd && args[1] === 'add' && ++adds === 1;
    return { status: failed ? 1 : 0, stdout: '', stderr: failed ? 'timed out' : '', error: undefined };
  };
  return { calls, run };
}

test('a failed add puts the previous Claude entry back', () => {
  const { calls, run } = fakeRun(true);
  const result = registerClaude('claude', LAUNCH, { run, readEntry: () => PREVIOUS });
  assert.equal(result.ok, false);
  assert.match(result.message, /previous entry was restored/);
  assert.deepEqual(calls.at(-1), [
    'mcp',
    'add',
    '--scope',
    'user',
    SERVER_NAME,
    '--',
    'old-node',
    'old-mcp.mjs',
  ]);
});

test('a failed add with no previous entry restores nothing', () => {
  const { calls, run } = fakeRun(true);
  const result = registerClaude('claude', LAUNCH, { run, readEntry: () => null });
  assert.equal(result.ok, false);
  assert.equal(calls.length, 2);
});

test('a previous entry with env is not restored, and the failure says so', () => {
  const { calls, run } = fakeRun(true);
  const previous = { ...PREVIOUS, env: { KEY: 'value' } };
  const result = registerClaude('claude', LAUNCH, { run, readEntry: () => previous });
  assert.equal(result.ok, false);
  assert.match(result.message, /cannot restore/);
  assert.equal(calls.length, 2);
});

test('a successful replacement does not restore anything', () => {
  const { calls, run } = fakeRun(false);
  const result = registerClaude('claude', LAUNCH, { run, readEntry: () => PREVIOUS });
  assert.deepEqual(result, { ok: true, action: 'updated' });
  assert.equal(calls.length, 2);
});

test('nodeVersion reads the version the executable prints, or null', () => {
  const printed = (stdout, status = 0) => () => ({ status, stdout, stderr: '' });
  assert.deepEqual(nodeVersion('node', printed('v20.11.1\n')), [20, 11, 1]);
  assert.equal(nodeVersion('node', printed('not a version')), null);
  assert.equal(nodeVersion('node', printed('v22.9.0', 1)), null);
  assert.deepEqual(nodeVersion(process.execPath), process.versions.node.split('.').map(Number));
});

test('readClaudeEntry reads the user-scope entry from CLAUDE_CONFIG_DIR', () => {
  const dir = mkdtempSync(join(tmpdir(), 'claude-config-'));
  try {
    writeFileSync(
      join(dir, '.claude.json'),
      JSON.stringify({ mcpServers: { [SERVER_NAME]: PREVIOUS } }),
    );
    assert.deepEqual(readClaudeEntry(SERVER_NAME, { CLAUDE_CONFIG_DIR: dir }), PREVIOUS);
    assert.equal(readClaudeEntry('other-name', { CLAUDE_CONFIG_DIR: dir }), null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
