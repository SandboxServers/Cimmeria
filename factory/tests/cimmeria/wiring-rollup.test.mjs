import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evalExpr, jobIf } from '../../cimmeria/workflow-guards.mjs';

// The static guards of the parent rollup workflow (IT-17). The job `if:` is evaluated by the
// workflow-guards evaluator; the rest is read from the file text.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const yaml = readFileSync(resolve(root, '.github/workflows/factory-rollup.yml'), 'utf8');

const APPROVER = 'OWNER';
const ORDINARY = { body: 'wave-review: ship', user: { type: 'User', login: 'approver-x' }, author_association: APPROVER };

// Runs the job `if:` for one event. The issue_comment context carries the comment and the
// issue; the other events carry neither. A pull request comment sets issue.pull_request.
function gate(o = {}) {
  const { mode = 'shadow', event = 'issue_comment', comment = ORDINARY, pr = false } = o;
  const ctx = {
    vars: { FACTORY_MODE: mode },
    github: {
      event_name: event,
      event: {
        issue: { number: 1, pull_request: pr ? { url: 'https://example.invalid/pull/1' } : null },
        ...(event === 'issue_comment' ? { comment } : {}),
      },
    },
    inputs: { issue: '1' },
  };
  return Boolean(evalExpr(jobIf(yaml, 'rollup'), ctx));
}

// The lines of the job block, from its key to the next key at the same level or the top level.
function rollupBlock() {
  const lines = yaml.split(/\r?\n/);
  const start = lines.indexOf('  rollup:');
  const out = [];
  for (const l of lines.slice(start + 1)) {
    if (/^ {2}[A-Za-z0-9_-]+:\s*$/.test(l) || /^\S/.test(l)) break;
    out.push(l);
  }
  return out.join('\n');
}

test('gate 1: an approver wave-review comment runs', () => {
  for (const author_association of ['OWNER', 'MEMBER', 'COLLABORATOR']) {
    const comment = { ...ORDINARY, author_association };
    assert.equal(gate({ comment }), true, author_association);
  }
});

test('gate 2: a bot, a marker, a NONE association, a PR comment and a comment with no wave-review are skipped', () => {
  assert.equal(gate({ comment: { ...ORDINARY, user: { type: 'Bot', login: 'cimmeria-factory[bot]' } } }), false, 'bot');
  assert.equal(gate({ comment: { ...ORDINARY, body: 'wave-review: ship\n<!-- cimmeria-factory: notice -->' } }), false, 'marker');
  assert.equal(gate({ comment: { ...ORDINARY, author_association: 'NONE' } }), false, 'NONE');
  assert.equal(gate({ pr: true }), false, 'pull request comment');
  assert.equal(gate({ comment: { ...ORDINARY, body: 'looks good to me' } }), false, 'no wave-review');
});

test('gate 3: a closed or reopened issue event runs with no actor filter', () => {
  // An issues event carries no comment, so the job guard checks only the mode.
  assert.equal(gate({ event: 'issues' }), true, 'closed or reopened');
});

test('gate 3b: a workflow_dispatch runs with no actor filter', () => {
  assert.equal(gate({ event: 'workflow_dispatch' }), true);
});

test('gate 4: mode off, unset or other skips every event', () => {
  for (const mode of ['off', '', 'bogus']) {
    for (const event of ['issues', 'issue_comment', 'workflow_dispatch']) {
      assert.equal(gate({ mode, event }), false, `mode ${mode} ${event}`);
    }
    assert.equal(gate({ mode, comment: ORDINARY }), false, `mode ${mode} approver comment`);
  }
});

test('gate 4b: shadow, triage and pilot all run', () => {
  for (const mode of ['shadow', 'triage', 'pilot']) {
    assert.equal(gate({ mode, event: 'issues' }), true, mode);
  }
});

test('token: the App token asks for permission-issues write and actions-variables read, and no write on variables', () => {
  const perms = yaml.split(/\r?\n/).map((l) => /^\s*(permission-[a-z-]+):\s*(\S+)/.exec(l)).filter(Boolean).map((m) => `${m[1]}: ${m[2]}`);
  assert.deepEqual(perms, ['permission-issues: write', 'permission-actions-variables: read']);
  assert.equal(yaml.includes('actions/create-github-app-token@'), true);
  assert.equal(yaml.includes('permission-actions-variables: write'), false);
  assert.equal(yaml.includes('vartoken'), false);
});

