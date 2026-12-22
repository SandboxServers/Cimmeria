// Factory issue templates (IT-25, D-IT21): a child closed by its own author, who has no write access, does not count as done.
// A stub `gh` serves campaign 1 > wave 2 > packet 11, all reads offline. Logins and repo are invented.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runRollup } from '../../cimmeria/rollup-run.mjs';
import { withLive } from './live-vars.mjs';

const BOT = 'cimmeria-factory[bot]';
const REPO = 'fixture/cimmeria';
const ENV = { FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0', FACTORY_BOT_LOGIN: BOT, FACTORY_ROLLUP: '1' };
const ROLES = { alice: 'maintain', bob: 'write', carol: 'triage', mallory: 'read' };
const BODIES = {
  1: '### Campaign slug\n\nfixture-campaign\n\n### Waves\n\n- [ ] #2 Wave two\n',
  2: '### Wave number\n\n2\n\n### Part of\n\n#1\n\n### Packets\n\n- [ ] #11 Packet eleven\n',
  11: '### Part of\n\n#2\n',
};
const CHILD = { 1: 2, 2: 11 };

/**
 * Rolls up `parent`, whose one child was filed by `author` and closed as completed by `closer`. The wave has an approver's `ship`.
 * `fail` maps a GET path (without the repo part) to an error text.
 */
async function roll({ parent = 2, author, closer, repo = REPO, fail = {} }) {
  const child = CHILD[parent];
  const issue = (number) => ({
    number,
    state: number === child ? 'closed' : 'open',
    state_reason: number === child ? 'completed' : null,
    body: BODIES[number],
    repository_url: `https://api.github.com/repos/${number === child ? repo : REPO}`,
    user: number === child ? author && { login: author } : { login: 'alice' },
  });
  const reads = [];
  const sent = [];
  const gh = withLive({
    repo: REPO,
    async req(method, path, body) {
      const p = path.replace('/repos/{repo}', '');
      if (method !== 'GET') {
        sent.push([method, p, body]);
        return {};
      }
      reads.push(p);
      if (fail[p]) throw new Error(`GET ${path} -> ${fail[p]}`);
      const login = /^\/collaborators\/([^/]+)\/permission$/.exec(p)?.[1];
      if (login) return { role_name: ROLES[decodeURIComponent(login)] ?? 'none' };
      const number = Number(/^\/issues\/(\d+)$/.exec(p)[1]);
      return { ...issue(number), closed_by: number === child && closer ? { login: closer } : null };
    },
    async paged(path) {
      if (path.endsWith('/sub_issues')) return [issue(child)];
      if (path.endsWith('/events')) return [];
      return parent === 2
        ? [{ id: 501, user: { login: 'alice' }, body: 'wave-review: ship', created_at: '2026-01-02T00:00:00Z', html_url: 'https://example.invalid/c/501' }]
        : [];
    },
  });
  const lines = [];
  const env = { ...ENV, ROLLUP_ISSUE: String(parent) };
  const { action } = await runRollup({ env, event: { name: 'workflow_dispatch', payload: {} }, gh, say: (line) => lines.push(line) });
  return { action, reads, sent, lines };
}

/** No box ticked, no parent closed: the only write is the progress comment, and it names the child. */
function assertNotCounted({ action, sent, lines }, parent, label) {
  assert.equal(action, 'updated', label);
  assert.deepEqual(sent.map(([method, path]) => `${method} ${path}`), [`POST /issues/${parent}/comments`], label);
  assert.ok(sent[0][2].body.includes(`Not counted: #${CHILD[parent]} was closed as completed, but`), label);
  assert.ok(lines[0].includes(`#${CHILD[parent]} unverified`), label);
}

function assertClosed({ action, sent }, parent, label) {
  assert.equal(action, 'closed', label);
  assert.ok(sent.some(([, , body]) => body.body?.includes(`- [x] #${CHILD[parent]} `)), label);
  assert.ok(sent.some(([method, path, body]) => method === 'PATCH' && path === `/issues/${parent}` && body.state === 'closed'), label);
}

test('a packet or a wave closed by its own author without write access ticks nothing and closes no parent', async () => {
  for (const parent of [2, 1]) {
    for (const [author, closer] of [['mallory', 'mallory'], ['mallory', 'Mallory'], ['carol', 'carol']]) {
      assertNotCounted(await roll({ parent, author, closer }), parent, `#${parent} ${author} ${closer}`);
    }
  }
});

test('an outsider\'s child closed by someone else counts, also when the factory closed it', async () => {
  for (const parent of [2, 1]) {
    for (const closer of ['alice', BOT]) assertClosed(await roll({ parent, author: 'mallory', closer }), parent, `#${parent} ${closer}`);
  }
});

test('an author with write access, or the factory itself, may close their own child, and its closer is not read', async () => {
  for (const author of ['alice', 'bob', BOT]) {
    const result = await roll({ author, closer: author });
    assertClosed(result, 2, author);
    assert.ok(!result.reads.includes('/issues/11'), author);
  }
});

test('an author or a closer GitHub does not name is not counted', async () => {
  assertNotCounted(await roll({ author: 'mallory', closer: null }), 2, 'no closer');
  assertNotCounted(await roll({ author: null, closer: 'alice' }), 2, 'no author');
});

test('a failed permission or closer read writes nothing; a 404 permission is no write access', async () => {
  const self = { author: 'mallory', closer: 'mallory' };
  for (const path of ['/collaborators/mallory/permission', '/issues/11']) {
    const { action, sent, lines } = await roll({ ...self, fail: { [path]: '502: Bad Gateway' } });
    assert.equal(action, 'fail-closed', path);
    assert.deepEqual(sent, [], path);
    assert.ok(lines.some((line) => line.includes('fail closed on #2')), path);
  }
  assertNotCounted(await roll({ ...self, fail: { '/collaborators/mallory/permission': '404: Not Found' } }), 2, '404');
});

test('an outsider\'s child in another repo is not counted, and the same number here is not read', async () => {
  const result = await roll({ parent: 1, author: 'mallory', closer: 'alice', repo: 'fixture/other' });
  assertNotCounted(result, 1, 'other repo');
  assert.ok(!result.reads.includes('/issues/2'));
});
