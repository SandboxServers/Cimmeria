import { test } from 'node:test';
import assert from 'node:assert/strict';
import { marker, parseMarkers, withRound, latestRound, latestHop } from '../lib/hop.mjs';
import { stopEffects } from '../lib/effects.mjs';
import { route } from '../lib/routes.mjs';
import { MAX_FIX_ROUNDS, HAIKU_FIX_ROUNDS } from '../lib/config.mjs';

const env = { FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' };
const bot = { login: 'cimmeria-factory[bot]', type: 'Bot' };

test('fix-round caps are 7 rounds with 4 on Haiku', () => {
  assert.equal(MAX_FIX_ROUNDS, 7);
  assert.equal(HAIKU_FIX_ROUNDS, 4);
});

test('marker round parses back, and is omitted at round 0', () => {
  assert.equal(marker(2, 'x'), '<!-- cimmeria-factory:hop=2 agent=x -->');
  assert.deepEqual(parseMarkers(marker(2, 'x', 5)), [{ hop: 2, agent: 'x', round: 5 }]);
  assert.deepEqual(parseMarkers(marker(2, undefined, 3)), [{ hop: 2, agent: null, round: 3 }]);
  assert.equal(latestHop([marker(4, 'a', 2)]), 4);
});

test('withRound stamps markers lacking a round and leaves others alone', () => {
  const t = `a ${marker(1, 'x')} b ${marker(2)}`;
  const out = withRound(t, 3);
  assert.deepEqual(parseMarkers(out).map((m) => m.round), [3, 3]);
  assert.equal(withRound(t, 0), t);
  assert.equal(withRound(marker(1, 'x', 2), 4), marker(1, 'x', 2));
});

test('stopEffects carry the round on written markers', () => {
  const fx = stopEffects('cpp-implementer', { reason: 'stale' }, { hop: 2, round: 3, subject: { type: 'issue', number: 12 } });
  const bodies = fx.filter((e) => typeof e.body === 'string' && e.body.includes('cimmeria-factory:hop='));
  assert.ok(bodies.length > 0);
  assert.ok(bodies.every((e) => /round=3/.test(e.body)));
});

test('round 7 and above halts with roundsExhausted for both fixers; round 6 still wakes', () => {
  const p = (round, head_ref) => ({ pr: 9, head_ref, head_sha: 's', hop: 2, round, reviewer: 'code-reviewer', comments: [] });
  const human = { agent: null, open: true, halted: false, headRef: 'feat/x', headSha: 's', fork: false, autofix: true };
  const fac = { agent: 'cpp-implementer', open: true, halted: false, headRef: 'factory/issue-9', headSha: 's', fork: false };
  for (const [info, ref] of [[human, 'feat/x'], [fac, 'factory/issue-9']]) {
    const go = (r) => route('repository_dispatch', { action: 'review.changes', sender: bot, client_payload: p(r, ref) }, { env, pr: info });
    assert.equal(go(6).wake.length, 1);
    assert.equal(go(6).wake[0].model, 'sonnet');
    assert.equal(go(7).wake.length, 0);
    assert.equal(go(7).roundsExhausted, true);
    assert.equal(go(12).roundsExhausted, true);
  }
});

test('latestRound is 0 for threads with no markers', () => {
  assert.equal(latestRound([]), 0);
  assert.equal(latestRound(['human text']), 0);
});
