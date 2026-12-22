// Static tests for the coder's runner setup (R4-16): the composite action, and the checks in lockdown.sh.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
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

/** probe: the text of a NAME='...' probe in lockdown.sh. */
function probe(name) {
  const m = read(LOCKDOWN).match(new RegExp(`^${name}='([^']*)'$`, 'm'));
  assert.ok(m, `lockdown.sh defines ${name}`);
  return m[1];
}

/** runPathSafe: runs the PATH_SAFE probe on one PATH value, as the user who runs the tests. */
function runPathSafe(value) {
  return spawnSync('bash', ['-c', probe('PATH_SAFE'), '_', value], { encoding: 'utf8' });
}

/** runChecks: runs check lines through the script's own fail, explain, check and last gate. */
function runChecks(lines) {
  const script = read(LOCKDOWN);
  const parts = ['fail', 'explain', 'check'].map((name) => {
    const m = script.match(new RegExp(`^${name}\\(\\) \\{\\n[\\s\\S]*?\\n\\}$`, 'm'));
    assert.ok(m, `lockdown.sh defines ${name}()`);
    return m[0];
  });
  const end = script.slice(script.lastIndexOf('\n\n'));
  const text = ['set -euo pipefail', 'as_coder() { "$@"; }', 'FAILED=0', ...parts, ...lines, end].join('\n');
  return spawnSync('bash', ['-c', text], { encoding: 'utf8' });
}

/** NEEDS_USER: root can write everywhere and Windows has no POSIX modes, so these tests skip there. */
const NEEDS_USER = process.platform === 'win32' || process.getuid() === 0 ? 'needs a POSIX bash and a user who is not root' : false;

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

test('the action installs both programs the CLI sandbox needs', () => {
  assert.match(read(ACTION), /^\s+sudo apt-get install -y [^\n]*\bbubblewrap socat$/m);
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
  const tighten = 'sudo find /usr /opt /etc "$HOME" -xdev -ignore_readdir_race \\( -type f -o -type d \\) -perm -o+w -exec chmod o-w {} +';
  assert.ok(script.split('\n').includes(tighten), 'closes every open file and folder, not a list of folders');
  assert.match(script, /no runner credential files found/);
  assert.match(script, /for tree in [^\n]*"\$CONTROL"[^\n]*; do\n {2}\[ -e/);
  assert.match(script, /^ {2}sudo cp -a "\$src" "\$dst"\n {2}sudo chown -R coder "\$dst"$/m);
  assert.match(script, /^sudo chmod o-rwx "\$\{CREDENTIALS\[@\]\}"$/m);
  assert.match(script, /^check control_readonly "\$CONTROL_SAFE" "\$CONTROL"$/m);
  assert.match(script, /find "\$1" -writable ! -type l -print -quit/);
  for (const name of ['github_env', 'github_output', 'github_path']) {
    assert.match(script, new RegExp(`^check ${name} "\\$NOT_WRITABLE" "\\$${name.toUpperCase()}"$`, 'm'), name);
  }
  assert.match(script, /^check path_readonly "\$PATH_SAFE" "\$PATH"$/m);
});

test('every check can say why it failed, and a failed check stops the script after the last one', () => {
  const script = read(LOCKDOWN);
  for (const name of CHECKS) {
    const call = script.match(new RegExp(`^check ${name} (?:"\\$([A-Z_]+)"|('[^']*'))`, 'm'));
    assert.ok(call, `check ${name} has a probe`);
    assert.match(call[1] ? probe(call[1]) : call[2], /echo "/, `${name} prints a reason`);
  }
  assert.match(script, /^check toolchain_workspace [^\n]*\n\n\[ "\$FAILED" -eq 0 \] \|\| fail "[^\n]*"\necho "lockdown: all checks passed"\n$/m);
});

test('bash -n accepts lockdown.sh',{ skip: process.platform === 'win32' ? 'needs a POSIX bash; skipped on Windows' : false }, () => {
  const res = spawnSync('bash', ['-n', LOCKDOWN], { encoding: 'utf8' });
  assert.equal(res.status, 0, res.stderr);
});

test('path_readonly names the program and the open folder behind its links', { skip: NEEDS_USER }, () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'lockdown-')));
  try {
    for (const dir of ['bin', 'alternatives', 'jvm']) mkdirSync(join(root, dir));
    writeFileSync(join(root, 'jvm/java'), '');
    symlinkSync(join(root, 'jvm/java'), join(root, 'alternatives/java'));
    symlinkSync('../alternatives/java', join(root, 'bin/java'));
    chmodSync(join(root, 'jvm/java'), 0o555);
    chmodSync(join(root, 'alternatives'), 0o555);
    chmodSync(join(root, 'bin'), 0o555);
    const open = runPathSafe(join(root, 'bin'));
    assert.equal(open.status, 1);
    const lines = open.stdout.split('\n');
    assert.ok(lines.includes(`writable, on the way to ${root}/bin/java: ${root}/jvm`), open.stdout);
    assert.ok(!lines.some((l) => l.endsWith(': ' + root + '/bin') || l.endsWith('/jvm/java')), open.stdout);
    chmodSync(join(root, 'jvm'), 0o555);
    assert.ok(!runPathSafe(join(root, 'bin')).stdout.includes('/jvm'), 'a closed folder is not named');
  } finally {
    spawnSync('chmod', ['-R', 'u+w', root]);
    rmSync(root, { recursive: true, force: true });
  }
});

test('path_readonly passes on a closed folder and never prints an entry that is not a path', { skip: NEEDS_USER }, () => {
  // The kernel owns /proc/sys/vm: root files and no links, whatever the runner image holds.
  const good = runPathSafe('/proc/sys/vm:/no-such-folder/bin');
  assert.deepEqual([good.status, good.stdout], [0, '']);
  const bad = runPathSafe('/proc/sys/vm:not-a-path:');
  assert.equal(bad.status, 1);
  assert.equal(bad.stdout, 'PATH is empty or ends with a colon\nPATH entry 2 is not an absolute path\n');
  assert.equal(runPathSafe('').status, 1);
});

test('one failed check still runs the others, and the script then exits 1', { skip: NEEDS_USER }, () => {
  const res = runChecks([
    `check one 'echo "writable: $1"; exit 1' /some/path`,
    `check two 'true'`,
    `check three 'echo secret >&2; exit 3'`,
    `check four 'echo "said something"'`,
  ]);
  assert.equal(res.status, 1);
  assert.equal(res.stdout, 'lockdown check passed: two\n');
  assert.match(res.stderr, /^lockdown: check failed: one\nlockdown: {3}one: writable: \/some\/path$/m);
  assert.match(res.stderr, /^lockdown: {3}three: no reason given, exit 3$/m);
  assert.match(res.stderr, /^lockdown: {3}four: said something$/m);
  assert.match(res.stderr, /^lockdown: 3 of the checks failed$/m);
  assert.ok(!res.stderr.includes('secret'), 'stderr of a probe is dropped');
  const pass = runChecks([`check two 'true'`]);
  assert.deepEqual([pass.status, pass.stdout], [0, 'lockdown check passed: two\nlockdown: all checks passed\n']);
});

test('a reason cannot write a runner command', { skip: NEEDS_USER }, () => {
  const res = runChecks([`check bad 'printf "writable: /a/##[error]x\\n::add-path::/b\\n"; exit 1'`]);
  assert.equal(res.status, 1);
  assert.ok(!res.stderr.includes('##['), res.stderr);
  for (const line of res.stderr.trimEnd().split('\n')) assert.match(line, /^lockdown: /);
});
