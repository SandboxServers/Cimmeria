// Factory issue templates (IT-06): tests for the body skeleton renderer and its CLI (contract C6).
// The CLI runs as a child of process.execPath only. Nothing reaches the network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { identifyForm, loadMap, validateForm } from '../../cimmeria/form-check.mjs';
import { renderSkeleton } from '../../cimmeria/form-skeleton.mjs';
import { parseSections } from '../../cimmeria/sections.mjs';

const CLI = fileURLToPath(new URL('../../cimmeria/form-skeleton.mjs', import.meta.url));
const map = loadMap();
const STRICT = Object.keys(map.forms).filter((id) => map.forms[id].mode === 'strict');

test('round-trip: every form skeleton identifies as its own form by the first heading', () => {
  for (const id of Object.keys(map.forms)) {
    const parsed = parseSections(renderSkeleton(id, map));
    assert.deepEqual(identifyForm(parsed, {}, map), { form: id, via: 'first-heading' }, id);
  }
});

test('strict-skeleton-only-empty: a strict skeleton is refused, and every gap is empty', () => {
  for (const id of STRICT) {
    const result = validateForm(id, parseSections(renderSkeleton(id, map)), map);
    assert.equal(result.ok, false, id);
    assert.ok(result.missing.length > 0, id);
    for (const item of result.missing) assert.equal(item.why, 'empty', `${id}: ${item.key}`);
  }
});

test('dropdown-comment: the packet skeleton carries the Host choices as a comment', () => {
  assert.ok(renderSkeleton('packet', map).includes('<!-- one of: windows | linux | both -->'));
});

test('cli: prints the packet skeleton, and an unknown form exits 2', () => {
  const out = execFileSync(process.execPath, [CLI, 'packet'], { encoding: 'utf8' });
  assert.ok(out.startsWith('### Packet ID'));
  assert.equal(out, renderSkeleton('packet', map));
  const bad = spawnSync(process.execPath, [CLI, 'nope'], { encoding: 'utf8' });
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /unknown form: nope/);
});
