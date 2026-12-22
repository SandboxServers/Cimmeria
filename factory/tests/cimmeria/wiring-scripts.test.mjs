import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Every script a factory workflow runs exists, so no step fails on a missing file (ruling-sc02b-missing-file).

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const WORKFLOWS = [
  '.github/workflows/cimmeria-factory.yml',
  '.github/workflows/factory-admission.yml',
  '.github/workflows/factory-claim.yml',
  '.github/workflows/factory-command.yml',
  '.github/workflows/factory-inference.yml',
  '.github/workflows/factory-effects.yml',
  '.github/workflows/factory-code-probe.yml',
  '.github/workflows/factory-code-review.yml',
  '.github/workflows/factory-code-round.yml',
  '.github/workflows/factory-code.yml',
  '.github/workflows/factory-code-sweep.yml',
  '.github/workflows/factory-plan.yml',
];

/** scriptsNamed: the unique factory/*.mjs paths a `node` command names in `text`, sorted. Comment lines are skipped. */
function scriptsNamed(text) {
  const live = text.split('\n').filter((line) => !/^\s*#/.test(line)).join('\n');
  const found = new Set();
  for (const m of live.matchAll(/\bnode (factory\/[A-Za-z0-9_/.-]+\.mjs)\b/g)) found.add(m[1]);
  return [...found].sort();
}

test('the scanner finds a script and skips comments', () => {
  assert.deepEqual(scriptsNamed('      run: node factory/cimmeria/no-such.mjs out\n      # node factory/x.mjs\n'),
    ['factory/cimmeria/no-such.mjs']);
  assert.equal(existsSync(resolve(root, 'factory/cimmeria/no-such.mjs')), false);
});

test('every script a factory workflow runs exists', () => {
  const named = new Set();
  for (const file of WORKFLOWS) {
    for (const p of scriptsNamed(readFileSync(resolve(root, file), 'utf8'))) named.add(p);
  }
  for (const p of ['factory/cli.mjs', 'factory/cimmeria/handoff.mjs', 'factory/cimmeria/startup.mjs']) {
    assert.ok(named.has(p), `${p} is run by a workflow`);
  }
  for (const p of named) {
    assert.ok(existsSync(resolve(root, p)), `${p} exists`);
  }
});
