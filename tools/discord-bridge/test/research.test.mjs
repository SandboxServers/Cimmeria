import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { planPosts, validateEvent } from '../outbox-lib.mjs';
import { buildEntry } from '../queue-lib.mjs';
import { buildTurn, isResearchRequest, requestKind, requestState } from '../turn-lib.mjs';

const botId = '100000000000000009';
const author = '100000000000000003';
const stranger = '100000000000000008';
const id = (n) => String(200000000000000000n + BigInt(n));
const allow = new Map([[author, 'human']]);
const m = (n, extra = {}) => ({
  id: id(n), authorId: author, author: 'human', authorized: true, timestamp: '2026-01-01T00:00:00.000Z',
  content: 'text', engaged: true, isBot: false, ...extra,
});
const investigations = [
  'Daniel, do a full deep dive on the Asgard client data.',
  'Could you audit the Asgard packet tables?',
  'Please look into how the Asgard zone loads and find out what it needs.',
  'Daniel, investigate the Asgard client data.',
];
const devRequests = ['Daniel, fix the login bug.', 'Daniel, investigate and fix the login bug.'];
const statusQuestions = ['Daniel, what is the status of the audit?', 'Daniel, what is the campaign status?'];

test('an authorized investigation is classed research-request and queued to the orchestrator', () => {
  for (const q of investigations) {
    assert.equal(isResearchRequest(q), true, q);
    assert.equal(requestKind(q), 'research-request', q);
    assert.equal(requestState(m(1, { content: q }), allow), 'queued-to-orchestrator', q);
  }
});

test('change requests stay development requests, and live-state questions stay status questions', () => {
  for (const q of devRequests) {
    assert.equal(isResearchRequest(q), false, q);
    assert.equal(requestKind(q), null, q);
    assert.equal(requestState(m(1, { content: q }), allow), 'queued-to-orchestrator', q);
  }
  for (const q of statusQuestions) {
    assert.equal(isResearchRequest(q), false, q);
    assert.equal(requestKind(q), 'status-question', q);
    assert.equal(requestState(m(1, { content: q }), allow), 'queued-to-orchestrator', q);
  }
});

test('an ambient investigation is not a direct request: no state, no kind, nothing queued', () => {
  const t = buildTurn({
    messages: [m(1, { engaged: false, content: 'Anyone want to do a full deep dive on the Asgard data?' })],
    botId, allowlist: allow, ambientRemaining: 3,
  });
  assert.equal(t.direct.length, 0);
  assert.equal(t.ambient.length, 1);
  assert.doesNotMatch(t.prompt, /research-request/);
});

test('an unauthorized investigation is pending-maintainer-review and its queue entry carries no kind', () => {
  const t = buildTurn({
    messages: [m(2, { authorId: stranger, authorized: false, content: 'Daniel, do a full deep dive on the Asgard data.' })],
    botId, allowlist: allow, ambientRemaining: 0,
  });
  assert.equal(t.direct[0].kind, 'research-request');
  assert.equal(t.direct[0].state, 'pending-maintainer-review');
  const entry = buildEntry(t.direct[0], allow);
  assert.equal(entry.status, 'unauthorized');
  assert.equal('kind' in entry, false);
  assert.equal(buildEntry({ ...t.direct[0], authorId: author }, allow).kind, 'research-request');
});

test('turn prepare queues an authorized investigation as research-request and an outsider\'s without a kind', () => {
  const root = mkdtempSync(join(tmpdir(), 'research-'));
  mkdirSync(join(root, '.claude', 'state'), { recursive: true });
  writeFileSync(join(root, '.claude', 'state', 'discord-authorized.json'), JSON.stringify([{ id: author, handle: 'human' }]));
  const pollFile = join(root, 'poll.json');
  const q = 'Daniel, do a full deep dive on the Asgard client data.';
  writeFileSync(pollFile, JSON.stringify({ botId, skipped: 0, messages: [m(1, { content: q }), m(2, { authorId: stranger, authorized: false, content: q })] }));
  const env = { ...process.env, DISCORD_REPO_ROOT: root };
  const prep = JSON.parse(execFileSync(process.execPath, [join(import.meta.dirname, '..', 'turn.mjs'), 'prepare', pollFile], { env, encoding: 'utf8' }));
  assert.equal(prep.queued, 2);
  const queue = readFileSync(join(root, '.claude', 'state', 'discord-requests.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  assert.deepEqual(queue.map((e) => [e.message_id, e.status, e.kind]), [[id(1), 'new', 'research-request'], [id(2), 'unauthorized', undefined]]);
});

// ---- research-result: notify, validation, threaded post ----

test('a research-result needs its request id and a repo-path refs to the full report', () => {
  const ok = (o) => validateEvent({ kind: 'research-result', title: 'Asgard data', request: id(1), refs: 'docs/analysis/asgard/report.md', ...o });
  assert.equal(ok().ok, true);
  assert.equal(ok({ request: undefined }).ok, false);
  assert.equal(ok({ refs: '' }).ok, false);
  assert.equal(ok({ refs: 'https://github.com/o/r/blob/main/report.md' }).ok, false);
  assert.equal(ok({ refs: 'the report' }).ok, false);
});

test('a research-result detail may run to 1900 characters, and no further', () => {
  const detail = (n) => 'ab '.repeat(Math.floor(n / 3)) + 'a'.repeat(n % 3);
  assert.equal(validateEvent({ kind: 'research-result', title: 't', request: id(1), refs: 'docs/a.md', detail: detail(1900) }).ok, true);
  assert.equal(validateEvent({ kind: 'research-result', title: 't', request: id(1), refs: 'docs/a.md', detail: detail(1901) }).ok, false);
  assert.equal(validateEvent({ kind: 'merged', title: 't', detail: detail(401) }).ok, false);
});

test('notify research-result refuses a missing --request or --refs and threads the post under the request', () => {
  const notify = join(import.meta.dirname, '..', 'notify.mjs');
  const root = mkdtempSync(join(tmpdir(), 'research-result-'));
  const env = { ...process.env, DISCORD_REPO_ROOT: root };
  const run = (args) => {
    try {
      return { code: 0, out: execFileSync(process.execPath, [notify, ...args], { env, encoding: 'utf8', stdio: 'pipe' }) };
    } catch (e) {
      return { code: e.status, err: String(e.stderr) };
    }
  };
  const noRequest = run(['--kind', 'research-result', '--title', 'Asgard data', '--refs', 'docs/analysis/asgard/report.md', '--detail', 'x']);
  assert.notEqual(noRequest.code, 0);
  assert.match(noRequest.err, /research-result needs --request/);
  const noRefs = run(['--kind', 'research-result', '--request', id(1), '--title', 'Asgard data', '--detail', 'x']);
  assert.notEqual(noRefs.code, 0);
  assert.match(noRefs.err, /research-result needs --refs/);
  const sent = run(['--kind', 'research-result', '--request', id(1), '--title', 'Asgard data', '--refs', 'docs/analysis/asgard/report.md', '--detail', 'Two sources read.']);
  assert.equal(sent.code, 0);
  assert.equal(sent.out.trim(), 'queued');
  const drained = JSON.parse(execFileSync(process.execPath, [join(import.meta.dirname, '..', 'outbox.mjs')], { env, encoding: 'utf8' }));
  assert.deepEqual(drained.posts.map((p) => [p.replyTo, p.events.map((x) => x.kind)]), [[id(1), ['research-result']]]);
  assert.deepEqual(planPosts([{ kind: 'research-result', request: id(1) }]).map((p) => p.replyTo), [id(1)]);
});
