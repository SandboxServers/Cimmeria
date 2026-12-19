// Review 3 (AR3.1, D-FR36): the checkpoint tests reach the model spawn only through the test capability profile.
// The default policy still refuses cpp-implementer before any spawn, and withCapabilities restores the default
// when its callback throws. CLAUDE_BIN names a path that does not exist, so a spawn is visible as ENOENT.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cmdRun } from '../../cli.mjs';
import { checkCapability, withCapabilities } from '../../cimmeria/policy.mjs';

// cmdRun for the implementer, in-process and offline, with a claude binary that does not exist.
async function runImplementer(dir) {
  const wake = { agent: 'cpp-implementer', hop: 1, round: 1, subject: { type: 'issue', number: 91 } };
  const saved = process.env.CLAUDE_BIN;
  process.env.CLAUDE_BIN = join(dir, 'no-such-claude');
  try {
    return await cmdRun({ wake, out: join(dir, 'result.json'), offline: true, 'transcript-dir': join(dir, 'transcript') });
  } finally {
    if (saved === undefined) delete process.env.CLAUDE_BIN;
    else process.env.CLAUDE_BIN = saved;
  }
}

const readJson = (dir, name) => JSON.parse(readFileSync(join(dir, name), 'utf8'));

test('AR3.1 the test capability profile lets cpp-implementer reach the claude spawn', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ar31-profile-'));
  try {
    await withCapabilities(['windows-runner'], () => assert.rejects(runImplementer(dir), { code: 'ENOENT' }));
    assert.equal(existsSync(join(dir, 'stop.json')), false);
    assert.equal(readJson(dir, 'run.json').outcome, 'unavailable');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('AR3.1 the default policy refuses cpp-implementer with zero spawns', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ar31-default-'));
  try {
    // Without the profile the run returns; a spawn would have rejected with ENOENT instead.
    await runImplementer(dir);
    assert.match(readJson(dir, 'stop.json').reason, /cpp-implementer needs windows-runner/);
    assert.equal(readJson(dir, 'run.json').outcome, 'stopped');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('AR3.1 withCapabilities restores the default after the callback throws', async () => {
  await assert.rejects(withCapabilities(['windows-runner'], () => { throw new Error('callback failed'); }), /callback failed/);
  assert.equal(checkCapability('cpp-implementer').code, 'UNSUPPORTED_CAPABILITY');
});
