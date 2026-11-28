import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

// Checks the read-only tool allowlist that watch.ps1 turns into --allowedTools entries. Exact command
// lines only: no metacharacters, no bare interpreter, every script path must exist under tools/.
const bridge = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repo = resolve(bridge, '..', '..');
const list = JSON.parse(readFileSync(join(bridge, 'readonly-tools.json'), 'utf8'));
const watch = readFileSync(join(bridge, 'watch.ps1'), 'utf8');
const SHELL_META = /[;&|<>`\r\n$]/;
const INTERPRETER_FORMS = {
  python: (tokens) => tokens.length >= 2 && /^tools\/.+\.py$/.test(tokens[1]),
  pwsh: (tokens) => tokens.length >= 4 && tokens[1] === '-NoProfile' && tokens[2] === '-File' && /^tools\/.+\.ps1$/.test(tokens[3]),
};

test('readonly-tools.json lists exact, reasoned entries', () => {
  assert.ok(Array.isArray(list.tools) && list.tools.length > 0, 'tools must be a non-empty array');
  const seen = new Set();
  for (const entry of list.tools) {
    assert.equal(typeof entry.command, 'string', 'command must be a string');
    assert.ok(entry.reason && entry.reason.trim().length > 20, `${entry.command}: needs a reason`);
    assert.ok(!seen.has(entry.command), `${entry.command}: duplicate entry`);
    seen.add(entry.command);
  }
});

test('no entry contains shell metacharacters', () => {
  for (const entry of list.tools) {
    assert.doesNotMatch(entry.command, SHELL_META, `${entry.command}: shell metacharacter`);
    assert.equal(entry.command, entry.command.trim(), `${entry.command}: stray whitespace`);
  }
});

test('every entry is an exact script form and its script exists', () => {
  for (const entry of list.tools) {
    const tokens = entry.command.split(/\s+/);
    const shape = INTERPRETER_FORMS[tokens[0]];
    assert.ok(shape, `${entry.command}: interpreter must be python or pwsh`);
    assert.ok(shape(tokens), `${entry.command}: not a fixed script form`);
    const script = tokens[tokens[0] === 'python' ? 1 : 3];
    assert.ok(existsSync(join(repo, script)), `${entry.command}: ${script} does not exist`);
  }
});

test('the canary control command is on the allowlist', () => {
  const control = 'python tools/agent-skills/sync.py --check';
  assert.ok(list.tools.some((entry) => entry.command === control), 'canary control is missing from the allowlist');
  assert.ok(watch.includes(control), 'watch.ps1 names the canary control command');
});

test('watch.ps1 reads the allowlist file instead of a copy', () => {
  assert.ok(watch.includes('readonly-tools.json'), 'watch.ps1 must read readonly-tools.json');
});
