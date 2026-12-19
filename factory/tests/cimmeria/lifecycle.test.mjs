// Approval lifecycle (C9, FR-29): multi-event fixtures run through runTrace. Each case is one opt-in
// story: the generation, the duplicate and stale checks, and the normalised opt-in route.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runTrace } from '../../cimmeria/trace.mjs';
import { triagedSince } from '../../cimmeria/lifecycle.mjs';
import { formatClaim } from '../../cimmeria/claim.mjs';
import { seedUnpaused } from './pause-seed.mjs';

const DIR = fileURLToPath(new URL('../fixtures/cimmeria/lifecycle/', import.meta.url));
const load = (name) => seedUnpaused(JSON.parse(readFileSync(join(DIR, `${name}.json`), 'utf8')), `lifecycle/${name}`);

/** The rejection code of a run's admit step, or null when admission passed. */
const admitCode = (run) => run.steps.find((s) => s.step === 'admit')?.rejection?.code ?? null;
const wakes = (run) => run.steps.find((s) => s.step === 'route')?.wake.map((w) => w.agent) ?? [];

test('optin-sequence: opened without the label wakes nothing; the labeled event wakes triage once; a duplicate delivery and an unrelated label do not', async () => {
  const out = await runTrace(load('optin-sequence'));
  assert.equal(admitCode(out.runs[0]), 'NOT_OPTED_IN');
  assert.equal(out.runs[0].summary.wakes, 0);
  assert.deepEqual(wakes(out.runs[1]), ['triage']);
  assert.equal(out.runs[1].summary.forwarded > 0, true);
  assert.equal(admitCode(out.runs[2]), 'DUPLICATE_EVENT');
  assert.equal(out.runs[2].summary.forwarded, 0);
  assert.equal(out.runs[3].summary.wakes, 0);
  assert.equal(out.runs[3].summary.forwarded, 0);
});

test('prelabeled-history-delayed: a label whose history is not visible yet is refused; its labeled event then wakes triage once', async () => {
  const out = await runTrace(load('prelabeled-history-delayed'));
  assert.equal(admitCode(out.runs[0]), 'UNAUTHORIZED_APPROVAL');
  assert.equal(out.runs[0].steps.find((s) => s.step === 'admit').rejection.reason, 'approval not yet visible');
  assert.equal(out.runs[0].summary.forwarded, 0);
  assert.equal(out.runs[1].summary.wakes, 1);
  assert.deepEqual(wakes(out.runs[1]), ['triage']);
});

test('revoked-delayed: a stale labeled delivery after the label was removed gives NOT_OPTED_IN and no writes', async () => {
  const out = await runTrace(load('revoked-delayed'));
  assert.equal(out.runs[0].summary.wakes, 1);
  // The unlabeled delivery is not a triage event (UNSUPPORTED_ROUTE); the stale labeled one is NOT_OPTED_IN.
  assert.equal(admitCode(out.runs[1]), 'UNSUPPORTED_ROUTE');
  assert.equal(admitCode(out.runs[2]), 'NOT_OPTED_IN');
  assert.equal(out.runs[2].summary.forwarded, 0);
});

test('readd-new-generation: removing and re-adding the label starts a new generation (one wake); its duplicate delivery is refused', async () => {
  const out = await runTrace(load('readd-new-generation'));
  assert.deepEqual(wakes(out.runs[0]), ['triage']);
  assert.deepEqual(wakes(out.runs[1]), ['triage']);
  assert.equal(admitCode(out.runs[2]), 'DUPLICATE_EVENT');
  assert.equal(out.runs[2].summary.forwarded, 0);
});

test('edit-reopen: a title edit and a reopen wake nothing; a body edit is STALE_APPROVAL', async () => {
  const out = await runTrace(load('edit-reopen'));
  assert.equal(out.runs[0].summary.wakes, 0);
  assert.equal(admitCode(out.runs[0]), 'UNAUTHORIZED_APPROVAL');
  assert.equal(out.runs[1].summary.wakes, 0);
  assert.equal(admitCode(out.runs[1]), 'UNAUTHORIZED_APPROVAL');
  assert.equal(admitCode(out.runs[2]), 'STALE_APPROVAL');
  assert.equal(out.runs[2].summary.forwarded, 0);
});

test('bot-own-events: the run effects replayed as the bot\'s own events are BOT_LOOP each, with no wakes and no writes', async () => {
  const out = await runTrace(load('bot-own-events'));
  assert.deepEqual(wakes(out.runs[0]), ['triage']);
  for (const run of out.runs.slice(1)) {
    assert.equal(admitCode(run), 'BOT_LOOP');
    assert.equal(run.summary.wakes, 0);
    assert.equal(run.summary.forwarded, 0);
  }
});

test('triagedSince: a completed triage claim marks the generation triaged; a hop-marker comment alone does not (FR-33.4)', async () => {
  const policy = { botLogin: 'factory-bot' };
  const since = '2026-01-01T00:00:00Z';
  const claim = (state, agent = 'triage') => formatClaim({ gen: 7, agent, attempt: 1, run: 'r', at: '2026-01-02T00:00:00Z', exp: '2026-01-02T01:00:00Z', input: 'x', state });
  const comment = (body, login = 'factory-bot') => ({ user: { login }, body, created_at: '2026-01-02T00:00:00Z' });
  const hop = '<!-- cimmeria-factory:hop=triage agent=triage -->\nTriage text';
  assert.equal(await triagedSince({}, 12, policy, since, [comment(hop)]), false);
  assert.equal(await triagedSince({}, 12, policy, since, [comment(`${hop}\n${claim('claimed')}`)]), false);
  assert.equal(await triagedSince({}, 12, policy, since, [comment(`${hop}\n${claim('completed', 'build')}`)]), false);
  assert.equal(await triagedSince({}, 12, policy, since, [comment(`${hop}\n${claim('completed')}`, 'someone-else')]), false);
  assert.equal(await triagedSince({}, 12, policy, since, [comment(`${hop}\n${claim('completed')}`)]), true);
});
