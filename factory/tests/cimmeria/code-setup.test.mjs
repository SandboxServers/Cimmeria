// Static tests for the coder's runner setup (R4-16): the composite action, and the checks in lockdown.sh.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const ACTION = join(ROOT, '.github/actions/factory-code-setup/action.yml');
const LOCKDOWN = join(ROOT, 'factory/cimmeria/code/lockdown.sh');
const TEST_YML = join(ROOT, '.github/workflows/test.yml');
const INFERENCE_YML = join(ROOT, '.github/workflows/factory-inference.yml');

/** CHECKS: the names of the checks in step 3 of lockdown.sh, in the order the script runs them. */
const CHECKS = [
  'no_extra_group',
  'sudo_denied',
  'docker_socket',
  'github_env',
  'github_output',
  'github_path',
  'control_readonly',
  'runner_environ',
  'runner_credentials',
  'path_readonly',
  'toolchain_workspace',
];

/** read: the text of a file in the repo. */
function read(path) {
  return readFileSync(path, 'utf8');
}

/** cliVersion: the pinned Claude CLI version in a file. */
function cliVersion(text) {
  const m = text.match(/@anthropic-ai\/claude-code@([0-9.]+)/);
  assert.ok(m, 'the file pins the Claude CLI');
  return m[1];
}

test('the action pins the Claude CLI as factory-inference.yml does', () => {
  assert.equal(cliVersion(read(ACTION)), cliVersion(read(INFERENCE_YML)));
});

test('the action saves no cache and has one rust-cache step', () => {
  const action = read(ACTION);
  assert.equal(action.match(/save-if: false/g)?.length, 1);
  assert.equal(action.match(/Swatinem\/rust-cache@/g)?.length, 1);
  assert.doesNotMatch(action, /save-if: true/);
  assert.doesNotMatch(action, /actions\/cache@/);
});

test('the nextest, Recast, Postgres client and cache lines match test.yml', () => {
  const action = read(ACTION);
  const ci = read(TEST_YML);
  const shared = [
    'taiki-e/install-action@v2',
    'archive/refs/tags/v${RECAST_VERSION}.zip',
    'sudo apt-get install -y clang mold postgresql-client',
    'Swatinem/rust-cache@v2',
    'shared-key: build',
  ];
  for (const line of shared) {
    assert.ok(ci.includes(line), `test.yml has: ${line}`);
    assert.ok(action.includes(line), `the action has: ${line}`);
  }
  assert.ok(ci.includes('cargo-hakari,nextest'), 'test.yml installs nextest');
  assert.ok(action.includes('tool: nextest'), 'the action installs nextest');
});

test('lockdown.sh holds every check by name, with LF endings and set -euo pipefail after the header', () => {
  const script = read(LOCKDOWN);
  for (const name of CHECKS) {
    assert.match(script, new RegExp(`^check ${name} `, 'm'), `check ${name}`);
  }
  assert.equal(script.match(/^check /gm)?.length, CHECKS.length);
  assert.ok(!script.includes('\r'), 'LF endings');
  const lines = script.split('\n');
  assert.equal(lines[0], '#!/usr/bin/env bash');
  const first = lines.findIndex((l) => l.trim() !== '' && !l.startsWith('#'));
  assert.equal(lines[first], 'set -euo pipefail');
});

test('lockdown.sh never gives coder a tree on the runner PATH, and no check passes on nothing', () => {
  const script = read(LOCKDOWN);
  assert.doesNotMatch(script, /chown -R coder "\$(CARGO|RUSTUP)_HOME"/);
  assert.match(script, /^for tree in "\$WORKSPACE" "\$OUT"; do\n {2}grant_traverse/m);
  assert.match(script, /^sudo chmod -R o-w \/opt \/usr\/local \/usr\/share$/m);
  assert.match(script, /no runner credential files found/);
  assert.match(script, /for tree in [^\n]*"\$CONTROL"[^\n]*; do\n {2}\[ -e/);
  assert.match(script, /^ {2}sudo cp -a "\$src" "\$dst"\n {2}sudo chown -R coder "\$dst"$/m);
  assert.match(script, /^sudo chmod o-rwx "\$\{CREDENTIALS\[@\]\}"$/m);
  assert.match(script, /^check control_readonly "\$CONTROL_SAFE" "\$CONTROL"$/m);
  assert.match(script, /find "\$1" -writable ! -type l -print -quit/);
  for (const name of ['github_env', 'github_output', 'github_path']) {
    assert.match(script, new RegExp(`^check ${name} '\\[ -e "\\$1" \\] && \\[ ! -w "\\$1" \\]' `, 'm'), name);
  }
  assert.match(script, /case "\$1" in \*:\) exit 1 ;; esac/);
});

test('bash -n accepts lockdown.sh',{ skip: process.platform === 'win32' ? 'needs a POSIX bash; skipped on Windows' : false }, () => {
  const res = spawnSync('bash', ['-n', LOCKDOWN], { encoding: 'utf8' });
  assert.equal(res.status, 0, res.stderr);
});
