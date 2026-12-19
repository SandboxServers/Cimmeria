// Skip registry (FR-35, contract C17): every T4 skip in the donor batches is counted by reason
// prefix and must match the expected count for this host. A prefix missing from the registry
// fails, and the todo count across the probe files must be 0. The registry is checked against the
// batches only; the runtime skip count is compared by hand in FR-39's signoff.md.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const BATCHES = join(ROOT, 'factory/upstream/batches');
const TESTS = join(ROOT, 'factory/tests/cimmeria');
const registry = JSON.parse(readFileSync(join(ROOT, 'factory/upstream/skip-registry.json'), 'utf8'));
const PREFIX = /^([A-Za-z][A-Za-z0-9-]*(?: only)?):/;

// Count the T4 skips by prefix: `skip` arrays on overrides (every platform), and the `HOST:`
// `replace` entries whose `to` carries a win32-only skip option (they skip on win32 alone).
function countSkips() {
  const counts = {};
  const bump = (key) => { counts[key] = (counts[key] || 0) + 1; };
  for (const file of readdirSync(BATCHES).filter((f) => f.endsWith('.json'))) {
    const batch = JSON.parse(readFileSync(join(BATCHES, file), 'utf8'));
    for (const override of Object.values(batch.overrides || {})) {
      for (const skip of override.skip || []) bump(PREFIX.exec(skip.why)?.[1] ?? `?${skip.why}`);
      for (const rep of override.replace || []) {
        if (/^HOST:/.test(rep.why || '') && /process\.platform === 'win32'/.test(rep.to || '')) {
          counts.HOST_WIN32 = (counts.HOST_WIN32 || 0) + 1;
        }
      }
    }
  }
  return counts;
}

test('every skip reason prefix is in the registry with an owner and a release condition', () => {
  const counts = countSkips();
  for (const [prefix, n] of Object.entries(counts)) {
    if (prefix.startsWith('?')) assert.fail(`skip reason without a prefix: ${prefix.slice(1)}`);
    if (prefix === 'HOST_WIN32') continue;
    const entry = registry.reasons[prefix];
    assert.ok(entry, `prefix ${prefix} (${n} skips) is not in skip-registry.json`);
    assert.ok(entry.owner && entry.release, `prefix ${prefix} needs an owner and a release condition`);
  }
});

test('the skip count per prefix equals the registry expectation for this host', () => {
  const counts = countSkips();
  const host = process.platform;
  for (const [prefix, entry] of Object.entries(registry.reasons)) {
    const actual = prefix === 'HOST'
      ? (host === 'win32' ? counts.HOST_WIN32 || 0 : 0)
      : counts[prefix] || 0;
    assert.equal(actual, entry.expected[host], `${prefix} on ${host}: ${actual} skips, registry says ${entry.expected[host]}`);
  }
});

test('the registry total equals the skips recorded in the batches for this host', () => {
  const counts = countSkips();
  const host = process.platform;
  const registered = Object.values(registry.reasons).reduce((sum, e) => sum + e.expected[host], 0);
  const skipped = Object.entries(counts)
    .filter(([p]) => p !== 'HOST_WIN32')
    .reduce((sum, [, n]) => sum + n, 0) + (host === 'win32' ? counts.HOST_WIN32 || 0 : 0);
  assert.equal(registered, skipped);
});

test('the todo count is 0 across review-probes.test.mjs and every review2-*.test.mjs', () => {
  const files = readdirSync(TESTS).filter((f) => f === 'review-probes.test.mjs' || /^review2-.*\.test\.mjs$/.test(f));
  assert.ok(files.length >= 3, 'the probe files are present');
  for (const file of files) {
    const text = readFileSync(join(TESTS, file), 'utf8');
    assert.doesNotMatch(text, /\btodo\s*[:=]/, `${file} carries a todo option`);
  }
});
