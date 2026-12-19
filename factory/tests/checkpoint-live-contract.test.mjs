// The live contract a checkpoint is compared against (#91, part 2b-i): only the pinned amendments that are still live
// count. An amendment added after approval but not yet pinned is not part of the contract, so it is not a change.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { liveContract } from '../lib/checkpoint-gh.mjs';
import { pinComment, sha256 } from '../lib/contract.mjs';
import { factoryBotLogin } from '../lib/config.mjs';

// The factory's login as production reads it (FACTORY_BOT_LOGIN, else the default), so the pin is the bot's.
const BOT = factoryBotLogin();
const comment = (id, author, association, body, createdAt) => ({ id, author, association, body, createdAt });
const gh = () => ({
  req: async (method, path) => {
    if (path.includes('/collaborators/')) return { role_name: 'admin', permission: 'admin' };
    throw new Error(`unexpected ${method} ${path}`);
  },
});

const briefBody = '## Design brief\n\nGoal: intercept.\n';
const planBody = '## Module plan\n\nSkidMovement.\n';
const pinnedBody = '/amend keep the drone slow';
const laterBody = '/amend also add a second drone';

function context({ withLater }) {
  const amend = { id: 10, author: 'fixture-maintainer', sha256: sha256(pinnedBody), body: pinnedBody, text: 'keep the drone slow' };
  const spec = {
    brief: { id: 1, sha256: sha256(briefBody), body: briefBody, author: 'fixture-maintainer' },
    plan: null,
  };
  const pin = pinComment(spec, 'fixture-maintainer', { amendments: [amend] });
  const comments = [
    comment(1, 'fixture-maintainer', 'OWNER', briefBody, '2026-01-01T00:00:00Z'),
    comment(10, 'fixture-maintainer', 'OWNER', pinnedBody, '2026-01-01T12:00:00Z'),
    comment(20, BOT, 'NONE', pin, '2026-01-02T00:00:00Z'),
  ];
  if (withLater) comments.push(comment(11, 'fixture-maintainer', 'OWNER', laterBody, '2026-01-03T00:00:00Z'));
  return { number: 9, comments };
}

test('liveContract: an amendment added after the pin, but not pinned, is not part of the live contract', async () => {
  const pinned = await liveContract(gh(), context({ withLater: false }));
  const withLater = await liveContract(gh(), context({ withLater: true }));
  assert.deepEqual(withLater.amend, pinned.amend, 'the unpinned amendment does not change the live list');
  assert.deepEqual(withLater.amend, [`10:${sha256(pinnedBody)}`]);
  assert.equal(withLater.briefSha, pinned.briefSha);
  assert.equal(withLater.planSha, pinned.planSha);
});

test('liveContract: the unpinned amendment is still recorded as permitted for a triage-or-higher author', async () => {
  const live = await liveContract(gh(), context({ withLater: true }));
  assert.equal(live.addedByTriagePlus['11'], true);
  assert.equal(live.addedByTriagePlus['10'], true);
});
