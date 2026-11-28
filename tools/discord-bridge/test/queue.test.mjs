import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { isAuthorized, parseRequestIds, queueRequests, readAllowlist, writeAllowlist } from '../queue-lib.mjs';

const authId = '100000000000000011';
const otherId = '100000000000000012';
const msgs = [
  { id: '300000000000000001', authorId: authId, author: 'Someone Else', timestamp: 't1', content: 'please add X' },
  { id: '300000000000000002', authorId: otherId, author: 'exampleuser', timestamp: 't2', content: 'please add Y' },
  { id: '300000000000000003', authorId: otherId, author: 'x', timestamp: 't3', content: 'a question' },
];
function setup(allow) {
  const dir = mkdtempSync(join(tmpdir(), 'queue-'));
  const allowlistFile = join(dir, 'authorized.json');
  if (allow !== undefined) writeFileSync(allowlistFile, allow);
  return { allowlistFile, queueFile: join(dir, 'state', 'q.jsonl') };
}
const lines = (f) => readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l));

test('authorization matches by numeric id, never by display name', () => {
  const { allowlistFile } = setup(JSON.stringify([{ id: authId, handle: 'exampleuser' }]));
  const allow = readAllowlist(allowlistFile);
  assert.equal(isAuthorized(authId, allow), true);
  assert.equal(isAuthorized(otherId, allow), false); // display name "exampleuser" earns nothing
  assert.equal(isAuthorized(undefined, allow), false);
});

test('missing, corrupt or id-less allowlist authorizes nobody', () => {
  assert.equal(readAllowlist(setup().allowlistFile).size, 0);
  assert.equal(readAllowlist(setup('{bad').allowlistFile).size, 0);
  assert.equal(readAllowlist(setup('[{"id":"exampleuser","handle":"x"}]').allowlistFile).size, 0);
});

test('only REQUEST lines naming known message ids are accepted', () => {
  const out = 'REQUEST 300000000000000001\nREQUEST 999999999999999999\nrequest 300000000000000003\n  REQUEST 300000000000000002  \nREQUEST 300000000000000001';
  assert.deepEqual(parseRequestIds(out, msgs).map((m) => m.id), ['300000000000000001', '300000000000000002']);
});

test('queue entries come from watcher data with status from the id', () => {
  const s = setup(JSON.stringify([{ id: authId, handle: 'exampleuser' }]));
  const out = 'REQUEST 300000000000000001\nREQUEST 300000000000000002\nreplies sent: 2';
  assert.equal(queueRequests({ agentOutput: out, messages: msgs, ...s, now: new Date(0) }), 2);
  const [a, b] = lines(s.queueFile);
  assert.deepEqual(a, {
    message_id: '300000000000000001', author_id: authId, handle: 'exampleuser', timestamp: 't1',
    queued_at: '1970-01-01T00:00:00.000Z', request: 'please add X', status: 'new',
  });
  assert.equal(b.status, 'unauthorized'); // display name 'exampleuser' does not authorize
  assert.equal(b.handle, 'exampleuser');
});

test('a replayed turn does not queue the same message twice', () => {
  const s = setup(JSON.stringify([{ id: authId, handle: 'exampleuser' }]));
  const out = 'REQUEST 300000000000000001';
  assert.equal(queueRequests({ agentOutput: out, messages: msgs, ...s }), 1);
  assert.equal(queueRequests({ agentOutput: out, messages: msgs, ...s }), 0);
  assert.equal(lines(s.queueFile).length, 1);
});

test('a status question gets kind status-question only when its author is authorized', () => {
  const s = setup(JSON.stringify([{ id: authId, handle: 'exampleuser' }]));
  const asked = [{ ...msgs[0], kind: 'status-question' }, { ...msgs[1], kind: 'status-question' }];
  const out = 'REQUEST 300000000000000001\nREQUEST 300000000000000002';
  assert.equal(queueRequests({ agentOutput: out, messages: asked, ...s, now: new Date(0) }), 2);
  const [a, b] = lines(s.queueFile);
  assert.equal(a.kind, 'status-question');
  assert.equal(a.status, 'new');
  assert.equal('kind' in b, false); // an unauthorized asker is never an accepted status question
  assert.equal(b.status, 'unauthorized');
});

test('no REQUEST lines appends nothing', () => {
  const s = setup();
  assert.equal(queueRequests({ agentOutput: 'no reply needed', messages: msgs, ...s }), 0);
});

test('allowlist round-trips through writeAllowlist and the bot id can be left out', () => {
  const s = setup();
  writeAllowlist(s.allowlistFile, new Map([[authId, 'exampleuser']]));
  const back = readAllowlist(s.allowlistFile);
  assert.equal(back.get(authId), 'exampleuser');
  assert.equal(isAuthorized('100000000000000009', back), false);
});

test('a failed allowlist write leaves the previous list in place and no temp file behind', () => {
  const s = setup(JSON.stringify([{ id: authId, handle: 'before' }]));
  // A directory where the temp file goes makes the temp write fail before the rename.
  mkdirSync(`${s.allowlistFile}.tmp`);
  assert.throws(() => writeAllowlist(s.allowlistFile, new Map([[otherId, 'after']])));
  assert.equal(readAllowlist(s.allowlistFile).get(authId), 'before');
  assert.equal(readAllowlist(s.allowlistFile).has(otherId), false);
  rmSync(`${s.allowlistFile}.tmp`, { recursive: true });
  writeAllowlist(s.allowlistFile, new Map([[otherId, 'after']]));
  assert.equal(readAllowlist(s.allowlistFile).get(otherId), 'after');
  assert.equal(existsSync(`${s.allowlistFile}.tmp`), false);
});