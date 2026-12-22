import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// D-FW47: factory-claim.yml is the claim job's workflow. It holds the one issues-write App token and nothing else.

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const read = (f) => readFileSync(resolve(root, '.github/workflows', f), 'utf8');
const claim = read('factory-claim.yml');
const claimLines = claim.split(/\r?\n/);

test('claim: its only trigger is workflow_call', () => {
  const start = claimLines.indexOf('on:');
  const block = [];
  for (const l of claimLines.slice(start + 1)) {
    if (/^\S/.test(l)) break;
    block.push(l);
  }
  assert.deepEqual(block.filter((l) => /^ {2}[A-Za-z_]+:/.test(l)), ['  workflow_call:']);
});

test('claim: exactly one factory-app Environment', () => {
  assert.equal(claim.split('environment: factory-app').length - 1, 1);
});

test('claim: the token asks for permission-issues write and actions-variables read, and no other permission- line', () => {
  const perms = claimLines.filter((l) => /permission-/.test(l));
  assert.deepEqual(perms, ['          permission-issues: write', '          permission-actions-variables: read']);
});

test('claim: no non-comment line reads the pause snapshot', () => {
  assert.equal(claimLines.some((l) => !/^\s*#/.test(l) && l.includes('FACTORY_PAUSED_SNAPSHOT')), false);
});

test('claim: the App key is named once', () => {
  assert.equal(claim.split('secrets.FACTORY_APP_PRIVATE_KEY').length - 1, 1);
});

test('claim: no model token', () => {
  assert.equal(claim.includes('CLAUDE_CODE_OAUTH_TOKEN'), false);
});

test('claim: every uses: is pinned to 40 hex', () => {
  const uses = claimLines.filter((l) => /^\s*-?\s*uses:/.test(l));
  assert.ok(uses.length > 0);
  for (const l of uses) assert.match(l, /@[0-9a-f]{40}\b/, l);
});

test('claim: checkout sets persist-credentials: false', () => {
  assert.ok(claim.includes('          persist-credentials: false'));
});

test('claim: no ${{ in a run: line', () => {
  assert.equal(claimLines.some((l) => /run:.*\$\{\{/.test(l)), false);
});

test('claim: the route env has no FACTORY_CLAIM_BY_JOB', () => {
  assert.equal(claim.includes('FACTORY_CLAIM_BY_JOB'), false);
});

test('claim: no status-preview step', () => {
  assert.equal(claim.includes('status-preview'), false);
});

test('admission: passes FACTORY_CLAIM_BY_JOB to the route step at 10 spaces', () => {
  assert.ok(read('factory-admission.yml').split(/\r?\n/).includes("          FACTORY_CLAIM_BY_JOB: '1'"));
});

test('claim: takes a required string input admitted and passes the two claim-job env lines', () => {
  assert.ok(claimLines.includes('    inputs:'));
  const i = claimLines.indexOf('      admitted:');
  assert.ok(i > 0);
  assert.deepEqual(claimLines.slice(i + 1, i + 4), ["        description: admission's wake", '        required: true', '        type: string']);
  assert.ok(claimLines.includes("          FACTORY_CLAIM_JOB: '1'"));
  assert.ok(claimLines.includes('          FACTORY_ADMITTED_WAKE: ${{ inputs.admitted }}'));
});
