// #118: a part-N pull request refs its issue instead of closing it, and a fix run can correct the closing line it already has.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closingLine, neutraliseClosing, setClosingLine } from '../lib/closing.mjs';
import { planEffects } from '../lib/effects.mjs';
import { execute } from '../lib/github.mjs';
import { issueContext, linkedIssueNumber } from '../lib/github.mjs';
import { buildPrompt } from '../lib/prompts.mjs';
import { validate } from '../lib/validate.mjs';
import { parseMarkers } from '../lib/hop.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const issueSubject = { type: 'issue', number: 5 };
const base = { status: 'ready', branch: 'factory/issue-5', title: 'Part 1', body_markdown: 'Covers part 1 of the damage model.' };
const CLOSING = /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s*:?\s+#5(?!\d)/i;

test('closes: false opens the pull request with Refs #n and no closing keyword for n', () => {
  const fx = planEffects('cpp-implementer', { ...base, closes: false }, { hop: 2, subject: issueSubject });
  const pr = fx.find((e) => e.op === 'createPr');
  assert.match(pr.body, /^Refs #5$|\nRefs #5\n/m);
  assert.equal(CLOSING.test(pr.body), false);
  assert.equal(fx.some((e) => e.op === 'comment' && /closing keyword/.test(e.body)), false, 'nothing was rewritten, so no note');
  assert.deepEqual(parseMarkers(pr.body).at(-1), { hop: 2, agent: 'cpp-implementer', round: 0 });
});

test('closes true or absent keeps Closes #n exactly as before', () => {
  for (const extra of [{ closes: true }, {}]) {
    const fx = planEffects('story-writer', { ...base, branch: 'factory/issue-5', ...extra }, { hop: 1, subject: issueSubject });
    const pr = fx.find((e) => e.op === 'createPr');
    assert.match(pr.body, /\nCloses #5\n/);
    assert.equal(/Refs #5/.test(pr.body), false);
  }
});

test('closes: false rewrites a closing keyword the implementer wrote for n, and says so on the issue', () => {
  const text = 'Adds the damage model. Closes #5 is not wanted here.\n\nAlso fixes: #5, and resolved #50 is another issue.';
  const fx = planEffects('content-builder', { ...base, closes: false, body_markdown: text }, { hop: 1, subject: issueSubject });
  const pr = fx.find((e) => e.op === 'createPr');
  assert.equal(CLOSING.test(pr.body), false, pr.body);
  assert.match(pr.body, /Refs #5 is not wanted here/);
  assert.match(pr.body, /Refs #5, and resolved #50/);   // #50 is a different issue and stays as written
  const note = fx.find((e) => e.op === 'comment' && /closing keyword/.test(e.body));
  assert.ok(note, 'the issue is told the text was rewritten');
  assert.match(note.body, /2 closing keyword\(s\) for #5/);
});

test('the three implementer schemas accept a boolean closes and reject anything else', () => {
  for (const name of ['cpp-implementer', 'content-builder', 'story-writer']) {
    const schema = JSON.parse(read(`factory/schemas/${name}.json`));
    assert.equal(validate(schema, { ...base, closes: false }).length, 0, name);
    assert.equal(validate(schema, { ...base, closes: true }).length, 0, name);
    assert.ok(validate(schema, { ...base, closes: 'no' }).length > 0, `${name} rejects a string`);
  }
});

test('the implementer prompts tell the agent when to set closes: false', { skip: 'R3: reads plugins/cimmeria-factory/agents' }, () => {
  for (const name of ['cpp-implementer', 'content-builder', 'story-writer']) {
    const md = read(`plugins/cimmeria-factory/agents/${name}.md`);
    assert.match(md, /`closes: false`/, name);
    assert.match(md, /part 1 only/, name);
  }
});

test('linkedIssueNumber reads the factory Refs line, but not a passing mention', () => {
  assert.equal(linkedIssueNumber('Refs #91 part 1 of the checkpoints.\n\nmore', 'factory/part-1-x'), 91);
  assert.equal(linkedIssueNumber('Body text.\nRefs #91\n', 'factory/part-1-x'), 91);
  assert.equal(linkedIssueNumber('see #12', 'main'), undefined);
  assert.equal(linkedIssueNumber('we discussed this (Refs #12) elsewhere', 'feat/x'), undefined);
  assert.equal(linkedIssueNumber('Closes #5\nRefs #9', 'factory/issue-1'), 5, 'a closing keyword still wins');
});

test('setClosingLine edits only the factory line and neutralises the whole body when closes is false', () => {
  const body = 'Human note: please keep Closes #5 out.\n\nCloses #5\n\n<sub>cimmeria-factory footer</sub>';
  assert.equal(setClosingLine(body, 5, false), 'Human note: please keep Refs #5 out.\n\nRefs #5\n\n<sub>cimmeria-factory footer</sub>');
  assert.equal(setClosingLine('Refs #5\n\nmore human text', 5, true), 'Closes #5\n\nmore human text');
  assert.equal(setClosingLine('Human text only', 5, false), 'Human text only\n\nRefs #5');
  assert.equal(setClosingLine('Refs #5', 5, false), 'Refs #5', 'already right: unchanged');
  assert.equal(neutraliseClosing('closes #55 stays', 5).count, 0, 'a longer number is another issue');
  assert.equal(closingLine(5), 'Closes #5');
  assert.equal(closingLine(5, false), 'Refs #5');
});

test('a fix run with closes emits updatePrBody only when the live closing line would change', () => {
  const live = { body: 'Intro.\n\nCloses #5\n\n<sub>footer</sub>', issue: 5 };
  const subject = { type: 'pr', number: 8, headRef: 'factory/issue-5', headSha: 'abc' };
  const fixOut = (closes) => ({ status: 'ready', branch: 'factory/issue-5', body_markdown: 'Fixed the review.', commits: 1, closes });
  const fx = planEffects('cpp-implementer', fixOut(false), { hop: 3, subject, round: 1, livePr: live, pushed: true });
  const update = fx.find((e) => e.op === 'updatePrBody');
  assert.deepEqual({ pr: update.pr, issue: update.issue, closes: update.closes }, { pr: 8, issue: 5, closes: false });
  const comment = fx.find((e) => e.op === 'comment' && /Review addressed/.test(e.body));
  assert.match(comment.body, /PR body now says `Refs #5`: #5 stays open on merge\./);

  const already = planEffects('cpp-implementer', fixOut(false), { hop: 3, subject, round: 1, livePr: { body: 'Refs #5', issue: 5 }, pushed: true });
  assert.equal(already.some((e) => e.op === 'updatePrBody'), false, 'the body already matches: nothing is sent');

  const absent = planEffects('cpp-implementer', { ...fixOut(false), closes: undefined }, { hop: 3, subject, round: 1, livePr: live, pushed: true });
  assert.equal(absent.some((e) => e.op === 'updatePrBody'), false, 'absent closes changes nothing');

  const noLive = planEffects('cpp-implementer', fixOut(false), { hop: 3, subject, round: 1, pushed: true });
  assert.equal(noLive.some((e) => e.op === 'updatePrBody'), false, 'a dry run has no live body to compare');
});

test('updatePrBody re-reads the body, keeps human edits, and PATCHes once', async () => {
  const calls = [];
  const live = 'Human paragraph.\n\nCloses #5\n\n<sub>footer</sub>';
  const gh = {
    async req(method, path, body) {
      calls.push({ method, path, body });
      if (method === 'GET') return { body: live, head: { ref: 'factory/issue-5' } };
      return {};
    },
  };
  const [done] = await execute(gh, [{ op: 'updatePrBody', pr: 8, issue: 5, closes: false }]);
  assert.deepEqual(calls.map((c) => `${c.method} ${c.path}`), ['GET /repos/{repo}/pulls/8', 'PATCH /repos/{repo}/pulls/8']);
  assert.equal(calls[1].body.body, 'Human paragraph.\n\nRefs #5\n\n<sub>footer</sub>');
  assert.equal(done.skipped, undefined);
});

test('updatePrBody sends no PATCH when the body already says it', async () => {
  const calls = [];
  const gh = { async req(method, path) { calls.push(`${method} ${path}`); return { body: 'Refs #5\n\nmore', head: { ref: 'factory/issue-5' } }; } };
  const [done] = await execute(gh, [{ op: 'updatePrBody', pr: 8, issue: 5, closes: false }]);
  assert.deepEqual(calls, ['GET /repos/{repo}/pulls/8']);
  assert.equal(done.skipped, 'body already says it');
});

test('updatePrBody refuses a pull request that is not on a factory branch, without throwing', async () => {
  const calls = [];
  const gh = { async req(method, path) { calls.push(`${method} ${path}`); return { body: 'Closes #5', head: { ref: 'steve/feature' } }; } };
  const [done] = await execute(gh, [{ op: 'updatePrBody', pr: 8, issue: 5, closes: false }]);
  assert.deepEqual(calls, ['GET /repos/{repo}/pulls/8']);
  assert.equal(done.skipped, 'not a factory branch');
});

// #118 follow-up: a code-reviewer on a `Refs #n` pull request goes through the same prompt-building path cmdRun uses
// (linked issue, then issue context, then buildPrompt with the spec role), so the brief and plan reach the prompt.
test('the code-reviewer prompt for a Refs #n pull request carries that issue\'s brief and plan', async () => {
  const pr = { body: 'Part 1 of the checkpoints.\n\nRefs #91\n', head: { ref: 'factory/part-1-x' } };
  const n = linkedIssueNumber(pr.body, pr.head.ref);
  assert.equal(n, 91);
  const gh = {
    async req(method, path) {
      assert.match(path, /\/issues\/91$/);
      return { title: 'Checkpoints', user: { login: 'owner' }, author_association: 'OWNER', labels: [{ name: 'kind:systems' }], body: 'Issue body text' };
    },
    async paged() {
      return [
        { id: 1, user: { login: 'owner', type: 'User' }, author_association: 'OWNER', body: '## Design brief\n\nBRIEF-MARKER resume the checkpoint.', created_at: '2026-01-01T00:00:00Z' },
        { id: 2, user: { login: 'owner', type: 'User' }, author_association: 'OWNER', body: '## Module plan\n\nPLAN-MARKER checkpoint module.', created_at: '2026-01-02T00:00:00Z' },
      ];
    },
  };
  const context = await issueContext(gh, n);
  const prompt = buildPrompt('code-reviewer', {
    subject: { type: 'pr', number: 99, headRef: pr.head.ref, headSha: 'abcdef1234567' },
    hop: 2, event: 'pull_request.synchronize', data: {}, context, contextRole: 'spec',
  });
  assert.match(prompt, /This pull request implements issue #91\./);
  assert.match(prompt, /BRIEF-MARKER/);
  assert.match(prompt, /PLAN-MARKER/);
  assert.ok(prompt.indexOf('BRIEF-MARKER') < prompt.indexOf('structured result'), 'the spec sits before the closing instruction');
});
