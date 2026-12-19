// The Cimmeria config profile (L1): the bot login fails closed, reviewer
// logins never autofix, and incremental review stays off. Reverting L1 in
// factory/lib/config.mjs fails the first three checks.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { autofixUsers, CI_WORKFLOW_NAME, factoryBotLogin, INCREMENTAL_REVIEW_ENABLED, MAX_FIX_ROUNDS, MAX_HOPS } from '../../lib/config.mjs';
import { matchesBoundary } from '../../lib/review-round.mjs';

test('factoryBotLogin has no default bot login', () => {
  // Fails if the donor default 'cimmeria-factory[bot]' comes back.
  assert.equal(factoryBotLogin({}), null);
});

test('autofixUsers ignores FACTORY_REVIEWERS', () => {
  // Fails if the FACTORY_REVIEWERS fallback is restored.
  assert.deepEqual(autofixUsers({ FACTORY_REVIEWERS: 'a' }), []);
});

test('incremental review is off', () => {
  // Fails if INCREMENTAL_REVIEW_ENABLED goes back to true.
  assert.equal(INCREMENTAL_REVIEW_ENABLED, false);
});

test('hop and fix-round limits keep the donor values', () => {
  assert.equal(MAX_HOPS, 5);
  assert.equal(MAX_FIX_ROUNDS, 7);
});

const testYml = readFileSync(new URL('../../../.github/workflows/test.yml', import.meta.url), 'utf8');

test('the CI workflow name is the workflow test.yml declares', () => {
  // Fails if CI_WORKFLOW_NAME goes back to the donor workflow name: readiness would wait on a run that never exists.
  assert.equal(CI_WORKFLOW_NAME, 'ci');
  assert.match(testYml, /^name: ci$/m);
  assert.match(testYml, /^\s+name: ci gate$/m);
});

test('the review boundary covers the Cimmeria trust paths and not ordinary code', () => {
  // Fails if REVIEW_BOUNDARY_PATHS is the donor list (C16).
  for (const p of ['factory/lib/effects.mjs', '.github/workflows/test.yml', '.claude/settings.json', 'CLAUDE.md', 'AGENTS.md',
    'tools/ci-runners/x.ps1', 'tools/build-lane/lane.ps1', 'tools/docs-gen/regen.py', 'tools/agent-skills/sync.py', 'db/scripts/x.sql']) {
    assert.equal(matchesBoundary(p), true, p);
  }
  for (const p of ['crates/cell/src/lib.rs', 'docs/factory.md', 'db/resources/x.sql']) assert.equal(matchesBoundary(p), false, p);
});
