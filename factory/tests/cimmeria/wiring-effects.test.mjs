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

test('effects: no non-comment line reads the pause snapshot', () => {
  assert.equal(lines.some((l) => !/^\s*#/.test(l) && l.includes('FACTORY_PAUSED_SNAPSHOT')), false);
});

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

// The text of one step, from its `- name:` line to the next step or the end.
function stepText(name) {
  const start = text.indexOf(`- name: ${name}\n`);
  assert.ok(start > -1, `step ${name} is missing`);
  const next = text.indexOf('\n      - name:', start + 1);
  return next > -1 ? text.slice(start, next) : text.slice(start);
}

test('effects: the wake is the only workflow_call input, a required string', () => {
  const onBlock = text.slice(0, text.indexOf('\npermissions:'));
  assert.match(onBlock, /^ {2}workflow_call:\n {4}inputs:\n/m);
  // The secrets: block after the inputs is not an input (D-FW28), so count names before it.
  const inputsBlock = onBlock.split(/\n {4}secrets:\n/)[0];
  const inputNames = inputsBlock.split('\n').filter((l) => /^ {6}[\w-]+:/.test(l)).map((l) => l.trim().slice(0, -1));
  assert.deepEqual(inputNames, ['wake']);
  assert.match(onBlock, /^ {6}wake:\n {8}type: string\n {8}required: true\s*$/m);
});

test('effects: the apply step passes the wake through env and runs with --wake "$WAKE"', () => {
  const apply = stepText('apply');
  assert.match(apply, /^ {10}WAKE: \$\{\{ toJSON\(fromJSON\(inputs\.wake\)\[0\]\) \}\}\s*$/m);
  assert.match(apply, /^ {10}FACTORY_TRIAGE_LABELS: \$\{\{ vars\.FACTORY_TRIAGE_LABELS \}\}\s*$/m);
  assert.match(apply, /^ {8}run: node factory\/cli\.mjs apply --agent triage --wake "\$WAKE" --result in\/result\.json\s*$/m);
});

test('effects: the check step gets neither WAKE nor GH_TOKEN', () => {
  const check = stepText('check handoff');
  assert.equal(check.includes('WAKE'), false, check);
  assert.equal(check.includes('GH_TOKEN'), false, check);
});
