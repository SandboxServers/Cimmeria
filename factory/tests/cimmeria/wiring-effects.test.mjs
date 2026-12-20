import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Static checks on factory-effects.yml: the App key is read only here, after
// the handoff check, and no write permission sits in a permissions block.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const text = readFileSync(resolve(root, '.github/workflows/factory-effects.yml'), 'utf8');
const lines = text.split('\n');
const countLines = (re) => lines.filter((l) => re.test(l)).length;

// The key line and its indented children, for every `permissions:` key.
function permissionLines(src) {
  const out = [];
  const all = src.split('\n');
  all.forEach((line, i) => {
    const m = /^(\s*)permissions:/.exec(line);
    if (!m) return;
    out.push(line);
    for (let j = i + 1; j < all.length && all[j].trim() !== '' && all[j].search(/\S/) > m[1].length; j++) {
      out.push(all[j]);
    }
  });
  return out;
}

test('effects: workflow_call only, with empty top-level permissions', () => {
  assert.match(text, /^on:\n {2}workflow_call:\s*\n/m);
  assert.match(text, /^permissions: \{\}\s*$/m);
});

test('effects: the App environment is named exactly once and no model credential is present', () => {
  assert.equal(countLines(/^\s*environment:\s*factory-app\s*$/), 1);
  assert.equal(text.includes('factory-inference'), false);
  assert.equal(text.includes('CLAUDE_CODE_OAUTH_TOKEN'), false);
  assert.equal(text.includes('ANTHROPIC_API_KEY'), false);
});

test('effects: the App private key is read exactly once', () => {
  assert.equal(text.split('secrets.FACTORY_APP_PRIVATE_KEY').length - 1, 1);
  assert.equal(countLines(/^\s*private-key:\s*\$\{\{ secrets\.FACTORY_APP_PRIVATE_KEY \}\}\s*$/), 1);
});

test('effects: the handoff check runs before the App token is minted', () => {
  const check = text.indexOf('handoff.mjs in triage');
  const mint = text.indexOf('create-github-app-token');
  assert.ok(check > -1, 'handoff check step is missing');
  assert.ok(mint > -1, 'token mint step is missing');
  assert.ok(check < mint, 'handoff check must come before create-github-app-token');
});

test('effects: no permissions block grants write', () => {
  const blocks = permissionLines(text);
  assert.ok(blocks.length > 0);
  assert.equal(blocks.some((l) => /\bwrite\b/.test(l)), false);
});

test('effects: actions are pinned, checkouts do not persist credentials, runners are ubuntu-latest', () => {
  const uses = lines.filter((l) => /^\s*(-\s+)?uses:/.test(l));
  assert.ok(uses.length > 0);
  for (const l of uses) assert.match(l, /@[0-9a-f]{40}(\s|$)/, l);
  const checkouts = uses.filter((l) => l.includes('actions/checkout@')).length;
  assert.equal(checkouts, 1);
  assert.equal(countLines(/^\s*persist-credentials:\s*false\s*$/), checkouts);
  const runsOn = lines.filter((l) => /^\s*runs-on:/.test(l));
  assert.ok(runsOn.length > 0);
  for (const l of runsOn) assert.match(l, /^\s*runs-on: ubuntu-latest\s*$/, l);
  for (const l of lines.filter((l) => /^\s*(-\s+)?run:/.test(l))) {
    assert.equal(l.includes('${{'), false, l);
  }
});