test('secrets: only the App key is named; no model secret, no inherit, no workflow_run or pull_request_target', () => {
  const named = [...yaml.matchAll(/secrets\.([A-Za-z0-9_]+)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(named)], ['FACTORY_APP_PRIVATE_KEY']);
  assert.equal(/secrets:\s*inherit\b/.test(yaml), false, 'secrets: inherit');
  assert.equal(/CLAUDE_CODE_OAUTH_TOKEN|ANTHROPIC/.test(yaml), false, 'model secret');
  assert.equal(/\bworkflow_run\b/.test(yaml), false, 'workflow_run');
  assert.equal(/\bpull_request_target\b/.test(yaml), false, 'pull_request_target');
  assert.equal(/\bfromJSON\(/.test(yaml), false, 'fromJSON');
});

test('env: FACTORY_ROLLUP is read from vars and the token is the App token', () => {
  assert.match(yaml, /^ {10}FACTORY_ROLLUP: \$\{\{ vars\.FACTORY_ROLLUP \}\}$/m);
  assert.match(yaml, /^ {10}FACTORY_MODE: \$\{\{ vars\.FACTORY_MODE \}\}$/m);
  assert.match(yaml, /^ {10}FACTORY_PAUSED_SNAPSHOT: \$\{\{ vars\.FACTORY_PAUSED \}\}$/m);
  assert.match(yaml, /^ {10}ROLLUP_ISSUE: \$\{\{ inputs\.issue \}\}$/m);
  assert.match(yaml, /^ {10}FACTORY_BOT_LOGIN: cimmeria-factory\[bot\]$/m);
  assert.match(yaml, /^ {10}GH_TOKEN: \$\{\{ steps\.token\.outputs\.token \}\}$/m);
});

test('concurrency: one global group, never cancelled', () => {
  const groups = [...yaml.matchAll(/^\s*group:\s*(\S+)$/gm)].map((m) => m[1]);
  assert.deepEqual(groups, ['factory-rollup']);
  assert.match(rollupBlock(), /^ {4}concurrency:\n {6}group: factory-rollup\n {6}cancel-in-progress: false\n {6}queue: max$/m);
});

test('job shape: App environment, timeout, read-only job permissions, no persisted credentials', () => {
  const block = rollupBlock();
  assert.match(block, /environment: factory-app/);
  assert.match(block, /timeout-minutes: 10/);
  assert.match(block, /permissions:\n {6}contents: read/);
  assert.match(yaml, /^permissions: \{\}$/m);
  assert.match(block, /persist-credentials: false/);
  assert.match(block, /^ {10}sparse-checkout: factory$/m);
  assert.match(block, /run: node factory\/cimmeria\/rollup-run\.mjs/);
});

test('pins: every uses line is pinned to a full commit SHA', () => {
  const uses = [...yaml.matchAll(/^\s*(?:- )?uses: (\S+)/gm)].map((m) => m[1]);
  assert.equal(uses.length, 3);
  for (const u of uses) assert.match(u, /@[0-9a-f]{40}\b/, u);
});

test('dispatch: the issue input is a required string', () => {
  assert.match(yaml, /workflow_dispatch:\n {4}inputs:\n {6}issue:\n {8}description: [^\n]+\n {8}required: true\n {8}type: string/);
});

test('triggers: closed and reopened issues, created comments, and dispatch', () => {
  assert.match(yaml, /^on:\n {2}issues:\n {4}types: \[closed, reopened\]\n {2}issue_comment:\n {4}types: \[created\]\n {2}workflow_dispatch:$/m);
});

test('cli: the run lines and the action reach the step summary', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rollup-cli-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const summary = join(dir, 'summary.md');
  // An empty bot login stops the run before any request.
  const env = { ...process.env, GH_TOKEN: 'unused', GITHUB_REPOSITORY: 'fixture/cimmeria', GITHUB_EVENT_PATH: '', GITHUB_STEP_SUMMARY: summary, FACTORY_MODE: 'triage', FACTORY_PAUSED_SNAPSHOT: '0', FACTORY_BOT_LOGIN: '' };
  execFileSync(process.execPath, [resolve(root, 'factory/cimmeria/rollup-run.mjs')], { env, stdio: 'pipe' });
  assert.equal(readFileSync(summary, 'utf8'), '- rollup: FACTORY_BOT_LOGIN is not set\n- rollup: off\n');
});
