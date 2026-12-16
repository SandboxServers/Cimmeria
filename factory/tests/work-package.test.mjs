// The work package's `unattended` figure: an implementer finished with no human step only when it reported ready,
// its commit was pushed, and it listed no Lore assets (a human submits those from the editor before merging).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { finishedUnattended } from '../lib/recording.mjs';
import { recordPackage } from '../cli.mjs';

const SHA = 'a'.repeat(40);

test('a pushed, ready implementer with no Lore assets finished with no human step', () => {
  assert.equal(finishedUnattended(SHA, { status: 'ready', branch: 'factory/issue-1' }), true);
  assert.equal(finishedUnattended(SHA, { status: 'ready', lore_assets: [] }), true);
});

test('a run that listed Lore assets is not unattended, even when its commit was pushed and published', () => {
  const result = { status: 'ready', lore_assets: ['Content/Maps/E1M01.umap'] };
  assert.equal(finishedUnattended(SHA, result), false);
});

test('a run that pushed nothing, or did not report ready, is not unattended', () => {
  assert.equal(finishedUnattended(null, { status: 'ready' }), false);
  assert.equal(finishedUnattended(undefined, { status: 'ready', lore_assets: [] }), false);
  assert.equal(finishedUnattended(SHA, { status: 'blocked' }), false);
  assert.equal(finishedUnattended(SHA), false, 'no result to say it finished');
});

test('recordPackage writes unattended false into run.json for a content run that listed Lore assets', () => {
  const dir = mkdtempSync(join(tmpdir(), 'work-package-'));
  writeFileSync(join(dir, 'run.json'), JSON.stringify({ agent: 'content-builder', outcome: 'result' }));
  // The sha is not in this repository, so the git read fails and is logged; the figure must still be right.
  const origError = console.error;
  console.error = () => {};
  try {
    recordPackage(dir, SHA, { status: 'ready', lore_assets: ['Content/Maps/E1M01.umap'] });
  } finally {
    console.error = origError;
  }
  const work = JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8')).work;
  assert.equal(work.unattended, false);
});

test('recordPackage writes unattended true for a pushed, ready run with no Lore assets', () => {
  const dir = mkdtempSync(join(tmpdir(), 'work-package-'));
  writeFileSync(join(dir, 'run.json'), JSON.stringify({ agent: 'cpp-implementer', outcome: 'result' }));
  const origError = console.error;
  console.error = () => {};
  try {
    recordPackage(dir, SHA, { status: 'ready' });
  } finally {
    console.error = origError;
  }
  const work = JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8')).work;
  assert.equal(work.unattended, true);
});
