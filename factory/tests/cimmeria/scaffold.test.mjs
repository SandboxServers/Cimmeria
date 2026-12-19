// Scaffold checks for the factory test harness: the preload in setup.mjs, the
// network cut-off, and the package and attribute wiring that
// `npm run test:factory` depends on.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const readRoot = (name) => readFileSync(resolve(root, name), 'utf8');

test('setup.mjs preload sets the factory bot login', () => {
  // Fails if --import ./factory/tests/setup.mjs is removed from the script.
  assert.equal(process.env.FACTORY_BOT_LOGIN, 'cimmeria-factory[bot]');
});

test('GH_TOKEN is unset and fetch rejects with network disabled', async () => {
  assert.equal(process.env.GH_TOKEN, undefined);
  await assert.rejects(fetch('https://example.invalid'), /network disabled/);
});

test('root package.json has no type and the test:factory script', () => {
  const pkg = JSON.parse(readRoot('package.json'));
  assert.equal(pkg.type, undefined);
  assert.equal(
    pkg.scripts['test:factory'],
    'node --test --import ./factory/tests/setup.mjs "factory/tests/**/*.test.mjs"',
  );
});

test('.gitattributes keeps factory/** as LF', () => {
  const lines = readRoot('.gitattributes').split(/\r?\n/);
  assert.ok(lines.includes('factory/** text eol=lf'));
});

test('setup.mjs pins core.autocrlf=false for git child processes', () => {
  // Fails if the GIT_CONFIG_* block is removed from setup.mjs.
  const r = spawnSync('git', ['config', '--get', 'core.autocrlf'], { cwd: tmpdir(), encoding: 'utf8' });
  assert.equal(r.stdout.trim(), 'false');
});

test('FR-17 coder report is not tracked by git', () => {
  // Fails if the gitignored FR-17 coder report is force-added again.
  const path = '.claude/reports/factory-replacement/FR-17-coder.md';
  const r = spawnSync('git', ['ls-files', '--', path], { cwd: root, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), '', 'tracked report path: ' + r.stdout.trim());
});
