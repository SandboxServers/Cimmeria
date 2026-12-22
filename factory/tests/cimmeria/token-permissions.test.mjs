// Token permissions (D-FW57). Every create-github-app-token step in a factory workflow names at least one permission
// input, and the only permissions a factory workflow may ask its App token for are issues read and issues write and
// variables read (the live switch check), plus variables write in factory-command.yml. The scanner reads the workflow text line by line: the factory workflows are
// plain block YAML, so a step is the lines below its `- ` marker, and its permissions are the lines under its `with:`.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const WORKFLOWS = fileURLToPath(new URL('../../../.github/workflows/', import.meta.url));
const TOKEN_ACTION = 'actions/create-github-app-token@';
const ALLOWED = new Set(['permission-issues: read', 'permission-issues: write', 'permission-actions-variables: read']);
const indentOf = (line) => line.length - line.trimStart().length;
const isBlank = (line) => line.trim() === '';

// The factory workflows: every file whose name starts with `factory`, and cimmeria-factory.yml.
function factoryFiles() {
  return readdirSync(WORKFLOWS).filter((f) => f.startsWith('factory') || f === 'cimmeria-factory.yml');
}

// One entry per step whose uses: line names the App token action. Each entry lists the `permission-<name>: <level>`
// lines (trimmed) in that step's with: block, in file order. An empty entry is a token step that names no permission.
function tokenSteps(text) {
  const lines = text.split(/\r?\n/);
  const steps = [];
  lines.forEach((line, i) => {
    if (!line.includes('uses:') || !line.includes(TOKEN_ACTION)) return;
    const useIndent = indentOf(line);
    // The step's `- ` marker is the nearest line above that starts a list item shallower than the uses: key.
    let start = i;
    while (start > 0 && !(/^\s*-(\s|$)/.test(lines[start]) && (start === i || indentOf(lines[start]) < useIndent))) start -= 1;
    const stepIndent = indentOf(lines[start]);
    // The step ends at the next non-blank line at the same or a shallower indent.
    let end = i + 1;
    while (end < lines.length && (isBlank(lines[end]) || indentOf(lines[end]) > stepIndent)) end += 1;
    const perms = [];
    for (let w = start; w < end; w += 1) {
      if (lines[w].trim() !== 'with:') continue;
      const withIndent = indentOf(lines[w]);
      for (let k = w + 1; k < end && (isBlank(lines[k]) || indentOf(lines[k]) > withIndent); k += 1) {
        if (/^\s*permission-/.test(lines[k])) perms.push(lines[k].trim());
      }
    }
    steps.push(perms);
  });
  return steps;
}

// The problems with the App token steps of one workflow file. An empty list means the file is clean.
function permissionProblems(file, text) {
  const allowed = new Set(ALLOWED);
  if (basename(file) === 'factory-command.yml') allowed.add('permission-actions-variables: write');
  if (basename(file) === 'factory-code-probe.yml') allowed.add('permission-contents: write');
  if (basename(file) === 'factory-code-round.yml') {
    allowed.add('permission-contents: write');
    allowed.add('permission-pull-requests: write');
  }
  if (['factory-code.yml', 'factory-code-sweep.yml', 'factory-plan.yml'].includes(basename(file))) {
    for (const perm of ['permission-actions: read', 'permission-contents: read', 'permission-pull-requests: read']) allowed.add(perm);
  }
  const problems = [];
  for (const perms of tokenSteps(text)) {
    if (perms.length === 0) {
      problems.push(`${file}: an App token step names no permission (it would get every installation permission)`);
    }
    for (const perm of perms) {
      if (!allowed.has(perm)) problems.push(`${file}: an App token step refused: ${perm}`);
    }
  }
  return problems;
}

