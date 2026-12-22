import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// IT-10b: factory-notice.yml is the needs-info notice job's workflow. It holds the one issues-write App token and no model credential.

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const read = (f) => readFileSync(resolve(root, '.github/workflows', f), 'utf8');
const notice = read('factory-notice.yml');
const noticeLines = notice.split(/\r?\n/);

test('notice: its only trigger is workflow_call', () => {
  const start = noticeLines.indexOf('on:');
  const block = [];
  for (const l of noticeLines.slice(start + 1)) {
    if (/^\S/.test(l)) break;
    block.push(l);
  }
  assert.deepEqual(block.filter((l) => /^ {2}[A-Za-z_]+:/.test(l)), ['  workflow_call:']);
});

test('notice: the token step asks for permission-issues write and actions-variables read, and no other', () => {
  const perms = noticeLines.filter((l) => /permission-/.test(l));
  assert.deepEqual(perms, ['          permission-issues: write', '          permission-actions-variables: read']);
});

test('notice: no CLAUDE_CODE_OAUTH_TOKEN and no secrets: inherit', () => {
  assert.equal(notice.includes('CLAUDE_CODE_OAUTH_TOKEN'), false);
  assert.equal(/secrets:\s*inherit/.test(notice), false);
});

test('notice: the run step runs notice-run.mjs and sets the five env names', () => {
  assert.ok(noticeLines.includes('        run: node factory/cimmeria/notice-run.mjs'));
  for (const name of ['GH_TOKEN', 'FACTORY_MODE', 'FACTORY_PAUSED_SNAPSHOT', 'FACTORY_BOT_LOGIN', 'ISSUE_NUMBER']) {
    assert.equal(noticeLines.filter((l) => new RegExp(`^ {10}${name}: `).test(l)).length, 1, name);
  }
});
