// The Cimmeria config profile (L1): the bot login fails closed, reviewer
// logins never autofix, and incremental review stays off. Reverting L1 in
// factory/lib/config.mjs fails the first three checks.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { autofixUsers, factoryBotLogin, INCREMENTAL_REVIEW_ENABLED, MAX_FIX_ROUNDS, MAX_HOPS } from '../../lib/config.mjs';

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