// A synthetic workflow text with one App token step that carries the given permission lines, followed by a plain step.
function tokenStep(...perms) {
  return [
    '    steps:',
    '      - id: token',
    `        uses: ${TOKEN_ACTION}acaece7d8da19e4b5d04e168913c70a76932682e # v3.5.0`,
    '        with:',
    '          app-id: 1',
    ...perms.map((perm) => `          ${perm}`),
    '      - run: echo done',
  ].join('\n');
}

test('every App token step in a factory workflow names an allowed permission', () => {
  const problems = [];
  for (const file of factoryFiles()) {
    problems.push(...permissionProblems(file, readFileSync(join(WORKFLOWS, file), 'utf8')));
  }
  assert.deepEqual(problems, []);
});

test('the real factory workflows hold at least two App token steps, so a broken scanner fails', () => {
  let found = 0;
  for (const file of factoryFiles()) {
    found += tokenSteps(readFileSync(join(WORKFLOWS, file), 'utf8')).length;
  }
  assert.ok(found >= 2, `found ${found} App token steps`);
});

test('a token step that asks for contents write is refused', () => {
  const problems = permissionProblems('synthetic.yml', tokenStep('permission-issues: read', 'permission-contents: write'));
  assert.equal(problems.length, 1);
  assert.match(problems[0], /permission-contents: write/);
});

test('a token step with no permission line is refused', () => {
  assert.deepEqual(permissionProblems('synthetic.yml', tokenStep()), [
    'synthetic.yml: an App token step names no permission (it would get every installation permission)',
  ]);
});

test('the code round workflow may ask for contents write and pull-requests write, each once', () => {
  const text = tokenStep('permission-contents: write', 'permission-pull-requests: write');
  assert.deepEqual(permissionProblems('factory-code-round.yml', text), []);
  assert.equal(permissionProblems('factory-effects.yml', text).length, 2);
  assert.equal(text.split('permission-contents: write').length - 1, 1);
  assert.equal(text.split('permission-pull-requests: write').length - 1, 1);
});

test('permission-actions-variables write is refused in factory-effects.yml and allowed in factory-command.yml', () => {
  const text = tokenStep('permission-issues: write', 'permission-actions-variables: write');
  assert.equal(permissionProblems('factory-effects.yml', text).length, 1);
  assert.match(permissionProblems('factory-effects.yml', text)[0], /permission-actions-variables: write/);
  assert.deepEqual(permissionProblems('factory-command.yml', text), []);
});

test('issues read and issues write are allowed in any factory workflow', () => {
  assert.deepEqual(permissionProblems('factory-admission.yml', tokenStep('permission-issues: read')), []);
  assert.deepEqual(permissionProblems('factory-effects.yml', tokenStep('permission-issues: write')), []);
});

test('a permission belongs to its own step and does not leak into the next token step', () => {
  const text = [
    '    steps:',
    '      - id: bare',
    `        uses: ${TOKEN_ACTION}acaece7d8da19e4b5d04e168913c70a76932682e # v3.5.0`,
    '        with:',
    '          app-id: 1',
    '      - id: scoped',
    `        uses: ${TOKEN_ACTION}acaece7d8da19e4b5d04e168913c70a76932682e # v3.5.0`,
    '        with:',
    '          app-id: 1',
    '          permission-issues: read',
  ].join('\n');
  assert.deepEqual(tokenSteps(text), [[], ['permission-issues: read']]);
});

test('a token step written as "- uses:" is scoped to its own with: block', () => {
  const text = [
    '    steps:',
    '      - id: scoped',
    `        uses: ${TOKEN_ACTION}acaece7d8da19e4b5d04e168913c70a76932682e # v3.5.0`,
    '        with:',
    '          permission-issues: read',
    `      - uses: ${TOKEN_ACTION}acaece7d8da19e4b5d04e168913c70a76932682e # v3.5.0`,
    '        with:',
    '          app-id: 1',
  ].join('\n');
  assert.deepEqual(tokenSteps(text), [['permission-issues: read'], []]);
});
