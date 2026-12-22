// A write that a rate limit refused is sent again only after a new live check (D-R4-37). The stubs refuse the first write
// with a limit; `during` runs while the lane waits for it, so a test can pause the factory at that moment.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codeClient } from '../../cimmeria/code/client.mjs';
import { LiveStop } from '../../cimmeria/code/live.mjs';
import { guard } from '../../cimmeria/guard.mjs';
import { loadPolicy } from '../../cimmeria/policy.mjs';
import { reserve } from '../../cimmeria/outage.mjs';
import { withLive } from './live-vars.mjs';

const COMMENT = '/repos/{repo}/issues/12/comments';

const limit = (during) => Object.assign(new Error(`POST ${COMMENT} -> 403: secondary rate limit`), {
  status: 403, rateLimit: { seconds: 5, hold: async () => { during(); return true; } },
});

/** A raw client whose first write fails with `error`; `sent` records every write that reached it. */
function rawOver(error) {
  const sent = [];
  const write = async (what) => {
    sent.push(what);
    if (sent.length === 1) throw error;
    return { id: 1 };
  };
  const raw = {
    repo: 'o/r',
    sent,
    req: async (method, path) => (method === 'GET' ? {} : write(`${method} ${path}`)),
    gql: async () => write('mutation'),
    paged: async () => [],
  };
  return withLive(raw);
}

const triage = (raw, live, onWrite) => guard(raw, loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'fac-bot' }), { subject: { number: 12 }, live, onWrite });

test('guard: a write that the second run of the check refuses is not logged as sent', async () => {
  const raw = rawOver(limit(() => {}));
  const logged = [];
  let checks = 0;
  const gh = triage(raw, async () => {
    checks += 1;
    if (checks > 1) return { code: 'PAUSED', reason: 'paused' };
    reserve(1);
    return null;
  }, (w) => logged.push(w.op));
  await assert.rejects(gh.req('POST', COMMENT, { body: 'x' }), { code: 'PAUSED' });
  assert.equal(raw.sent.length, 0);
  assert.deepEqual(logged, []);
});

test('guard: a rate-limited write passes the live check again, is sent, and is logged once', async () => {
  const raw = rawOver(limit(() => {}));
  const checks = [];
  const logged = [];
  const gh = triage(raw, async (w) => { checks.push(w.again); return null; }, (w) => logged.push(w.op));
  assert.deepEqual(await gh.req('POST', COMMENT, { body: 'x' }), { id: 1 });
  assert.equal(raw.sent.length, 2);
  assert.deepEqual(checks, [false, true]);
  assert.deepEqual(logged, ['comment']);
});

test('guard: a pause set during the wait stops the second send', async () => {
  let paused = false;
  const raw = rawOver(limit(() => { paused = true; }));
  const gh = triage(raw, async () => (paused ? { code: 'PAUSED', reason: 'paused' } : null));
  await assert.rejects(gh.req('POST', COMMENT, { body: 'x' }), { code: 'PAUSED' });
  assert.equal(raw.sent.length, 1);
});

test('guard: a live check that throws after the wait stops the second send', async () => {
  const raw = rawOver(limit(() => {}));
  const gh = triage(raw, async (w) => { if (w.again) throw new Error('unreadable'); return null; });
  await assert.rejects(gh.req('POST', COMMENT, { body: 'x' }), /unreadable/);
  assert.equal(raw.sent.length, 1);
});

test('guard: a write that got a 502 is sent once, because it may have landed', async () => {
  const raw = rawOver(Object.assign(new Error('POST -> 502: Bad Gateway'), { status: 502 }));
  await assert.rejects(triage(raw, async () => null).req('POST', COMMENT, { body: 'x' }), /502/);
  assert.equal(raw.sent.length, 1);
});

test('guard: a rate-limited GraphQL mutation is sent once', async () => {
  const raw = rawOver(limit(() => {}));
  const gh = guard(raw, { mode: 'pilot', paused: false, pilot: { ops: ['graphqlMutation'] } }, { live: async () => null });
  await assert.rejects(gh.gql('mutation { x }', {}), /rate limit/);
  assert.equal(raw.sent.length, 1);
});

test('code client: a rate-limited write is sent again after a live check', async () => {
  const raw = rawOver(limit(() => {}));
  await codeClient(raw, 'sweep', { issue: 12 }).req('POST', COMMENT, { body: 'x' });
  assert.equal(raw.sent.length, 2);
});

test('code client: a pause, a lane turned off, or an unreadable switch during the wait stops the second send', async () => {
  const during = {
    paused: (vars) => { vars.FACTORY_PAUSED = '1'; },
    off: (vars) => { vars.FACTORY_CODE = 'off'; },
    unreadable: (vars) => { delete vars.FACTORY_PAUSED; },
  };
  for (const [name, change] of Object.entries(during)) {
    const raw = rawOver(limit(() => change(raw.vars)));
    await assert.rejects(codeClient(raw, 'sweep', { issue: 12 }).req('POST', COMMENT, { body: 'x' }), LiveStop, name);
    assert.equal(raw.sent.length, 1, name);
  }
});

test('guard: a rate-limited body rewrite of a pull request or an issue is sent once (D-R4-37)', async () => {
  for (const [path, op] of [['/repos/{repo}/pulls/12', 'editPr'], ['/repos/{repo}/issues/12', 'editIssue']]) {
    const raw = rawOver(limit(() => {}));
    const gh = guard(raw, { mode: 'pilot', paused: false, pilot: { ops: [op] } }, { subject: { number: 12 }, live: async () => null });
    await assert.rejects(gh.req('PATCH', path, { body: 'x' }), /rate limit/);
    assert.equal(raw.sent.length, 1, op);
  }
});
