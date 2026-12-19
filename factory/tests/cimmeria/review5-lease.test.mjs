// AR5.1 (C29, D-FR42): the claim lease is checked again after the last read before the completing PATCH. A lease that
// expires during the approval read or the pause read refuses the completion; an unexpired lease still completes (R5-b).
// The clock is FACTORY_NOW, moved by the test wrappers at the point where the lease expires.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as pipeline from '../../cimmeria/pipeline.mjs';
import { guard } from '../../cimmeria/guard.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { createFakeGitHub } from '../../cimmeria/fake-github.mjs';
import { approvalState } from '../../cimmeria/lifecycle.mjs';
import { approvalRecord } from '../../cimmeria/approval.mjs';
import { formatClaim, parseClaim } from '../../cimmeria/claim.mjs';
import { FIX, BOT, FUTURE } from './review2-helpers.mjs';

const LATE = '3000-01-01T00:00:00.000Z';
const EFFECTS = [{ op: 'addLabels', issue: 12, labels: ['kind:bug'] }];
const completedClaims = (fake) => Object.values(fake.state.issues).flatMap((i) => i.comments ?? [])
  .filter((c) => String(c.user?.login ?? '').toLowerCase() === BOT.toLowerCase()).map((c) => parseClaim(c.body))
  .filter((c) => c.state === 'completed').length;

/** withNow(iso, fn): runs `fn` with FACTORY_NOW set to `iso` (unset when undefined) and restores the previous value in finally. */
async function withNow(iso, fn) {
  const prev = process.env.FACTORY_NOW;
  if (iso === undefined) delete process.env.FACTORY_NOW;
  else process.env.FACTORY_NOW = iso;
  try {
    return await fn();
  } finally {
    if (prev === undefined) delete process.env.FACTORY_NOW;
    else process.env.FACTORY_NOW = prev;
  }
}

/** retryFake: the triage fixture state over the offline fake, plus the subject route would stamp for it (FR-34.2). */
async function retryFake(env, { seed = false } = {}) {
  const state = structuredClone(JSON.parse(readFileSync(join(FIX, 'traces/triage-opted-in.json'), 'utf8')).state);
  state.botLogin = BOT;
  const fake = createFakeGitHub(state);
  const policy = loadPolicy({ FACTORY_BOT_LOGIN: BOT, ...env });
  const st = await approvalState(fake, 12, policy);
  const subject = { type: 'issue', number: 12, generation: { id: st.generation.id }, approval: approvalRecord(st.issue, 'triage', policy) };
  if (seed) {
    const marker = formatClaim({ gen: st.generation.id, agent: 'triage', attempt: 1, run: 'local', at: '2026-01-01T00:00:00.000Z', exp: FUTURE, input: subject.approval.inputHash, state: 'claimed' });
    const made = await fake.req('POST', '/repos/{repo}/issues/12/comments', { body: `Factory execution claimed.\n${marker}` });
    subject.claim = { id: made.id, attempt: 1 };
  }
  return { fake, policy, subject };
}

test('AR5.1 a lease that expires during the approval read refuses completion', async () => {
  await withNow(undefined, async () => {
    const { fake, policy, subject } = await retryFake({ FACTORY_MODE: 'triage' }, { seed: true });
    let n = 0;
    // Every read moves the clock past the lease: the expiry happens during the approval read.
    const client = {
      repo: fake.repo,
      req: (...a) => { n++; process.env.FACTORY_NOW = LATE; return fake.req(...a); },
      paged: (...a) => { n++; process.env.FACTORY_NOW = LATE; return fake.paged(...a); },
    };
    const refusal = await pipeline.terminalCheck(client, subject, policy, { id: subject.claim.id, exp: FUTURE });
    assert.equal(refusal?.code, 'DUPLICATE_EVENT');
    assert.equal(refusal?.reason, 'execution claim expired before completion');
    assert.equal(n, 3, 'the 3 approval reads ran, and the refusal came after them');
  });
});

test('AR5.1 a lease that expires during the pause read refuses the completing PATCH', async () => {
  await withNow(undefined, async () => {
    const { fake, policy, subject } = await retryFake({ FACTORY_MODE: 'triage' }, { seed: true });
    const base = fake.log.writes.length;
    const inner = fake.req;
    // The pause read before the completing PATCH is the first read after the addLabels write: the lease expires there.
    fake.req = (...a) => {
      const [method, path] = a;
      if (method === 'GET' && String(path).endsWith('/actions/variables/FACTORY_PAUSED') && fake.log.writes.length > base) {
        process.env.FACTORY_NOW = LATE;
      }
      return inner.apply(fake, a);
    };
    let g;
    g = guard(fake, policy, { subject, live: (w) => pipeline.operationCheck(g, fake, subject, policy)(w) });
    await assert.rejects(pipeline.publishEffects(g, EFFECTS, { subject, policy, agent: 'triage' }), (e) => {
      assert.equal(e.rejection?.code, 'DUPLICATE_EVENT');
      return true;
    });
    assert.equal(fake.log.writes.length - base, 1, 'only addLabels was sent');
    assert.equal(completedClaims(fake), 0, 'no claim on issue 12 parses to completed');
  });
});

test('AR5.1 an unexpired lease still completes', async () => {
  await withNow(undefined, async () => {
    const { fake, policy, subject } = await retryFake({ FACTORY_MODE: 'triage' }, { seed: true });
    const inner = fake.req;
    // The same wrapper as the previous test, without moving the clock: the lease is unexpired throughout.
    fake.req = (...a) => inner.apply(fake, a);
    let g;
    g = guard(fake, policy, { subject, live: (w) => pipeline.operationCheck(g, fake, subject, policy)(w) });
    await pipeline.publishEffects(g, EFFECTS, { subject, policy, agent: 'triage' });
    assert.equal(completedClaims(fake), 1, 'exactly one bot claim is completed');
  });
});
