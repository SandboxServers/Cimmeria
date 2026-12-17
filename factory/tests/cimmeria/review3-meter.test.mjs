// FR-45 (review 3, AR3.6): the CLI meters every page of a list, defers a run that exhausts the API budget
// mid-history, and names its request counts and token source in the exit notice.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture, freshState, session } from './review2-helpers.mjs';

/** The fixture issue (12) with `n` non-bot comments from `fixture-writer`, so its comment list spans pages. */
function withComments(n) {
  return (state) => {
    state.issues['12'].comments = Array.from({ length: n }, (_, i) => ({
      id: 1000 + i, user: { login: 'fixture-writer', type: 'User' }, body: `note ${i}`,
    }));
  };
}

test('AR3.6 a multi-page comment list counts one read per page', async () => {
  const s = await session(freshState(withComments(150)));
  try {
    const routed = await s.route();
    const noted = /::notice::factory api command=route reads=(\d+) writes=\d+ core=(\d+)/.exec(routed.stderr);
    assert.ok(noted, routed.stderr);
    assert.equal(Number(noted[1]), s.fake.log.reads.length);
    assert.equal(Number(noted[2]), s.fake.log.reads.length + s.fake.log.writes.length);
    const pages = s.fake.log.reads.filter((r) => /\/issues\/12\/comments\?/.test(r));
    assert.equal(pages.length, 2, `comment reads: ${pages.join(', ')}`);
    assert.match(pages[0], /[?&]page=1\b/);
    assert.match(pages[1], /[?&]page=2\b/);
  } finally {
    await s.close();
  }
});

test('AR3.6 a rate limit on page 2 defers the run with 0 model calls', async () => {
  const s = await session(freshState(withComments(150)));
  try {
    await s.route();
    s.fake.state.rateLimitOnPage = 2;
    const run = await s.run();
    assert.equal(run.stop, 'deferred: API budget exhausted');
    assert.equal(run.models, 0);
  } finally {
    await s.close();
  }
});

test('AR3.6 the request notice names its counts and token source', async () => {
  const s = await session(freshState(withComments(150)));
  try {
    await s.route();
    const applied = await s.apply(fixture.result);
    assert.match(applied.stderr, /::notice::factory api command=apply reads=\d+ writes=\d+ core=\d+ graphql=\d+ token=GH_TOKEN\b/);
    assert.doesNotMatch(applied.stderr, /fixture-sentinel-token/);
  } finally {
    await s.close();
  }
});
