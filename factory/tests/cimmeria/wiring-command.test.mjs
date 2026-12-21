import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evalExpr, jobIf } from '../../cimmeria/workflow-guards.mjs';

// D-FW46: the /factory command workflow. Its job guard decides who may start a run;
// the static checks pin the trigger, permissions and token steps.

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const text = readFileSync(resolve(root, '.github/workflows/factory-command.yml'), 'utf8');
const cond = jobIf(text, 'command');
const truthy = (ctx) => Boolean(evalExpr(cond, ctx));

const ctx = ({ body = '/factory pause', type = 'User', assoc = 'OWNER', mode = 'shadow', pr = null } = {}) => ({
  github: {
    event: {
      issue: pr ? { pull_request: pr } : {},
      comment: { body, user: { type }, author_association: assoc },
    },
  },
  vars: { FACTORY_MODE: mode },
});

test('command guard: the base case runs', () => {
  assert.ok(cond, 'job if found');
  assert.equal(truthy(ctx()), true);
});

test('command guard: a pull-request comment is skipped', () => {
  assert.equal(truthy(ctx({ pr: { url: 'x' } })), false);
});

test('command guard: a bot sender is skipped', () => {
  assert.equal(truthy(ctx({ type: 'Bot' })), false);
});

test('command guard: a factory marker in the body is skipped', () => {
  assert.equal(truthy(ctx({ body: '/factory pause\n<!-- cimmeria-factory:notice paused -->' })), false);
});

test('command guard: NONE and CONTRIBUTOR authors are skipped', () => {
  assert.equal(truthy(ctx({ assoc: 'NONE' })), false);
  assert.equal(truthy(ctx({ assoc: 'CONTRIBUTOR' })), false);
});

test('command guard: MEMBER and COLLABORATOR authors run', () => {
  assert.equal(truthy(ctx({ assoc: 'MEMBER' })), true);
  assert.equal(truthy(ctx({ assoc: 'COLLABORATOR' })), true);
});

test('command guard: FACTORY_MODE off, empty and pilot are skipped', () => {
  assert.equal(truthy(ctx({ mode: 'off' })), false);
  assert.equal(truthy(ctx({ mode: '' })), false);
  assert.equal(truthy(ctx({ mode: 'pilot' })), false);
});

test('command guard: FACTORY_MODE triage runs', () => {
  assert.equal(truthy(ctx({ mode: 'triage' })), true);
});

test('command guard: a body without the /factory space is skipped', () => {
  assert.equal(truthy(ctx({ body: '/factorypause' })), false);
});

// Every step block runs from its `- id:` line to the next blank line.
const step = (id) => {
  const rest = text.slice(text.indexOf(`- id: ${id}\n`));
  return rest.slice(0, rest.indexOf('\n\n'));
};

test('command workflow: the on block holds only issue_comment created', () => {
  const on = text.slice(text.indexOf('\non:\n') + 1, text.indexOf('\npermissions:'));
  assert.deepEqual([...on.matchAll(/^ {2}([a-z_]+):/gm)].map((m) => m[1]), ['issue_comment']);
  assert.match(on, /issue_comment:\n\s+types: \[created\]/);
});

test('command workflow: permissions are empty at the top, one factory-app Environment', () => {
  assert.match(text, /^permissions: \{\}$/m);
  assert.equal(text.match(/environment: factory-app/g).length, 1);
});

test('command workflow: no model token, no reusable call, no inherited secrets', () => {
  assert.equal(text.includes('CLAUDE_CODE_OAUTH_TOKEN'), false);
  assert.equal(text.includes('workflow_call'), false);
  assert.equal(text.includes('secrets: inherit'), false);
});

test('command workflow: every uses is pinned to a 40-hex SHA', () => {
  const uses = [...text.matchAll(/uses: (\S+)/g)].map((m) => m[1]);
  assert.equal(uses.length, 4);
  for (const u of uses) assert.match(u, /@[0-9a-f]{40}$/, u);
});

test('command workflow: the checkout does not keep credentials', () => {
  assert.match(text, /actions\/checkout@[0-9a-f]{40} # v[\d.]+\n\s+with:\n\s+persist-credentials: false/);
});

test('command workflow: no expression inside a run line, and the run line is exact', () => {
  const runs = text.split('\n').filter((l) => /^\s*run:/.test(l));
  assert.deepEqual(runs.map((l) => l.trim()), ['run: node factory/cimmeria/command-run.mjs']);
  for (const l of runs) assert.equal(l.includes('${{'), false);
});

test('command workflow: the vartoken step is best effort with permission-actions-variables write', () => {
  const s = step('vartoken');
  assert.match(s, /continue-on-error: true/);
  assert.match(s, /permission-actions-variables: write/);
});

test('command workflow: the token step asks for issues write', () => {
  assert.match(step('token'), /permission-issues: write/);
});

test('command workflow: one global concurrency group on the job, never cancels', () => {
  assert.match(text, /environment: factory-app\n {4}concurrency:\n {6}group: factory-command\n {6}cancel-in-progress: false/);
  assert.match(text, /^ {4}concurrency:\n {6}group: factory-command\n {6}cancel-in-progress: false$/m);
  assert.doesNotMatch(text, /^concurrency:/m);
});

test('command workflow: runs on a literal ubuntu-latest', () => {
  assert.match(text, /^\s+runs-on: ubuntu-latest$/m);
});
