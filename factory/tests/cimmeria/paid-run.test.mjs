// D-FW38, D-FW39: a paid model run starts only on run attempt 1, with a well-formed issue number and no count.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { paidRunRefusal } from '../../cimmeria/paid-run.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

test('paidRunRefusal: a re-run is refused, string or number', () => {
  assert.match(paidRunRefusal({ attempt: '2', issue: '7' }), /is not 1/);
  assert.match(paidRunRefusal({ attempt: 2, issue: '7' }), /is not 1/);
});

test('paidRunRefusal: the first attempt passes with a well-formed issue', () => {
  assert.equal(paidRunRefusal({ attempt: '1', issue: '7' }), null);
  assert.equal(paidRunRefusal({ attempt: 1, issue: '7' }), null);
});

test('paidRunRefusal: a malformed issue is refused, even on attempt 1', () => {
  for (const issue of ['0', 'abc', undefined, '12345678901', '-3']) {
    assert.match(paidRunRefusal({ attempt: '1', issue }), /malformed/, `issue ${issue}`);
  }
});

test('script: a re-run is refused on stderr, exits 1 and writes no marker', () => {
  const r = spawnSync(process.execPath, ['factory/cimmeria/paid-run.mjs'], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, ISSUE_NUMBER: '7', GITHUB_RUN_ATTEMPT: '2', GH_TOKEN: '' },
  });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /factory: refused: paid run: run attempt 2/);
  assert.equal(existsSync(join(root, 'paid', 'marker.json')), false);
});

test('script: the first attempt passes on stdout, exits 0 and writes no marker', () => {
  const r = spawnSync(process.execPath, ['factory/cimmeria/paid-run.mjs'], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, ISSUE_NUMBER: '7', GITHUB_RUN_ATTEMPT: '1', GH_TOKEN: '' },
  });
  assert.equal(r.status, 0);
  assert.equal(r.stdout.trim(), 'paid run ok: issue 7, attempt 1');
  assert.equal(existsSync(join(root, 'paid', 'marker.json')), false);
});
