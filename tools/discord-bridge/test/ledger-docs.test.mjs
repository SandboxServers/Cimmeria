import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

// Pins the wording of the discord-service ledger docs that describes the backfill checkpoint, so a revert of
// the review fixes fails the suite. Text match only: the docs have no behaviour to exercise.
const bridge = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repo = resolve(bridge, '..', '..');
const docs = join(repo, 'docs', 'analysis', 'discord-service');

test('packets-wave4 step 3.5 does not claim a stored row always means handled after a data job', () => {
  const text = readFileSync(join(docs, 'packets-wave4.md'), 'utf8');
  assert.ok(!text.includes('processing is durable'), 'the durability claim must not cover step 7');
  assert.ok(text.includes('known residual; the user asks again'), 'the data-job crash gap must be stated');
});

test('README D-DS18 names the checkpoint, not the last stored message, as the backfill start', () => {
  const text = readFileSync(join(docs, 'README.md'), 'utf8');
  assert.ok(!text.includes('backfills from its last stored message'), 'D-DS18 must not describe the old rule');
  assert.ok(text.includes('backfills from its last checkpoint'), 'D-DS18 must name the checkpoint');
});
