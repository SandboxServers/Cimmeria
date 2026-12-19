// AR5.7 (Borrow, FR-60): pins that a halted, blocked or exhausted review never reads as success. These tests pin donor
// behaviour that already holds (the analysis's correction: Cimmeria already halts). They change no production file, so a
// revert of the donor guard must make the matching test fail.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readyPlan } from '../../lib/ready.mjs';
import { route } from '../../lib/routes.mjs';
import { planEffects } from '../../lib/effects.mjs';
import { requestVerifyIfGreen } from '../../lib/verify-gh.mjs';
import { LABELS, CI_WORKFLOW_NAME } from '../../lib/config.mjs';

// ---- fixtures copied from factory-blocker-ready.test.mjs (lines 96 to 105) -------------------------------------------

const ok = (context) => ({ context, state: 'success', description: 'ok' });
const ci = { name: CI_WORKFLOW_NAME, conclusion: 'success', html_url: 'https://ci/1' };
const readyBase = () => ({
  pr: { number: 9, state: 'open', draft: false, head: { ref: 'factory/issue-9', sha: 'abc123def4567890' }, labels: [] },
  statuses: [ok('factory/code-review'), ok('factory/perf'), ok('factory/verify')],
  files: ['Source/x.cpp'],
  comments: [],
  reviewers: ['fixture-maintainer'],
  ci,
});

const reviewStatus = (state) => ({ context: 'factory/code-review', state, description: state });
const withStatus = (status) => {
  const base = readyBase();
  base.statuses = base.statuses.filter((s) => s.context !== 'factory/code-review');
  if (status) base.statuses.push(status);
  return base;
};
const openThread = () => ({ id: 't1', factory: true, blocking: true, resolved: false, path: 'a.cpp', line: 3 });

// ---- fixtures copied from fix-rounds.test.mjs ------------------------------------------------------------------------

const env = { FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' };
const bot = { login: 'cimmeria-factory[bot]', type: 'Bot' };
const exhaustedPayload = (round, headRef) => ({ pr: 9, head_ref: headRef, head_sha: 's', hop: 2, round, reviewer: 'code-reviewer', comments: [] });
const humanInfo = { agent: null, open: true, halted: false, headRef: 'feat/x', headSha: 's', fork: false, autofix: true };
const facInfo = { agent: 'cpp-implementer', open: true, halted: false, headRef: 'factory/issue-9', headSha: 's', fork: false };

// ---- readiness --------------------------------------------------------------------------------------------------------

test('AR5.7 a halted pull request is never ready', () => {
  assert.equal(readyPlan(readyBase()).ready, true);
  const halted = readyBase();
  halted.pr.labels = [{ name: LABELS.halted }];
  const plan = readyPlan(halted);
  assert.equal(plan.ready, false);
  assert.equal((plan.effects ?? []).some((e) => e.op === 'addLabels'), false);
});

test('AR5.7 an unavailable or failed code review is never ready', () => {
  for (const state of ['error', 'failure', 'pending']) {
    assert.equal(readyPlan(withStatus(reviewStatus(state))).ready, false, `state ${state}`);
  }
  assert.equal(readyPlan(withStatus(null)).ready, false, 'missing from statuses');
});

test('AR5.7 a failed repair is never ready', () => {
  const fixture = withStatus(reviewStatus('failure'));
  fixture.threads = [openThread()];
  assert.equal(readyPlan(fixture).ready, false);
});

test('AR5.7 an open blocking thread is never ready with everything else green', () => {
  const fixture = readyBase();
  fixture.threads = [openThread()];
  assert.equal(readyPlan(fixture).ready, false);
});

// ---- fix rounds -------------------------------------------------------------------------------------------------------

test('AR5.7 exhausted fix rounds wake nobody', () => {
  for (const info of [humanInfo, facInfo]) {
    const go = (round) => route('repository_dispatch', { action: 'review.changes', sender: bot, client_payload: exhaustedPayload(round, info.headRef) }, { env, pr: info });
    assert.equal(go(6).wake.length, 1);
    for (const round of [7, 12]) {
      const out = go(round);
      assert.deepEqual(out.wake, []);
      assert.equal(out.roundsExhausted, true);
    }
  }
});

// ---- blocked repair ---------------------------------------------------------------------------------------------------

test('AR5.7 a blocked repair asks a human and dispatches nothing', () => {
  const fx = planEffects('review-fixer', { status: 'blocked', body_markdown: 'cannot fix' }, {
    hop: 1,
    round: 1,
    subject: { type: 'pr', number: 9, headSha: 'h', headRef: 'factory/issue-9' },
    data: {},
  });
  assert.ok(fx.some((e) => e.op === 'addLabels' && e.labels.includes(LABELS.blocker)));
  assert.ok(fx.some((e) => e.op === 'comment' && String(e.body).includes('**Needs you:**')));
  assert.equal(fx.some((e) => e.op === 'dispatch'), false);
  assert.equal(fx.some((e) => e.op === 'addLabels' && e.labels.includes(LABELS.ready)), false);
  assert.equal(fx.some((e) => e.op === 'status' && e.state === 'success'), false);
});

// ---- verify -----------------------------------------------------------------------------------------------------------

test('AR5.7 verify is never requested on a halted pull request', async () => {
  const paths = [];
  const gh = {
    async req(method, path) {
      paths.push(`${method} ${path}`);
      if (path.endsWith('/pulls/9')) {
        return {
          state: 'open',
          draft: false,
          labels: [{ name: LABELS.halted }],
          head: { ref: 'factory/issue-9', sha: 'abc', repo: { full_name: 'o/r' } },
          base: { repo: { full_name: 'o/r' } },
          user: { login: 'fixture-writer' },
        };
      }
      throw new Error(`unexpected request ${path}`);
    },
  };
  const out = await requestVerifyIfGreen(gh, 9, { hop: 1, execute: async () => { throw new Error('no write'); }, enabled: true });
  assert.deepEqual(out, { requested: false, reason: 'pull request is halted' });
  assert.equal(paths.length, 1);
});
